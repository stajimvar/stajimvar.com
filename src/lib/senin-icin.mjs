import { bolumSkoru, bolumunAlani } from './bolum-eslestirme.mjs';
import { bolumSlugu } from './ilan-bolumu.mjs';
import { sirketBasinaYay, ANASAYFA_SIRKET_BASINA_KART } from './anasayfa-arama.mjs';

/**
 * "SENİN İÇİN SEÇTİKLERİMİZ" (16 Aralık 2026)
 *
 * Ana sayfada yeni eklenenlerin altında, giriş yapmış öğrenciye ayrı bir
 * küçük liste. Yapay zekâ yok, üç basit sinyal, bu sırayla:
 *
 *   1. Bölüm   — öğrencinin profilindeki bölüm → alan → `bolumSkoru`
 *                (liste sıralamasıyla AYNI sözlük ve ağırlıklar).
 *   2. Şehir   — önce "çalışmak istediğim şehirler" (preferences.cities),
 *                yoksa ikamet ili (city). İlanın normalize ili (`il`)
 *                varsa o, yoksa ham `city` metni.
 *   3. Tarih   — son başvurusu yakın olan önce; tarihsizler en sonda,
 *                kendi aralarında katalog sırası (en yeni).
 *
 * DOLDURMA, BOŞ LİSTE YOK (kullanıcı kararı, 16 Aralık 2026): bölüme uyan
 * az ilan varsa sıra şehre uyanlara, sonra en yenilere geçiyor. Liste
 * `enAz`dan kısaysa hiç gösterilmiyor (boş ya da yarım bölüm çizilmiyor).
 *
 * DÜRÜSTLÜK: profilde ne bölüm ne şehir varsa "senin için" diyemeyiz —
 * `null` döner, bölüm çizilmez. Ziyaretçide de aynı.
 */

/*
 * TÜM UYGUN İLANLAR, SAYFADA 6 (16 Aralık 2026, kullanıcı kararı): seçim
 * önerilebilecek bütün ilanları sıralıyor; ilanlar sayfası ilk
 * SENIN_ICIN_ADET tanesini gösteriyor, "Devamını gör" her basışta
 * SENIN_ICIN_ADIMI kadar daha açıyor. Şirket sınırı yok, şirketler
 * turlarla yayılıyor (sirketBasinaYay): hiçbir uygun ilan atılmıyor.
 */
export const SENIN_ICIN_ADET = 6;
export const SENIN_ICIN_ADIMI = 6;
export const SENIN_ICIN_EN_AZ = 3;

export function katla(metin) {
  return String(metin ?? '')
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i')
    .trim();
}

/** Öğrencinin tercih ettiği şehirler (katlanmış). */
export function ogrenciSehirleri(ogrenci) {
  const tercih = Array.isArray(ogrenci?.preferences?.cities) ? ogrenci.preferences.cities : [];
  const liste = tercih.filter(Boolean).length ? tercih : ogrenci?.city ? [ogrenci.city] : [];
  return [...new Set(liste.map(katla).filter(Boolean))];
}

/** Öğrencinin bölümünün ilan alanı; bilinmiyorsa null. */
export function ogrenciAlani(ogrenci) {
  const slug = bolumSlugu(ogrenci?.department);
  return slug ? bolumunAlani(slug) : null;
}

export function sehirUyar(ilan, sehirler) {
  if (!sehirler.length || !ilan) return false;
  const il = katla(ilan.il);
  if (il && sehirler.includes(il)) return true;
  const ham = katla(ilan.city);
  return Boolean(ham) && sehirler.some((s) => new RegExp(`(^|[^a-z])${s}([^a-z]|$)`).test(ham));
}

function sonBasvuruZamani(ilan) {
  const t = Date.parse(ilan?.applicationDeadline ?? '');
  if (!Number.isFinite(t)) return null;
  return t;
}

