import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { aramaMotoruMu } from '../src/lib/arama-motoru.mjs';

/*
  CONTROL CENTER SİSTEM MODÜLLERİ (20270215010000) — gerçek Postgres (PGlite).
  Otomasyon izi, SEO (arama motoru tanımı), güvenlik ve veritabanı uçları
  derleniyor, gerçek tablolardan okuyor, yönetici dışına kapalı.
*/

const GOC = new URL('../supabase/migrations/20270215010000_kontrol_merkezi_sistem.sql', import.meta.url);
/* 20270318010000: eşleşme özeti izi yeni tablolardan, yeniden deneme beklentisi 4 saat. */
const IZLER = new URL('../supabase/migrations/20270318010000_otomasyon_izleri.sql', import.meta.url);
/* 20270319010000: Brave işi kapandı, Keşif radarı satırı panelden kalktı. */
const RADARSIZ = new URL('../supabase/migrations/20270319010000_kesif_radari_panelden.sql', import.meta.url);
const YONETICI = '11111111-1111-4111-8111-111111111111';
const OGRENCI = '22222222-2222-4222-8222-222222222222';
let db;

async function olarak(rol, kimlik, sql, params = []) {
  await db.exec(`set role ${rol}`);
  if (kimlik) await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub');
  }
}
const yonetici = async (f) => (await olarak('authenticated', YONETICI, `select public.${f} as j`)).rows[0].j;

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated;

    create table public.profiles (id uuid primary key, role text not null, full_name text);
    create function public.is_admin() returns boolean language sql stable security definer set search_path = public
      as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
    grant execute on function public.is_admin() to anon, authenticated;
    insert into public.profiles values ('${YONETICI}', 'admin', 'Yönetici'), ('${OGRENCI}', 'student', 'Öğrenci');
    create function public.yonetim_huni(integer) returns jsonb language sql as $$ select '{}'::jsonb $$;

    create table public.import_runs (id serial, started_at timestamptz, status text, created_count int);
    create table public.listings (id serial, source_checked_at timestamptz);
    create table public.employer_career_checks (slug text, url_denendi_at timestamptz);
    create table public.arama_motoru_bildirimleri (url text, durum text, son_hata text, guncellendi_at timestamptz);
    create table public.zamanlanmis_is_kayitlari (id serial, is_adi text, calisti_at timestamptz, islenen int);
    create table public.digest_runs (id serial, sent_at timestamptz, created_at timestamptz, last_error text);
    create table public.eslesme_eposta_kosulari (student_id uuid, gun date, sent_at timestamptz, last_error text, created_at timestamptz default now());
    create table public.universite_duyurulari (id serial, cekildi_at timestamptz);
    create table public.kampus_menuleri (id serial, cekildi_at timestamptz);
    create table public.job_discovery_signals (id serial, last_seen_at timestamptz);
    create table public.opportunities (id serial, source_checked_at timestamptz);
    create table public.site_olaylari (id serial, oturum text, tur text, yol text, kaynak text, olustu_at timestamptz);
    create table public.yonetim_islem_kayitlari (id serial, yonetici_id uuid, islem text, hedef_tur text, notu text, created_at timestamptz default now());
    create table public.acik_tablo (id int);
    alter table public.profiles enable row level security;

    insert into public.import_runs (started_at, status, created_count) values (now() - interval '20 minutes', 'ok', 2), (now() - interval '2 hours', 'failed', 0);
    insert into public.listings (source_checked_at) values (now() - interval '3 days');
    insert into public.zamanlanmis_is_kayitlari (is_adi, calisti_at, islenen) values ('ogrenci_ilan_bildirimleri', now() - interval '5 hours', 7),
      ('eslesme_epostasi', now() - interval '3 hours', 0), ('ilan_kontrollerini_yeniden_dene', now() - interval '5 hours', 0);
    insert into public.eslesme_eposta_kosulari (student_id, gun, sent_at, last_error) values
      ('${OGRENCI}', current_date, now() - interval '2 hours', null), ('${YONETICI}', current_date, null, 'x');
    insert into public.arama_motoru_bildirimleri values ('/ilan/a', 'acik', null, now()), ('/ilan/b', 'kapali', 'x', now());
    insert into public.site_olaylari (oturum, tur, yol, kaynak, olustu_at) values
      ('o1', 'girdi', '/rehber/staj-sigortasi', 'google.com', now() - interval '1 hour'),
      ('o1', 'sayfa', '/ilanlar', 'google.com', now() - interval '50 minutes'),
      ('o2', 'girdi', '/', 'com.google.android.gm', now() - interval '2 hours'),
      ('o3', 'girdi', '/ilanlar', 'doğrudan', now() - interval '3 hours'),
      ('o4', 'girdi', '/ilan/x', 'bing.com', now() - interval '1 day');
    insert into public.yonetim_islem_kayitlari (yonetici_id, islem, hedef_tur, notu) values ('${YONETICI}', 'kaynak_duraklat', 'kaynak', 'ölü adres');
  `);
  await db.exec(await readFile(GOC, 'utf8'));
  await db.exec(await readFile(IZLER, 'utf8'));
  await db.exec(await readFile(RADARSIZ, 'utf8'));
});

test('arama motoru tanımı SQL ve istemcide aynı; Gmail ve hesap sayfası arama değil', async () => {
  const ornekler = {
    'google.com': true, 'www.google.com.tr': true, 'bing.com': true, 'tr.search.yahoo.com': true,
    'com.google.android.googlequicksearchbox': true, 'yandex.com.tr': true, 'duckduckgo.com': true,
    'com.google.android.gm': false, 'accounts.google.com': false, 'gemini.google.com': false,
    'mail.google.com': false, 'instagram.com': false, 'doğrudan': false, 'l.facebook.com': false,
  };
  for (const [k, beklenen] of Object.entries(ornekler)) {
    const sql = (await db.query('select public.arama_motoru_mu($1) as v', [k])).rows[0].v;
    assert.equal(sql, beklenen, `SQL ${k}`);
    assert.equal(aramaMotoruMu(k), beklenen, `istemci ${k}`);
  }
});

test('otomasyon: son iz, gecikme ve izi olmayan iş', async () => {
  const l = Object.fromEntries((await yonetici('yonetim_otomasyonlar()')).map((x) => [x.kimlik, x]));
  assert.equal(l.kaynak_taramasi.durum, 'zamaninda');
  assert.equal(l.kaynak_taramasi.kosu24s, 2);
  assert.equal(l.kaynak_taramasi.basarisiz24s, 1);
  assert.equal(l.ilan_baglanti_kontrolu.durum, 'gecikmis', '3 gün önce = günlük iş gecikmiş');
  assert.equal(l.ogrenci_ilan_bildirimleri.durum, 'zamaninda');
  assert.equal(l.kampus_verisi.durum, 'iz_yok');
});

test('otomasyon izleri (20270318010000): eşleşme özeti yeni kayıttan, yeniden deneme 4 saat beklentisiyle', async () => {
  const l = Object.fromEntries((await yonetici('yonetim_otomasyonlar()')).map((x) => [x.kimlik, x]));
  /* Eski digest_runs boş; iz zamanlanmis_is_kayitlari'ndan geliyor. */
  assert.equal(l.eslesme_ozeti.durum, 'zamaninda');
  assert.equal(l.eslesme_ozeti.kosu24s, 1);
  assert.equal(l.eslesme_ozeti.islenen24s, 1, 'son 24 saatte gönderilen e-posta');
  assert.equal(l.eslesme_ozeti.basarisiz24s, 1, 'son 24 saatte hatalı e-posta');
  /* 5 saat önceki koşu: 15 dakikalık beklentide gecikmişti, 4 saatlikte (eşik 7 sa) zamanında. */
  assert.equal(l.ilan_kontrol_yeniden_dene.aralikSaat, 4);
  assert.equal(l.ilan_kontrol_yeniden_dene.durum, 'zamaninda');
});

test('Keşif radarı (Brave) panelden kalktı; diğer işler yerinde', async () => {
  const kimlikler = (await yonetici('yonetim_otomasyonlar()')).map((x) => x.kimlik);
  assert.ok(!kimlikler.includes('kesif_radari'));
  for (const k of ['kaynak_taramasi', 'eslesme_ozeti', 'ilan_kontrol_yeniden_dene', 'firsat_kaynak_kontrolu']) assert.ok(kimlikler.includes(k), k);
  const radar = readFileSync(new URL('../.github/workflows/kesif-radari.yml', import.meta.url), 'utf8');
  assert.doesNotMatch(radar, /^\s*schedule:/m, 'radar zamanlayıcısı kapalı');
  assert.doesNotMatch(radar, /secrets\.BRAVE_SEARCH_API_KEY/, 'Brave anahtarı verilmiyor');
});

test('SEO: Gmail oturumu organik sayılmıyor; giriş sayfası ve rehber', async () => {
  const s = await yonetici('yonetim_seo(30)');
  assert.equal(s.toplamOturum, 4);
  assert.equal(s.organikOturum, 2);
  assert.deepEqual(s.girisSayfalari.map((x) => x.ad).sort(), ['/ilan/x', '/rehber/staj-sigortasi']);
  assert.equal(s.rehber.organikGiris, 1);
  assert.equal(s.bildirim.acik, 1);
  assert.equal(s.bildirim.hatali, 1);
  assert.equal(s.gunluk.length, 30);
});

test('güvenlik: RLS kapalı tablo ve son yönetici işlemi görünüyor', async () => {
  const g = await yonetici('yonetim_guvenlik()');
  assert.ok(g.rlsKapali.includes('acik_tablo'));
  assert.ok(!g.rlsKapali.includes('profiles'));
  assert.ok(g.politikasizRls.includes('profiles'));
  assert.equal(g.yoneticiSayisi, 1);
  assert.equal(g.sonIslemler[0].yonetici, 'Yönetici');
});

test('veritabanı: tablo listesi ve boyut', async () => {
  const v = await yonetici('yonetim_veritabani()');
  assert.ok(v.toplamBoyut > 0);
  assert.ok(v.tablolar.some((t) => t.ad === 'listings'));
  assert.equal(v.sonGoc, null, 'göç tablosu yoksa uydurma sürüm yok');
});

test('dört uç yönetici dışına kapalı, huni anonime kapandı', async () => {
  for (const f of ['yonetim_otomasyonlar()', 'yonetim_seo(30)', 'yonetim_guvenlik()', 'yonetim_veritabani()']) {
    await assert.rejects(olarak('authenticated', OGRENCI, `select public.${f}`), /Yetkisiz/, f);
    await assert.rejects(olarak('anon', null, `select public.${f}`), /permission denied/, f);
  }
  await assert.rejects(olarak('anon', null, 'select public.yonetim_huni(7)'), /permission denied/);
});

test('göç yorumlarında noktalı virgül yok', () => {
  const goc = readFileSync(GOC, 'utf8');
  for (const blok of goc.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});
