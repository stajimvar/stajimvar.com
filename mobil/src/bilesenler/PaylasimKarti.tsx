import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { begeniyiTersle, etkilesimGecisi } from '../ortak/ortak';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { yazarHedefi } from '../veri/kisi';
import {
  begen,
  begendiklerimiGetir,
  begeniSayilariGetir,
  begeniyiKaldir,
  gorselIndir,
  gorselOnbellektenAl,
  kaydet,
  kaydetmeDurumuGetir,
  kaydiKaldir,
  paylasimZamani,
  yazarAdi,
  type AkisPaylasimi,
  type BegeniDurumu,
  type PaylasimGorseli,
} from '../veri/topluluk';
import { KarsiGorseli } from './KarsiGorseli';

/*
  PAYLAŞIM KARTI (mobil B6-5) — web AkisKarti'nın karşılığı.

  Sıra web'le aynı (26 Eylül 2026 kararı): kişi → görsel → beğen/kaydet →
  sayı → @ad + açıklama → zaman. YORUM EYLEMİ YOK (web'de de yok).

  Akışta yalnız İLK görsel ve seri paylaşımda "1/N" rozeti: kart içi
  yatay kaydırma bilerek yok (sade tut). Ayrıntıda bütün görseller alt alta.
  Yazar fotoğrafı yerine baş harf / şirket logosu (KarsiGorseli'nin gerekçesi).

  YAZARA DOKUNUŞ (Profil v4): ad ve baş harf tek bağlantı. Kendi
  paylaşımında kendi Profil sekmesi (router.navigate: sekme yığına ikinci
  kez eklenmesin), başkasınınkinde salt okunur /kisi/[kullaniciAdi].
  Kullanıcı adı yoksa bağlantı çizilmez; ⋯ menüsü ayrı dokunuş alanı.
*/

/**
 * Tek görsel: oturumla indirilir (data: adresi), imzalı adres yok.
 * Yüklenirken sabit yer tutucu, alınamazsa "Görsel açılamadı".
 * Çerçeve web gibi 4:5 ve `contain` (kırpma yok); ayrıntıda görselin
 * kendi oranı biliniyorsa o oran.
 */
export const PaylasimFotografi = memo(function PaylasimFotografi({
  gorsel,
  kendiOrani = false,
  etkin = true,
}: {
  gorsel: PaylasimGorseli;
  kendiOrani?: boolean;
  /**
   * false iken indirme BAŞLATILMAZ (akışta ekran dışındaki kart, Y6);
   * önbellekte varsa yine gösterilir. Varsayılan true: ayrıntı ve
   * kaydedilenler eskisi gibi hemen ister.
   */
  etkin?: boolean;
}) {
  const [adres, setAdres] = useState<string | null | undefined>(() => gorselOnbellektenAl(gorsel.storageYolu));
  useEffect(() => {
    const hazir = gorselOnbellektenAl(gorsel.storageYolu);
    if (hazir !== undefined) {
      setAdres(hazir);
      return;
    }
    setAdres(undefined);
    if (!etkin) return;
    let canli = true;
    gorselIndir(gorsel.storageYolu).then((a) => canli && setAdres(a));
    return () => {
      canli = false;
    };
  }, [gorsel.storageYolu, etkin]);
  const oran = kendiOrani && gorsel.genislik && gorsel.yukseklik ? gorsel.genislik / gorsel.yukseklik : 4 / 5;
  return (
    <View style={[s.cerceve, { aspectRatio: oran }]}>
      {adres ? (
        <Image
          source={{ uri: adres }}
          resizeMode="contain"
          style={s.gorsel}
          accessible={Boolean(gorsel.alt)}
          accessibilityLabel={gorsel.alt ?? undefined}
          accessibilityIgnoresInvertColors
        />
      ) : adres === null ? (
        <Text style={s.gorselHata}>Görsel açılamadı</Text>
      ) : null}
    </View>
  );
});

/* ------------------------------------------------------- etkileşim kancası */

const BEGENI_YOK: BegeniDurumu = { begendimMi: false, adet: 0 };

