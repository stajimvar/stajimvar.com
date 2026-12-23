/**
 * SON BAŞVURUYU TAKVİME EKLE (23 Aralık 2026)
 *
 * Tüm günlük tek etkinlik: Google Takvim bağlantısı ve .ics metni. Kullanıcı
 * bilgisi içermiyor; .ics tarayıcıda üretiliyor, sunucuya istek yok.
 */
import { calendarDay } from './opportunity-domain.mjs';
import { ilanYolu } from './seo/metin.mjs';

const GUN_MS = 86400000;
const gunMetni = (ms) => new Date(ms).toISOString().slice(0, 10).replace(/-/g, '');

/** Etkinlik ya da null: tarihi olmayan ve İstanbul gününe göre geçmiş ilanda yok. */
export function sonBasvuruEtkinligi(ilan, simdi = new Date()) {
  const gun = ilan?.applicationDeadline ? calendarDay(ilan.applicationDeadline) : null;
  const bugun = calendarDay(simdi);
  if (gun == null || bugun == null || gun < bugun) return null;
  return {
    id: String(ilan.id),
    ad: `Son başvuru: ${ilan.title} - ${ilan.companyName}`,
    adres: `https://stajimvar.com${ilanYolu(ilan)}`,
    baslangic: gunMetni(gun),
    /* Tüm günlük etkinlikte bitiş günü dahil değil: ertesi gün. */
    bitis: gunMetni(gun + GUN_MS),
  };
}

export function googleTakvimAdresi(e) {
  const sorgu = new URLSearchParams({ action: 'TEMPLATE', text: e.ad, dates: `${e.baslangic}/${e.bitis}`, details: e.adres });
  return `https://calendar.google.com/calendar/render?${sorgu}`;
}

const kacir = (metin) => metin.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');

/* RFC 5545: satır en çok 75 bayt, devamı boşlukla. Harf ortasından bölünmüyor. */
function katla(satir) {
  const kodla = new TextEncoder();
  let sonuc = '';
  let bayt = 0;
  for (const harf of satir) {
    const n = kodla.encode(harf).length;
    if (bayt + n > 75) {
      sonuc += '\r\n ';
      bayt = 1;
    }
    sonuc += harf;
    bayt += n;
  }
  return sonuc;
}

export function icsMetni(e, simdi = new Date()) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//StajimVar//Son Basvuru//TR',
    'BEGIN:VEVENT',
    `UID:son-basvuru-${e.id}@stajimvar.com`,
    `DTSTAMP:${simdi.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART;VALUE=DATE:${e.baslangic}`,
    `DTEND;VALUE=DATE:${e.bitis}`,
    `SUMMARY:${kacir(e.ad)}`,
    `DESCRIPTION:${kacir(e.adres)}`,
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(katla).join('\r\n');
}
