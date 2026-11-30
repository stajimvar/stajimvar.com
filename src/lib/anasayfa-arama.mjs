import { DONEM_YOK, acikDonem, bugunIstanbul, donemEtiketi } from './staj-turu.mjs';
import { TR_ILLERI } from './il-bul.mjs';

/**
 * ANA SAYFA İLK EKRANI — ARAMA FORMU, SAYAÇ SATIRI, ŞİRKET ÇEŞİTLİLİĞİ
 * (30 Kasım 2026)
 *
 * Ön render (scripts/onrender.mjs) ve React (AnaSayfaArama.tsx) aynı
 * alanları, aynı adları ve aynı sırayı buradan alıyor. Form düz bir
 * `<form method="get" action="/staj-ilanlari">`: JavaScript inmeden de
 * çalışıyor; liste parametreleri adres sözleşmesinden okuyor
 * (lib/kayitli-arama.mjs `adresTenFiltreler`: bolum, city, zorunlu,
 * gonullu) ve dönemi `donem` parametresinden.
 *
 * SIRA HİLESİ YOK: kartların sırası katalogun sırası (en yeni). Burada
 * yalnız aynı şirketin üçüncü ve sonraki kartı ana sayfadan çıkıyor;
 * hiçbir ilan öne alınmıyor, hiçbir şirket ayrıcalık görmüyor. Çıkan
 * ilanlar /staj-ilanlari'de ve şirket sayfasında duruyor.
 */

export const ANASAYFA_SIRKET_BASINA_KART = 2;

/** Formun alan adları — ön render ve React aynı adları göndersin. */
export const ARAMA_ALANLARI = Object.freeze({
  bolum: 'bolum',
  sehir: 'city',
  zorunlu: 'zorunlu',
  gonullu: 'gonullu',
  donem: 'donem',
});

/** İlanın şirket anahtarı: önce kimlik, yoksa ad (iki yazımda da). */
export function sirketAnahtari(ilan) {
  const i = ilan && typeof ilan === 'object' ? ilan : {};
  const kimlik = i.company_id ?? i.companyId ?? null;
  if (kimlik) return `k:${kimlik}`;
  const ad = String(i.companies?.name ?? i.companyName ?? '').trim().toLocaleLowerCase('tr');
  return ad ? `a:${ad}` : null;
}

/**
 * Sırayı bozmadan şirket başına en fazla `enFazla` kayıt bırakır.
 * Şirketi bilinmeyen kayıt sınıra girmez (kendi başına sayılır).
 * @template T
 * @param {T[]} kayitlar
 * @param {number} enFazla
 * @param {(k: T) => unknown} [ilanOf] kayıt sarmalıysa içindeki ilan
 * @returns {T[]}
 */
export function sirketBasinaSinirla(kayitlar, enFazla = ANASAYFA_SIRKET_BASINA_KART, ilanOf = (k) => k) {
  const sayac = new Map();
  const sonuc = [];
  for (const k of Array.isArray(kayitlar) ? kayitlar : []) {
    const anahtar = sirketAnahtari(ilanOf(k));
    if (anahtar) {
      const n = sayac.get(anahtar) ?? 0;
      if (n >= enFazla) continue;
      sayac.set(anahtar, n + 1);
    }
    sonuc.push(k);
  }
  return sonuc;
}

/**
 * Dönem seçenekleri: yalnız kaynakta açıkça yazan ve hâlâ AÇIK dönemler
 * (lib/staj-turu `acikDonem`), adediyle. Boşsa form "Dönem kaynakta yok"
 * yazıyor, seçenek uydurmuyor.
 * @returns {{ deger: string, adet: number }[]}
 */
export function donemSecenekleri(ilanlar, bugun = bugunIstanbul()) {
  const sayac = new Map();
  for (const i of Array.isArray(ilanlar) ? ilanlar : []) {
    const d = acikDonem(i, bugun);
    if (d) sayac.set(d, (sayac.get(d) ?? 0) + 1);
  }
  return [...sayac.entries()]
    .map(([deger, adet]) => ({ deger, adet }))
    .sort((a, b) => b.adet - a.adet || a.deger.localeCompare(b.deger, 'tr'));
}

/**
 * Tek sayaçtaki dönemler (`ilan_sayaclari().donemler`, ham term) → seçenek.
 * Aynı etiket birden fazla terimden gelirse adetler toplanıyor.
 */
