import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { usePaylasimEylemleri } from '../../src/bilesenler/PaylasimEylemleri';
import { PaylasimKarti, useEtkilesim } from '../../src/bilesenler/PaylasimKarti';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import type { KatalogHataTuru } from '../../src/veri/katalog';
import { akisiEskit, ekranHataTuru, paylasimiGetir, type AkisPaylasimi } from '../../src/veri/topluluk';

/*
  PAYLAŞIM AYRINTISI (mobil B6-5) — web PaylasimSayfasi.

  Dört durum ayrı cümle (web'le aynı metinler): giriş gerekli, alınamadı,
  ulaşılamıyor (satır ya da yazarı gelmedi: kaldırılmış ya da sana açık
  değil — ikisi buradan ayırt edilemiyor), ve paylaşım. Bütün görseller
  alt alta; beğen/kaydet ve ⋯ (şikâyet/engel) akıştaki kartla aynı.
  Engelden sonra ekran o kişiyi gösteremez: geri dönülür.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'yok' } | { durum: 'veri'; paylasim: AkisPaylasimi };

export default function PaylasimAyrintisi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [sikayetEdildi, setSikayetEdildi] = useState(false);
  const [sessizeAlindi, setSessizeAlindi] = useState(false);
  const etk = useEtkilesim(kullaniciId);
  const { durumuOku } = etk;

  const yukle = useCallback(
    (cekme = false) => {
      if (!kullaniciId || typeof id !== 'string') return;
      if (cekme) setYenileniyor(true);
      paylasimiGetir(id)
        .then(
          (p) => {
            setDurum(p ? { durum: 'veri', paylasim: p } : { durum: 'yok' });
            if (p) void durumuOku([p.id], true);
          },
          (e) => setDurum((d) => (cekme && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
        )
        .finally(() => setYenileniyor(false));
    },
    [id, kullaniciId, durumuOku],
  );

  useEffect(() => {
    yukle();
  }, [yukle]);

  const eylemler = usePaylasimEylemleri({
    kullaniciId,
    onEngellendi: () => router.back(),
    onSikayetEdildi: () => setSikayetEdildi(true),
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
      <ScrollView
        contentContainerStyle={s.icerik}
        refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
      >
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
        />
      </ScrollView>
    );
  }

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Gönderi')} />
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
  bilgi: { marginBottom: bosluk.m },
  anaDugme: { marginTop: bosluk.s, minHeight: 48, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
});
