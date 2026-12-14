/**
 * BİRLEŞİK ARAMA — SALT OKUNUR (mobil ana sayfa v3, 14 Aralık 2026)
 *
 * Kullanıcı kararı: ana sayfadaki arama kutusu "tüm içeriklerde" arıyor.
 * Yeni RPC, tablo ya da paket yok; her bölüm zaten var olan bir okumayı
 * kullanıyor ve süzme istemcide, web'in kurallarıyla:
 *
 *   İlanlar     katalog RPC'si (get_published_listings_catalog_v3), İlanlar
 *               sekmesiyle aynı: kalan sayfalar aynı anlık görüntüyle
 *               SIRAYLA (ilanListesi.tumunuYukle), eşleşme aramaSonuclari
 *               (web'in aramaEslesiyorMu: şirket takma adları, kelime
 *               kelime eşleşme).
 *   Şirketler   aynı katalog yükü: yayında ilanı olan şirketler. Ayrı
 *               companies okuması yok — katalogda olmayan şirket "ilanı
 *               yayında" sayılmaz.
 *   Şehirler    aynı katalog yükü: normalize il (yoksa ham şehir).
 *   Burslar     opportunities, açık yayın (firsat.ts aramaIcinFirsatlar).
 *   Etkinlikler discover_events, yayında ve bitmemiş (yayindakiEtkinlikler).
 *   Rehber      rehber-veri.json (rehberleriOku, bellekte) + rehberAra.
 *
 * Sunucudaki ilike Türkçe katlama yapmıyor; bu yüzden katalog dışındaki
 * kaynaklarda da eşleşme web rehber aramasının sadelestir kuralıyla
 * istemcide. Kaynaklar ilk geçerli sorguda BİR KEZ okunur; harf yazdıkça
 * yeni istek açılmaz, yalnız süzme değişir.
 *
 * CİHAZ ÖLÇÜMÜ (14 Aralık 2026, Android emülatör, canlı veri): "yazilim"
 * sorgusunda ~15 sn "Aranıyor…", ~35 sn'de yalnız "bir kısmı
 * tamamlanamadı". Aynı katalog Node'dan 19 sayfada 4,2–5,4 sn'de
 * okunuyor (sayfa başına 140–610 ms, 439 ilan): ağ ya da sunucu yavaş
 * değil. Ölçülen istemci maliyeti: web'in aramaEslesiyorMu'su 439 ilanlık
 * tek taramada 3.947 kez toLocaleLowerCase('tr-TR') çağırıyor. Eski ekran
 * bu taramayı HER sayfa gelişinde birikmiş listenin tamamında baştan
 * yapıyordu (19 sayfada ~4.400 ilan değerlendirmesi) ve şirket ile şehir
 * için ayrıca yerel ayarlı katlıyordu. JS iş parçacığı bu sırada dolu
 * kalınca sayfa zamanlayıcısı ağ yanıtından önce işleyip sayfayı "düştü"
 * sayabiliyor. Bu bağlantı Hermes'te ÖLÇÜLMEDİ; çağrı sayısı ölçüldü.
 * Bu yüzden:
 *   · Her ilan bir sorgu için EN ÇOK BİR KEZ değerlendiriliyor
 *     (ilanEslestirici); yeni sayfada yalnız yeni ilanlar.
 *   · Şirket, şehir, fırsat ve etkinlik eşleşmesi yerel ayarsız katlamayla
 *     (hizliKatla; sonucu sadelestir'le aynı, testte karşılaştırılıyor).
 *   · Sayfa başına ayrı zaman aşımı, bir yeniden deneme, sayfalar arasında
 *     olay döngüsüne nefes ve kademeli sonuç (katalogKaynagi).
 */
import { aramaEslesiyorMu, EN_AZ_HARF, filtreleriDogrula } from '../ortak/ortak';
import type { Etkinlik } from './etkinlik';
import type { FirsatAramaSatiri } from './firsat';
import {
  BILINMEYEN_SIRKET,
  hataTuru,
  ZAMAN_ASIMI_MS,
  ZamanAsimi,
  type IlanOzeti,
  type Imlec,
  type KatalogHataTuru,
  type KatalogSayfasi,
} from './katalog';

