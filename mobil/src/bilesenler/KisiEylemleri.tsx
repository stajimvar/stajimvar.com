import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import {
  baglantiDurumu,
  baglantiEngeli,
  baglantiGorunumu,
  baglantiKaldir,
  baglantiYanitla,
  baglantiYenidenBaslat,
  baglantiYenidenGonder,
  mesajEtiketi,
  type BaglantiBilgisi,
  type BaglantiEngeli,
} from '../veri/baglanti';
import type { KisiProfili } from '../veri/kisi';
import { baglantiKur } from '../veri/kisi-onerileri';
import { kilitliCalistir } from '../veri/tek-islem';
import { kendiSosyalProfilimiGetir, SosyalHata } from '../veri/topluluk';
import { engelOnayi } from './PaylasimEylemleri';
import { Simge, type SimgeAdi } from './Simge';

/*
  BAŞKASININ PROFİLİNDE EYLEMLER (25 Aralık 2026) — web'in ziyaretçi satırı:
  [Mesaj] [bağlantı] ve sağda ⋯ (Engelle).

  · KURAL SUNUCUDA: bağlantı durumu ve engelin sebebi RPC'den, mesajın
    doğrudan mı istek mi gideceği `mesaj_gonder`den. Burada yalnız dönen
    duruma göre düğme ya da kural cümlesi çiziliyor (veri/baglanti.ts).
  · MESAJ yalnız iki taraf da öğrenciyken ve benim sosyal satırım varken
    (web'in onMesaj koşulu); şirket sayfasında hiç çizilmiyor.
  · İYİMSER DEĞİŞİKLİK YOK: işlem bitince durum sunucudan yeniden okunuyor.
    Sosyal bir eylemin "olmuş gibi" görünmesi yanlış bilgi (web kararı).
  · Kilit ref'te: hızlı iki dokunuş iki istek göndermez.
*/
export function KisiEylemleri({ benId, profil, ad }: { benId: string; profil: KisiProfili; ad: string }) {
  const hedefId = profil.profilId;
  const [bilgi, setBilgi] = useState<BaglantiBilgisi | null | undefined>(undefined);
  const [engel, setEngel] = useState<BaglantiEngeli | null>(null);
  const [okunamadi, setOkunamadi] = useState(false);
  const [islemde, setIslemde] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [yazabilir, setYazabilir] = useState(false);
  const kilit = useRef(false);
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);

  const oku = useCallback(async () => {
    try {
      const [b, e] = await Promise.all([baglantiDurumu(hedefId), baglantiEngeli(hedefId).catch(() => null)]);
      if (!canli.current) return;
      setBilgi(b);
      setEngel(e);
      setOkunamadi(false);
    } catch {
      if (canli.current) setOkunamadi(true);
    }
  }, [hedefId]);

  /* `profil` bağımlı: aşağı çekince yeni nesne geliyor, durum da yeniden okunuyor. */
  useEffect(() => {
    void oku();
    if (profil.sirketId) return;
    kendiSosyalProfilimiGetir(benId).then(
      (p) => canli.current && setYazabilir(Boolean(p) && !p?.sirketId),
      () => undefined,
    );
  }, [oku, benId, profil]);

  const calistir = (is: () => Promise<void>) =>
    kilitliCalistir(kilit, async () => {
      setIslemde(true);
      setHata(null);
      try {
        await is();
        await oku();
      } catch (e) {
        if (canli.current) setHata(e instanceof SosyalHata ? e.message : 'İşlem tamamlanamadı. Bağlantında bir değişiklik olmadı.');
      } finally {
        if (canli.current) setIslemde(false);
      }
    });

  const kaldirmaOnayi = (baslik: string, aciklama: string, dugme: string) =>
    Alert.alert(baslik, aciklama, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: dugme, style: 'destructive', onPress: () => void calistir(() => baglantiKaldir(benId, hedefId)) },
    ]);

  const g = bilgi ? baglantiGorunumu(bilgi, engel) : null;
  const dugme = (metin: string, onPress: () => void, o: { dolu?: boolean; simge?: SimgeAdi; kapali?: boolean; etiket?: string } = {}) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={o.etiket ?? metin}
      accessibilityState={{ disabled: islemde || o.kapali, busy: islemde }}
      disabled={islemde || o.kapali}
      onPress={onPress}
      style={({ pressed }) => [s.dugme, o.dolu ? s.dolu : s.cizgili, (pressed || islemde || o.kapali) && s.basili]}
    >
      {o.simge ? <Simge ad={o.simge} boyut={16} renk={o.dolu ? renk.vurguMetin : renk.metinKoyu} /> : null}
      <Text style={[s.metin, o.dolu && s.doluMetin]}>{metin}</Text>
    </Pressable>
  );

  return (
    <View style={s.kap}>
      <View style={s.satir}>
        <View style={s.hucreler}>
          {yazabilir && !profil.sirketId
            ? dugme(mesajEtiketi(bilgi, okunamadi), () => router.push({ pathname: '/sohbet/yeni', params: { kisi: profil.kullaniciAdi } }), { simge: 'message-circle' })
            : null}
          {g?.tur === 'kur'
            ? dugme(
                islemde ? 'Gönderiliyor…' : 'Bağlantı kur',
                () =>
                  void calistir(() =>
                    g.yol === 'yeni' ? baglantiKur(benId, hedefId) : g.yol === 'yeniden-gonder' ? baglantiYenidenGonder(benId, hedefId) : baglantiYenidenBaslat(hedefId),
                  ),
                { dolu: true, simge: 'user-plus' },
              )
            : null}
          {g?.tur === 'bekle' ? dugme(g.metin, () => undefined, { dolu: true, simge: 'clock', kapali: true, etiket: g.aciklama }) : null}
          {g?.tur === 'gonderildi'
            ? dugme(
                'İstek gönderildi',
                () =>
                  kaldirmaOnayi(
                    'Bağlantı isteğini geri çekmek istiyor musun?',
                    'İstek silinir ve karşı taraf onu artık göremez. İstersen yeniden gönderebilirsin.',
                    'Geri çek',
                  ),
                { simge: 'clock', etiket: 'İstek gönderildi, geri çek' },
              )
            : null}
          {g?.tur === 'bagli'
            ? dugme(
                'Bağlantıdasın',
                () =>
                  kaldirmaOnayi(
                    'Bu kişi ile bağlantını kaldırmak istiyor musun?',
                    'Paylaşımları akışında görünmeyi bırakır. Yeniden bağlanmak için tekrar istek göndermen gerekir.',
                    'Kaldır',
                  ),
                { simge: 'user-check', etiket: 'Bağlantıdasın, bağlantıyı kaldır' },
              )
            : null}
          {/* Cümle düğmenin yerinde: tam satır alıp ⋯'nın solunda duruyor, boş satır bırakmıyor. */}
          {g?.tur === 'cumle' ? <Text style={s.cumle}>{g.metin}</Text> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${ad}: kullanıcıyı engelle`}
          onPress={() => engelOnayi(benId, hedefId, ad, () => router.replace('/engellediklerim'))}
          style={({ pressed }) => [s.nokta, pressed && s.basili]}
        >
          <Simge ad="more-horizontal" boyut={20} renk={renk.ikincil} />
        </Pressable>
      </View>
      {g?.tur === 'gelen' ? (
        <View style={s.hucreler} accessibilityLabel="Sana bağlantı isteği gönderdi">
          {dugme('Kabul et', () => void calistir(() => baglantiYanitla(benId, hedefId, 'kabul')), { dolu: true, simge: 'check' })}
          {dugme('Reddet', () => void calistir(() => baglantiYanitla(benId, hedefId, 'red')), { simge: 'x' })}
        </View>
      ) : null}
      {g?.tur === 'cumle' && g.profileGit ? (
        <Pressable accessibilityRole="link" onPress={() => router.navigate('/profil')} style={({ pressed }) => [s.baglanti, pressed && s.basili]}>
          <Text style={s.baglantiMetni}>Profiline git</Text>
        </Pressable>
      ) : null}
      {okunamadi || hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {hata ?? 'Bağlantı durumu alınamadı.'}
        </Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  kap: { gap: bosluk.s },
  satir: { flexDirection: 'row', alignItems: 'flex-start', gap: bosluk.s },
  /* İki eşit hücre; uzun etiket ya da büyük yazıda alt satıra iner. */
  hucreler: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  dugme: {
    flexGrow: 1, flexBasis: 120, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    borderRadius: kose.tam, borderWidth: 1, paddingHorizontal: 10, paddingVertical: bosluk.xs,
  },
  dolu: { backgroundColor: renk.vurgu, borderColor: renk.vurgu },
  cizgili: { backgroundColor: renk.yuzey, borderColor: renk.nokta },
  metin: { flexShrink: 1, fontSize: 14, lineHeight: 18, fontWeight: '700', color: renk.metinKoyu, textAlign: 'center' },
  doluMetin: { color: renk.vurguMetin },
  nokta: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: renk.nokta, alignItems: 'center', justifyContent: 'center' },
  cumle: { flexBasis: '100%', fontSize: 14, lineHeight: 20, color: renk.ikincil },
  baglanti: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  baglantiMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu, textDecorationLine: 'underline' },
  hata: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: '#B91C1C' },
  basili: { opacity: 0.6 },
});
