import { router, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { BaglantiHatasi, HATA_METNI } from '../../src/bilesenler/BaglantiHatasi';
import { IlanKarti } from '../../src/bilesenler/IlanKarti';
import { IskeletListesi } from '../../src/bilesenler/Iskelet';
import { KapsamSecici } from '../../src/bilesenler/KapsamSecici';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { aramaKutusu, BOSALTMA_ERTELEMESI_MS, denemeliSayfa, ilanEslestirici, SAYFA_SURESI_MS, type AramaKutusuDurumu } from '../../src/veri/birlesik-arama';
import { supabaseAl } from '../../src/veri/istemci';
import { sayiMetni } from '../../src/veri/ilan-bicimi';
import { ilanListesi, kapsamMi, katalogSayfasi, type IlanOzeti, type Kapsam, type ListeDurumu } from '../../src/veri/katalog';

/*
  İLANLAR (mobil B2c): canlı katalog, salt okunur.
  · Kapsam: Tümü / Türkiye / Uzaktan — RPC'nin sunucuda süzdüğü değerler.
    Ana Sayfa'dan ?kapsam=TR|remote ile açılabilir.
  · ?odak=arama (B5b): arama kutusu odaklanır.
  · ?q= (ana sayfa v3): birleşik aramadan "Tümünü gör", şirket ya da şehir;
    metin kutuya yazılır ve aşağıdaki aynı arama çalışır (ikinci arama yolu yok).
  · Liste sonuna gelince sunucu imleciyle sonraki sayfa; aşağı çekince yenileme.
  · Sayaç sunucunun `total` değeri; uydurma sayı yok.
  · Arama (mobil B3b): tüm katalogda. Yazmak bitince (250 ms) kalan
    sayfalar aynı anlık görüntüyle SIRAYLA yüklenir ve web'in kurallarıyla
    (aramaEslesiyorMu) istemcide süzülür; sonuçlar sayfalar geldikçe
    güncellenir. Sorgu yalnız süzmeyi değiştirir, yeni istek açmaz.
    Temizlenince normal liste (yüklenen sayfalar) geri gelir.
  · Kaydetme yok: oturum açma ekranı yok.
  İLANLAR ARAMASI (14 Aralık 2026, birleşik aramadaki cihaz ölçümlerinden
  sonra; ayrıntı birlesik-arama.ts başında) — aynı üç düzeltme:
  · Eşleşme ilanEslestirici ile: web kuralı (aramaEslesiyorMu) aynı, ama
    her ilan bir sorgu için bir kez; eskiden her sayfa gelişinde birikmiş
    listenin tamamı baştan süzülüyordu (439 ilanda ~12 kat fazla yerel
    ayarlı küçük harf çağrısı, ölçüldü).
  · Her sayfa denemeliSayfa ile: kendi zaman aşımı ve bir yeniden deneme.
    Yine düşerse ekHata; eldeki sonuçlar kalır, "Tekrar dene" kaldığı
    imleçten sürer (ilanListesi.tumunuYukle).
  · Kutu kontrolsüz, × onu anahtarla yeniden kurar (aramaKutusu): yalnız
    value='' vermek Android klavyesinin yarım kelimesini silmiyordu.
    Gecikme (250 ms) ve tek harfle arama eskisi gibi.
*/
const ARAMA_GECIKMESI_MS = 250;
/* İlanlar araması tek harfle de çalışıyor (eskisi gibi); birleşik arama 2 harf istiyor. */
const EN_AZ_HARF = 1;
/* × sonrası tam listeye dönüş ertelenir (BOSALTMA_ERTELEMESI_MS, birlesik-arama.ts; cihaz ölçümü orada). */

/*
  LİSTE ÇİZİMİ: FlatList varsayılanları (initialNumToRender 10,
  windowSize 21) tam listeye dönüşte ekranın 10 katı aşağısına kadar kart
  bağlıyordu. Topluluk akışındaki desen (Y6): memo'lu satır, sabit
  renderItem/keyExtractor, küçük pencere. Bir ekranda ~4-5 ilan kartı.
  Çizim süresi cihazda ölçülmedi.
*/
const anahtarCikar = (ilan: IlanOzeti) => ilan.id;
const IlanSatiri = memo(function IlanSatiri({ ilan }: { ilan: IlanOzeti }) {
  return (
    <View style={s.yatay}>
      <IlanKarti ilan={ilan} onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: ilan.id } })} />
    </View>
  );
});
const satirCiz = ({ item }: { item: IlanOzeti }) => <IlanSatiri ilan={item} />;
const BOS_METNI: Record<Kapsam, string> = {
  all: 'Şu an yayında ilan yok.',
  TR: 'Türkiye’de şu an yayında ilan yok.',
  remote: 'Şu an yayında uzaktan ilan yok.',
};

