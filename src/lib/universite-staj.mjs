/**
 * ÜNİVERSİTE STAJ REHBERLERİ (27 Aralık 2026) — /universite-staj ve
 * /universite-staj/<slug>
 *
 * Veri: data/universite-stajlari.json. Her bilgi okulun kendi .edu.tr
 * sayfasından ya da PDF'inden okundu ve yanında adresi duruyor; okunmayan
 * alan hiç yazılmadı. Yönergesi doğrulanamayan okul (27 Aralık'ta
 * Kocaeli) listeye alınmadı.
 *
 * Bileşen (UniversiteStaj.tsx) ve ön render bu dosyadaki metinleri
 * kullanıyor: ekranda görünen ile arama motorunun okuduğu aynı.
 *
 * Neden: "itü staj yönergesi", "marmara mühendislik staj kaç gün" gibi
 * aramalarda öğrenci okulun dağınık PDF'leri arasında kayboluyor. Sayfa
 * kuralları tek yerde özetliyor ve son sözün bölüm staj komisyonunda
 * olduğunu her sayfada söylüyor.
 */

import { SEHIR_SAYFALARI } from './seo/sehir-sayfalari.mjs';

export const UNIVERSITE_STAJ_YOLU = '/universite-staj';
export const UNIVERSITE_LISTE_BASLIGI = 'Üniversite staj rehberleri: zorunlu staj süresi, sigorta ve başvuru | StajımVar';
export const UNIVERSITE_LISTE_H1 = 'Üniversite staj rehberleri';
export const UNIVERSITE_LISTE_OZETI =
  'İTÜ, ODTÜ, Hacettepe, Ege ve 15 üniversitede daha zorunlu staj kaç iş günü, sigortayı kim yapıyor, başvuru ne zaman: okulun kendi yönergesinden özet ve resmî bağlantılar.';
export const UNIVERSITE_UYARISI =
  'Bu sayfa okulun resmî sayfalarından hazırlanmış bir özet. Kurallar bölüme göre değişiyor ve her yıl güncellenebiliyor; başvurmadan önce bölümünün staj sayfasına ve staj komisyonuna danış.';

/** Rehberin adresi. */
export const universiteStajYolu = (slug) => `${UNIVERSITE_STAJ_YOLU}/${slug}`;

/** "/universite-staj/<slug>" → slug; değilse null. */
export function universiteSlugCoz(yol) {
  const m = /^\/universite-staj\/([a-z0-9-]+)\/?$/.exec(String(yol || ''));
  return m ? m[1] : null;
}

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** "2026-12-27" → "27 Aralık 2026". */
export function tarihYazisi(iso) {
  const [y, a, g] = String(iso).split('-').map(Number);
  return `${g} ${AYLAR[a - 1]} ${y}`;
}

const SEHIR_ONCE = ['İstanbul', 'Ankara', 'İzmir'];

/** Şehir sırası: üç büyükşehir önce, kalanı alfabetik; şehir içinde okul adına göre. */
export function universiteSirasi(a, b) {
  const sa = SEHIR_ONCE.indexOf(a.sehir);
  const sb = SEHIR_ONCE.indexOf(b.sehir);
  const ia = sa === -1 ? SEHIR_ONCE.length : sa;
  const ib = sb === -1 ? SEHIR_ONCE.length : sb;
  if (ia !== ib) return ia - ib;
  if (a.sehir !== b.sehir) return a.sehir.localeCompare(b.sehir, 'tr');
  return a.universite.localeCompare(b.universite, 'tr');
}

/** Şehirlere göre gruplanmış liste: [[şehir, [okullar]], ...]. */
export function sehirGruplari(liste) {
  const sirali = [...liste].sort(universiteSirasi);
  const gruplar = [];
  for (const u of sirali) {
    const son = gruplar[gruplar.length - 1];
    if (son && son[0] === u.sehir) son[1].push(u);
    else gruplar.push([u.sehir, [u]]);
  }
  return gruplar;
}

export const universiteBasligi = (u) => `${u.kisaAd} staj rehberi: zorunlu staj süresi, sigorta ve başvuru | StajımVar`;
export const universiteH1 = (u) => `${u.universite} staj rehberi`;

