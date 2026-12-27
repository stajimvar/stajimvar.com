/**
 * TELEGRAM KANALINA PAYLAŞIM (27 Aralık 2026)
 *
 *   node scripts/telegram-paylasim.mjs --mod=gunluk [--kuru]
 *   node scripts/telegram-paylasim.mjs --mod=haftalik [--kuru]
 *   node scripts/telegram-paylasim.mjs --mod=gecmis [--kuru]   (bir kez, elle)
 *
 * Metin src/lib/telegram-paylasim.mjs'te. Bu betik yalnız okuyor ve
 * gönderiyor: ilanlar anonim anahtarla (satır politikası yalnız yayındaki
 * ilanı açıyor), takvim depodaki veriden. `--kuru` iletiyi yalnız günlüğe
 * yazıyor, kanala bir şey gitmiyor. Bot anahtarı hiçbir yere yazılmıyor.
 */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { gunlukIleti, haftalikIleti, gecmisIletileri } from '../src/lib/telegram-paylasim.mjs';

const kok = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const KURU = argv.includes('--kuru');
const MOD = (argv.find((a) => a.startsWith('--mod=')) || '--mod=gunluk').slice('--mod='.length);

async function derle(giris, ad) {
  const gecici = path.join(kok, 'node_modules', '.cache', `telegram-${ad}.mjs`);
  const esbuild = await import('esbuild');
  fs.mkdirSync(path.dirname(gecici), { recursive: true });
  await (esbuild.build || esbuild.default.build)({
    entryPoints: [path.join(kok, giris)],
    outfile: gecici,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
    packages: 'external',
  });
  return import(url.pathToFileURL(gecici).href);
}

const ILAN_ALANLARI =
  'id,title,description,responsibilities,required_skills,city,il,country_code,work_type,application_deadline,posted_at,created_at,status,companies(name)';

async function ilanlariGetir() {
  const adres = process.env.SUPABASE_URL;
  const anahtar = process.env.SUPABASE_ANON_KEY;
  if (!adres || !anahtar) throw new Error('SUPABASE_URL ve SUPABASE_ANON_KEY gerekli');
  const sonuc = [];
  for (let bas = 0; ; bas += 1000) {
    const y = await fetch(
      `${adres}/rest/v1/listings?select=${ILAN_ALANLARI}&status=eq.published&order=posted_at.desc.nullslast,id.asc`,
      { headers: { apikey: anahtar, authorization: `Bearer ${anahtar}`, range: `${bas}-${bas + 999}` } }
    );
    if (!y.ok) throw new Error(`ilanlar okunamadı: HTTP ${y.status}`);
    const parca = await y.json();
    sonuc.push(...parca);
    if (parca.length < 1000) break;
  }
  return sonuc;
}

async function gonder(metin) {
  const anahtar = process.env.TELEGRAM_BOT_TOKEN;
  const kanal = process.env.TELEGRAM_KANAL;
  if (!anahtar || !kanal) throw new Error('TELEGRAM_BOT_TOKEN ve TELEGRAM_KANAL gerekli');
  const y = await fetch(`https://api.telegram.org/bot${anahtar}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: kanal, text: metin, parse_mode: 'HTML', disable_web_page_preview: true }),
  });
  const govde = await y.json().catch(() => ({}));
  /* Telegram'ın hata açıklaması anahtarı içermiyor; yalnız o yazılıyor. */
  if (!y.ok || !govde.ok) throw new Error(`Telegram reddetti: HTTP ${y.status} ${govde.description || ''}`);
}

async function main() {
  let ileti;
  if (MOD === 'gecmis') {
    const { ilanKonumEtiketi } = await derle('src/lib/sehir.ts', 'sehir');
    const { STAJ_TAKVIMI } = await derle('src/data/basvuruTakvimi.ts', 'takvim');
    const konum = (i) => (i.il || i.city ? ilanKonumEtiketi(i) : '');
    const iletiler = gecmisIletileri(await ilanlariGetir(), STAJ_TAKVIMI, { konum });
    iletiler.forEach((m, n) => console.log(`gecmis iletisi ${n + 1}/${iletiler.length} (${m.length} karakter):\n\n${m}\n`));
    if (KURU) {
      console.log('Kuru koşu: kanala gönderilmedi.');
      return;
    }
    for (const m of iletiler) {
      await gonder(m);
      await new Promise((r) => setTimeout(r, 2000));
    }
    console.log(`${iletiler.length} ileti kanala gönderildi.`);
    return;
  }
  if (MOD === 'gunluk') {
    const { ilanKonumEtiketi } = await derle('src/lib/sehir.ts', 'sehir');
    const konum = (i) => (i.il || i.city ? ilanKonumEtiketi(i) : '');
    ileti = gunlukIleti(await ilanlariGetir(), { konum });
  } else if (MOD === 'haftalik') {
    const { STAJ_TAKVIMI } = await derle('src/data/basvuruTakvimi.ts', 'takvim');
    ileti = haftalikIleti(STAJ_TAKVIMI);
  } else {
    throw new Error(`bilinmeyen mod: ${MOD}`);
  }
  if (!ileti) {
    console.log(`${MOD}: paylaşılacak bir şey yok, ileti gönderilmedi.`);
    return;
  }
  console.log(`${MOD} iletisi (${ileti.length} karakter):\n\n${ileti}\n`);
  if (KURU) {
    console.log('Kuru koşu: kanala gönderilmedi.');
    return;
  }
  await gonder(ileti);
  console.log('Kanala gönderildi.');
}

main().catch((h) => {
  console.error(h.message || h);
  process.exit(1);
});