export function donemSecenekleriSayactan(donemler) {
  const sayac = new Map();
  for (const d of Array.isArray(donemler) ? donemler : []) {
    /* 'All Year' hiçbir ilanda kaynaktan gelmiyor (lib/staj-turu kaynaktakiDonem). */
    if (String(d?.term ?? '').trim() === 'All Year') continue;
    const etiket = donemEtiketi(d?.term);
    if (etiket) sayac.set(etiket, (sayac.get(etiket) ?? 0) + (d.adet || 0));
  }
  return [...sayac.entries()]
    .map(([deger, adet]) => ({ deger, adet }))
    .sort((x, y) => y.adet - x.adet || x.deger.localeCompare(y.deger, 'tr'));
}

/*
  81 İL (30 Kasım 2026): şehir kutusu yalnız ilanı olan illeri gösteriyordu;
  Konya seçilemiyordu. Artık hepsi duruyor: ilanı olanlar sayısıyla önce,
  olmayanlar ayrı grupta alfabetik. İlanı olmayan il seçilince liste "Bu
  ilde kariyer sayfasında açık ilan yok." diyor — ilan uydurulmuyor.
*/
export const IL_YOK_CUMLESI = 'Bu ilde kariyer sayfasında açık ilan yok.';

/**
 * @param {Array<{ il: string, adet: number }>} sayilar ilanı olan iller
 * @returns {{ ilanli: Array<{ il: string, adet: number }>, ilansiz: string[] }}
 */
export function ilSecenekleri(sayilar) {
  const adet = new Map((Array.isArray(sayilar) ? sayilar : []).filter((x) => x?.adet > 0).map((x) => [x.il, x.adet]));
  const ilanli = [...adet.entries()]
    .filter(([il]) => TR_ILLERI.includes(il))
    .map(([il, n]) => ({ il, adet: n }))
    .sort((a, b) => b.adet - a.adet || a.il.localeCompare(b.il, 'tr'));
  const ilansiz = TR_ILLERI.filter((il) => !adet.has(il)).sort((a, b) => a.localeCompare(b, 'tr'));
  return { ilanli, ilansiz };
}

const kacir = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Ön render HTML'i: sayaç satırı + arama formu. Sayaç metni yoksa satır yok.
 * @param {{ sayacMetni: string|null, bolumler: Array<[string, string]>,
 *           iller: Array<{ il: string, adet: number }>, donemler: Array<{ deger: string, adet: number }> }} v
 */
export function aramaFormuHtml({ sayacMetni, bolumler, iller, donemler }) {
  const secenek = (deger, metin) => `<option value="${kacir(deger)}">${kacir(metin)}</option>`;
  const satir = sayacMetni ? `<p class="sv-sayac" data-sayac>${kacir(sayacMetni)}</p>` : '';
  const donemAlani = donemler.length
    ? `<label class="sv-alan"><span>Dönem</span><select name="${ARAMA_ALANLARI.donem}">${secenek('', 'Tüm dönemler')}` +
      donemler.map((d) => secenek(d.deger, `${d.deger} (${d.adet})`)).join('') +
      '</select></label>'
    : `<p class="sv-alan sv-donem-yok"><span>Dönem</span>${DONEM_YOK}</p>`;
  return (
    satir +
    '<form class="sv-arama" method="get" action="/staj-ilanlari" role="search" aria-label="Staj ilanı ara">' +
    `<label class="sv-alan"><span>Bölüm</span><select name="${ARAMA_ALANLARI.bolum}">${secenek('', 'Tüm bölümler')}` +
    bolumler.map(([slug, ad]) => secenek(slug, ad)).join('') +
    '</select></label>' +
    `<label class="sv-alan"><span>Şehir</span><select name="${ARAMA_ALANLARI.sehir}">${secenek('', 'Tüm şehirler')}` +
    (() => {
      const { ilanli, ilansiz } = ilSecenekleri(iller);
      return (
        ilanli.map((x) => secenek(x.il, `${x.il} (${x.adet})`)).join('') +
        (ilansiz.length ? `<optgroup label="İlanı olmayan iller">${ilansiz.map((il) => secenek(il, il)).join('')}</optgroup>` : '')
      );
    })() +
    '</select></label>' +
    '<fieldset class="sv-alan sv-staj"><legend>Staj</legend>' +
    `<label><input type="checkbox" name="${ARAMA_ALANLARI.zorunlu}" value="1"> Zorunlu</label>` +
    `<label><input type="checkbox" name="${ARAMA_ALANLARI.gonullu}" value="1"> Gönüllü</label>` +
    '</fieldset>' +
    donemAlani +
    '<button type="submit">İlan ara</button>' +
    '</form>'
  );
}
