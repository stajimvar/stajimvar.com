#!/usr/bin/env node
/*
  ARAMA MOTORU BİLDİRİMİ — ilan açılınca ve kapanınca (28 Kasım 2026)

  Search Console'da 179 sayfa "keşfedildi, şu anda dizine eklenmemiş" ve
  İş İlanları raporunda 206 ilandan yalnız 1'i vardı: Google ilan
  sayfalarını kendi temposunda taramıyor, ilan da kapanmadan bulunmuyor.

  İKİ KANAL
    Google Indexing API — Google'ın YALNIZ JobPosting sayfaları için açtığı
      resmî yol. Hizmet hesabı (stajimvar-ilan-bildirimi@stajimvar-gsc)
      Search Console'da sahip. Günlük kota 200; burada en çok GUNLUK_SINIR.
    IndexNow — Bing ve Yandex. Anahtar herkese açık olmak zorunda
      (public/<anahtar>.txt); gizli değil.

  NEYİ BİLDİRİYOR
    Açık ilan kümesi = canlı sitemap-ilanlar.xml (dizine açık ilanların
    kendisi; ince/kapanan ilan zaten orada yok). Kümede olup bu durumda
    bildirilmemiş adres → "açık" bildirimi (URL_UPDATED). Daha önce açık
    bildirilip artık kümede olmayan adres → "kapalı" bildirimi.

  KAPANAN İLAN (17 Aralık 2026)
    Kapanan ilan 9 Kasım'dan beri 410 dönüyor (functions/_middleware.ts),
    ama burası hâlâ URL_UPDATED gönderiyordu. Artık sayfanın kendisine
    bakılıyor: 404/410 → URL_DELETED (Google'ın kaldırılan sayfa için
    istediği tür). Hâlâ açılan ama haritadan çıkan sayfa (ince ilan,
    noindex) → URL_UPDATED: Google yeniden tarayıp noindex'i görsün.

  GÜNCELLENEN İLAN (17 Aralık 2026)
    Haritadaki `lastmod` (content_updated_at, yalnız ziyaretçinin gördüğü
    içerik değişince ilerliyor) son bildirilen tarihten yeniyse
    URL_UPDATED yeniden gidiyor. Son bildirilen tarih
    `bildirilen_lastmod`; eski kayıtta yoksa Google'a gidiş günü.

  KOTA
    Google günde 200 istek veriyor; iş akışı günde birkaç kez çalışıyor.
    Son 24 saatte gönderilen sayılıp GUNLUK_SINIR'dan düşülüyor. Sıra:
    kapananlar, açılanlar, güncellenenler. Kalan bir sonraki koşuya.

  İLAN DIŞI SAYFALAR YALNIZ INDEXNOW'A (27 Aralık 2026)
    Rehber, fırsat, bölüm, şirket, üniversite ve konu sayfaları (canlı
    sitemap-sayfalar.xml, ~320 adres) Bing'e hiç bildirilmiyordu; Bing
    onları yalnız harita taramasıyla buluyordu. Artık yeni sayfa ve
    `lastmod`'u ilerleyen sayfa IndexNow'a gidiyor, haritadan çıkan sayfa
    da bir kez (Bing yeniden tarayıp 404'ü görsün). GOOGLE'A GİTMİYOR:
    Indexing API yalnız JobPosting içindir. Kayıtlar aynı tabloda,
    `google_at` boş; ilan planı yalnız /ilan/ kayıtlarına bakıyor, yoksa
    sayfa kayıtları "kapanan ilan" sanılırdı. Sayfa haritası
    EN_AZ_SAYFA'dan kısaysa bu adım atlanıyor: bozuk harita toplu
    kaldırma bildirimi göndermesin.

  Durum `arama_motoru_bildirimleri` tablosunda; aynı adres aynı durum için
  ikinci kez gönderilmiyor. Günlüğe yalnız sayılar yazılıyor.

  --kuru: hiçbir şey göndermeden ne gönderileceğini say.
*/
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const SITE = 'https://stajimvar.com';
const INDEXNOW_ANAHTARI = '15a32ef303211026dd5f27e4dd7eda66';
const GUNLUK_SINIR = 180;
/* Sayfa haritası bundan kısaysa bozuk sayılıyor (canlıda ~320). */
export const EN_AZ_SAYFA = 100;
const kuru = process.argv.includes('--kuru');

