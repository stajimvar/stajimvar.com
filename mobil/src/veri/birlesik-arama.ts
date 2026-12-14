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
import { aranabilirAdlar, EN_AZ_HARF, sorguyuSadelestir } from '../ortak/ortak';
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
export function aramaZamanlayici(bildir: (sorgu: string) => void, gecikme = ARAMA_GECIKMESI_MS, enAz = EN_AZ_HARF) {
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const iptal = () => clearTimeout(zamanlayici);
  /* enAz: birleşik arama 2 (rehber kuralı); İlanlar sekmesi tek harfle de arıyor (web İlanlar araması gibi), 1 veriyor. */
  const yeterli = (s: string) => aramaTerimi(s).length >= enAz;
  return {
    yaz(metin: string) {
      iptal();
      const s = String(metin ?? '').trim();
      if (!yeterli(s)) {
        bildir('');
        return;
      }
      zamanlayici = setTimeout(() => bildir(s), gecikme);
    },
    hemen(metin: string) {
      iptal();
      const s = String(metin ?? '').trim();
      bildir(yeterli(s) ? s : '');
    },
    /** Verilen sorguyu `ms` sonra bildirir; araya giren yaz/hemen/iptal onu düşürür (aynı zamanlayıcı). */
    ertele(sorgu: string, ms: number) {
      iptal();
      zamanlayici = setTimeout(() => bildir(sorgu), ms);
    },
    iptal,
  };
}

export type AramaKutusuDurumu = { metin: string; sorgu: string; anahtar: number };