/** Meta açıklaması ve sayfanın ilk paragrafı. */
export function universiteOzeti(u) {
  return `${u.universite} öğrencileri için zorunlu staj süresi, SGK sigortası, başvuru adımları ve istenen belgeler; okulun kendi sayfalarından, ${tarihYazisi(u.kontrol)} tarihinde kontrol edildi.`;
}

/** Yönergenin kapsamını anlatan cümle. */
export function kapsamCumlesi(u) {
  if (u.yonergeKapsami === 'universite') return 'Kurallar üniversite geneli yönergeden; fakülte ve bölümler bunun üstüne kendi esaslarını ekliyor.';
  if (u.yonergeKapsami === 'fakulte')
    return 'Üniversite geneli tek bir staj yönergesi bulamadık; kurallar fakülte yönergesinden ve bölüm sayfalarından.';
  return 'Okulun sitesinde üniversite geneli bir staj yönergesi bulamadık; kurallar fakülte ve bölüm sayfalarından. Bölümün kendi staj sayfası esas.';
}

/** Listede okulun altına yazılan kısa satır: ilk kayıtlı fakültenin süresi. */
export function ozetSatiri(u) {
  const f = u.fakulteler?.[0];
  return f ? `${f.ad}: ${f.staj}` : '';
}

const kacir = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const disBag = (url, metin) => `<a href="${kacir(url)}" target="_blank" rel="noopener">${kacir(metin)}</a>`;
const liste = (maddeler) => `<ul>${maddeler.map((m) => `<li>${kacir(m)}</li>`).join('')}</ul>`;

/** İl adı → şehir ilan sayfasının slug'ı (lib/seo/sehir-sayfalari). */
const SEHIR_SLUGLARI = Object.fromEntries(Object.entries(SEHIR_SAYFALARI).map(([slug, t]) => [t.il, slug]));

/** Okulun şehrinde ilan sayfası varsa adresi, yoksa genel liste. */
export function sehirIlanYolu(u) {
  const slug = SEHIR_SLUGLARI[u.sehir];
  return slug ? `/staj-ilanlari/${slug}` : '/staj-ilanlari';
}

/** İlan bağlantısının metni. */
export const sehirIlanMetni = (u) => (SEHIR_SLUGLARI[u.sehir] ? `${u.sehir} staj ilanları` : 'Tüm staj ilanları');

/** Başlıklar: bileşen ve ön render aynı sırayı kullanıyor. */
export const BOLUM_BASLIKLARI = Object.freeze({
  yonerge: 'Yönerge ve staj birimi',
  fakulteler: 'Fakülte ve bölümlere göre staj süresi',
  surec: 'Başvuru adımları',
  sigorta: 'Sigorta (SGK)',
  belgeler: 'İstenen belgeler',
  donemler: 'Staj ne zaman yapılır',
  teslim: 'Staj dosyası ve teslim',
  notlar: 'Bilmen gerekenler',
  kaynaklar: 'Resmî kaynaklar',
});