const KOK = path.resolve(import.meta.dirname, '..');
function ortamOku() {
  const dosya = path.join(KOK, 'automation', '.env');
  if (!fs.existsSync(dosya)) return {};
  const cikti = {};
  for (const satir of fs.readFileSync(dosya, 'utf8').split('\n')) {
    const esles = satir.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (esles) cikti[esles[1]] = esles[2].replace(/^["']|["']$/g, '');
  }
  return cikti;
}
const ortam = { ...ortamOku(), ...process.env };

/* ------------------------------------------------------------ Google */
const b64url = (b) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

export async function googleErisimJetonu(hesap, getir = fetch) {
  const simdi = Math.floor(Date.now() / 1000);
  const baslik = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const icerik = b64url(
    JSON.stringify({
      iss: hesap.client_email,
      scope: 'https://www.googleapis.com/auth/indexing',
      aud: 'https://oauth2.googleapis.com/token',
      iat: simdi,
      exp: simdi + 3600,
    }),
  );
  const imza = b64url(crypto.sign('RSA-SHA256', Buffer.from(`${baslik}.${icerik}`), hesap.private_key));
  const yanit = await getir('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${baslik}.${icerik}.${imza}`,
    }),
  });
  if (!yanit.ok) throw new Error(`Google jetonu alınamadı (HTTP ${yanit.status})`);
  return (await yanit.json()).access_token;
}