export const ARAMA_YER_TUTUCU = 'Staj, burs, etkinlik, şirket veya şehir ara…';
/* Yazma durunca bu kadar beklenir; İlanlar sekmesinin 250 ms'sinden biraz uzun: burada altı bölüm birden yeniden süzülüyor. */
export const ARAMA_GECIKMESI_MS = 300;
/** Bölüm başına ilk gösterilen sonuç; fazlası "Tümünü gör" ile. */
export const BOLUM_SINIRI = 4;
export { EN_AZ_HARF };

/*
  Yerel ayarsız Türkçe katlama: web rehber-arama.mjs · sadelestir ile AYNI
  sonuç (İ ve I önce elle, sonra düz toLowerCase), ama toLocaleLowerCase
  çağırmıyor (yukarıdaki ölçüm). Eşdeğerlik birlesik-arama.test.ts'te
  gerçek sadelestir'e karşı sınanıyor.
*/
export function hizliKatla(metin: string): string {
  return String(metin ?? '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a');
}

/** Türkçe büyük/küçük harf ve aksan duyarsız terim (sadelestir kuralı, hizliKatla ile). */
export function aramaTerimi(metin: string): string {
  return hizliKatla(String(metin ?? '').trim());
}

export function aramaYeterli(metin: string): boolean {
  return aramaTerimi(metin).length >= EN_AZ_HARF;
}

/**
 * Gecikmeli sorgu: yazma durduktan `gecikme` ms sonra bildirir. Kısa
 * girişte (en az harf altı) bekletmeden boş sorgu bildirir: sonuçlar
 * hemen kalkar, eskimiş sonuç ekranda kalmaz. `hemen` klavyedeki "Ara"
 * tuşu için: bekleyen zamanlayıcıyı iptal edip anında bildirir.
 */
export function aramaZamanlayici(bildir: (sorgu: string) => void, gecikme = ARAMA_GECIKMESI_MS) {
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const iptal = () => clearTimeout(zamanlayici);
  return {
    yaz(metin: string) {
      iptal();
      const s = String(metin ?? '').trim();
      if (!aramaYeterli(s)) {
        bildir('');
        return;
      }
      zamanlayici = setTimeout(() => bildir(s), gecikme);
    },
    hemen(metin: string) {
      iptal();
      const s = String(metin ?? '').trim();
      bildir(aramaYeterli(s) ? s : '');
    },
    iptal,
  };
}

export type AramaKutusuDurumu = { metin: string; sorgu: string; anahtar: number };

/*
  ARAMA KUTUSU (cihazda ölçüldü, 14 Aralık 2026): × sonrası "cern" yazıldı,
  kutu "cern" gösterdi ama arama tetiklenmedi. Kutu hem kontrollü
  (value) hem yerelden (clear()) sürülüyordu; Android'de yerel metin ile
  JS durumu ayrışınca ekranın gösterdiği ile aranan farklılaşabiliyor.
  Tek kaynak bu denetçi:
  · Kutu KONTROLSÜZ: JS metni kutuya geri yazmıyor; yerel kutunun her
    değişikliği yaz() ile gelir, sorgu yalnız son gelen metinden türer.
  · temizle(): bekleyen aramayı iptal eder, metni ve sorguyu hemen
    boşaltır ve `anahtar`ı artırır. Ekran girdiyi bu anahtarla yeniden
    kurar: klavyenin "oluşturuluyor" belleği ve eski olay sayacı yeni
    kutuya taşınmaz (clear() çağrısı yok).
  · gonder(): klavyedeki "Ara"; yerelin bildirdiği metinle beklemeden arar.
*/
export function aramaKutusu(bildir: (d: AramaKutusuDurumu) => void, gecikme = ARAMA_GECIKMESI_MS) {
  let durum: AramaKutusuDurumu = { metin: '', sorgu: '', anahtar: 0 };
  const yay = (degisen: Partial<AramaKutusuDurumu>) => {
    durum = { ...durum, ...degisen };
    bildir(durum);
  };
  const zamanlayici = aramaZamanlayici((sorgu) => {
    if (sorgu !== durum.sorgu) yay({ sorgu });
  }, gecikme);
  return {
    durum: () => durum,
    yaz(metin: string) {
      yay({ metin });
      zamanlayici.yaz(metin);
    },
    gonder(metin: string) {
      yay({ metin });
      zamanlayici.hemen(metin);
    },
    temizle() {
      zamanlayici.iptal();
      yay({ metin: '', sorgu: '', anahtar: durum.anahtar + 1 });
    },
    iptal: zamanlayici.iptal,
  };
}

