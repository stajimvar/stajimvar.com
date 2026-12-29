import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { begeniyiTersle, etkilesimGecisi } from '../ortak/ortak';
import { bosluk, golge, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { SITE_ADRESI } from '../veri/ilan-bicimi';
import { begeniHaberiniIsle, etkilesimDinle, etkilesimDuyur } from '../veri/etkilesim-yayini';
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
  PAYLASIM_TURLERI,
  paylasimZamani,
  yazarAdi,
  type AkisPaylasimi,
  type BegeniDurumu,
  type PaylasimGorseli,
} from '../veri/topluluk';
import { yorumSayilariGetir } from '../veri/yorum';
import { AlanaAc } from './AlanaAc';
import { KarsiGorseli } from './KarsiGorseli';
import { Simge } from './Simge';

/*
  PAYLAŞIM KARTI (mobil B6-5) — web AkisKarti'nın karşılığı.

  WEBİN TELEFON KARTI (25 Aralık 2026): kişi (altında alan · zaman) → tür
  hapı ve metin → görsel → beğen, yorum, paylaş, kaydet. Metin görselin
  ÜSTÜNDE; yalnız yazı paylaşımında kart metinden ibaret. Yorum düğmesi
  ayrıntıdaki yorumlara götürüyor: kartın içinde açılan bir liste, kayan
  akışın ortasında ikinci bir klavye alanı demekti.

  Akışta yalnız İLK görsel ve seri paylaşımda "1/N" rozeti: kart içi
  yatay kaydırma bilerek yok (sade tut). Ayrıntıda bütün görseller alt alta.
  Yazarın fotoğrafı yalnız görseli istenebilir kartta iniyor (gorselEtkin).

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
 * YORUM SAYISI bütün sayfa için tek RPC (web); ayrıntıda sorulmaz, orada
 * sayı okunan yorum listesinden geliyor.
 *
 * BAŞKA EKRANDA ATILAN beğeni, kayıt ve yorum `etkilesim-yayini` ile
 * duyuluyor: ayrıntıdan dönünce alttaki kart yeniden okumadan doğru.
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
  const [yorumSayilari, setYorumSayilari] = useState<Map<string, number>>(new Map());
  const kimlik = useRef<object>({}).current;
  useEffect(
    () =>
      etkilesimDinle((h) => {
        if (h.kaynak === kimlik) return;
        const { postId, begendimMi, kayitli, yorumAdedi } = h;
        if (begendimMi !== undefined) setBegeniler((m) => begeniHaberiniIsle(m, postId, begendimMi));
        if (kayitli !== undefined) {
          setKayitlilar((m) => {
            if (m.has(postId) === kayitli) return m;
            const y = new Set(m);
            if (kayitli) y.add(postId);
            else y.delete(postId);
            return y;
          });
        }
        if (yorumAdedi !== undefined) setYorumSayilari((m) => (m.get(postId) === yorumAdedi ? m : new Map(m).set(postId, yorumAdedi)));
      }),
    [kimlik],
  );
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
      const [b, k, yorum] = await Promise.all([
        begendiklerimiGetir(idler, kullaniciId).catch(() => null),
        kaydetmeDurumuGetir(idler, kullaniciId).catch(() => new Set<string>()),
        /* Okunamazsa sayı yazılmaz; düğme yine yorumlara götürür. */
        gorunurlukle ? yorumSayilariGetir(idler).catch(() => null) : null,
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
      if (yorum) setYorumSayilari((m) => (sifirla ? yorum : new Map([...m, ...yorum])));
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
        istek: async () => {
          await (onceki.begendimMi ? begeniyiKaldir(postId, kullaniciId) : begen(postId, kullaniciId));
          etkilesimDuyur({ postId, kaynak: kimlik, begendimMi: !onceki.begendimMi });
        },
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
        istek: async () => {
          await (onceki ? kaydiKaldir(postId, kullaniciId) : kaydet(postId, kullaniciId));
          etkilesimDuyur({ postId, kaynak: kimlik, kayitli: !onceki });
        },
        hataMetni: onceki ? 'Kaydın kaldırılamadı; paylaşım kayıtlarında duruyor.' : 'Paylaşım kaydedilemedi; kayıtlarında bir değişiklik olmadı.',
      });
    },
    [kullaniciId],
  );

  return { begeniler, kayitlilar, hatalar, yorumSayilari, durumuOku, sayilariIste, begeniDegistir, kayitDegistir };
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
  yorumAdedi,
  onYorum,
  gorselEtkin = true,
  yazarBaglantisi = true,
  onAlanaAc,
}: {
  paylasim: AkisPaylasimi;
  begeni: BegeniDurumu | undefined;
  kayitli: boolean;
  hata: string | undefined;
  /** Kendi paylaşımında ⋯ çizilmez; yalnız kendi kulüp gönderinde var ("Kulüpten kaldır"). */
  benimMi: boolean;
  ayrinti?: boolean;
  onBegen: () => void;
  onKaydet: () => void;
  onMenu: () => void;
  /** Akışta görsele ve açıklamaya dokununca ayrıntı; ayrıntıda verilmez. */
  onAc?: () => void;
  /** Bilinmiyorsa verilmez; sıfır yazılmaz (web). */
  yorumAdedi?: number;
  /** Akışta ayrıntının yorumlarını açar, ayrıntıda yorumlara kaydırır. */
  onYorum: () => void;
  /** Akışta ekran dışındaki kart görsel indirmez (PaylasimFotografi.etkin). */
  gorselEtkin?: boolean;
  /** Profil listesinde false: kullanıcı zaten o profilde, bağlantı aynı ekranı açardı. */
  yazarBaglantisi?: boolean;
  /** Yalnız sahibin kendi profil listesinde; yalnız eski 'baglantilarim' paylaşımında çiziliyor. */
  onAlanaAc?: () => Promise<void>;
}) {
  const ad = yazarAdi(paylasim.yazar);
  const begendim = begeni?.begendimMi ?? false;
  const adet = begeni?.adet ?? 0;
  const kapak = paylasim.gorseller[0] ?? null;
  const zaman = paylasimZamani(paylasim.olusturmaAni);
  /* Kulüpte alan zaten kulübün kendisi; altında bölüm yazıyor (web). */
  const kulupte = paylasim.kitle === 'kulup';
  const altSatir = [paylasim.resmiMi ? null : kulupte ? (paylasim.yazar.resmiMi ? null : paylasim.yazar.bolumAdi) : (paylasim.yazar.sektorAdi ?? paylasim.yazar.bolumAdi), zaman].filter(Boolean).join(' · ');
  const tur = PAYLASIM_TURLERI.find((t) => t.deger === paylasim.tur)?.etiket;
  const hedef = yazarHedefi(benimMi, paylasim.yazar.kullaniciAdi);
  const yazaraGit = hedef && yazarBaglantisi
    ? () => (hedef.tur === 'kendi' ? router.navigate('/profil') : router.push({ pathname: '/kisi/[kullaniciAdi]', params: { kullaniciAdi: hedef.kullaniciAdi } }))
    : undefined;
  /* Web'deki gibi yazarın profil bağlantısı paylaşılıyor: paylaşımın kendisi yalnız yetkisi olana açık. Kulüpte düğme yok: kulüpte yazılan dışarı taşınmıyor. */
  const paylas = paylasim.yazar.kullaniciAdi && !kulupte
    ? () => {
        const adres = `${SITE_ADRESI}/profil/${encodeURIComponent(paylasim.yazar.kullaniciAdi as string)}`;
        Share.share({ message: adres }).catch(() => undefined);
      }
    : undefined;

  const govde = (
    <>
      {tur || paylasim.aciklama ? (
        <View style={s.metin}>
          {tur ? <Text style={s.tur}>{tur}</Text> : null}
          {paylasim.aciklama ? (
            <Text style={kapak ? s.fotoAciklamasi : s.aciklama} numberOfLines={ayrinti || !kapak ? undefined : FOTO_METNI_SATIRI}>
              {paylasim.aciklama}
            </Text>
          ) : null}
        </View>
      ) : null}
      {!kapak ? null : ayrinti ? (
        <View style={s.dikey}>
          {paylasim.gorseller.map((g) => (
            <View key={g.sira} style={s.gorselKabi}>
              <PaylasimFotografi gorsel={g} kendiOrani etkin={gorselEtkin} />
            </View>
          ))}
        </View>
      ) : (
        <View style={s.gorselKabi}>
          <PaylasimFotografi gorsel={kapak} etkin={gorselEtkin} />
          {paylasim.gorselSayisi > 1 ? (
            <View style={s.adetRozeti} accessibilityElementsHidden importantForAccessibility="no">
              <Text style={s.adetRozetiMetni}>1/{paylasim.gorselSayisi}</Text>
            </View>
          ) : null}
        </View>
      )}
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
          <KarsiGorseli ad={ad} logo={paylasim.yazar.logoAdresi} yol={paylasim.yazar.avatarYolu} etkin={gorselEtkin} boyut={44} />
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
            ) : null}
            {altSatir ? (
              <Text style={s.altSatir} numberOfLines={1}>
                {altSatir}
              </Text>
            ) : null}
          </View>
        </Pressable>
        {!benimMi || kulupte ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Paylaşım seçenekleri" onPress={onMenu} hitSlop={4} style={({ pressed }) => [s.ikonDugme, pressed && s.basili]}>
            <Ionicons name="ellipsis-horizontal" size={22} color={renk.ikincil} />
          </Pressable>
        ) : null}
      </View>

      {onAc ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`${ad} paylaşımını aç${tur ? `, ${tur}` : ''}${paylasim.aciklama ? `. ${paylasim.aciklama}` : ''}${paylasim.gorselSayisi > 1 ? `, ${paylasim.gorselSayisi} fotoğraf` : ''}`} onPress={onAc}>
          {govde}
        </Pressable>
      ) : (
        govde
      )}

      {benimMi && onAlanaAc && paylasim.kitle === 'baglantilarim' ? <AlanaAc onAc={onAlanaAc} fotografli={paylasim.gorselSayisi > 0} /> : null}

      <View style={s.eylemler}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${begendim ? 'Beğeniyi kaldır' : 'Beğen'}${adet > 0 ? `, ${adet} beğeni` : ''}`}
          accessibilityState={{ selected: begendim }}
          onPress={onBegen}
          style={({ pressed }) => [s.ikonDugme, s.begen, pressed && s.basili]}
        >
          <Ionicons name={begendim ? 'heart' : 'heart-outline'} size={26} color={begendim ? '#EC003F' : renk.ikincil} />
          {/* Sıfır beğeni yazılmıyor: "0" ile "sana verilmiyor" ayrılamaz (web). */}
          {adet > 0 ? <Text style={s.sayi}>{adet}</Text> : null}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Yorumlar${yorumAdedi ? `, ${yorumAdedi} yorum` : ''}`}
          onPress={onYorum}
          style={({ pressed }) => [s.ikonDugme, s.begen, pressed && s.basili]}
        >
          <Simge ad="message-circle" boyut={24} renk={renk.ikincil} />
          {yorumAdedi ? <Text style={s.sayi}>{yorumAdedi}</Text> : null}
        </Pressable>
        {paylas ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Paylaş"
            accessibilityHint="Yazarın profil bağlantısını paylaşır"
            onPress={paylas}
            style={({ pressed }) => [s.ikonDugme, pressed && s.basili]}
          >
            <Simge ad="send" boyut={23} renk={renk.ikincil} />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={kayitli ? 'Kaydı kaldır' : 'Kaydet'}
          accessibilityState={{ selected: kayitli }}
          onPress={onKaydet}
          style={({ pressed }) => [s.ikonDugme, s.sagda, pressed && s.basili]}
        >
          <Simge ad={kayitli ? 'kayitliDolu' : 'bookmark'} boyut={24} renk={kayitli ? renk.vurgu : renk.ikincil} />
        </Pressable>
      </View>

      {hata ? (
        <Text style={s.hata} accessibilityLiveRegion="polite">
          {hata}
        </Text>
      ) : null}
    </View>
  );
}