async function googleBildir(jeton, url, tur) {
  const yanit = await fetch('https://indexing.googleapis.com/v3/urlNotifications:publish', {
    method: 'POST',
    headers: { Authorization: `Bearer ${jeton}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, type: tur }),
  });
  if (yanit.status === 429) return { kota: true };
  if (!yanit.ok) return { hata: `HTTP ${yanit.status}` };
  return {};
}

/* ---------------------------------------------------------- IndexNow */
async function indexNowBildir(adresler) {
  if (!adresler.length) return true;
  const yanit = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: 'stajimvar.com',
      key: INDEXNOW_ANAHTARI,
      keyLocation: `${SITE}/${INDEXNOW_ANAHTARI}.txt`,
      urlList: adresler,
    }),
  });
  /* 200 ve 202 kabul; 4xx anahtar/alan sorunudur. */
  return yanit.status === 200 || yanit.status === 202;
}

/* ------------------------------------------------------------- iş */
/** sitemap-ilanlar.xml → Map(adres → lastmod | null) */
export function haritaOku(xml) {
  const harita = new Map();
  for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = m[1].match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    if (!loc) continue;
    const lastmod = m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim().slice(0, 10) || null;
    harita.set(loc, lastmod);
  }
  return harita;
}

const gun = (t) => (t ? String(t).slice(0, 10) : null);

export const ilanAdresiMi = (url) => url.startsWith(`${SITE}/ilan/`);

/**
 * İlan dışı sayfalar için IndexNow planı. harita: Map(adres → lastmod).
 * yeni: hiç bildirilmemiş ya da IndexNow'a gitmemiş; guncellenen: lastmod
 * son bildirilenden yeni; kaldirilan: açık bildirilmiş ama haritada yok.
 */
export function sayfaPlani(harita, kayitlar) {
  const sayfaKayitlari = kayitlar.filter((k) => !ilanAdresiMi(k.url));
  const kayit = new Map(sayfaKayitlari.map((k) => [k.url, k]));
  const yeni = [];
  const guncellenen = [];
  for (const [u, lastmod] of harita) {
    if (ilanAdresiMi(u)) continue;
    const k = kayit.get(u);
    if (!k || k.durum !== 'acik' || !k.indexnow_at) {
      yeni.push(u);
      continue;
    }
    const bildirilen = k.bildirilen_lastmod || gun(k.indexnow_at);
    if (lastmod && lastmod > bildirilen) guncellenen.push(u);
  }
  const kaldirilan = sayfaKayitlari.filter((k) => k.durum === 'acik' && !harita.has(k.url)).map((k) => k.url);
  return { yeni, guncellenen, kaldirilan };
}

async function sayfalariBildir(db, kayitlar) {
  const yanit = await fetch(`${SITE}/sitemap-sayfalar.xml`);
  if (!yanit.ok) {
    console.warn(`Sayfa haritası okunamadı (HTTP ${yanit.status}); sayfa bildirimi atlandı.`);
    return;
  }
  const harita = haritaOku(await yanit.text());
  if (harita.size < EN_AZ_SAYFA) {
    console.warn(`Sayfa haritasında yalnız ${harita.size} adres var; bozuk olabilir, sayfa bildirimi atlandı.`);
    return;
  }
  const { yeni, guncellenen, kaldirilan } = sayfaPlani(harita, kayitlar);
  const gidecek = [...yeni, ...guncellenen, ...kaldirilan];
  console.log(
    `Sayfa: ${harita.size} · IndexNow'a gidecek: ${yeni.length} yeni, ${guncellenen.length} güncellenen, ${kaldirilan.length} kaldırılan`,
  );
  if (kuru || gidecek.length === 0) return;
  /* IndexNow tek istekte 10.000 adres alıyor. */
  const tamam = await indexNowBildir(gidecek);
  console.log(`Sayfa IndexNow: ${tamam ? 'kabul' : 'REDDEDİLDİ'}`);
  /* Reddedildiyse kayıt yazılmıyor: sonraki koşuda yeniden denenecek. */
  if (!tamam) return;
  const simdi = new Date().toISOString();
  const satirlar = [
    ...[...yeni, ...guncellenen].map((url) => ({ url, durum: 'acik', bildirilen_lastmod: harita.get(url) || null })),
    ...kaldirilan.map((url) => ({ url, durum: 'kapali', bildirilen_lastmod: null })),
  ].map((r) => ({ ...r, google_at: null, indexnow_at: simdi, son_hata: null, guncellendi_at: simdi }));
  const { error } = await db.from('arama_motoru_bildirimleri').upsert(satirlar);
  if (error) throw new Error(`Sayfa bildirim kaydı yazılamadı: ${error.message}`);
}

/**
 * acik: Set ya da Map(adres → lastmod). Map verilirse güncellenenler de çıkıyor.
 */
export function bildirimPlani(acik, kayitlar) {
  const kayit = new Map(kayitlar.map((k) => [k.url, k]));
  const adresler = [...acik.keys()];
  const acilan = adresler.filter((u) => kayit.get(u)?.durum !== 'acik' || !kayit.get(u)?.google_at);
  const kapanan = kayitlar.filter((k) => k.durum === 'acik' && !acik.has(k.url)).map((k) => k.url);
  const guncellenen = [];
  if (acik instanceof Map) {
    for (const [u, lastmod] of acik) {
      const k = kayit.get(u);
      if (!lastmod || k?.durum !== 'acik' || !k.google_at) continue;
      const bildirilen = k.bildirilen_lastmod || gun(k.google_at);
      if (lastmod > bildirilen) guncellenen.push(u);
    }
  }
  return { acilan, kapanan, guncellenen };
}

/*
  KAPANAN İLANIN 301'İ (28 Aralık 2026)

  19 Aralık'tan beri kapanan ilan ilgili sayfaya 301 veriyor (#682;
  functions/_middleware.ts, kapananIlanHedefiSec). Burası 301'i "hâlâ
  açılıyor" sayıp URL_UPDATED gönderiyordu: 19–27 Aralık'ta kapanan
  ilanlar Google'a "güncellendi" diye bildirildi, "kaldırıldı" diye
  değil. Artık yönlendirmenin hedefine bakılıyor:
    · hedef aynı ilanın yeni adresi (başlık değişti, kimlik öneki aynı)
      → URL_UPDATED (ilan açık, yalnız adresi değişti);
    · hedef başka bir sayfa (şehir, şirket, liste) → URL_DELETED: iş
      ilanı artık yok, Google'ın kaldırılan ilan için istediği tür.
*/
const ilanOneki = (adres) => {
  try {
    const yol = new URL(adres, SITE).pathname;
    const m = yol.match(/^\/ilan\/(?:.*-)?([0-9a-f]{8})(?:-[0-9a-f-]{27})?\/?$/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
};

/** Kapanan ilanın bildirim türü: kaldırıldı (404/410, başka sayfaya yönlenme) ya da güncellendi. */
export function kapanisTuru(durumKodu, konum = null, url = null) {
  if (durumKodu === 404 || durumKodu === 410) return 'URL_DELETED';
  if (durumKodu >= 300 && durumKodu < 400) {
    const eski = url && ilanOneki(url);
    const yeni = konum && ilanOneki(konum);
    return eski && yeni && eski === yeni ? 'URL_UPDATED' : 'URL_DELETED';
  }
  return 'URL_UPDATED';
}

async function sayfaDurumu(url) {
  try {
    const yanit = await fetch(url, { method: 'GET', redirect: 'manual', headers: { 'user-agent': 'stajimvar-arama-bildirimi' } });
    await yanit.body?.cancel();
    return { durum: yanit.status, konum: yanit.headers.get('location') };
  } catch {
    return { durum: null, konum: null };
  }
}

async function main() {
  if (!ortam.SUPABASE_URL || !ortam.SUPABASE_SERVICE_ROLE_KEY) throw new Error('SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli.');
  const db = createClient(ortam.SUPABASE_URL, ortam.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const harita = await fetch(`${SITE}/sitemap-ilanlar.xml`);
  if (!harita.ok) throw new Error(`İlan haritası okunamadı (HTTP ${harita.status})`);
  const acik = haritaOku(await harita.text());
  if (acik.size === 0) throw new Error('İlan haritası boş — kapanış bildirimi yanlışlıkla toplu gitmesin diye durduruldu.');

  const { data: tumKayitlar, error } = await db
    .from('arama_motoru_bildirimleri')
    .select('url, durum, google_at, indexnow_at, bildirilen_lastmod');
  if (error) throw new Error(`Bildirim kaydı okunamadı: ${error.message}`);

  /* İlan dışı sayfalar önce ve yalnız IndexNow'a; ilan kotasını etkilemiyor. */
  await sayfalariBildir(db, tumKayitlar);

  /* İlan planı YALNIZ ilan kayıtlarıyla: sayfa kayıtları "kapanan ilan" sanılmasın. */
  const kayitlar = tumKayitlar.filter((k) => ilanAdresiMi(k.url));

  const { acilan, kapanan, guncellenen } = bildirimPlani(acik, kayitlar);
  const sira = [
    ...kapanan.map((url) => ({ url, durum: 'kapali' })),
    ...acilan.map((url) => ({ url, durum: 'acik' })),
    ...guncellenen.map((url) => ({ url, durum: 'acik' })),
  ];
  const gunBasi = Date.now() - 24 * 3600 * 1000;
  const son24 = kayitlar.filter((k) => k.google_at && Date.parse(k.google_at) > gunBasi).length;
  const hak = Math.max(0, GUNLUK_SINIR - son24);
  const bugun = sira.slice(0, hak);
  console.log(
    `Açık ilan: ${acik.size} · bildirilecek: ${acilan.length} açılan, ${guncellenen.length} güncellenen, ${kapanan.length} kapanan · son 24 saatte Google: ${son24} · bu koşu: ${bugun.length}`,
  );
  if (kuru || bugun.length === 0) return;

  const anahtarMetni = ortam.GOOGLE_INDEXING_SA_JSON;
  let jeton = null;
  if (anahtarMetni) jeton = await googleErisimJetonu(JSON.parse(anahtarMetni));
  else console.warn('GOOGLE_INDEXING_SA_JSON yok: yalnız IndexNow gönderiliyor.');

  const indexNowTamam = await indexNowBildir(bugun.map((b) => b.url));
  let google = 0;
  let silinen = 0;
  let hata = 0;
  let kotaDoldu = false;
  for (const b of bugun) {
    let googleAt = null;
    let sonHata = null;
    const tur = b.durum === 'kapali'
      ? await sayfaDurumu(b.url).then(({ durum, konum }) => kapanisTuru(durum, konum, b.url))
      : 'URL_UPDATED';
    if (jeton && !kotaDoldu) {
      const r = await googleBildir(jeton, b.url, tur);
      if (r.kota) kotaDoldu = true;
      else if (r.hata) sonHata = r.hata;
      else googleAt = new Date().toISOString();
    }
    if (googleAt) google++;
    if (googleAt && tur === 'URL_DELETED') silinen++;
    if (sonHata) hata++;
    /* Google gönderilemediyse (kota/anahtar yok) durum yazılmıyor: sonraki koşuda yeniden denenecek. */
    if (!googleAt && jeton) continue;
    const { error: e } = await db.from('arama_motoru_bildirimleri').upsert({
      url: b.url,
      durum: b.durum,
      google_at: googleAt,
      indexnow_at: indexNowTamam ? new Date().toISOString() : null,
      bildirilen_lastmod: b.durum === 'acik' ? acik.get(b.url) || null : null,
      son_hata: sonHata,
      guncellendi_at: new Date().toISOString(),
    });
    if (e) throw new Error(`Bildirim kaydı yazılamadı: ${e.message}`);
  }
  console.log(
    `Google: ${google} gönderildi (${silinen} kaldırma)${kotaDoldu ? ' (günlük kota doldu, kalan sonraki koşuda)' : ''}, ${hata} hata · IndexNow: ${indexNowTamam ? 'kabul' : 'REDDEDİLDİ'}`,
  );
  if (hata > 0 && google === 0) process.exit(1);
}

if (process.argv[1]?.endsWith('arama-motoru-bildirimi.mjs')) {
  main().catch((e) => {
    console.error(`Arama motoru bildirimi başarısız: ${e.message}`);
    process.exit(1);
  });
}