/*
  Aynı ada sahip kayıtları sayıya göre sırala: en çok ilanı olan şirket ya
  da şehir önce, eşitlikte katlanmış adın sırası (localeCompare'in Hermes'teki
  dil verisine güvenilmiyor; ilan-bicimi.ts'in Intl kararı). Sayı ekranda
  yazılmıyor (katalog yüklenirken eksik olurdu); yalnız sıra için.
*/
function sayarakSirala<T extends { ad: string }>(harita: Map<string, T & { adet: number }>): Array<T & { adet: number }> {
  /* Harita anahtarı zaten katlanmış ad: karşılaştırmada yeniden katlanmıyor. */
  return [...harita.entries()].sort(([ka, a], [kb, b]) => b.adet - a.adet || (ka < kb ? -1 : ka > kb ? 1 : 0)).map(([, d]) => d);
}

export type SirketSonucu = { ad: string; logo: string | null };

/**
 * İlan eşleştirici: web'in aramaEslesiyorMu kuralı (İlanlar sekmesindeki
 * aramaSonuclari ile aynı sonuç), ama her ilan bir sorgu için en çok bir
 * kez değerlendiriliyor. Sorgu değişince önbellek boşalır; yeni sayfa
 * gelince yalnız yeni kimlikler değerlendirilir.
 */
export function ilanEslestirici() {
  let sonSorgu: string | null = null;
  let filtre: ReturnType<typeof filtreleriDogrula> | null = null;
  let sonuclar = new Map<string, boolean>();
  return (ilanlar: IlanOzeti[], sorgu: string): IlanOzeti[] => {
    if (sorgu !== sonSorgu) {
      sonSorgu = sorgu;
      sonuclar = new Map();
      filtre = filtreleriDogrula({ q: sorgu });
    }
    const f = filtre;
    if (!f?.q) return [];
    return ilanlar.filter((i) => {
      let e = sonuclar.get(i.id);
      if (e === undefined) {
        e = Boolean(aramaEslesiyorMu(i.aranabilir, f));
        sonuclar.set(i.id, e);
      }
      return e;
    });
  };
}

/** Katalogdaki (yayında ilanı olan) şirketlerden adı eşleşenler; "Bilinmeyen Şirket" yedeği şirket sayılmaz. */
export function sirketEslesmeleri(ilanlar: IlanOzeti[], sorgu: string): SirketSonucu[] {
  const terim = aramaTerimi(sorgu);
  if (terim.length < EN_AZ_HARF) return [];
  const harita = new Map<string, SirketSonucu & { adet: number }>();
  for (const i of ilanlar) {
    const ad = i.sirket.trim();
    if (!ad || ad === BILINMEYEN_SIRKET) continue;
    const anahtar = aramaTerimi(ad);
    if (!anahtar.includes(terim)) continue;
    const onceki = harita.get(anahtar);
    if (onceki) {
      onceki.adet += 1;
      if (!onceki.logo && i.logo) onceki.logo = i.logo;
    } else harita.set(anahtar, { ad, logo: i.logo, adet: 1 });
  }
  return sayarakSirala(harita).map(({ ad, logo }) => ({ ad, logo }));
}

/*
  Şehir adı: katalogun normalize ili (v3 sözleşmesi: "Atasehir Istanbul" ve
  "Turkey - Istanbul" aynı il), yoksa ilanın ham şehri (yurt dışı ilanlarda
  il yok). İkisi de yoksa ilan şehir listesine girmez.
*/
export function sehirAdi(ilan: IlanOzeti): string {
  const il = (ilan.aranabilir as { il?: unknown } | null)?.il;
  return (typeof il === 'string' && il.trim()) || ilan.sehir.trim();
}

/** Katalogdaki ilanların şehirlerinden adı eşleşenler. */
export function sehirEslesmeleri(ilanlar: IlanOzeti[], sorgu: string): string[] {
  const terim = aramaTerimi(sorgu);
  if (terim.length < EN_AZ_HARF) return [];
  const harita = new Map<string, { ad: string; adet: number }>();
  for (const i of ilanlar) {
    const ad = sehirAdi(i);
    if (!ad) continue;
    const anahtar = aramaTerimi(ad);
    if (!anahtar.includes(terim)) continue;
    const onceki = harita.get(anahtar);
    if (onceki) onceki.adet += 1;
    else harita.set(anahtar, { ad, adet: 1 });
  }
  return sayarakSirala(harita).map((s) => s.ad);
}