/** Ön render gövdesi (h1 ve ilk paragraf hariç); bileşenin çizdiği metnin aynısı. */
export function universiteHtml(u, { ayniSehir = [], kariyerMerkezi = null } = {}) {
  const B = BOLUM_BASLIKLARI;
  let h = `<p>${kacir(UNIVERSITE_UYARISI)}</p>`;
  h += `<h2>${kacir(B.yonerge)}</h2><p>${kacir(kapsamCumlesi(u))}</p>`;
  if (u.yonerge) {
    h += `<p>${disBag(u.yonerge.url, u.yonerge.ad)}${u.yonerge.tarih ? ` (${kacir(u.yonerge.tarih)})` : ''}</p>`;
  }
  if (u.stajBirimi) {
    h += `<p><strong>Staj işlerini yürüten:</strong> ${u.stajBirimi.url ? disBag(u.stajBirimi.url, u.stajBirimi.ad) : kacir(u.stajBirimi.ad)}</p>`;
  }
  if (kariyerMerkezi) h += `<p><strong>Kariyer merkezi:</strong> ${disBag(kariyerMerkezi, 'resmî site')}</p>`;
  h += `<h2>${kacir(B.fakulteler)}</h2><ul>`;
  h += u.fakulteler
    .map((f) => `<li><strong>${kacir(f.ad)}:</strong> ${kacir(f.staj)} ${disBag(f.url, 'Kaynak')}</li>`)
    .join('');
  h += '</ul>';
  h += `<h2>${kacir(B.surec)}</h2><ol>${u.surec.map((s) => `<li>${kacir(s)}</li>`).join('')}</ol>`;
  if (u.sigorta) h += `<h2>${kacir(B.sigorta)}</h2><p>${kacir(u.sigorta.ozet)} ${disBag(u.sigorta.url, 'Kaynak')}</p>`;
  if (u.belgeler?.length) {
    h += `<h2>${kacir(B.belgeler)}</h2>${liste(u.belgeler)}`;
    h += `<p>Okulunun formu yoksa <a href="/staj-belgeleri">staj belgeleri şablonlarına</a> bak.</p>`;
  }
  if (u.donemler) h += `<h2>${kacir(B.donemler)}</h2><p>${kacir(u.donemler)}</p>`;
  if (u.teslim) h += `<h2>${kacir(B.teslim)}</h2><p>${kacir(u.teslim)}</p>`;
  if (u.notlar?.length) h += `<h2>${kacir(B.notlar)}</h2>${liste(u.notlar)}`;
  h += `<h2>${kacir(B.kaynaklar)}</h2><ul>${u.kaynaklar.map((k) => `<li>${disBag(k.url, k.etiket)}</li>`).join('')}</ul>`;
  h += `<p>Son kontrol: ${kacir(tarihYazisi(u.kontrol))}.</p>`;
  h += `<h2>Staj yeri arıyorsan</h2><ul>`;
  h += `<li><a href="${kacir(sehirIlanYolu(u))}">${kacir(sehirIlanMetni(u))}</a></li>`;
  h += `<li><a href="/staj-takvimi">2027 staj takvimi</a></li>`;
  h += `<li><a href="/araclar/staj-gunu-hesaplama">Staj günü hesaplama</a></li>`;
  h += '</ul>';
  if (ayniSehir.length) {
    h += `<h2>${kacir(bulunmaEki(u.sehir))} diğer üniversiteler</h2><ul>`;
    h += ayniSehir.map((o) => `<li><a href="${kacir(universiteStajYolu(o.slug))}">${kacir(o.universite)}</a></li>`).join('');
    h += '</ul>';
  }
  h += `<p><a href="${UNIVERSITE_STAJ_YOLU}">Tüm üniversite staj rehberleri</a></p>`;
  return h;
}

/** Liste sayfasının ön render gövdesi. */
export function universiteListesiHtml(liste) {
  let h = `<p>${kacir(UNIVERSITE_UYARISI)}</p>`;
  for (const [sehir, okullar] of sehirGruplari(liste)) {
    h += `<h2>${kacir(sehir)}</h2><ul>`;
    h += okullar
      .map((u) => `<li><a href="${kacir(universiteStajYolu(u.slug))}">${kacir(u.universite)}</a> ${kacir(ozetSatiri(u))}</li>`)
      .join('');
    h += '</ul>';
  }
  return h;
}

/** "İstanbul" → "İstanbul'daki", "İzmir" → "İzmir'deki" (ünlü uyumu ve sert ünsüz). */
export function bulunmaEki(ad) {
  const kucuk = ad.toLocaleLowerCase('tr');
  const unluler = kucuk.match(/[aıoueiöü]/g) || ['a'];
  const kalin = 'aıou'.includes(unluler[unluler.length - 1]);
  const sert = 'çfhkpsşt'.includes(kucuk[kucuk.length - 1]);
  return `${ad}'${sert ? 't' : 'd'}${kalin ? 'aki' : 'eki'}`;
}

/** Aynı şehirdeki öteki okullar. */
export function ayniSehirdekiler(u, liste) {
  return liste.filter((o) => o.sehir === u.sehir && o.slug !== u.slug).sort(universiteSirasi);
}
