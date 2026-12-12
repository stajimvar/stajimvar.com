import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi, HATA_METNI } from '../../src/bilesenler/BaglantiHatasi';
import { IlanKarti } from '../../src/bilesenler/IlanKarti';
import { IskeletListesi } from '../../src/bilesenler/Iskelet';
import { KapsamSecici } from '../../src/bilesenler/KapsamSecici';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { supabaseAl } from '../../src/veri/istemci';
import { sayiMetni } from '../../src/veri/ilan-bicimi';
import { ilanListesi, kapsamMi, katalogSayfasi, type Kapsam, type ListeDurumu } from '../../src/veri/katalog';

/*
  İLANLAR (mobil B2c): canlı katalog, salt okunur.
  · Kapsam: Tümü / Türkiye / Uzaktan — RPC'nin sunucuda süzdüğü değerler.
    Ana Sayfa'dan ?kapsam=TR|remote ile açılabilir.
  · Liste sonuna gelince sunucu imleciyle sonraki sayfa; aşağı çekince yenileme.
  · Sayaç sunucunun `total` değeri; uydurma sayı yok.
  · Arama yok: web'in ortak arama modülü Hermes'te çöken bir dosyayı içe
    aktarıyor (Intl.DisplayNames). Kaydetme yok: oturum açma ekranı yok.
*/
const BOS_METNI: Record<Kapsam, string> = {
  all: 'Şu an yayında ilan yok.',
  TR: 'Türkiye’de şu an yayında ilan yok.',
  remote: 'Şu an yayında uzaktan ilan yok.',
};

export default function IlanlarSekmesi() {
  /* `an`: Ana Sayfa her dokunuşta yeni değer gönderir; aynı kapsama ikinci geliş de uygulanır. */
  const parametre = useLocalSearchParams<{ kapsam?: string; an?: string }>();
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

  const ust = (
    <View style={s.ust}>
      <KapsamSecici secili={durum.kapsam} onSec={kapsamSec} />
      {durum.durum === 'veri' && durum.ilanlar.length > 0 ? (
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
      data={durum.ilanlar}
      keyExtractor={(ilan) => ilan.id}
      ListHeaderComponent={ust}
      contentContainerStyle={s.liste}
      ItemSeparatorComponent={Ayrac}
      renderItem={({ item }) => (
        <View style={s.yatay}>
          <IlanKarti ilan={item} onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: item.id } })} />
        </View>
      )}
      onEndReached={() => liste.dahaFazla()}
      onEndReachedThreshold={0.6}
      refreshControl={
        <RefreshControl refreshing={durum.yenileniyor} onRefresh={() => liste.yenile()} colors={[renk.vurgu]} tintColor={renk.vurgu} />
      }
      ListEmptyComponent={<Text style={[yazi.govde, s.bos]}>{BOS_METNI[durum.kapsam]}</Text>}
      ListFooterComponent={
        durum.ekYukleniyor ? (
          <ActivityIndicator style={s.alt} color={renk.vurgu} accessibilityLabel="Daha fazla ilan yükleniyor" />
        ) : durum.ekHata ? (
          <View style={[s.alt, s.ekHata]}>
            <Text style={yazi.ikincil}>{HATA_METNI[durum.ekHata]}</Text>
            <Pressable accessibilityRole="button" onPress={() => liste.dahaFazla()} style={s.ikincilDugme}>
              <Text style={s.ikincilDugmeMetni}>Tekrar dene</Text>
            </Pressable>
          </View>
        ) : durum.ilanlar.length > 0 && !durum.sayfa.dahaVar ? (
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