/** Fırsat başlığı ya da kurum adı eşleşenler (sunucunun sırasıyla). */
export function firsatEslesmeleri(firsatlar: FirsatAramaSatiri[], sorgu: string): FirsatAramaSatiri[] {
  const terim = aramaTerimi(sorgu);
  if (terim.length < EN_AZ_HARF) return [];
  return firsatlar.filter((f) => aramaTerimi(`${f.title} ${f.organizationName}`).includes(terim));
}

/** Etkinlik başlığı eşleşenler (başlangıca göre, sunucunun sırasıyla). */
export function etkinlikEslesmeleri(etkinlikler: Etkinlik[], sorgu: string): Etkinlik[] {
  const terim = aramaTerimi(sorgu);
  if (terim.length < EN_AZ_HARF) return [];
  return etkinlikler.filter((e) => aramaTerimi(e.baslik).includes(terim));
}

/* ─────────────────────── Kaynak yükleme ─────────────────────── */

export type KaynakDurumu<T> =
  | { durum: 'bekliyor' }
  | { durum: 'yukleniyor' }
  | { durum: 'hata'; hata: unknown }
  | { durum: 'veri'; veri: T };

/**
 * Bir kaynağı ekran ömrü boyunca EN ÇOK BİR KEZ başarıyla okur. Sürerken
 * ikinci çağrı aynı isteği bekler; hata olursa önbellek tutulmaz ve
 * sonraki çağrı ("Tekrar dene") yeniden dener. Her kaynak kendi
 * yükleyicisinde: biri düşünce öteki etkilenmez.
 */
export function kaynakYukleyici<T>(getir: () => Promise<T>, bildir: (d: KaynakDurumu<T>) => void) {
  let durum: KaynakDurumu<T> = { durum: 'bekliyor' };
  const yaz = (d: KaynakDurumu<T>) => {
    durum = d;
    bildir(d);
  };
  return {
    durum: () => durum,
    yukle(): void {
      if (durum.durum === 'yukleniyor' || durum.durum === 'veri') return;
      yaz({ durum: 'yukleniyor' });
      let is: Promise<T>;
      try {
        is = getir();
      } catch (e) {
        yaz({ durum: 'hata', hata: e });
        return;
      }
      is.then(
        (veri) => yaz({ durum: 'veri', veri }),
        (hata) => yaz({ durum: 'hata', hata }),
      );
    },
  };
}

/**
 * "Sonuç bulunamadı" cümlesi yalnız HER kaynak tam okunduğunda ve hiçbir
 * bölümde eşleşme yokken: yüklenen ya da düşen bir kaynak varken "sonuç
 * yok" demek, aranmamış bir yeri aranmış gibi göstermek olurdu.
 */
export function sonucYokMu(kaynaklarTamam: boolean, sayilar: number[]): boolean {
  return kaynaklarTamam && sayilar.every((n) => n === 0);
}

/* ─────────────────────── Katalog kaynağı ─────────────────────── */

/** Bir katalog sayfasının kendi zaman aşımı (zincirin tamamına değil, her sayfaya ayrı). */
export const SAYFA_SURESI_MS = ZAMAN_ASIMI_MS;
/** Düşen sayfa bu kadar kez daha denenir; sonra durur ve "Tekrar dene" kaldığı imleçten sürer. */
export const SAYFA_YENIDEN_DENEME = 1;
/** Tam okunmuş katalog bu süre bellekte kalır; ekran yeniden açılınca ikinci kez çekilmez. */
export const KATALOG_OMRU_MS = 5 * 60 * 1000;

export type KatalogIlerlemesi =
  | { durum: 'bekliyor'; ilanlar: IlanOzeti[] }
  | { durum: 'yukleniyor'; ilanlar: IlanOzeti[] }
  | { durum: 'tamam'; ilanlar: IlanOzeti[] }
  /* Bir sayfa iki denemede de düştü: eldeki ilanlar geçerli, kalanı yüklenmedi. */
  | { durum: 'yarim'; ilanlar: IlanOzeti[]; tur: KatalogHataTuru };

export type KatalogSayfaGetir = (s: { imlec: Imlec | null; anlik: string | null; sure: number }) => Promise<KatalogSayfasi>;

