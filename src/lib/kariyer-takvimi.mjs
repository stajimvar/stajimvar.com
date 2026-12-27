/**
 * KARİYER TAKVİMİ — ANA SAYFA SAĞ SÜTUNU (18 Aralık 2026, kullanıcı kararı)
 *
 * Kullanıcının sözü: "Etkinlik bulunmadığı için boş bırakmayalım. Şimdilik:
 * son başvurusu yaklaşan staj ilanları, burslar, yarışma başvuru tarihleri,
 * uluslararası programların son başvuru tarihleri. Etkinlik verileri
 * geldikçe etkinlikler de takvime eklensin."
 *
 * Yalnız gerçek tarihler: ilanın ya da fırsatın kendi son başvuru günü,
 * kariyer etkinliğinin başlangıç günü. Tarihi geçen satır girmiyor; tarih
 * yoksa satır yok. Her türün en yakın kaydı yer alıyor, kalan yer tarih
 * sırasıyla doluyor; gösterim sırası tarih (en yakın önce).
 *
 * Gün karşılaştırması Europe/Istanbul gününe göre (YYYY-AA-GG): son gün de
 * açık sayılıyor, sunucudaki ilan kuralıyla aynı.
 */
import { firsatKategorisi } from './firsat-kategori.mjs';

/** Fırsat kategorisi → takvimdeki tür etiketi. */
export const TAKVIM_TURU = {
  burslar: 'Burs',
  programlar: 'Program',
  yarismalar: 'Yarışma',
  'kariyer-etkinlikleri': 'Etkinlik',
};

/**
 * Son günü bugün ya da yarın olan satırın uyarısı; diğerlerinde null.
 * Etkinlikte takvimdeki gün başlangıç günü, son başvuru değil: "son gün"
 * demek yanlış olurdu.
 *
 * @param {{ tarih: string, tur: string }} satir
 * @param {string} bugun Europe/Istanbul günü (YYYY-AA-GG, `istanbulBugun`)
 * @returns {'Bugün son gün' | 'Yarın son gün' | null}
 */
export function sonGunUyarisi({ tarih, tur }, bugun) {
  if (tur === TAKVIM_TURU['kariyer-etkinlikleri']) return null;
  /* Takvim günleri UTC'de çıkarılıyor: ikisi de saatsiz gün, saat dilimi karışmıyor. */
  const fark = (Date.parse(`${tarih}T00:00:00Z`) - Date.parse(`${bugun}T00:00:00Z`)) / 86_400_000;
  if (fark === 0) return 'Bugün son gün';
  if (fark === 1) return 'Yarın son gün';
  return null;
}

const gunu = (deger) => (typeof deger === 'string' ? deger.slice(0, 10) : '');

/**
 * @param {{
 *   ilanlar?: Array<{ id: string, title: string, companyName?: string, applicationDeadline?: string | null, href: string }>,
 *   firsatlar?: Array<{ id: string, slug: string, title: string, organizationName?: string, opportunityType: string, applicationDeadline?: string | null, startsAt?: string | null }>,
 *   bugun: string,
 *   enFazla?: number,
 * }} girdi
 * `oncelik`: satır eksiltilirken kalma sırası (0 en önce). İlk sıralar her
 * türün en yakın kaydı; önceliği N'den küçük satırlar, `enFazla: N` ile
 * üretilen listenin aynısı.
 *
 * @returns {Array<{ anahtar: string, tarih: string, baslik: string, alt: string, tur: string, href: string, oncelik: number }>}
 */
export function kariyerTakvimi({ ilanlar = [], firsatlar = [], bugun, enFazla = 6 }) {
  const satirlar = [];

  for (const ilan of ilanlar) {
    const tarih = gunu(ilan.applicationDeadline);
    if (!tarih || tarih < bugun) continue;
    satirlar.push({
      anahtar: `ilan-${ilan.id}`,
      tarih,
      baslik: ilan.title,
      alt: ilan.companyName ?? '',
      tur: 'Staj',
      href: ilan.href,
    });
  }

  for (const f of firsatlar) {
    const kategori = firsatKategorisi(f.opportunityType);
    const tur = TAKVIM_TURU[kategori];
    if (!tur) continue;
    /* Etkinlikte takvime giren gün başlangıç; diğerlerinde son başvuru. */
    const tarih = kategori === 'kariyer-etkinlikleri' ? gunu(f.startsAt) : gunu(f.applicationDeadline);
    if (!tarih || tarih < bugun) continue;
    satirlar.push({
      anahtar: `firsat-${f.id}`,
      tarih,
      baslik: f.title,
      alt: f.organizationName ?? '',
      tur,
      href: `/firsatlar/${f.slug}`,
    });
  }

  const sira = (a, b) => a.tarih.localeCompare(b.tarih) || a.baslik.localeCompare(b.baslik, 'tr');
  satirlar.sort(sira);

  /*
    Her tür en az bir kez: önce her türün en yakın tarihli kaydı, kalan yer
    tarih sırasıyla. Yalnız tarihe göre kesince (18 Aralık'ta ölçüldü) en
    yakın altı tarihin altısı da staj ilanıydı ve burs, yarışma, program
    takvime hiç giremiyordu. Liste yine tarihe göre diziliyor.
  */
  const ilkler = [];
  const gorulen = new Set();
  for (const s of satirlar) {
    if (gorulen.has(s.tur)) continue;
    gorulen.add(s.tur);
    ilkler.push(s);
  }
  const kalan = satirlar.filter((s) => !ilkler.includes(s));
  return [...ilkler, ...kalan]
    .slice(0, enFazla)
    .map((s, oncelik) => ({ ...s, oncelik }))
    .sort(sira);
}

/**
 * Verilen yüksekliğe YARIM kalmadan sığan satır sayısı.
 *
 * @param {number[]} yukseklikler satır yükseklikleri, öncelik sırasıyla
 * @param {number} alan
 * @param {number} aralik satırlar arası boşluk
 */
export function siganSatirSayisi(yukseklikler, alan, aralik) {
  let toplam = -aralik;
  let adet = 0;
  for (const y of yukseklikler) {
    toplam += aralik + y;
    if (toplam > alan) break;
    adet += 1;
  }
  return adet;
}