export default function IlanlarSekmesi() {
  /* `an`: Ana Sayfa her dokunuşta yeni değer gönderir; aynı kapsama ikinci geliş de uygulanır. */
  const parametre = useLocalSearchParams<{ kapsam?: string; odak?: string; q?: string; an?: string }>();
  const baslangic: Kapsam = kapsamMi(parametre.kapsam) ? parametre.kapsam : 'all';
  const [durum, setDurum] = useState<ListeDurumu>({ durum: 'yukleniyor', kapsam: baslangic });
  const liste = useMemo(
    () => ilanListesi((s) => denemeliSayfa(() => katalogSayfasi(supabaseAl(), s, SAYFA_SURESI_MS)), setDurum, baslangic),
    // Liste denetleyicisi bir kez kurulur; kapsam değişimi aşağıdaki etkide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    liste.kapsam(baslangic);
  }, [liste, baslangic, parametre.an]);

  const kapsamSec = useCallback((k: Kapsam) => liste.kapsam(k), [liste]);

  const [kutu, setKutu] = useState<AramaKutusuDurumu>({ metin: '', sorgu: '', anahtar: 0 });
  const denetci = useMemo(() => aramaKutusu(setKutu, ARAMA_GECIKMESI_MS, EN_AZ_HARF, BOSALTMA_ERTELEMESI_MS), []);
  /*
    Yalnız × ile yeniden kurulan kutu odak alır (autoFocus: bağlanır
    bağlanmaz, zamanlayıcı beklemeden). ?q= ile gelişte de kutu yeniden
    kuruluyor ama orada klavye açılmamalı (ana sayfadan İlanlar kutusu).
  */
  const odakAnahtari = useRef(-1);
  const temizle = useCallback(() => {
    odakAnahtari.current = denetci.durum().anahtar + 1;
    denetci.temizle();
  }, [denetci]);
  useEffect(() => () => denetci.iptal(), [denetci]);
  const { metin, sorgu: aranan } = kutu;
  /* ?q= yalnız yeni bir gelişte (`an`) uygulanır; sekmede elle yazılan aramayı ezmez. */
  useEffect(() => {
    if (typeof parametre.q === 'string') denetci.disaridan(parametre.q);
  }, [parametre.q, parametre.an, denetci]);
  /*
    KUTUNUN İLK METNİ (cihazda ölçüldü, 14 Aralık 2026): × sonrası yeniden
    kurulan kutuya yazılan "cern" kutuda göründü ama aramaya ulaşmadı ve
    kutu odak almadı; aynı senaryo birleşik aramada çalıştı. İki ekran
    arasındaki iki fark kaldırıldı:
    · defaultValue her tuşta `metin` oluyordu. React Native defaultValue'yu
      da yerel `text` prop'u olarak gönderiyor (TextInput.js: text = value
      ?? defaultValue); kutu fiilen yarı kontrollüydü. Artık yalnız
      yeniden kurulduğu anın metni: × ile boş, ?q= ile gelen metin.
    · Kutu FlatList başlığındaydı ve yükleme / hata / liste dalları arasında
      farklı ağaçlarda yeniden kuruluyordu. Artık sayfanın üstünde, her
      durumda aynı yerde (birleşik aramadaki gibi); listeyle kaymıyor.
  */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ilkMetin = useMemo(() => metin, [kutu.anahtar]);
  /*
    Ana Sayfa'dan arama isteği: her yeni `an` değerinde kutu odaklanır.
    Kısa gecikme: odak, sekme geçişi bitip kutu ekrana gelince istenir;
    yükleme bitene kadar bir kez daha istenir.
  */
  const aramaRef = useRef<ComponentRef<typeof TextInput>>(null);
  const odakBekliyor = useRef(false);
  useEffect(() => {
    if (parametre.odak === 'arama') odakBekliyor.current = true;
  }, [parametre.odak, parametre.an]);
  useEffect(() => {
    if (!odakBekliyor.current) return;
    const t = setTimeout(() => {
      aramaRef.current?.focus();
      if (durum.durum !== 'yukleniyor') odakBekliyor.current = false;
    }, 150);
    return () => clearTimeout(t);
  }, [parametre.odak, parametre.an, durum.durum]);
  /* Yedek: autoFocus bazı Android sürümlerinde tutmazsa kısa gecikmeyle bir kez daha (yalnız × sonrası). */
  useEffect(() => {
    if (kutu.anahtar !== odakAnahtari.current) return;
    const t = setTimeout(() => aramaRef.current?.focus(), 150);
    return () => clearTimeout(t);
  }, [kutu.anahtar]);
  const aramaVar = aranan.length > 0;
  const anlik = durum.durum === 'veri' ? durum.sayfa.anlik : null;
  /* Arama açıkken kalan sayfalar; kapsam değişince ya da yenilenince (yeni anlık görüntü) yeniden. */
  useEffect(() => {
    if (aramaVar && durum.durum === 'veri') liste.tumunuYukle();
  }, [aramaVar, durum.durum, durum.kapsam, anlik, liste]);
  /* Kapsam ya da anlık görüntü değişince (yenileme) eşleştirici sıfırlanır: aynı kimlik güncel veriyle yeniden değerlendirilir. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const eslestir = useMemo(ilanEslestirici, [durum.kapsam, anlik]);
  const gorunen = useMemo(
    () => (durum.durum !== 'veri' ? [] : aramaVar ? eslestir(durum.ilanlar, aranan) : durum.ilanlar),
    [durum, aranan, aramaVar, eslestir],
  );
  const araniyor = aramaVar && durum.durum === 'veri' && durum.sayfa.dahaVar && !durum.ekHata;

  const aramaSatiri = (
    <View style={s.aramaUst}>
      <View style={s.aramaKutusu}>
        <TextInput
          key={kutu.anahtar}
          ref={aramaRef}
          defaultValue={ilkMetin}
          autoFocus={kutu.anahtar === odakAnahtari.current}
          onChangeText={denetci.yaz}
          onSubmitEditing={(e) => denetci.gonder(e.nativeEvent.text)}
          placeholder="Pozisyon, şirket ya da şehir ara"
          placeholderTextColor={renk.soluk}
          style={s.aramaGirdisi}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="İlanlarda ara"
        />
        {metin ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={temizle} hitSlop={8} style={s.temizle}>
            <Text style={s.temizleMetni}>✕</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const ust = (
    <View style={s.ust}>
      <KapsamSecici secili={durum.kapsam} onSec={kapsamSec} />
      {durum.durum === 'veri' && aramaVar ? (
        <Text style={[yazi.ikincil, s.sayac]} accessibilityRole="header" accessibilityLiveRegion="polite">
          <Text style={s.sayacSayi}>{sayiMetni(gorunen.length)}</Text> sonuç
          {araniyor ? ' · tüm katalogda aranıyor…' : durum.ekHata ? ' · arama tamamlanamadı' : ''}
        </Text>
      ) : durum.durum === 'veri' && durum.ilanlar.length > 0 ? (
        <Text style={[yazi.ikincil, s.sayac]} accessibilityRole="header">
          <Text style={s.sayacSayi}>{sayiMetni(durum.sayfa.toplam)}</Text> ilan
          {durum.sayfa.sirketToplam > 0 ? ` · ${sayiMetni(durum.sayfa.sirketToplam)} şirket` : ''}
        </Text>
      ) : null}
    </View>
  );

  /* Arama satırı her durumda kökün ilk çocuğu: yükleme → liste geçişinde kutu yeniden kurulmaz. */
  let govde: ReactNode;
  if (durum.durum === 'yukleniyor') {
    govde = (
      <>
        {ust}
        <View style={s.icerik}>
          <IskeletListesi />
        </View>
      </>
    );
  } else if (durum.durum === 'hata') {
    govde = (
      <>
        {ust}
        <BaglantiHatasi tur={durum.tur} onTekrar={() => liste.kapsam(durum.kapsam)} />
      </>
    );
  } else {
    govde = (
    <FlatList
      style={s.sayfa}
      data={gorunen}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      keyExtractor={anahtarCikar}
      ListHeaderComponent={ust}
      contentContainerStyle={s.liste}
      ItemSeparatorComponent={Ayrac}
      renderItem={satirCiz}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}
      removeClippedSubviews={Platform.OS === 'android'}
      onEndReached={aramaVar ? undefined : () => liste.dahaFazla()}
      onEndReachedThreshold={0.6}
      refreshControl={
        <RefreshControl refreshing={durum.yenileniyor} onRefresh={() => liste.yenile()} colors={[renk.vurgu]} tintColor={renk.vurgu} />
      }
      ListEmptyComponent={
        /* Arama sürerken ya da yarım kaldıysa "sonuç yok" denmez; altta durum/hata yazıyor. */
        araniyor || (aramaVar && durum.ekHata) ? undefined : <Text style={[yazi.govde, s.bos]}>{aramaVar ? 'Aramana uyan ilan yok.' : BOS_METNI[durum.kapsam]}</Text>
      }
      ListFooterComponent={
        durum.ekYukleniyor ? (
          <View style={[s.alt, s.ekHata]}>
            <ActivityIndicator color={renk.vurgu} accessibilityLabel="Daha fazla ilan yükleniyor" />
            {aramaVar ? <Text style={yazi.kucuk}>Tüm katalogda aranıyor…</Text> : null}
          </View>
        ) : durum.ekHata ? (
          <View style={[s.alt, s.ekHata]}>
            <Text style={yazi.ikincil}>{HATA_METNI[durum.ekHata]}</Text>
            <Pressable accessibilityRole="button" onPress={() => (aramaVar ? liste.tumunuYukle() : liste.dahaFazla())} style={s.ikincilDugme}>
              <Text style={s.ikincilDugmeMetni}>Tekrar dene</Text>
            </Pressable>
          </View>
        ) : !aramaVar && durum.ilanlar.length > 0 && !durum.sayfa.dahaVar ? (
          <Text style={[yazi.kucuk, s.alt, s.son]}>Tüm ilanlar listelendi.</Text>
        ) : undefined
      }
    />
    );
  }

  return (
    <View style={s.sayfa}>
      {aramaSatiri}
      {govde}
    </View>
  );
}