/*
  × SONRASI ERTELENEN BOŞALMA (cihazda ölçüldü, 14 Aralık 2026): × anında
  hem kutu yeniden kuruluyor hem sonuçlar boşalıp yeniden çiziliyordu; JS
  bu çizimle meşgulken yeni kutu geç bağlandı ve ilk harfler kayboldu
  (İlanlar: × → 1 sn → "staj" hiç düşmedi; birleşik arama: × → 1 sn →
  "staj" yerine "aj"). İki ekran da × anında yalnız kutuyu boşaltıyor;
  sorgunun boşalması bu kadar bekliyor ve arada yazılırsa hiç olmuyor.
  Ölçümdeki 1 sn'lik yazmayı kapsayan, kısa bir süre.
*/
export const BOSALTMA_ERTELEMESI_MS = 1500;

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
  · disaridan(): metni kod veriyor (İlanlar'a ?q= ile geliş). Kutu
    kontrolsüz olduğu için metin ancak yeniden kurulumla (anahtar +
    defaultValue) kutuya girer; sorgu beklemeden uygulanır.
  İlanlar sekmesi aynı denetçiyi kendi gecikmesi (250 ms) ve en az 1
  harfle kullanıyor (birleşik arama: 300 ms, 2 harf).
  · bosaltmaErtelemesi (İlanlar, cihaz ölçümü 14 Aralık 2026): × anında
    kutu hemen boşalır ve yeniden kurulur, ama sorgunun boşalması (438
    ilanlık tam listeye dönüş) bu kadar ertelenir. Kullanıcı bu sürede
    yazarsa ertelenen boşalma iptal olur ve tam listeye hiç dönülmez;
    yeni sorgu doğrudan uygulanır. 0 ise (birleşik arama) hemen boşalır.
*/
export function aramaKutusu(
  bildir: (d: AramaKutusuDurumu) => void,
  gecikme = ARAMA_GECIKMESI_MS,
  enAz = EN_AZ_HARF,
  bosaltmaErtelemesi = 0,
) {
  let durum: AramaKutusuDurumu = { metin: '', sorgu: '', anahtar: 0 };
  /*
    × sonrası ertelenen boşalma sürerken true. Birleşik arama en az 2 harf
    istiyor: × → "s" ilk tuşu yetersiz sayılıp sorguyu HEMEN boşaltıyordu,
    yani erteleme ilk tuşta bozuluyor ve ağır çizim tam yazarken oluyordu
    (cihaz: "staj" yerine "aj"). Bekleyen boşalma varken yetersiz metin onu
    öne çekmez; yeterli metin yazılınca boşalma iptal olur ve sorgu
    doğrudan uygulanır.
  */
  let bosaltmaBekliyor = false;
  const yay = (degisen: Partial<AramaKutusuDurumu>) => {
    durum = { ...durum, ...degisen };
    bildir(durum);
  };
  const zamanlayici = aramaZamanlayici(
    (sorgu) => {
      bosaltmaBekliyor = false;
      if (sorgu !== durum.sorgu) yay({ sorgu });
    },
    gecikme,
    enAz,
  );
  const yeterli = (metin: string) => aramaTerimi(String(metin ?? '').trim()).length >= enAz;
  return {
    durum: () => durum,
    yaz(metin: string) {
      yay({ metin });
      if (bosaltmaBekliyor && !yeterli(metin)) return;
      bosaltmaBekliyor = false;
      zamanlayici.yaz(metin);
    },
    gonder(metin: string) {
      yay({ metin });
      bosaltmaBekliyor = false;
      zamanlayici.hemen(metin);
    },
    temizle() {
      zamanlayici.iptal();
      if (bosaltmaErtelemesi > 0) {
        yay({ metin: '', anahtar: durum.anahtar + 1 });
        bosaltmaBekliyor = true;
        zamanlayici.ertele('', bosaltmaErtelemesi);
      } else yay({ metin: '', sorgu: '', anahtar: durum.anahtar + 1 });
    },
    disaridan(metin: string) {
      yay({ metin, anahtar: durum.anahtar + 1 });
      bosaltmaBekliyor = false;
      zamanlayici.hemen(metin);
    },
    iptal: () => {
      bosaltmaBekliyor = false;
      zamanlayici.iptal();
    },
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

/*
  İLAN EŞLEŞMESİ — ÖNCEDEN KATLANMIŞ METİN (cihazda ölçüldü, 14 Aralık 2026)

  İlanlar sekmesinde ikinci sorgu ~20 sn geç uygulandı: 250 ms'lik
  gecikme zamanlayıcısı JS iş parçacığı meşgul olduğu için bekledi.
  Sıcak yol web'in aramaEslesiyorMu'suydu: her sorguda her ilanın
  başlık, şirket, şehir ve becerilerini toLocaleLowerCase('tr-TR') ile
  yeniden katlıyor (439 ilanda sorgu başına 3.947 çağrı, ölçüldü).

  Aynı kural, iki adımda:
  · katliIlan: ilanın aranan alanları BİR KEZ katlanır (webKatla, Intl'siz)
    ve ilan kaydına bağlı WeakMap'te tutulur. Yeni katalog anlık görüntüsü
    yeni kayıt nesneleri getirir; eski girdiler kendiliğinden düşer.
  · ilanEslesiyor: sorgu başına yalnız alt dize kontrolü. Dallar web'in
    aramaEslesiyorMu `if (f.q)` bloğuyla birebir aynı sırada: başlık,
    şirket adı ve takma adları (sirketAdiEslesiyor), şehir, beceriler,
    kelime kelime (her anlamlı kelime yığında ya da bitişik yığında).
  Yalnız `q` verildiğinde web'in öteki süzgeçleri (ülke, şehir, tarih,
  ücret…) varsayılanda ve hiçbir ilanı elemiyor; bu yüzden yalnız `q`
  dalı taşındı. Eşdeğerlik testte aramaSonuclari'ya karşı sınanıyor.
*/

/** Web kayitli-arama.mjs · katla ile aynı sonuç (trim, tr küçük harf, ç ğ ı ö ş ü â î), toLocaleLowerCase'siz. */
export function webKatla(deger: unknown): string {
  const s = typeof deger === 'string' ? deger.trim() : '';
  return s
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i');
}

/*
  Web kayitli-arama.mjs'deki DOLGU_KELIMELERI ve parcala'nın kopyası:
  o dosya bunları dışa aktarmıyor ve web dosyası bu işin kapsamında
  değil. Değişirse eşdeğerlik testi ("aselsan staj", "UI UX") yakalar.
*/
const DOLGU_KELIMELERI = new Set([
  'staj', 'staji', 'stajlar', 'stajlari', 'stajyer', 'stajyeri', 'stajyerlik',
  'intern', 'interns', 'internship', 'internships', 'ilan', 'ilani', 'ilanlari',
]);
const parcala = (katlanmis: string) => katlanmis.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export type KatliIlan = {
  baslik: string;
  adlar: string[];
  sehir: string;
  beceriler: string[];
  yigin: string;
  bitisik: string;
  /** Birleşik aramanın şirket ve şehir bölümleri için (sadelestir kuralı). */
  sirketTerimi: string;
  sehirTerimi: string;
};

const katliBellek = new WeakMap<object, KatliIlan>();

/** İlanın aranan alanları, bir kez katlanmış (ilan kaydı başına önbellekte). */
export function katliIlan(ilan: IlanOzeti): KatliIlan {
  const anahtar = (ilan.aranabilir && typeof ilan.aranabilir === 'object' ? ilan.aranabilir : ilan) as object;
  const onceki = katliBellek.get(anahtar);
  if (onceki) return onceki;
  const a = (ilan.aranabilir ?? {}) as { title?: unknown; companyName?: unknown; city?: unknown; requiredSkills?: unknown };
  const baslik = webKatla(a.title);
  const adlar = aranabilirAdlar(webKatla(a.companyName)) as string[];
  const sehir = webKatla(a.city);
  const beceriler = (Array.isArray(a.requiredSkills) ? a.requiredSkills : []).map(webKatla);
  const yigin = parcala([baslik, ...adlar, sehir, ...beceriler].join(' '));
  const k: KatliIlan = {
    baslik,
    adlar,
    sehir,
    beceriler,
    yigin,
    bitisik: yigin.replace(/ /g, ''),
    sirketTerimi: aramaTerimi(ilan.sirket),
    sehirTerimi: aramaTerimi(sehirAdi(ilan)),
  };
  katliBellek.set(anahtar, k);
  return k;
}

/** Web'in sorgu hazırlığı: filtreleriDogrula (trim, 200 karakter) ve katla. */
export function sorguKatla(sorgu: string): string {
  return webKatla(String(sorgu ?? '').trim().slice(0, 200));
}

/** Web aramaEslesiyorMu'nun `q` dalı, önceden katlanmış ilanda. q: sorguKatla'dan geçmiş. */
export function ilanEslesiyor(k: KatliIlan, q: string): boolean {
  if (!q) return true;
  if (k.baslik.includes(q)) return true;
  const qs = sorguyuSadelestir(q) as string;
  if (qs && k.adlar.some((a) => a.includes(qs) || a.replace(/\s*&\s*/g, '&').includes(qs))) return true;
  if (k.sehir.includes(q)) return true;
  if (k.beceriler.some((b) => b.includes(q))) return true;
  const anlamli = parcala(q)
    .split(' ')
    .filter(Boolean)
    .filter((w) => w.length > 1 && !DOLGU_KELIMELERI.has(w));
  if (anlamli.length === 0) return false;
  return anlamli.every((w) => k.yigin.includes(w) || k.bitisik.includes(w));
}

/**
 * İlan eşleştirici: web'in aramaEslesiyorMu kuralı (aramaSonuclari ile
 * aynı sonuç), önceden katlanmış metinle; sorgu başına yerel ayarlı
 * çağrı yok. Sonuç ayrıca sorgu başına kimlikle tutulur: yeni sayfa
 * gelince yalnız yeni ilanlar bakılır.
 */
export function ilanEslestirici() {
  let sonSorgu: string | null = null;
  let q = '';
  let sonuclar = new Map<string, boolean>();
  return (ilanlar: IlanOzeti[], sorgu: string): IlanOzeti[] => {
    if (sorgu !== sonSorgu) {
      sonSorgu = sorgu;
      sonuclar = new Map();
      q = sorguKatla(sorgu);
    }
    if (!q) return [];
    return ilanlar.filter((i) => {
      let e = sonuclar.get(i.id);
      if (e === undefined) {
        e = ilanEslesiyor(katliIlan(i), q);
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
    const anahtar = katliIlan(i).sirketTerimi;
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
    const anahtar = katliIlan(i).sehirTerimi;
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

/**
 * Tek katalog sayfası: kendi zaman aşımıyla (zincirin tamamına değil) ve
 * düşerse SAYFA_YENIDEN_DENEME kez daha. Birleşik aramanın katalog
 * kaynağı ve İlanlar sekmesinin yükleyicisi aynı yardımcıyı kullanıyor.
 */
export async function denemeliSayfa<T>(getir: () => Promise<T>, sure = SAYFA_SURESI_MS): Promise<T> {
  for (let deneme = 0; ; deneme++) {
    let zamanlayici: ReturnType<typeof setTimeout> | undefined;
    const zaman = new Promise<never>((_, reddet) => {
      zamanlayici = setTimeout(() => reddet(new ZamanAsimi('zaman-asimi')), sure);
    });
    try {
      return await Promise.race([getir(), zaman]);
    } catch (e) {
      if (deneme >= SAYFA_YENIDEN_DENEME) throw e;
    } finally {
      clearTimeout(zamanlayici);
    }
  }
}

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

  const sayfaAl = (): Promise<KatalogSayfasi> => denemeliSayfa(() => getir({ imlec, anlik, sure: sayfaSuresi }), sayfaSuresi);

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
