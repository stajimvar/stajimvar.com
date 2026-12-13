import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { begeniyiTersle, etkilesimGecisi } from '../ortak/ortak';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import {
  begen,
  begeniDurumuGetir,
  begeniyiKaldir,
  gorselIndir,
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
*/

/**
 * Tek görsel: oturumla indirilir (data: adresi), imzalı adres yok.
 * Yüklenirken sabit yer tutucu, alınamazsa "Görsel açılamadı".
 * Çerçeve web gibi 4:5 ve `contain` (kırpma yok); ayrıntıda görselin
 * kendi oranı biliniyorsa o oran.
 */
export function PaylasimFotografi({ gorsel, kendiOrani = false }: { gorsel: PaylasimGorseli; kendiOrani?: boolean }) {
  const [adres, setAdres] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let canli = true;
    setAdres(undefined);
    gorselIndir(gorsel.storageYolu).then((a) => canli && setAdres(a));
    return () => {
      canli = false;
    };
  }, [gorsel.storageYolu]);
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
}

/* ------------------------------------------------------- etkileşim kancası */

const BEGENI_YOK: BegeniDurumu = { begendimMi: false, adet: 0 };

/**
 * Beğeni ve kayıt durumu TOPLU okunur (web: her kart kendi isteğini
 * atsaydı 20 paylaşım 40 istek açardı). Geçiş web'in etkilesimGecisi'yle:
 * kilit → iyimser yazım → istek → hata ise önceki doğru duruma dönüş ve
 * web'in cümlesi. Kilit paylaşım başına bir ref'te: iki hızlı dokunuş iki
 * istek üretmesin.
 */
export function useEtkilesim(kullaniciId: string | null) {
  const [begeniler, setBegeniler] = useState<Map<string, BegeniDurumu>>(new Map());
  const [kayitlilar, setKayitlilar] = useState<Set<string>>(new Set());
  const [hatalar, setHatalar] = useState<Map<string, string>>(new Map());
  const kilitler = useRef(new Set<string>());

  /* Okunamazsa sessiz: sayı ve dolu simge çizilmez, uydurulmaz (web aynı). */
  const durumuOku = useCallback(
    async (idler: string[], sifirla: boolean) => {
      if (!kullaniciId) return;
      const [b, k] = await Promise.all([
        begeniDurumuGetir(idler, kullaniciId).catch(() => new Map<string, BegeniDurumu>()),
        kaydetmeDurumuGetir(idler, kullaniciId).catch(() => new Set<string>()),
      ]);
      setBegeniler((m) => (sifirla ? b : new Map([...m, ...b])));
      setKayitlilar((m) => (sifirla ? k : new Set([...[...m].filter((x) => !idler.includes(x)), ...k])));
    },
    [kullaniciId],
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

  const begeniDegistir = (postId: string) => {
    if (!kullaniciId) return;
    const onceki = begeniler.get(postId) ?? BEGENI_YOK;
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
  };

  const kayitDegistir = (postId: string) => {
    if (!kullaniciId) return;
    const onceki = kayitlilar.has(postId);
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
  };

  return { begeniler, kayitlilar, hatalar, durumuOku, begeniDegistir, kayitDegistir };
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
}) {
  const ad = yazarAdi(paylasim.yazar);
  const altSatir = [paylasim.yazar.bolumAdi, paylasim.yazar.sektorAdi].filter(Boolean).join(' · ');
  const begendim = begeni?.begendimMi ?? false;
  const adet = begeni?.adet ?? 0;
  const kapak = paylasim.gorseller[0] ?? null;
  const zaman = paylasimZamani(paylasim.olusturmaAni);

  const govde = (
    <>
      {ayrinti ? (
        <View style={s.dikey}>
          {paylasim.gorseller.map((g) => (
            <PaylasimFotografi key={g.sira} gorsel={g} kendiOrani />
          ))}
        </View>
      ) : kapak ? (
        <View>
          <PaylasimFotografi gorsel={kapak} />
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
