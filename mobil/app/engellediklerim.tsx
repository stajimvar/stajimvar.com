import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { KarsiGorseli } from '../src/bilesenler/KarsiGorseli';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';
import type { KatalogHataTuru } from '../src/veri/katalog';
import { ekranHataTuru, engeliKaldir, engellediklerimiGetir, SosyalHata, type EngelliKisi } from '../src/veri/topluluk';

/*
  ENGELLEDİKLERİM (mobil B6-5) — web EngellediklerimSayfasi.
  Liste sunucu RPC'sinden (engelden sonra ad RLS'ten okunamıyor). Engeli
  kaldırma onaylı (Alert); başarı cümlesi web'inki: bağlantı geri gelmez.
  Profil fotoğrafı yerine baş harf / logo (KarsiGorseli'nin gerekçesi).
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; liste: EngelliKisi[] };

/* Yayında olmayan ve hiç mesajlaşılmamış profilin adı sunucudan gelmiyor (web). */
const adi = (k: EngelliKisi) => k.gorunenAd ?? (k.kullaniciAdi ? `@${k.kullaniciAdi}` : 'Görünmeyen profil');

export default function Engellediklerim() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [islemdeki, setIslemdeki] = useState<string | null>(null);
  const [sonuc, setSonuc] = useState<{ tur: 'tamam' | 'hata'; metin: string } | null>(null);

  const yukle = useCallback(
    (cekme = false) => {
      if (!kullaniciId) return;
      if (cekme) setYenileniyor(true);
      engellediklerimiGetir()
        .then(
          (liste) => setDurum({ durum: 'veri', liste }),
          (e) => setDurum((d) => (cekme && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
        )
        .finally(() => setYenileniyor(false));
    },
    [kullaniciId],
  );

  useFocusEffect(useCallback(() => yukle(), [yukle]));

  const kaldir = (k: EngelliKisi) => {
    if (!kullaniciId || islemdeki) return;
    Alert.alert(`${adi(k)} için engel kaldırılsın mı?`, 'Bağlantınız vardıysa geri gelmez; istersen yeniden istek gönderebilirsin.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Engeli kaldır',
        onPress: async () => {
          setIslemdeki(k.profilId);
          setSonuc(null);
          try {
            await engeliKaldir(kullaniciId, k.profilId);
            setDurum((d) => (d.durum === 'veri' ? { durum: 'veri', liste: d.liste.filter((x) => x.profilId !== k.profilId) } : d));
            setSonuc({
              tur: 'tamam',
              metin: `${adi(k)} artık engelli değil. Bağlantınız vardıysa geri gelmedi; istersen yeniden istek gönderebilirsin.`,
            });
          } catch (e) {
            setSonuc({ tur: 'hata', metin: e instanceof SosyalHata ? e.message : 'Engel kaldırılamadı. Yeniden deneyebilirsin.' });
          } finally {
            setIslemdeki(null);
          }
        },
      },
    ]);
  };

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Engellediklerim')} />
      {oturum.durum === 'misafir' ? (
        <Text style={[yazi.govde, s.bos]}>Engellediklerini görmek için giriş yap.</Text>
      ) : durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <IskeletListesi adet={2} />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Engellediklerin alınamadı." />
      ) : (
        <FlatList
          data={durum.liste}
          keyExtractor={(k) => k.profilId}
          contentContainerStyle={s.icerik}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.s }} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListHeaderComponent={
            <View style={s.bas}>
              <Text style={yazi.ikincil}>
                Engellediğin kişiyle birbirinizin profilini göremez ve mesajlaşamazsınız. Engellediğin kişiye bildirim gitmez.
              </Text>
              {sonuc ? (
                <Text style={sonuc.tur === 'hata' ? s.hata : s.tamam} accessibilityLiveRegion="polite">
                  {sonuc.metin}
                </Text>
              ) : null}
            </View>
          }
          ListEmptyComponent={<Text style={[yazi.govde, s.bos]}>Engellediğin kimse yok.</Text>}
          renderItem={({ item: k }) => (
            <View style={s.satir}>
              <KarsiGorseli ad={adi(k)} logo={k.logoAdresi} boyut={44} />
              <View style={s.metinler}>
                <Text style={yazi.kartBasligi} numberOfLines={1}>
                  {adi(k)}
                </Text>
                {k.kullaniciAdi ? (
                  <Text style={yazi.kucuk} numberOfLines={1}>
                    @{k.kullaniciAdi}
                  </Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${adi(k)}: engeli kaldır`}
                disabled={islemdeki !== null}
                onPress={() => kaldir(k)}
                style={({ pressed }) => [s.dugme, (pressed || islemdeki !== null) && s.basili]}
              >
                <Text style={s.dugmeMetni}>{islemdeki === k.profilId ? 'Kaldırılıyor…' : 'Engeli kaldır'}</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl, flexGrow: 1 },
  bas: { gap: bosluk.m, marginBottom: bosluk.l },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
  satir: {
    minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, padding: bosluk.m,
    borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar,
  },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  dugme: { minHeight: 44, paddingHorizontal: bosluk.l, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.kenar, alignItems: 'center', justifyContent: 'center' },
  dugmeMetni: { color: renk.metin, fontSize: 14, fontWeight: '700' },
  basili: { opacity: 0.6 },
  hata: { color: '#B91C1C', fontSize: 14, fontWeight: '600' },
  tamam: { color: renk.basari, fontSize: 14, fontWeight: '600' },
});
