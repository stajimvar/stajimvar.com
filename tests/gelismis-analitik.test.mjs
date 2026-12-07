import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  GELİŞMİŞ ANALİTİK (20270223010000) — gerçek Postgres (PGlite).
  Yetki, kaynak grupları, huni, yönetici oturumunun dışarıda kalması,
  yönlendirmenin başvuru sayılmaması, şehir k-anonimliği, ilan tablosu,
  önceki dönem karşılaştırmasının ölçüm sınırı ve yonetim_trafik hunisi.
*/

const GOC = new URL('../supabase/migrations/20270223010000_gelismis_analitik.sql', import.meta.url);
const YONETICI = '11111111-1111-4111-8111-111111111111';
const OGRENCI = '22222222-2222-4222-8222-222222222222';
const SIRKET = 'c0000000-0000-4000-8000-000000000001';
const ILAN_IC = 'aaaaaaaa-0000-4000-8000-000000000001';
const ILAN_DIS = 'bbbbbbbb-0000-4000-8000-000000000002';
let db;

async function olarak(rol, kimlik, sql, params = []) {
  await db.exec(`set role ${rol}`);
  if (kimlik) await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try { return await db.query(sql, params); } finally { await db.exec('reset role; reset request.jwt.claim.sub'); }
}
const analitik = async (donem) => (await olarak('authenticated', YONETICI, 'select public.yonetim_analitik($1) r', [donem])).rows[0].r;

