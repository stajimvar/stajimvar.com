import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, golge, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { baglantiKur, kisiOnerileriGetir, type OnerilenKisi } from '../veri/kisi-onerileri';
import { SosyalHata } from '../veri/topluluk';
import { KarsiGorseli } from './KarsiGorseli';
import { Simge } from './Simge';
import { webAdresineGit } from './yonlendirme';

/*
  "TANIŞABİLECEĞİN KİŞİLER" — web OneriSeridi'nin telefon kartları. Uygulamada
  yana kaydırılan TEK liste (kullanıcı kuralının açık istisnası).
  Öneri ilk kez görünür olunca (`etkin`) bir kez okunuyor. Durum şeritte değil
  ekranda (useKisiOnerileri): şerit akış hücresinde, uzağa kaydırınca sökülüyor;
  geri gelince ne yeniden okusun ne gönderilen isteği unutsun. Kimse yoksa ya da
  okunamadıysa hiçbir şey çizilmiyor. "Tümünü gör" web'deki gibi Keşfet'e
  gidiyor; uygulamada o ekran yok, site açılıyor ve simgesi bunu söylüyor.
*/
type Istek = 'gonderiliyor' | 'gonderildi' | { hata: string };

export function useKisiOnerileri(kullaniciId: string, bolumId: string | null, etkin: boolean) {
  const [kisiler, setKisiler] = useState<OnerilenKisi[]>([]);
  const [istekler, setIstekler] = useState<Record<string, Istek>>({});
  const istendi = useRef(false);
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);
  useEffect(() => {
    if (!etkin || !bolumId || istendi.current) return;
    istendi.current = true;
    kisiOnerileriGetir(kullaniciId, bolumId).then((l) => canli.current && setKisiler(l));
  }, [etkin, bolumId, kullaniciId]);

  const uctu = useRef(new Set<string>());
  const kur = useCallback(async (id: string) => {
    if (uctu.current.has(id)) return;
    uctu.current.add(id);
    setIstekler((x) => ({ ...x, [id]: 'gonderiliyor' }));
    let sonuc: Istek = 'gonderildi';
    try {
      await baglantiKur(kullaniciId, id);
    } catch (e) {
      uctu.current.delete(id);
      sonuc = { hata: e instanceof SosyalHata ? e.message : 'İstek gönderilemedi. Yeniden deneyebilirsin.' };
    }
    if (canli.current) setIstekler((x) => ({ ...x, [id]: sonuc }));
  }, [kullaniciId]);

  return { kisiler, istekler, kur };
}

export function OneriSeridi({ kisiler, istekler, kur }: ReturnType<typeof useKisiOnerileri>) {
  if (!kisiler.length) return null;
  return (
    <View style={s.kap}>
      <View style={s.ust}>
        <Text style={s.baslik} accessibilityRole="header">
          Tanışabileceğin kişiler
        </Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Tanışabileceğin kişiler: tümünü gör"
          accessibilityHint="stajimvar.com'da açılır"
          onPress={() => webAdresineGit('/agim/kesfet')}
          style={({ pressed }) => [s.tumu, pressed && s.basili]}
        >
          <Text style={s.tumuMetni}>Tümünü gör</Text>
          <Simge ad="external-link" boyut={14} renk={renk.vurguKoyu} />
        </Pressable>
      </View>
      <FlatList
        horizontal
        data={kisiler}
        keyExtractor={(k) => k.profilId}
        extraData={istekler}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.liste}
        initialNumToRender={2}
        renderItem={({ item: k }) => {
          const d = istekler[k.profilId];
          const gonderildi = d === 'gonderildi';
          const mesgul = d === 'gonderiliyor';
          return (
            <View style={s.kart}>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${k.gorunenAd}, ${k.alanAdi}, profilini aç`}
                onPress={() => router.push({ pathname: '/kisi/[kullaniciAdi]', params: { kullaniciAdi: k.kullaniciAdi } })}
                style={({ pressed }) => [s.kisi, pressed && s.basili]}
              >
                <KarsiGorseli ad={k.gorunenAd} logo={null} yol={k.avatarYolu} boyut={112} />
                <Text style={s.ad} numberOfLines={1}>
                  {k.gorunenAd}
                </Text>
                <Text style={s.alt} numberOfLines={2}>
                  {k.alanAdi}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={gonderildi ? `${k.gorunenAd}: istek gönderildi` : `${k.gorunenAd} ile bağlantı kur`}
                accessibilityState={{ disabled: gonderildi || mesgul, busy: mesgul }}
                disabled={gonderildi || mesgul}
                onPress={() => void kur(k.profilId)}
                style={({ pressed }) => [s.dugme, gonderildi && s.gonderildi, (pressed || mesgul) && s.basili]}
              >
                <Text style={[s.dugmeMetni, gonderildi && s.gonderildiMetni]}>{gonderildi ? 'İstek gönderildi' : mesgul ? 'Gönderiliyor…' : 'Bağlantı kur'}</Text>
              </Pressable>
              {d && typeof d === 'object' ? (
                <Text style={s.hata} accessibilityLiveRegion="polite">
                  {d.hata}
                </Text>
              ) : null}
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  kap: { marginTop: bosluk.m, gap: bosluk.s },
  /* Dar ekranda ya da büyük yazıda bağlantı başlığın altına iner. */
  ust: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: bosluk.s, paddingHorizontal: 14 },
  tumu: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  tumuMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },
  baslik: { fontSize: 16, lineHeight: 24, fontWeight: '800', color: renk.metin },
  liste: { paddingHorizontal: 10, paddingBottom: 2, gap: 10 },
  kart: { width: 208, padding: bosluk.l, gap: bosluk.m, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, justifyContent: 'space-between', ...golge },
  kisi: { alignItems: 'center' },
  ad: { marginTop: bosluk.m, fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  alt: { fontSize: 12, lineHeight: 16, color: renk.ikincil, textAlign: 'center' },
  dugme: { minHeight: 44, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  dugmeMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguMetin },
  gonderildi: { backgroundColor: renk.gri },
  gonderildiMetni: { color: renk.ikincil },
  hata: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: '#C70036' },
  basili: { opacity: 0.7 },
});
