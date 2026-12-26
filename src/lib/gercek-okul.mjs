import { TR_UNIVERSITIES } from '../data/turkeyData.ts';
import { OKUL_LISTEDE_YOK_MESAJI } from './auth-sozlesmesi.mjs';
import { katla } from './il-bul.mjs';
import { uygunsuzMetinMi } from './uygunsuz-ad.mjs';

/**
 * OKUL YALNIZ GERÇEK OKUL LİSTESİNDEN (26 Aralık 2026, kullanıcı kararı)
 *
 * Serbest metin alanına uydurma okul adı yazılabiliyordu. Sunucu
 * (20270406010000, okul_kontrol) okul adı DEĞİŞİRKEN listedeki adla birebir
 * eşleşme istiyor; burası aynı kuralın web ve mobil tarafı.
 *
 * `dunya`: src/data/dunya-universiteleri.json. Webde ilk pakete girmiyor
 * (dunyaOkullari.ts); null = yüklenemedi. O durumda listede bulunamayan ad
 * reddedilmiyor, çünkü gerçek bir yurt dışı okulu olabilir: son söz sunucuda.
 *
 * Saf: ağ yok, React yok. tests/gercek-okul.test.mjs bağlıyor.
 */

export const OKUL_MESAJI = OKUL_LISTEDE_YOK_MESAJI;
export const LISE_DUZEYI_MESAJI = 'Lise ekliyorsan eğitim düzeyini "Lise" seç.';
export const LISE_MESAJI = 'Lisenin tam adını yaz (ör. Kabataş Erkek Lisesi).';
/** Listede sonuç çıkmayınca gösterilen açıklamadaki adres (sitenin iletişim adresi). */
export const OKUL_ILETISIM = 'iletisim@stajimvar.com';

/* Sunucudaki okul_kontrol deseninin aynısı; testi göçle karşılaştırıyor. */
export const LISE_DESENI = /(l[iİ]se|kolej|high school|college|gymnas)/i;

/*
  `katla` yalnız Türkçe harfleri açıyor; "universite de montreal" yazan da
  "Université de Montréal"ı bulsun diye kalan aksanlar burada atılıyor.
  ASCII adlar (listenin çoğu) normalize çağrısına hiç girmiyor.
*/
const aramaAnahtari = (ad) => {
  const k = /[^ -~]/.test(ad) ? katla(ad.normalize('NFC')).normalize('NFD').replace(/[\u0300-\u036f]/g, '') : ad.toLowerCase();
  return k.trim().replace(/\s+/g, ' ');
};

/*
  YAYGIN KISALTMALAR: "ODTÜ" yazan gerçek öğrenci reddedilmesin. Değerler
  TR_UNIVERSITIES'teki birebir ad (testi var). Birden çok okula uyan kısaltma
  (AÜ, İÜ, BÜ, MÜ) bilerek yok: yanlış okul yazmak, seçtirmekten kötü.
*/
export const OKUL_KISALTMALARI = {
  ODTÜ: 'Orta Doğu Teknik Üniversitesi',
  METU: 'Orta Doğu Teknik Üniversitesi',
  İTÜ: 'İstanbul Teknik Üniversitesi',
  YTÜ: 'Yıldız Teknik Üniversitesi',
  KTÜ: 'Karadeniz Teknik Üniversitesi',
  GTÜ: 'Gebze Teknik Üniversitesi',
  İYTE: 'İzmir Yüksek Teknoloji Enstitüsü',
  DEÜ: 'Dokuz Eylül Üniversitesi',
  MSGSÜ: 'Mimar Sinan Güzel Sanatlar Üniversitesi',
  ESTÜ: 'Eskişehir Teknik Üniversitesi',
  ESOGÜ: 'Eskişehir Osmangazi Üniversitesi',
  AYBÜ: 'Ankara Yıldırım Beyazıt Üniversitesi',
  AHBV: 'Ankara Hacı Bayram Veli Üniversitesi',
  'TOBB ETÜ': 'TOBB Ekonomi ve Teknoloji Üniversitesi',
  BAU: 'Bahçeşehir Üniversitesi',
  AGÜ: 'Abdullah Gül Üniversitesi',
  İKÇÜ: 'İzmir Katip Çelebi Üniversitesi',
  SUBÜ: 'Sakarya Uygulamalı Bilimler Üniversitesi',
  ÇOMÜ: 'Çanakkale Onsekiz Mart Üniversitesi',
};
const KISALTMA_ADI = new Map(Object.entries(OKUL_KISALTMALARI).map(([k, ad]) => [aramaAnahtari(k), ad]));

/** @typedef {{ adlar: readonly string[], anahtarlar: string[], tam: Set<string>, yazim: Map<string, string> }} OkulDizini */