/*
  İlanlar sekmesinin listesi bileşen durumunda (ilanListesi, useMemo) ve
  paylaşılamıyor; katalog.ts'in satır belleği sıra ve tamlık bilgisi
  taşımıyor. Bu yüzden arama kendi oturum belleğini tutuyor: okuma
  sürerken ikinci açılış aynı okumaya abone olur, tam okunan katalog
  KATALOG_OMRU_MS boyunca yeniden çekilmez.
  Her sayfa geldiğinde abonelere eldeki ilanlar bildirilir (kademeli
  sonuç). Sayfa kendi süresiyle (SAYFA_SURESI_MS) sınırlı ve bir kez
  yeniden deneniyor; yine düşerse durum 'yarim' olur, eldeki ilanlar
  kalır, yukle() aynı imleç ve anlık görüntüyle kaldığı yerden sürer.
*/
export function katalogKaynagi(
  getir: KatalogSayfaGetir,
  ayar: { sayfaSuresi?: number; omur?: number; simdi?: () => number; nefes?: () => Promise<void> } = {},
) {
  const sayfaSuresi = ayar.sayfaSuresi ?? SAYFA_SURESI_MS;
  const omur = ayar.omur ?? KATALOG_OMRU_MS;
  const simdi = ayar.simdi ?? (() => Date.now());
  const nefes = ayar.nefes ?? (() => new Promise<void>((coz) => setTimeout(coz, 0)));
  let ilanlar: IlanOzeti[] = [];
  let imlec: Imlec | null = null;
  let anlik: string | null = null;
  let dahaVar = true;
  let basladi = false;
  let hata: KatalogHataTuru | null = null;
  let tamamAni = 0;
  let suren: Promise<void> | null = null;
  const dinleyiciler = new Set<(d: KatalogIlerlemesi) => void>();

  const durum = (): KatalogIlerlemesi =>
    !basladi
      ? { durum: 'bekliyor', ilanlar }
      : !dahaVar
        ? { durum: 'tamam', ilanlar }
        : hata
          ? { durum: 'yarim', ilanlar, tur: hata }
          : { durum: 'yukleniyor', ilanlar };
  const yay = () => {
    const d = durum();
    for (const dinle of dinleyiciler) dinle(d);
  };

  const sureli = <T,>(is: Promise<T>): Promise<T> => {
    let zamanlayici: ReturnType<typeof setTimeout> | undefined;
    const zaman = new Promise<never>((_, reddet) => {
      zamanlayici = setTimeout(() => reddet(new ZamanAsimi('zaman-asimi')), sayfaSuresi);
    });
    return Promise.race([is, zaman]).finally(() => clearTimeout(zamanlayici));
  };

  const sayfaAl = async (): Promise<KatalogSayfasi> => {
    for (let deneme = 0; ; deneme++) {
      try {
        return await sureli(getir({ imlec, anlik, sure: sayfaSuresi }));
      } catch (e) {
        if (deneme >= SAYFA_YENIDEN_DENEME) throw e;
      }
    }
  };

  const calis = async () => {
    hata = null;
    yay();
    while (dahaVar) {
      let sayfa: KatalogSayfasi;
      try {
        sayfa = await sayfaAl();
      } catch (e) {
        hata = hataTuru(e);
        yay();
        return;
      }
      const gorulen = new Set(ilanlar.map((i) => i.id));
      ilanlar = [...ilanlar, ...sayfa.ilanlar.filter((i) => !gorulen.has(i.id))];
      /* İlk sayfanın anlık görüntüsü bütün zincirde aynı kalır (aynı küme). */
      anlik = anlik ?? sayfa.anlik;
      imlec = sayfa.imlec;
      dahaVar = sayfa.dahaVar && sayfa.imlec !== null;
      if (!dahaVar) tamamAni = simdi();
      yay();
      /* Olay döngüsüne nefes: ekran bu sayfanın sonuçlarını çizsin, dokunuşlar beklemesin. */
      if (dahaVar) await nefes();
    }
  };

  return {
    durum,
    abone(dinle: (d: KatalogIlerlemesi) => void): () => void {
      dinleyiciler.add(dinle);
      dinle(durum());
      return () => {
        dinleyiciler.delete(dinle);
      };
    },
    /** Başlatır ya da kaldığı yerden sürdürür; sürerken aynı işi döndürür. Eskimiş tam katalog baştan okunur. */
    yukle(): Promise<void> {
      if (suren) return suren;
      if (basladi && !dahaVar && simdi() - tamamAni > omur) {
        ilanlar = [];
        imlec = null;
        anlik = null;
        dahaVar = true;
      }
      basladi = true;
      if (!dahaVar) return Promise.resolve();
      const is = calis().finally(() => {
        if (suren === is) suren = null;
      });
      suren = is;
      return is;
    },
  };
}