/**
 * Beğeni ve kayıt durumu TOPLU okunur (web: her kart kendi isteğini
 * atsaydı 20 paylaşım 40 istek açardı). Geçiş web'in etkilesimGecisi'yle:
 * kilit → iyimser yazım → istek → hata ise önceki doğru duruma dönüş ve
 * web'in cümlesi. Kilit paylaşım başına bir ref'te: iki hızlı dokunuş iki
 * istek üretmesin.
 *
 * BEĞENİ TOPLAMI (Y6): sunucuda toplu yol yok, `paylasim_begeni_sayisi`
 * kimlik başına bir RPC (begeniSayilariGetir'in notu). İlk sayfada 20 RPC
 * kart görünmeden atılıyordu. `sayilarGorunurlukle` açıkken durumuOku
 * yalnız kendi beğenilerimi ve kayıtları okur; toplamları ekran
 * `sayilariIste` ile görünür kartlar için ister. Alınan/istenen kimlikler
 * ref'te: aynı kart ikinci kez istek atmaz. `sifirla` (ilk okuma, aşağı
 * çekme) nesli artırır; eski nesilden dönen sayı yazılmaz.
 *
 * Eylem işlevleri (begeniDegistir, kayitDegistir, sayilariIste) kimliği
 * argüman alıyor ve sabit: memo'lu akış kartı her beğenide bütün listeyi
 * yeniden çizmesin.
 */