/* Gerçek kartla aynı ölçü; sahte metin yok, sabit (Iskelet.tsx'teki gerekçe). */
export function PaylasimIskeleti() {
  return (
    <View style={s.kart} importantForAccessibility="no-hide-descendants">
      <View style={s.ust}>
        <View style={[s.iskelet, { width: 44, height: 44, borderRadius: 22 }]} />
        <View style={[s.kimlik, { gap: bosluk.s }]}>
          <View style={[s.iskelet, { width: '45%', height: 14 }]} />
          <View style={[s.iskelet, { width: '30%' }]} />
        </View>
      </View>
      <View style={s.gorselKabi}>
        <View style={[s.cerceve, { aspectRatio: 4 / 5 }]} />
      </View>
    </View>
  );
}

/* Web fotoğraflı gönderide metni kısa önizlemeyle veriyor; tamamı ayrıntıda. Yazı gönderisi (en çok 280) hep tam. */
const FOTO_METNI_SATIRI = 2;

const s = StyleSheet.create({
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, ...golge },
  ust: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs, paddingLeft: 14, paddingRight: bosluk.xs, paddingTop: 12, paddingBottom: 8 },
  /* Yazar bağlantısı: foto + ad; ⋯ dışarıda kalsın diye esnek, 44 dp'den yüksek. */
  yazar: { flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  kimlik: { flex: 1, minWidth: 0, gap: 2 },
  adSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  ad: { fontSize: 14, lineHeight: 18, fontWeight: '700', color: renk.metin, flexShrink: 1 },
  altSatir: { fontSize: 12, lineHeight: 16, color: renk.ikincil },
  resmiEtiket: { alignSelf: 'flex-start', backgroundColor: renk.vurguZemin, borderRadius: kose.tam, paddingHorizontal: 6, paddingVertical: 2 },
  resmiEtiketMetni: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: renk.vurguKoyu },
  ikonDugme: { minWidth: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  begen: { flexDirection: 'row', gap: 6, paddingHorizontal: 9 },
  sagda: { marginLeft: 'auto' },
  basili: { opacity: 0.6 },
  metin: { paddingHorizontal: 14, paddingBottom: bosluk.xs, gap: 6 },
  tur: {
    alignSelf: 'flex-start', overflow: 'hidden', borderRadius: 10, backgroundColor: renk.vurguZemin, paddingHorizontal: 10, paddingVertical: 2,
    fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.vurguKoyu,
  },
  aciklama: { fontSize: 16, lineHeight: 24, color: renk.metin },
  fotoAciklamasi: { fontSize: 14, lineHeight: 22, color: renk.metin },
  gorselKabi: { marginHorizontal: 14, marginTop: bosluk.xs, borderRadius: kose.m, overflow: 'hidden' },
  cerceve: { width: '100%', backgroundColor: renk.zemin, alignItems: 'center', justifyContent: 'center' },
  gorsel: { width: '100%', height: '100%' },
  gorselHata: { ...yazi.ikincil },
  dikey: { gap: bosluk.s },
  adetRozeti: { position: 'absolute', top: bosluk.m, right: bosluk.m, backgroundColor: 'rgba(2,6,23,0.6)', borderRadius: kose.tam, paddingHorizontal: bosluk.s, paddingVertical: 2 },
  adetRozetiMetni: { color: '#FFFFFF', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  eylemler: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: bosluk.xs, paddingBottom: bosluk.xs },
  sayi: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.ikincil },
  hata: { paddingHorizontal: 14, paddingBottom: bosluk.m, color: '#B91C1C', fontSize: 13, lineHeight: 18, fontWeight: '600' },
  iskelet: { height: 12, borderRadius: 6, backgroundColor: renk.iskelet },
});