/** @param {readonly string[]} adlar @returns {OkulDizini} */
function dizinKur(adlar) {
  const anahtarlar = adlar.map(aramaAnahtari);
  const yazim = new Map();
  anahtarlar.forEach((k, i) => {
    if (!yazim.has(k)) yazim.set(k, adlar[i]);
  });
  return { adlar, anahtarlar, tam: new Set(adlar), yazim };
}

/* 10 bin adın anahtarı liste başına BİR kez kuruluyor; tuş başına değil. */
/** @type {WeakMap<readonly string[], OkulDizini>} */
const dizinler = new WeakMap();
/** @param {readonly string[]} liste */
function dizin(liste) {
  let d = dizinler.get(liste);
  if (!d) dizinler.set(liste, (d = dizinKur(liste)));
  return d;
}

/** Önce Türkiye, sonra (yüklendiyse) dünya. @param {readonly string[] | null | undefined} dunya */
const dizinlerim = (dunya) => (dunya ? [dizin(TR_UNIVERSITIES), dizin(dunya)] : [dizin(TR_UNIVERSITIES)]);

/**
 * Listedeki okulun küçük harfli ya da aksansız yazımını ve yaygın kısaltmasını
 * listedeki birebir yazıma çevirir. Listede yoksa yalnız kırpılmış metin döner: kayıtlı eski ad
 * değişmiş sayılıp sunucuda reddedilmesin.
 * @param {string | null | undefined} ad
 * @param {readonly string[] | null | undefined} dunya
 * @returns {string}
 */
export function okulDuzelt(ad, dunya) {
  const t = (ad ?? '').trim();
  if (!t) return '';
  const hepsi = dizinlerim(dunya);
  if (hepsi.some((d) => d.tam.has(t))) return t;
  const k = aramaAnahtari(t);
  for (const d of hepsi) {
    const bulunan = d.yazim.get(k);
    if (bulunan) return bulunan;
  }
  return KISALTMA_ADI.get(k) ?? t;
}

/**
 * @param {string | null | undefined} ad
 * @param {readonly string[] | null | undefined} dunya
 */
export function okulListedeMi(ad, dunya) {
  const t = okulDuzelt(ad, dunya);
  return dizinlerim(dunya).some((d) => d.tam.has(t));
}

/**
 * Kaydedilemeyecek okul için alan altı cümlesi; kabulse null. Boş ad burada
 * sorun değil: zorunluluk ekranların kendi kuralı.
 * @param {string | null | undefined} ad
 * @param {string | null | undefined} oncekiAd kayıtlı ad; değişmediyse kabul
 * @param {readonly string[] | null | undefined} dunya null: yüklenemedi
 * @param {string | null} [duzey] yalnız ek eğitimde; seçilmediyse '' (ana okulda verilmiyor)
 * @returns {string | null}
 */
export function okulSorunu(ad, oncekiAd, dunya, duzey) {
  const t = (ad ?? '').trim();
  if (!t || t === (oncekiAd ?? '').trim() || okulListedeMi(t, dunya)) return null;
  if (duzey === 'lise' && LISE_DESENI.test(t) && !uygunsuzMetinMi(t)) return null;
  if (!dunya) return null;
  if (duzey === 'lise') return LISE_MESAJI;
  /* Kişi liseyi doğru yazmış, düzeyi seçmemiş: "listeden seç" onu çıkmazda bırakır. */
  if (typeof duzey === 'string' && /l[iİ]se|kolej|high school/i.test(t) && !uygunsuzMetinMi(t)) return LISE_DUZEYI_MESAJI;
  return OKUL_MESAJI;
}

/**
 * Okul önerileri: kısaltmanın okulu en üstte, sonra önce Türkiye, sonra dünya; her birinde baştan eşleşen önce.
 * Boş aramada yalnız Türkiye.
 * @param {string} aranan
 * @param {readonly string[] | null | undefined} dunya
 * @param {number} enFazla
 * @returns {string[]}
 */
export function okulOnerileri(aranan, dunya, enFazla) {
  const a = aramaAnahtari(aranan);
  if (!a) return TR_UNIVERSITIES.slice(0, enFazla);
  /** @type {string[]} */
  const sonuc = [];
  const kisaltilan = KISALTMA_ADI.get(a);
  if (kisaltilan) sonuc.push(kisaltilan);
  for (const { adlar, anahtarlar } of dizinlerim(dunya)) {
    /** @type {string[]} */
    const bas = [];
    /** @type {string[]} */
    const ic = [];
    const yer = enFazla - sonuc.length;
    for (let i = 0; i < adlar.length && bas.length < yer; i++) {
      if (adlar[i] === kisaltilan) continue;
      const konum = anahtarlar[i].indexOf(a);
      if (konum === 0) bas.push(adlar[i]);
      else if (konum > 0 && ic.length < yer) ic.push(adlar[i]);
    }
    sonuc.push(...[...bas, ...ic].slice(0, yer));
    if (sonuc.length >= enFazla) break;
  }
  return sonuc;
}
