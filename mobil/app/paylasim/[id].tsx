import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { usePaylasimEylemleri } from '../../src/bilesenler/PaylasimEylemleri';
import { PaylasimKarti, useEtkilesim } from '../../src/bilesenler/PaylasimKarti';
import { useYorumlar, YorumSatiri, YorumYazma } from '../../src/bilesenler/Yorumlar';
import { useAltBosluk } from '../../src/bilesenler/useAltBosluk';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import type { KatalogHataTuru } from '../../src/veri/katalog';
import { akisiEskit, ekranHataTuru, kulubuEskit, paylasimiGetir, topluluklariGetir, type AkisPaylasimi } from '../../src/veri/topluluk';
import { yorumSirasi, type PaylasimYorumu } from '../../src/veri/yorum';

/*
  PAYLAŞIM AYRINTISI (mobil B6-5) — web PaylasimSayfasi.

  Dört durum ayrı cümle (web'le aynı metinler): giriş gerekli, alınamadı,
  ulaşılamıyor (satır ya da yazarı gelmedi: kaldırılmış ya da sana açık
  değil — ikisi buradan ayırt edilemiyor), ve paylaşım. Bütün görseller
  alt alta; beğen/kaydet ve ⋯ (şikâyet/engel) akıştaki kartla aynı.
  Engelden sonra ekran o kişiyi gösteremez: geri dönülür.
  Yorumlar altta açık (web); kartın yorum düğmesinden gelişte (`yorum=1`)
  liste okununca bir kez oraya kaydırılıyor.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'yok' } | { durum: 'veri'; paylasim: AkisPaylasimi };

/* Kaydırınca "Yorumlar" başlığı ekranda kalsın: başlık satırının yüksekliği. */
const YORUM_BASLIGI = 44;