function Ayrac() {
  return <View style={{ height: bosluk.m }} />;
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  aramaUst: { paddingHorizontal: bosluk.l, paddingTop: bosluk.m },
  ust: { paddingHorizontal: bosluk.l, paddingTop: bosluk.m, paddingBottom: bosluk.m, gap: bosluk.m },
  sayac: { paddingHorizontal: 2 },
  aramaKutusu: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.m,
    paddingLeft: bosluk.m,
  },
  aramaGirdisi: { flex: 1, minHeight: 46, fontSize: 15, color: renk.metin },
  temizle: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  temizleMetni: { fontSize: 16, color: renk.ikincil },
  sayacSayi: { color: renk.metin, fontWeight: '700' },
  icerik: { paddingHorizontal: bosluk.l },
  liste: { paddingBottom: bosluk.xl },
  yatay: { paddingHorizontal: bosluk.l },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.xl },
  alt: { paddingVertical: bosluk.l },
  son: { textAlign: 'center' },
  ekHata: { alignItems: 'center', gap: bosluk.s },
  ikincilDugme: { minHeight: 44, paddingHorizontal: bosluk.l, borderRadius: kose.m, borderWidth: 1, borderColor: renk.vurgu, justifyContent: 'center' },
  ikincilDugmeMetni: { color: renk.vurgu, fontWeight: '700', fontSize: 15 },
});