/* Olay: oturum, tür, yol, kaynak, şehir, ülke, kaç saat önce. */
const OLAYLAR = [
  /* o1: Google'dan, iç ilana bakıp başvuru başlattı (İstanbul) */
  ['o1', 'girdi', '/', 'google.com', 'Istanbul', 'TR', 30],
  ['o1', 'sayfa', '/ilan/yazilim-stajyeri-aaaaaaaa', 'doğrudan', 'Istanbul', 'TR', 29.9],
  ['o1', 'basvuru_basladi', '/ilan/yazilim-stajyeri-aaaaaaaa', 'doğrudan', 'Istanbul', 'TR', 29.8],
  /* o2: ChatGPT'den, dış ilana bakıp yönlendirildi (İstanbul) */
  ['o2', 'girdi', '/ilan/pazarlama-stajyeri-bbbbbbbb', 'chatgpt.com', 'İstanbul', 'TR', 20],
  ['o2', 'dis_basvuru', '/ilan/pazarlama-stajyeri-bbbbbbbb?ref=x', 'doğrudan', 'İstanbul', 'TR', 19.9],
  /* o3: Instagram, yalnız ana sayfa (Ankara) */
  ['o3', 'girdi', '/', 'l.instagram.com', 'Ankara', 'TR', 10],
  /* o4: doğrudan, dış ilana bakıp çıktı (Istanbul) */
  ['o4', 'girdi', '/ilan/pazarlama-stajyeri-bbbbbbbb', null, 'Istanbul', 'TR', 5],
  ['o4', 'cikti', '/ilan/pazarlama-stajyeri-bbbbbbbb', null, 'Istanbul', 'TR', 4.9],
  /* o5: Google ile giriş dönüşü (accounts.google.com) → doğrudan, Ankara */
  ['o5', 'girdi', '/', 'accounts.google.com', 'Ankara', 'TR', 3],
  /* o6: Karaman'dan tek ziyaret (k-anonimlik: Diğer şehirler) */
  ['o6', 'girdi', '/', 'com.linkedin.android', 'Karaman', 'TR', 2],
  /* o7: Ankara, e-postadan */
  ['o7', 'girdi', '/', 'com.google.android.gm', 'Ankara', 'TR', 1],
  /* yönetici oturumu: sayılmamalı */
  ['oy', 'girdi', '/ilan/yazilim-stajyeri-aaaaaaaa', 'doğrudan', 'Istanbul', 'TR', 6, YONETICI],
  ['oy', 'dis_basvuru', '/ilan/yazilim-stajyeri-aaaaaaaa', 'doğrudan', 'Istanbul', 'TR', 5.9],
  /* yalnız çıkış olayı olan oturum: ziyaret sayılmaz */
  ['oc', 'cikti', '/', null, 'Istanbul', 'TR', 2],
];

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    create table public.profiles (id uuid primary key, role text);
    create function public.is_admin() returns boolean language sql stable security definer set search_path = public
      as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
    grant execute on function public.is_admin() to anon, authenticated;
    insert into public.profiles values ('${YONETICI}', 'admin'), ('${OGRENCI}', 'student');
    /* Canlıdaki tanımın aynısı (20270215010000). */
    create function public.arama_motoru_mu(p_kaynak text) returns boolean language sql immutable as $$
      select case
        when p_kaynak is null then false
        when lower(p_kaynak) = 'com.google.android.googlequicksearchbox' then true
        when lower(p_kaynak) like 'com.%' then false
        when lower(p_kaynak) ~ '^(accounts|mail|gemini|docs|drive|play|support|myaccount|translate)\\.' then false
        else lower(p_kaynak) ~ '(^|\\.)(google|bing|yandex|duckduckgo|ecosia|baidu|startpage|qwant)\\.[a-z.]+$'
          or lower(p_kaynak) ~ '(^|\\.)search\\.(yahoo|brave)\\.[a-z.]+$'
      end $$;
    create table public.site_olaylari (id bigserial primary key, oturum text, tur text, yol text, baslik text, kaynak text,
      sehir text, ulke text, cihaz text, kullanici_id uuid, olustu_at timestamptz not null default now());
    create type application_method as enum ('internal', 'external');
    create table public.companies (id uuid primary key, name text);
    create table public.listings (id uuid primary key, company_id uuid, title text, application_method application_method, apply_url text);
    create table public.applications (id serial, listing_id uuid, student_id uuid, applied_at timestamptz default now());
    insert into public.companies values ('${SIRKET}', 'Örnek Şirket');
    insert into public.listings values ('${ILAN_IC}', '${SIRKET}', 'Yazılım Stajyeri', 'internal', null),
      ('${ILAN_DIS}', '${SIRKET}', 'Pazarlama Stajyeri', 'external', 'https://ornek.example/kariyer');
    insert into public.applications (listing_id, student_id, applied_at) values ('${ILAN_IC}', '${OGRENCI}', now() - interval '29 hours');
    /* Ölçüm başlangıcı: 40 gün önce tek bir eski olay (30 günlük karşılaştırma için yetmez, 7 günlük için yeter). */
    insert into public.site_olaylari (oturum, tur, yol, kaynak, olustu_at) values ('eski', 'girdi', '/', 'google.com', now() - interval '40 days');
  `);
  for (const [oturum, tur, yol, kaynak, sehir, ulke, saat, kullanici] of OLAYLAR) {
    await db.query(
      `insert into public.site_olaylari (oturum, tur, yol, kaynak, sehir, ulke, kullanici_id, olustu_at)
       values ($1, $2, $3, $4, $5, $6, $7, now() - ($8::float8 * interval '1 hour'))`,
      [oturum, tur, yol, kaynak, sehir, ulke, kullanici ?? null, saat],
    );
  }
  await db.exec(await readFile(GOC, 'utf8'));
});

test('yetki: yalnız yönetici; anonim ve öğrenci erişemiyor; iç işlev kapalı', async () => {
  await assert.rejects(olarak('authenticated', OGRENCI, `select public.yonetim_analitik('yedi')`), /yalnizca yonetici/);
  await assert.rejects(olarak('anon', null, `select public.yonetim_analitik('yedi')`), /permission denied/);
  await assert.rejects(olarak('authenticated', YONETICI, `select public.analitik_pencere(now() - interval '1 day', now())`), /permission denied/);
});

test('kaynak grupları', async () => {
  const g = async (k) => (await db.query('select public.analitik_kaynak_grubu($1) g', [k])).rows[0].g;
  const beklenen = {
    'google.com': 'google', 'com.google.android.googlequicksearchbox': 'google', 'accounts.google.com': 'dogrudan',
    'doğrudan': 'dogrudan', chatgpt: 'diger', 'chatgpt.com': 'chatgpt', 'chat.openai.com': 'chatgpt',
    'l.instagram.com': 'instagram', 'com.instagram.android': 'instagram', 'linkedin.com': 'linkedin', 'com.linkedin.android': 'linkedin',
    'lnkd.in': 'linkedin', 'bing.com': 'arama_diger', 'cr.m365copilotapp.svc.cloud.microsoft': 'yapay_zeka_diger',
    'gemini.google.com': 'yapay_zeka_diger', 'com.google.android.gm': 'eposta', 'mail.google.com': 'eposta',
    'facebook.com': 'sosyal_diger', 'mezun.kapadokya.edu.tr': 'diger',
  };
  for (const [k, v] of Object.entries(beklenen)) assert.equal(await g(k), v, k);
  assert.equal(await g(null), 'dogrudan');
});

test('7 gün: ziyaret, görüntüleme, huni; yönetici ve yalnız-çıkış oturumu sayılmıyor; yönlendirme başvuru değil', async () => {
  const r = await analitik('yedi');
  const s = r.simdi;
  assert.equal(s.ziyaret, 7, 'o1–o7; yönetici (oy) ve yalnız çıkış (oc) hariç');
  assert.equal(s.sayfaGoruntuleme, 8);
  assert.equal(s.ilanGoruntuleme, 3, 'o1 sayfa, o2 girdi, o4 girdi');
  assert.equal(s.ilanGorenZiyaret, 3);
  assert.equal(s.basvuruTiklamasi, 2, 'o1 başlattı + o2 yönlendirildi; yöneticinin tıklaması yok');
  assert.equal(s.tiklayanZiyaret, 2);
  assert.equal(s.yonlendirme, 1);
  assert.equal(s.yonlendirilenZiyaret, 1);
  assert.equal(s.siteIciBaslatan, 1);
  assert.equal(s.siteIciBasvuru, 1, 'yalnız applications tablosundaki gerçek başvuru');
  assert.equal(Number(s.hemenCikma), Number((6 / 7).toFixed(4)), 'yalnız o1 birden çok sayfa gördü');
});

test('kaynak tablosu ziyaret ve başvuru performansıyla', async () => {
  const r = await analitik('yedi');
  const k = Object.fromEntries(r.kaynaklar.map((x) => [x.grup, x]));
  assert.equal(k.dogrudan.ziyaret, 2, 'o4 (boş) + o5 (Google ile giriş dönüşü)');
  assert.equal(k.google.ziyaret, 1);
  assert.equal(k.google.tiklayan, 1);
  assert.equal(k.chatgpt.yonlendirilen, 1);
  assert.equal(k.instagram.ziyaret, 1);
  assert.equal(k.linkedin.ziyaret, 1);
  assert.equal(k.eposta.ziyaret, 1);
  assert.equal(r.kaynaklar.reduce((t, x) => t + x.ziyaret, 0), r.simdi.ziyaret, 'kaynaklar toplamı ziyarete eşit');
  assert.ok(k.dogrudan.alanlar.some((a) => a.ad === 'accounts.google.com'));
});

test('şehir: yazım farkları birleşiyor; 3’ten az ziyaretli şehir “Diğer şehirler”', async () => {
  const r = await analitik('yedi');
  const s = Object.fromEntries(r.sehirler.map((x) => [x.ad, x]));
  const ist = s.Istanbul ?? s['İstanbul'];
  assert.equal(ist.ziyaret, 3, 'Istanbul + İstanbul');
  assert.equal(ist.tiklayan, 2);
  assert.equal(s.Ankara.ziyaret, 3);
  assert.ok(!s.Karaman, 'tek ziyaretli şehir adıyla görünmüyor');
  assert.equal(s['Diğer şehirler'].ziyaret, 1);
  assert.equal(r.sehirler.at(-1).ad, 'Diğer şehirler', 'birleşik satır en sonda');
});

test('ilan tablosu: ilan kimliğiyle eşleşiyor, sorgu dizesi aynı ilan sayılıyor, site içi başvuru ayrı', async () => {
  const r = await analitik('yedi');
  const dis = r.ilanlar.find((i) => i.baslik === 'Pazarlama Stajyeri');
  assert.equal(dis.goruntuleme, 2);
  assert.equal(dis.goren, 2);
  assert.equal(dis.yonlendirme, 1);
  assert.equal(dis.siteIciBasvuru, 0);
  assert.equal(dis.disBasvuru, true);
  assert.equal(dis.sirket, 'Örnek Şirket');
  const ic = r.ilanlar.find((i) => i.baslik === 'Yazılım Stajyeri');
  assert.equal(ic.tiklama, 1);
  assert.equal(ic.siteIciBasvuru, 1);
  assert.equal(ic.disBasvuru, false);
  assert.ok(r.ilanlar.length <= 10);
});

test('karşılaştırma: ölçüm başlangıcından önceye düşen dönemde yok (null), sıfır değil', async () => {
  const yedi = await analitik('yedi');
  assert.equal(yedi.karsilastirma, true);
  assert.ok(yedi.onceki && typeof yedi.onceki.ziyaret === 'number');
  assert.equal(yedi.oncekiTiklamaGecerli, false, 'tıklama ölçümü önceki dönemde yoktu');
  const otuz = await analitik('otuz');
  assert.equal(otuz.karsilastirma, false);
  assert.equal(otuz.onceki, null);
  const doksan = await analitik('doksan');
  assert.equal(doksan.onceki, null);
  assert.equal(doksan.egilim.length, 90);
  const bugun = await analitik('bugun');
  assert.ok(bugun.egilim.length >= 1 && bugun.egilim.length <= 24);
  assert.match(bugun.egilim[0].etiket, /^00:00$/);
});

test('yonetim_trafik hunisinin son adımı artık başvuru olaylarını sayıyor', async () => {
  const r = (await olarak('authenticated', YONETICI, `select public.yonetim_trafik('yedi') r`)).rows[0].r;
  assert.equal(r.huni.at(-1).ad, 'Başvuruya gitti');
  assert.ok(r.huni.at(-1).adet >= 2, 'eskiden hep 0 gösteriyordu');
});

test('göç: yorumlarda noktalı virgül yok, veri silme/tablo yok', () => {
  const goc = readFileSync(GOC, 'utf8');
  for (const y of goc.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.ok(!y.includes(';'), y.slice(0, 60));
  const kod = goc.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /\b(delete|truncate|drop table|insert into|update public)\b/i);
});