export default function PaylasimAyrintisi() {
  const { id, yorum } = useLocalSearchParams<{ id: string; yorum?: string }>();
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [sikayetEdildi, setSikayetEdildi] = useState(false);
  const [sessizeAlindi, setSessizeAlindi] = useState(false);
  const [kulupAdi, setKulupAdi] = useState<string | null>(null);
  const etk = useEtkilesim(kullaniciId);
  const { durumuOku } = etk;
  const yrm = useYorumlar(typeof id === 'string' ? id : null);
  const { yenile: yorumlariOku, yorumlar } = yrm;
  const sirali = useMemo(() => yorumSirasi(yorumlar ?? []), [yorumlar]);
  const altBosluk = useAltBosluk();
  const kok = useRef<ComponentRef<typeof View>>(null);
  const [ustKenar, setUstKenar] = useState(0);
  const liste = useRef<FlatList<PaylasimYorumu>>(null);
  const [basYuksekligi, setBasYuksekligi] = useState(0);
  const yorumlaraKaydir = () => liste.current?.scrollToOffset({ offset: Math.max(basYuksekligi - YORUM_BASLIGI, 0), animated: true });
  const kaydirildi = useRef(yorum !== '1');
  useEffect(() => {
    if (kaydirildi.current || !yorumlar || !basYuksekligi) return;
    kaydirildi.current = true;
    liste.current?.scrollToOffset({ offset: Math.max(basYuksekligi - YORUM_BASLIGI, 0), animated: false });
  }, [yorumlar, basYuksekligi]);

  const yukle = useCallback(
    (cekme = false) => {
      if (!kullaniciId || typeof id !== 'string') return;
      if (cekme) setYenileniyor(true);
      paylasimiGetir(id)
        .then(
          (p) => {
            setDurum(p ? { durum: 'veri', paylasim: p } : { durum: 'yok' });
            if (p) {
              /* Kulüp paylaşımında başlık kulübün adı (web); okunamazsa "Gönderi" kalıyor, ad uydurulmuyor. */
              if (p.kulupId) {
                topluluklariGetir().then(
                  (l) => setKulupAdi(l.find((k) => k.sektorId === p.kulupId)?.ad ?? null),
                  () => undefined,
                );
              }
              void durumuOku([p.id], true);
              void yorumlariOku();
            }
          },
          (e) => setDurum((d) => (cekme && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
        )
        .finally(() => setYenileniyor(false));
    },
    [id, kullaniciId, durumuOku, yorumlariOku],
  );

  useEffect(() => {
    yukle();
  }, [yukle]);

  const eylemler = usePaylasimEylemleri({
    kullaniciId,
    onEngellendi: () => router.back(),
    onSikayetEdildi: () => setSikayetEdildi(true),
    /* Kaldırılan gönderi bu ekranda kalmasın; kulüp dönüşte baştan okunur. */
    onKaldirildi: (p) => {
      if (p.kulupId) kulubuEskit(p.kulupId);
      if (router.canGoBack()) router.back();
      else router.replace('/topluluklar');
    },
    /* Kalıcı adreste paylaşım kalır (web: sessizlik akışı süzer, bağlantıyı kapatmaz); akış dönüşte yeniden okunur. */
    onSessizeAlindi: () => {
      setSessizeAlindi(true);
      akisiEskit();
    },
  });

  let icerik: ReactNode = null;
  if (oturum.durum === 'yukleniyor' || (kullaniciId && durum.durum === 'yukleniyor')) {
    icerik = (
      <View style={s.orta}>
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  } else if (oturum.durum === 'misafir') {
    icerik = (
      <View style={s.kutu}>
        <Text style={[yazi.govde, s.kalin]}>Bu paylaşımı görmek için giriş yap.</Text>
        <Text style={yazi.ikincil}>Paylaşımlar yalnızca giriş yapmış kullanıcılara açık.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={s.anaDugme}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
      </View>
    );
  } else if (durum.durum === 'hata') {
    icerik = <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Paylaşım alınamadı. İçeriğinde bir değişiklik olmadı." />;
  } else if (durum.durum === 'yok') {
    icerik = (
      <View style={s.kutu}>
        <Text style={[yazi.govde, s.kalin]}>Bu paylaşıma ulaşılamıyor.</Text>
        <Text style={yazi.ikincil}>Paylaşım kaldırılmış ya da sana açık değil.</Text>
      </View>
    );
  } else if (durum.durum === 'veri') {
    const p = durum.paylasim;
    icerik = (
      <View ref={kok} style={s.sayfa} onLayout={() => kok.current?.measureInWindow((_x: number, y: number) => setUstKenar(y))}>
        <KeyboardAvoidingView style={s.sayfa} behavior="padding" keyboardVerticalOffset={ustKenar}>
          <FlatList
            ref={liste}
            data={sirali}
            keyExtractor={(y) => y.id}
            contentContainerStyle={s.icerik}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
            ListHeaderComponent={
              <View onLayout={(e) => setBasYuksekligi(e.nativeEvent.layout.height)}>
              {sikayetEdildi ? (
                <Text style={[yazi.ikincil, s.bilgi]} accessibilityLiveRegion="polite">
                  Şikâyetin alındı.
                </Text>
              ) : null}
              {sessizeAlindi ? (
                <Text style={[yazi.ikincil, s.bilgi]} accessibilityLiveRegion="polite">
                  StajımVar'ın resmî içerikleri sessizde.
                </Text>
              ) : null}
              <PaylasimKarti
                paylasim={p}
                ayrinti
                begeni={etk.begeniler.get(p.id)}
                kayitli={etk.kayitlilar.has(p.id)}
                hata={etk.hatalar.get(p.id)}
                benimMi={p.yazarId === kullaniciId}
                onBegen={() => etk.begeniDegistir(p.id)}
                onKaydet={() => etk.kayitDegistir(p.id)}
                onMenu={() => eylemler.menuyuAc(p)}
                yorumAdedi={yrm.yorumlar?.length}
                onYorum={yorumlaraKaydir}
              />
                <Text style={s.yorumBasligi} accessibilityRole="header">
                  Yorumlar
                </Text>
                {yrm.hata || yrm.eylemHatasi ? (
                  <View style={s.yorumHatasi}>
                    <Text style={s.hata} accessibilityLiveRegion="polite">
                      {yrm.eylemHatasi ?? yrm.hata}
                    </Text>
                    {yrm.hata ? (
                      <Pressable accessibilityRole="button" onPress={() => void yrm.yenile()} style={s.tekrar}>
                        <Text style={s.tekrarMetni}>Tekrar dene</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
              </View>
            }
            ListEmptyComponent={
              yrm.yorumlar ? (
                <Text style={[yazi.ikincil, s.yorumYok]}>Henüz yorum yok.</Text>
              ) : yrm.hata ? undefined : (
                <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yorumlar yükleniyor" />
              )
            }
            renderItem={({ item: y }) => (
              <YorumSatiri
                yorum={y}
                benimMi={y.yazarId === kullaniciId}
                onBegen={() => yrm.begen(y)}
                onYanitla={() => yrm.setYanit({ ustId: y.ustId ?? y.id, ad: y.kullaniciAdi ?? '' })}
                onSil={() => yrm.sil(y)}
              />
            )}
          />
          <YorumYazma
            postId={p.id}
            yanit={yrm.yanit}
            onVazgec={() => yrm.setYanit(null)}
            onGonderildi={() => {
              yrm.setYanit(null);
              void yrm.yenile();
            }}
            altBosluk={altBosluk}
          />
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK(kulupAdi ? `${kulupAdi} kulübü` : 'Gönderi')} />
      {icerik}
      {eylemler.katman}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  /* Akış kartıyla aynı yan pay. */
  icerik: { padding: 10, paddingBottom: bosluk.xxl },
  kutu: { margin: bosluk.l, padding: bosluk.l, gap: bosluk.s, borderRadius: kose.l, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar },
  kalin: { fontWeight: '700' },
  yorumBasligi: { height: YORUM_BASLIGI, paddingHorizontal: 14, paddingTop: bosluk.m, fontSize: 16, lineHeight: 24, fontWeight: '800', color: renk.metin },
  yorumYok: { paddingHorizontal: 14 },
  yorumHatasi: { paddingHorizontal: 14 },
  hata: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: '#B91C1C' },
  tekrar: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  tekrarMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },
  bilgi: { marginBottom: bosluk.m },
  anaDugme: { marginTop: bosluk.s, minHeight: 48, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
});