export function useEtkilesim(kullaniciId: string | null, secenek: { sayilarGorunurlukle?: boolean } = {}) {
  const gorunurlukle = secenek.sayilarGorunurlukle ?? false;
  const [begeniler, setBegeniler] = useState<Map<string, BegeniDurumu>>(new Map());
  const [kayitlilar, setKayitlilar] = useState<Set<string>>(new Set());
  const [hatalar, setHatalar] = useState<Map<string, string>>(new Map());
  const kilitler = useRef(new Set<string>());
  const begeniRef = useRef(begeniler);
  begeniRef.current = begeniler;
  const kayitRef = useRef(kayitlilar);
  kayitRef.current = kayitlilar;
  const nesil = useRef(0);
  const sayiIstenen = useRef(new Set<string>());
  const sayiAlinan = useRef(new Set<string>());

  /*
    Sayı, istek atıldıktan sonra yerelde beğenilip/geri alındıysa sunucu
    sayısı o değişikliği içermiyor olabilir: istek anındaki durumla fark
    kadar düzeltilir. Okunamazsa sessiz: sayı basılmaz, uydurulmaz (web).
  */
  const sayilariIste = useCallback(
    (idler: string[]) => {
      if (!kullaniciId) return;
      const yeni = [...new Set(idler)].filter((id) => !sayiIstenen.current.has(id));
      if (!yeni.length) return;
      for (const id of yeni) sayiIstenen.current.add(id);
      const benim = nesil.current;
      const istekAni = new Map(yeni.map((id) => [id, begeniRef.current.get(id)?.begendimMi]));
      begeniSayilariGetir(yeni).then(
        (sayilar) => {
          if (benim !== nesil.current) return;
          for (const id of yeni) {
            if (sayilar.has(id)) sayiAlinan.current.add(id);
            else sayiIstenen.current.delete(id);
          }
          if (!sayilar.size) return;
          setBegeniler((m) => {
            const y = new Map(m);
            for (const [id, sunucu] of sayilar) {
              const d = y.get(id);
              const once = istekAni.get(id);
              const fark = d && once !== undefined && d.begendimMi !== once ? (d.begendimMi ? 1 : -1) : 0;
              y.set(id, { begendimMi: d?.begendimMi ?? false, adet: Math.max(sunucu + fark, 0) });
            }
            return y;
          });
        },
        () => {
          if (benim === nesil.current) for (const id of yeni) sayiIstenen.current.delete(id);
        },
      );
    },
    [kullaniciId],
  );

  const durumuOku = useCallback(
    async (idler: string[], sifirla: boolean) => {
      if (!kullaniciId) return;
      if (sifirla) {
        nesil.current++;
        sayiIstenen.current.clear();
        sayiAlinan.current.clear();
      }
      const benim = nesil.current;
      if (!gorunurlukle) sayilariIste(idler);
      const [b, k] = await Promise.all([
        begendiklerimiGetir(idler, kullaniciId).catch(() => null),
        kaydetmeDurumuGetir(idler, kullaniciId).catch(() => new Set<string>()),
      ]);
      if (benim !== nesil.current) return;
      /* Kendi beğenim okunamadıysa o kartlarda sayı da dolu simge de çizilmez (eskisi gibi). */
      if (!b) {
        for (const id of idler) {
          sayiIstenen.current.add(id);
          sayiAlinan.current.delete(id);
        }
      }
      setBegeniler((m) => {
        const y = sifirla ? new Map<string, BegeniDurumu>() : new Map(m);
        for (const id of idler) {
          if (!b) {
            y.delete(id);
            continue;
          }
          const adet = sayiAlinan.current.has(id) ? (m.get(id)?.adet ?? 0) : 0;
          y.set(id, { begendimMi: b.has(id), adet });
        }
        return y;
      });
      setKayitlilar((m) => (sifirla ? k : new Set([...[...m].filter((x) => !idler.includes(x)), ...k])));
    },
    [kullaniciId, gorunurlukle, sayilariIste],
  );

  const hataYaz = (id: string) => (metin: string | null) =>
    setHatalar((m) => {
      const y = new Map(m);
      if (metin) y.set(id, metin);
      else y.delete(id);
      return y;
    });

  const kilitle = (id: string) => (k: boolean) => {
    if (k) kilitler.current.add(id);
    else kilitler.current.delete(id);
  };

  /* Ref'ten okunan "önceki": son çizimin durumu, eskiden kapanıştan okunanla aynı. */
  const begeniDegistir = useCallback(
    (postId: string) => {
      if (!kullaniciId) return;
      const onceki = begeniRef.current.get(postId) ?? BEGENI_YOK;
      void etkilesimGecisi({
        kilitliMi: kilitler.current.has(postId),
        onceki,
        sonraki: begeniyiTersle(onceki),
        yaz: (d: BegeniDurumu) => setBegeniler((m) => new Map(m).set(postId, d)),
        kilitle: kilitle(postId),
        hataYaz: hataYaz(postId),
        istek: () => (onceki.begendimMi ? begeniyiKaldir(postId, kullaniciId) : begen(postId, kullaniciId)),
        hataMetni: onceki.begendimMi ? 'Beğenin kaldırılamadı; beğenin duruyor.' : 'Beğenin kaydedilemedi; paylaşımı beğenmedin.',
      });
    },
    [kullaniciId],
  );

  const kayitDegistir = useCallback(
    (postId: string) => {
      if (!kullaniciId) return;
      const onceki = kayitRef.current.has(postId);
      void etkilesimGecisi({
        kilitliMi: kilitler.current.has(postId),
        onceki,
        sonraki: !onceki,
        yaz: (d: boolean) =>
          setKayitlilar((m) => {
            const y = new Set(m);
            if (d) y.add(postId);
            else y.delete(postId);
            return y;
          }),
        kilitle: kilitle(postId),
        hataYaz: hataYaz(postId),
        istek: () => (onceki ? kaydiKaldir(postId, kullaniciId) : kaydet(postId, kullaniciId)),
        hataMetni: onceki ? 'Kaydın kaldırılamadı; paylaşım kayıtlarında duruyor.' : 'Paylaşım kaydedilemedi; kayıtlarında bir değişiklik olmadı.',
      });
    },
    [kullaniciId],
  );

  return { begeniler, kayitlilar, hatalar, durumuOku, sayilariIste, begeniDegistir, kayitDegistir };
}

/* ------------------------------------------------------------------ kart */