/**
 * TEK İLANIN UYGUNLUĞU — ana sayfadaki "Senin İçin" ile /staj-ilanlari'daki
 * "Sana Uygun" hapı aynı ölçüyü kullanıyor (22 Aralık 2026); kural bir yerde.
 *
 * Kademe: 0 bölüm+şehir, 1 bölüm, 2 şehir, 3 eşleşme yok. Süresi geçen ilan
 * `null`. Profilde ne bölüm ne şehir varsa ölçü yok: fonksiyon yerine `null`.
 */
export function uygunlukOlcer(ogrenci, bugun = new Date()) {
  if (!ogrenci?.id) return null;
  const alan = ogrenciAlani(ogrenci);
  const sehirler = ogrenciSehirleri(ogrenci);
  if (!alan && !sehirler.length) return null;
  const bugunBasi = new Date(bugun);
  bugunBasi.setHours(0, 0, 0, 0);
  const simdi = bugunBasi.getTime();
  return (ilan) => {
    const bitis = sonBasvuruZamani(ilan);
    if (bitis !== null && bitis < simdi) return null;
    const skor = alan ? bolumSkoru(ilan, alan) : 0;
    const sehir = sehirUyar(ilan, sehirler);
    return { skor, bitis, kademe: skor > 0 ? (sehir ? 0 : 1) : sehir ? 2 : 3 };
  };
}

/**
 * @param {Array} kayitlar katalog sırasındaki kayıtlar (en yeni önce)
 * @param {object|null} ogrenci StudentProfile
 * @param {object} [secenek]
 * @param {Set<string>} [secenek.haric] zaten gösterilen ilan kimlikleri
 * @param {number} [secenek.adet] en fazla kaç kayıt (varsayılan: hepsi)
 * @param {number} [secenek.enAz]
 * @param {Date} [secenek.bugun]
 * @param {(k: any) => any} [secenek.ilanOf]
 * @returns {{ kayitlar: Array, bolumVar: boolean, sehirVar: boolean } | null}
 */
export function seninIcinSec(kayitlar, ogrenci, secenek = {}) {
  const {
    haric = new Set(),
    adet = Infinity,
    enAz = SENIN_ICIN_EN_AZ,
    bugun = new Date(),
    ilanOf = (k) => k,
  } = secenek;
  const olc = uygunlukOlcer(ogrenci, bugun);
  if (!olc) return null;

  const adaylar = (Array.isArray(kayitlar) ? kayitlar : [])
    .map((k, i) => {
      const ilan = ilanOf(k);
      return { k, i, id: String(ilan?.id ?? ''), olcum: olc(ilan) };
    })
    .filter((x) => x.id && !haric.has(x.id) && x.olcum)
    .map(({ olcum, ...x }) => ({ ...x, ...olcum }));

  adaylar.sort((a, b) => {
    const ka = a.kademe;
    const kb = b.kademe;
    if (ka !== kb) return ka - kb;
    if (a.skor !== b.skor) return b.skor - a.skor;
    /* En yeniler kademesinde katalog sırası korunuyor. */
    if (ka !== 3) {
      if (a.bitis !== null && b.bitis !== null && a.bitis !== b.bitis) return a.bitis - b.bitis;
      if ((a.bitis === null) !== (b.bitis === null)) return a.bitis === null ? 1 : -1;
    }
    if (a.i !== b.i) return a.i - b.i;
    return a.id.localeCompare(b.id);
  });

  const secilen = sirketBasinaYay(adaylar, ANASAYFA_SIRKET_BASINA_KART, (x) => ilanOf(x.k)).slice(0, adet);
  if (secilen.length < enAz) return null;
  /* En az bir gerçek eşleşme yoksa "senin için" demek yanlış olur. */
  if (!secilen.some((x) => x.kademe < 3)) return null;
  return { kayitlar: secilen.map((x) => x.k), bolumVar: Boolean(ogrenciAlani(ogrenci)), sehirVar: ogrenciSehirleri(ogrenci).length > 0 };
}
