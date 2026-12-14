import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { BaglantiHatasi, HATA_METNI } from '../../src/bilesenler/BaglantiHatasi';
import { IlanKarti } from '../../src/bilesenler/IlanKarti';
import { IskeletListesi } from '../../src/bilesenler/Iskelet';
import { KapsamSecici } from '../../src/bilesenler/KapsamSecici';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { supabaseAl } from '../../src/veri/istemci';
import { sayiMetni } from '../../src/veri/ilan-bicimi';
import { aramaSonuclari, ilanListesi, kapsamMi, katalogSayfasi, type Kapsam, type ListeDurumu } from '../../src/veri/katalog';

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
*/
const ARAMA_GECIKMESI_MS = 250;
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
    () => ilanListesi((s) => katalogSayfasi(supabaseAl(), s), setDurum, baslangic),
    // Liste denetleyicisi bir kez kurulur; kapsam değişimi aşağıdaki etkide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    liste.kapsam(baslangic);
  }, [liste, baslangic, parametre.an]);

  const kapsamSec = useCallback((k: Kapsam) => liste.kapsam(k), [liste]);

  const [metin, setMetin] = useState('');
  /* Yalnız yeni bir gelişte (`an`) uygulanır; sekmede elle yazılan aramayı ezmez. */
  useEffect(() => {
    if (typeof parametre.q === 'string') setMetin(parametre.q);
  }, [parametre.q, parametre.an]);
  /*
    Ana Sayfa'dan arama isteği: her yeni `an` değerinde kutu odaklanır.
    Kısa gecikme: odak, sekme geçişi bitip kutu ekrana gelince istenir.
    Aynı geliş listeyi yeniden yüklüyor ve kutu yükleme görünümünden listenin
    başlığına taşınırken yeniden kuruluyor (odak düşüyor); istek bu yüzden
    yükleme bitene kadar bekletilir, sonra bir kez daha odaklanıp silinir.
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
  const [aranan, setAranan] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setAranan(metin.trim()), ARAMA_GECIKMESI_MS);
    return () => clearTimeout(t);
  }, [metin]);
  const aramaVar = aranan.length > 0;
  const anlik = durum.durum === 'veri' ? durum.sayfa.anlik : null;
  /* Arama açıkken kalan sayfalar; kapsam değişince ya da yenilenince (yeni anlık görüntü) yeniden. */
  useEffect(() => {
    if (aramaVar && durum.durum === 'veri') liste.tumunuYukle();
  }, [aramaVar, durum.durum, durum.kapsam, anlik, liste]);
  const gorunen = useMemo(
    () => (durum.durum === 'veri' ? aramaSonuclari(durum.ilanlar, aranan) : []),
    [durum, aranan],
  );
  const araniyor = aramaVar && durum.durum === 'veri' && durum.sayfa.dahaVar && !durum.ekHata;

  const ust = (
    <View style={s.ust}>
      <View style={s.aramaKutusu}>
        <TextInput
          ref={aramaRef}
          value={metin}
          onChangeText={setMetin}
          placeholder="Pozisyon, şirket ya da şehir ara"
          placeholderTextColor={renk.soluk}
          style={s.aramaGirdisi}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="İlanlarda ara"
        />
        {metin ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={() => setMetin('')} hitSlop={8} style={s.temizle}>
            <Text style={s.temizleMetni}>✕</Text>
          </Pressable>
        ) : null}
      </View>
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

  if (durum.durum === 'yukleniyor') {
    return (
      <View style={s.sayfa}>
        {ust}
        <View style={s.icerik}>
          <IskeletListesi />
        </View>
      </View>
    );
  }
  if (durum.durum === 'hata') {
    return (
      <View style={s.sayfa}>
        {ust}
        <BaglantiHatasi tur={durum.tur} onTekrar={() => liste.kapsam(durum.kapsam)} />
      </View>
    );
  }

  return (
    <FlatList
      style={s.sayfa}
      data={gorunen}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      keyExtractor={(ilan) => ilan.id}
      ListHeaderComponent={ust}
      contentContainerStyle={s.liste}
      ItemSeparatorComponent={Ayrac}
      renderItem={({ item }) => (
        <View style={s.yatay}>
          <IlanKarti ilan={item} onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: item.id } })} />
        </View>
      )}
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

function Ayrac() {
  return <View style={{ height: bosluk.m }} />;
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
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