export function PaylasimKarti({
  paylasim,
  begeni,
  kayitli,
  hata,
  benimMi,
  ayrinti = false,
  onBegen,
  onKaydet,
  onMenu,
  onAc,
  gorselEtkin = true,
}: {
  paylasim: AkisPaylasimi;
  begeni: BegeniDurumu | undefined;
  kayitli: boolean;
  hata: string | undefined;
  /** Kendi paylaşımında ⋯ (şikâyet/engel) DOM'a hiç girmez. */
  benimMi: boolean;
  ayrinti?: boolean;
  onBegen: () => void;
  onKaydet: () => void;
  onMenu: () => void;
  /** Akışta görsele ve açıklamaya dokununca ayrıntı; ayrıntıda verilmez. */
  onAc?: () => void;
  /** Akışta ekran dışındaki kart görsel indirmez (PaylasimFotografi.etkin). */
  gorselEtkin?: boolean;
}) {
  const ad = yazarAdi(paylasim.yazar);
  const altSatir = [paylasim.yazar.bolumAdi, paylasim.yazar.sektorAdi].filter(Boolean).join(' · ');
  const begendim = begeni?.begendimMi ?? false;
  const adet = begeni?.adet ?? 0;
  const kapak = paylasim.gorseller[0] ?? null;
  const zaman = paylasimZamani(paylasim.olusturmaAni);
  const hedef = yazarHedefi(benimMi, paylasim.yazar.kullaniciAdi);
  const yazaraGit = hedef
    ? () => (hedef.tur === 'kendi' ? router.navigate('/profil') : router.push({ pathname: '/kisi/[kullaniciAdi]', params: { kullaniciAdi: hedef.kullaniciAdi } }))
    : undefined;

  const govde = (
    <>
      {ayrinti ? (
        <View style={s.dikey}>
          {paylasim.gorseller.map((g) => (
            <PaylasimFotografi key={g.sira} gorsel={g} kendiOrani etkin={gorselEtkin} />
          ))}
        </View>
      ) : kapak ? (
        <View>
          <PaylasimFotografi gorsel={kapak} etkin={gorselEtkin} />
          {paylasim.gorselSayisi > 1 ? (
            <View style={s.adetRozeti} accessibilityElementsHidden importantForAccessibility="no">
              <Text style={s.adetRozetiMetni}>1/{paylasim.gorselSayisi}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </>
  );

  return (
    <View style={s.kart}>
      <View style={s.ust}>
        <Pressable
          disabled={!yazaraGit}
          accessibilityRole={yazaraGit ? 'link' : undefined}
          accessibilityLabel={yazaraGit ? `${ad}${paylasim.yazar.resmiMi ? ', doğrulanmış hesap' : ''}${hedef?.tur === 'kendi' ? ', profilin' : ', profilini aç'}` : undefined}
          onPress={yazaraGit}
          style={({ pressed }) => [s.yazar, pressed && yazaraGit ? s.basili : null]}
        >
          <KarsiGorseli ad={ad} logo={paylasim.yazar.logoAdresi} boyut={40} />
          <View style={s.kimlik}>
            <View style={s.adSatiri}>
              <Text style={s.ad} numberOfLines={1}>
                {ad}
              </Text>
              {paylasim.yazar.resmiMi ? (
                <Ionicons name="checkmark-circle" size={16} color={renk.vurgu} accessibilityLabel="Doğrulanmış hesap" />
              ) : null}
            </View>
            {paylasim.resmiMi ? (
              <View style={s.resmiEtiket}>
                <Text style={s.resmiEtiketMetni}>StajımVar'dan · Resmî içerik</Text>
              </View>
            ) : altSatir ? (
              <Text style={yazi.kucuk} numberOfLines={1}>
                {altSatir}
              </Text>
            ) : null}
          </View>
        </Pressable>
        {!benimMi ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Paylaşım seçenekleri" onPress={onMenu} hitSlop={4} style={({ pressed }) => [s.ikonDugme, pressed && s.basili]}>
            <Ionicons name="ellipsis-horizontal" size={22} color={renk.ikincil} />
          </Pressable>
        ) : null}
      </View>

      {onAc ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`${ad} paylaşımını aç${paylasim.gorselSayisi > 1 ? `, ${paylasim.gorselSayisi} fotoğraf` : ''}`} onPress={onAc}>
          {govde}
        </Pressable>
      ) : (
        govde
      )}

      <View style={s.eylemler}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={begendim ? 'Beğeniyi kaldır' : 'Beğen'}
          accessibilityState={{ selected: begendim }}
          onPress={onBegen}
          style={({ pressed }) => [s.ikonDugme, pressed && s.basili]}
        >
          <Ionicons name={begendim ? 'heart' : 'heart-outline'} size={26} color={begendim ? '#E11D48' : renk.metin} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={kayitli ? 'Kaydı kaldır' : 'Kaydet'}
          accessibilityState={{ selected: kayitli }}
          onPress={onKaydet}
          style={({ pressed }) => [s.ikonDugme, s.sagda, pressed && s.basili]}
        >
          <Ionicons name={kayitli ? 'bookmark' : 'bookmark-outline'} size={24} color={renk.metin} />
        </Pressable>
      </View>

      <View style={s.alt}>
        {hata ? (
          <Text style={s.hata} accessibilityLiveRegion="polite">
            {hata}
          </Text>
        ) : null}
        {/* Sıfır beğeni yazılmıyor: "0" ile "sana verilmiyor" ayrılamaz (web). */}
        {adet > 0 ? <Text style={s.sayi}>{adet} beğeni</Text> : null}
        {paylasim.aciklama ? (
          <Text style={yazi.govde} numberOfLines={ayrinti ? undefined : 3} onPress={onAc}>
            <Text style={s.aciklamaAdi}>{paylasim.yazar.kullaniciAdi ? `@${paylasim.yazar.kullaniciAdi}` : ad} </Text>
            {paylasim.aciklama}
          </Text>
        ) : null}
        {zaman ? <Text style={yazi.kucuk}>{zaman}</Text> : null}
      </View>
    </View>
  );
}

/* Gerçek kartla aynı ölçü; sahte metin yok, sabit (Iskelet.tsx'teki gerekçe). */
export function PaylasimIskeleti() {
  return (
    <View style={s.kart} importantForAccessibility="no-hide-descendants">
      <View style={s.ust}>
        <View style={[s.iskelet, { width: 40, height: 40, borderRadius: 20 }]} />
        <View style={[s.kimlik, { gap: bosluk.s }]}>
          <View style={[s.iskelet, { width: '45%', height: 14 }]} />
          <View style={[s.iskelet, { width: '30%' }]} />
        </View>
      </View>
      <View style={[s.cerceve, { aspectRatio: 4 / 5 }]} />
    </View>
  );
}

const s = StyleSheet.create({
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, overflow: 'hidden' },
  ust: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m, paddingLeft: bosluk.m, paddingRight: bosluk.xs, paddingVertical: bosluk.s },
  /* Yazar bağlantısı: baş harf + ad; ⋯ dışarıda kalsın diye esnek, 44 dp'den yüksek. */
  yazar: { flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  kimlik: { flex: 1, minWidth: 0, gap: 2 },
  adSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  ad: { ...yazi.kartBasligi, fontSize: 15, flexShrink: 1 },
  resmiEtiket: { alignSelf: 'flex-start', backgroundColor: renk.vurguZemin, borderRadius: kose.tam, paddingHorizontal: 6, paddingVertical: 2 },
  resmiEtiketMetni: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: renk.vurguKoyu },
  ikonDugme: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  sagda: { marginLeft: 'auto' },
  basili: { opacity: 0.6 },
  cerceve: { width: '100%', backgroundColor: renk.zemin, alignItems: 'center', justifyContent: 'center' },
  gorsel: { width: '100%', height: '100%' },
  gorselHata: { ...yazi.ikincil },
  dikey: { gap: 2 },
  adetRozeti: { position: 'absolute', top: bosluk.m, right: bosluk.m, backgroundColor: 'rgba(2,6,23,0.6)', borderRadius: kose.tam, paddingHorizontal: bosluk.s, paddingVertical: 2 },
  adetRozetiMetni: { color: '#FFFFFF', fontSize: 12, lineHeight: 16, fontWeight: '700' },
  eylemler: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: bosluk.xs },
  alt: { paddingHorizontal: bosluk.l, paddingBottom: bosluk.l, gap: bosluk.xs },
  sayi: { ...yazi.ikincil, color: renk.metin, fontWeight: '700' },
  aciklamaAdi: { fontWeight: '700' },
  hata: { color: '#B91C1C', fontSize: 13, lineHeight: 18, fontWeight: '600' },
  iskelet: { height: 12, borderRadius: 6, backgroundColor: renk.iskelet },
});
