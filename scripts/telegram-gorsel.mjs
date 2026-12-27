/**
 * TELEGRAM KART GÖRSELİ (28 Aralık 2026)
 *
 * lib/telegram-paylasim.mjs'in `kart` nesnesinden 1080x1080 PNG üretir.
 * Kare, çünkü Telegram kanal akışında kare görsel kesilmeden tam
 * görünüyor. Şirket logoları siteninkiyle aynı (companies.logo_url);
 * logo alınamazsa baş harfli rozet. Logo alma ve basım burada, metin
 * seçimi lib'de.
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import sharp from 'sharp';

const KOK = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const EN = 1080;
const K = 64;
const MAVI = '#2563EB';
const KOYU = '#0B1220';
const GRI = '#4B5563';
const ACIK = '#E8EFFF';
const CIZGI = '#E5E7EB';
const YAZI = 'Inter, DejaVu Sans, Arial, sans-serif';

const logo64 = fs.readFileSync(path.join(KOK, 'assets', 'logo-kaynak.png')).toString('base64');

const kacir = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const kisalt = (s, n) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`;
};
const yazi = (x, y, metin, { boyut = 30, renk = GRI, kalin = 400, hiza = 'start' } = {}) =>
  `<text x="${x}" y="${y}" font-family="${YAZI}" font-size="${boyut}" font-weight="${kalin}" fill="${renk}" text-anchor="${hiza}">${kacir(metin)}</text>`;

const RENKLER = ['#2563EB', '#0EA5E9', '#7C3AED', '#059669', '#DB2777', '#EA580C'];
const basHarf = (ad) =>
  String(ad || '?')
    .replace(/\(.*?\)/g, '')
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toLocaleUpperCase('tr'))
    .join('') || '?';

/** Logo adresini PNG veri adresine çevirir; olmazsa null. */
export async function logoGetir(adres, { zamanAsimi = 4000 } = {}) {
  if (!adres) return null;
  try {
    let tampon;
    const yerel = /^https:\/\/stajimvar\.com\/(isveren-logolari\/[^?#]+)$/.exec(adres);
    if (yerel && fs.existsSync(path.join(KOK, 'public', yerel[1]))) {
      tampon = fs.readFileSync(path.join(KOK, 'public', yerel[1]));
    } else {
      const y = await fetch(adres, { signal: AbortSignal.timeout(zamanAsimi) });
      if (!y.ok) return null;
      tampon = Buffer.from(await y.arrayBuffer());
    }
    const png = await sharp(tampon).resize(160, 160, { fit: 'contain', background: '#FFFFFF' }).flatten({ background: '#FFFFFF' }).png().toBuffer();
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch {
    return null;
  }
}

function satirSvg(y, s, n) {
  const kutu = 96;
  const rozet = s.logo
    ? `<rect x="${K}" y="${y}" width="${kutu}" height="${kutu}" rx="22" fill="#FFFFFF" stroke="${CIZGI}" stroke-width="2"/>` +
      `<image href="${s.logo}" x="${K + 10}" y="${y + 10}" width="${kutu - 20}" height="${kutu - 20}" preserveAspectRatio="xMidYMid meet"/>`
    : `<rect x="${K}" y="${y}" width="${kutu}" height="${kutu}" rx="22" fill="${RENKLER[[...String(s.sirket)].reduce((t, c) => t + c.codePointAt(0), 0) % RENKLER.length]}"/>` +
      yazi(K + kutu / 2, y + 62, basHarf(s.sirket), { boyut: 36, renk: '#FFFFFF', kalin: 800, hiza: 'middle' });
  const x = K + kutu + 28;
  return `${rozet}
    ${yazi(x, y + 40, kisalt(s.sirket, s.sag && s.sag.length > 12 ? 26 : 30), { boyut: 32, renk: KOYU, kalin: 800 })}
    ${yazi(x, y + 82, kisalt(s.unvan, 46), { boyut: 27, renk: GRI })}
    ${s.sag ? yazi(EN - K, y + 40, kisalt(s.sag, 24), { boyut: 24, renk: MAVI, kalin: 700, hiza: 'end' }) : ''}
    <line x1="${K}" y1="${y + kutu + 22}" x2="${EN - K}" y2="${y + kutu + 22}" stroke="${CIZGI}" stroke-width="2"/>`;
}

/** Kart SVG'si. `kart.satirlar[].logo` önceden doldurulmuş olabilir. */
export function kartSvg(kart) {
  const ust = `
    <image href="data:image/png;base64,${logo64}" x="${K}" y="56" width="60" height="60"/>
    ${yazi(K + 78, 98, 'StajımVar', { boyut: 34, renk: KOYU, kalin: 800 })}
    <rect x="${EN - K - 300}" y="58" width="300" height="56" rx="28" fill="${ACIK}"/>
    ${yazi(EN - K - 150, 96, kisalt(kart.etiket, 20), { boyut: 26, renk: MAVI, kalin: 700, hiza: 'middle' })}`;
  const baslik = `
    ${yazi(K, 222, kart.baslik[0], { boyut: 76, renk: KOYU, kalin: 800 })}
    ${yazi(K, 308, kart.baslik[1] || '', { boyut: 76, renk: MAVI, kalin: 800 })}
    <rect x="${K}" y="342" width="96" height="10" rx="5" fill="${MAVI}"/>`;
  const govde = kart.satirlar.slice(0, 4).map((s, i) => satirSvg(380 + i * 132, s, i)).join('');
  const dahaY = 380 + Math.min(kart.satirlar.length, 4) * 132 + 4;
  const daha = kart.daha > 0 ? yazi(K, dahaY + 24, `ve ${kart.daha} ilan daha sitede`, { boyut: 28, renk: GRI, kalin: 600 }) : '';
  const alt = `
    <rect x="0" y="${EN - 104}" width="${EN}" height="104" fill="${MAVI}"/>
    ${yazi(K, EN - 42, 'Başvurular stajimvar.com’da', { boyut: 32, renk: '#FFFFFF', kalin: 700 })}
    ${yazi(EN - K, EN - 42, 't.me/stajimvar', { boyut: 28, renk: '#DBEAFE', kalin: 600, hiza: 'end' })}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${EN}" height="${EN}" viewBox="0 0 ${EN} ${EN}"><rect width="${EN}" height="${EN}" fill="#FFFFFF"/>${ust}${baslik}${govde}${daha}${alt}</svg>`;
}

/** Takvim satırı için depodaki işveren logosu (isveren-logolari/<ad>.png). */
export function yerelLogoAdresi(isveren) {
  const slug = (t) =>
    t.trim().toLocaleLowerCase('tr')
      .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const yalin = String(isveren || '').replace(/\(.*?\)/g, '');
  for (const ad of [slug(yalin), slug(yalin.replace(/\bTürkiye\b/gi, ''))]) {
    if (ad && fs.existsSync(path.join(KOK, 'public', 'isveren-logolari', `${ad}.png`))) return `https://stajimvar.com/isveren-logolari/${ad}.png`;
  }
  return null;
}

/** Logoları getirip PNG basar. */
export async function kartPng(kart, { logolar = true } = {}) {
  const satirlar = await Promise.all(
    kart.satirlar.map(async (s) => ({ ...s, logo: s.logo ?? (logolar ? await logoGetir(s.ilan ? s.ilan.companies?.logo_url : yerelLogoAdresi(s.sirket)) : null) }))
  );
  const svg = kartSvg({ ...kart, satirlar });
  return sharp(Buffer.from(svg), { density: 216 }).resize(EN, EN, { kernel: 'lanczos3' }).png().toBuffer();
}
