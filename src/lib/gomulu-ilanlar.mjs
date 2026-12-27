/**
 * GÖMÜLEBİLİR STAJ İLANLARI KUTUCUĞU (27 Aralık 2026) — /gomulu/staj-ilanlari
 *
 * Kariyer merkezleri ve bölüm sayfaları kendi sitelerine <iframe> ile
 * ekleyebiliyor: güncel ilanlar, istenirse bir bölüme göre. Her ilan
 * StajımVar'daki ilan sayfasına (oradan şirketin kendi kaynağına) yeni
 * sekmede gidiyor; gömen sitenin ziyaretçisi sayfadan koparılmıyor.
 *
 * Seçim kuralları ana sitedekiyle aynı: bölüm verilirse bölüm sayfasının
 * seçimi (lib/bolum-ilanlari), verilmezse süresi geçmemiş, ince olmayan,
 * tekrarsız ilanlar; Türkiye ilanları önce, en yeni önce.
 */
import { bolumIlanlari, bolumIlanAlani, BOLUM_SEKTORU } from './bolum-ilanlari.mjs';
import { sonBasvuruDurumu, ilanInceMi } from './seo/ilan-sayfasi.mjs';

export const GOMULU_ILAN_YOLU = '/gomulu/staj-ilanlari';
export const GOMULU_VARSAYILAN_ADET = 6;
export const GOMULU_EN_COK = 10;
export const SITE_ADRESI = 'https://stajimvar.com';

/** Kutucuğun desteklediği bölümler: bölüm sayfasında ilan bloğu olanlar. */
export const GOMULU_BOLUMLERI = Object.freeze(Object.keys(BOLUM_SEKTORU).filter((s) => bolumIlanAlani(s)));

/** "?bolum=x&adet=4" → { bolum, adet }. Bilinmeyen bölüm yok sayılıyor. */
export function gomuluParametreleri(arama) {
  const p = new URLSearchParams(String(arama || '').replace(/^\?/, ''));
  const bolum = p.get('bolum');
  const n = Number.parseInt(p.get('adet') || '', 10);
  return {
    bolum: bolum && bolumIlanAlani(bolum) ? bolum : null,
    adet: Number.isFinite(n) ? Math.min(GOMULU_EN_COK, Math.max(1, n)) : GOMULU_VARSAYILAN_ADET,
  };
}

const sade = (m) => String(m || '').trim().toLocaleLowerCase('tr').replace(/\s+/g, ' ');

/*
  ŞİRKET BAŞINA EN ÇOK İKİ İLAN (27 Aralık 2026)

  Canlıda makine bölümü seçilince altı ilanın altısı da aynı şirketti
  (Türkiye ilanlarının yarısı tek işverenden). Kutucuk bir kariyer
  merkezinin sayfasında duruyor; tek şirketin listesi gibi görünmemeli.
  Sıra korunuyor; sınırı aşan ilanlar, başka şirket kalmazsa sona ekleniyor.
*/
export const SIRKET_BASINA_EN_COK = 2;

export function sirketCesitliligi(ilanlar, adet, sinir = SIRKET_BASINA_EN_COK) {
  const sayac = new Map();
  const once = [];
  const sonra = [];
  for (const ilan of ilanlar) {
    const sirket = sade(ilan.companies?.name) || ilan.id;
    const n = sayac.get(sirket) || 0;
    sayac.set(sirket, n + 1);
    (n < sinir ? once : sonra).push(ilan);
  }
  return [...once, ...sonra].slice(0, Math.max(0, adet));
}

/** Bölüm verilmediğinde: güncel, ince olmayan, tekrarsız ilanlar; Türkiye önce. Girdi en yeni önce sıralı. */
export function genelIlanlar({ ilanlar, simdi = Date.now(), adet = GOMULU_VARSAYILAN_ADET }) {
  const kimlik = new Set();
  const imza = new Set();
  const secilen = [];
  for (const ilan of Array.isArray(ilanlar) ? ilanlar : []) {
    if (!ilan || !ilan.id || !String(ilan.title || '').trim()) continue;
    if (ilan.status && ilan.status !== 'published') continue;
    if (sonBasvuruDurumu(ilan, simdi).suresiGecti) continue;
    if (ilanInceMi(ilan)) continue;
    const im = `${sade(ilan.companies?.name)}|${sade(ilan.title)}`;
    if (kimlik.has(ilan.id) || imza.has(im)) continue;
    kimlik.add(ilan.id);
    imza.add(im);
    secilen.push(ilan);
  }
  const tr = secilen.filter((i) => i.country_code === 'TR');
  const diger = secilen.filter((i) => i.country_code !== 'TR');
  return sirketCesitliligi([...tr, ...diger], adet);
}

/** Kutucuğun göstereceği ilanlar ve başlığı. */
export function gomuluSecim({ bolum, adet = GOMULU_VARSAYILAN_ADET, ilanlar, sektorler, simdi = Date.now() }) {
  if (bolum) {
    /* Bölüm sayfasının seçimi, tamamı; şirket sınırı ondan sonra. */
    const s = bolumIlanlari({ bolumSlug: bolum, ilanlar, sektorler, simdi, adet: Number.MAX_SAFE_INTEGER });
    return {
      baslik: s.alan?.ad ? `${s.alan.ad} alanında güncel staj ilanları` : 'Güncel staj ilanları',
      ilanlar: sirketCesitliligi(s.ilanlar, adet),
      tumu: `${SITE_ADRESI}/bolum/${bolum}`,
    };
  }
  return { baslik: 'Güncel staj ilanları', ilanlar: genelIlanlar({ ilanlar, simdi, adet }), tumu: `${SITE_ADRESI}/staj-ilanlari` };
}

/** Kariyer merkezinin sayfasına yapıştıracağı kod. */
export function gomuluKodu({ bolum = null, adet = GOMULU_VARSAYILAN_ADET } = {}) {
  const p = new URLSearchParams();
  if (bolum) p.set('bolum', bolum);
  if (adet !== GOMULU_VARSAYILAN_ADET) p.set('adet', String(adet));
  const q = p.toString();
  const yukseklik = 140 + adet * 76;
  /* Altındaki düz bağlantı, çerçeveyi açmayan okuyucu ve tarayıcı için (staj günü aracındaki kodla aynı biçim). */
  const bag = bolum ? `${SITE_ADRESI}/bolum/${bolum}` : `${SITE_ADRESI}/staj-ilanlari`;
  return (
    `<iframe src="${SITE_ADRESI}${GOMULU_ILAN_YOLU}${q ? `?${q}` : ''}" ` +
    `title="StajımVar güncel staj ilanları" width="100%" height="${yukseklik}" ` +
    'style="border:0;max-width:640px" loading="lazy"></iframe>\n' +
    `<p><a href="${bag}">Güncel staj ilanları</a> — StajımVar</p>`
  );
}
