import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { KURALLAR, ilanlariSuz } from '../src/lib/ilan-kalitesi.mjs';

/*
  İLAN KALİTE KONTROLÜ (20270213010000) — gerçek Postgres (PGlite).
  Her kuralın yakaladığı ilan, site içi ilanın adres/doğrulama kuralından
  muaf olması, sıralama, salt okuma ve yetki.
*/

const GOC = new URL('../supabase/migrations/20270213010000_ilan_kalitesi.sql', import.meta.url);
const YONETICI = '11111111-1111-4111-8111-111111111111';
const OGRENCI = '22222222-2222-4222-8222-222222222222';
const UZUN = 'x'.repeat(250);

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

    create table public.profiles (id uuid primary key, role text not null);
    create function public.is_admin() returns boolean language sql stable security definer set search_path = public
      as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
    grant execute on function public.is_admin() to anon, authenticated;
    insert into public.profiles values ('${YONETICI}', 'admin'), ('${OGRENCI}', 'student');

    create type listing_origin as enum ('scraped', 'internal', 'manual', 'employer_posted');
    create type application_method as enum ('email_application', 'external', 'internal');
    create type listing_status as enum ('draft', 'published', 'closed', 'archived');
    create table public.companies (id uuid primary key default gen_random_uuid(), name text);
    create table public.listings (
      id uuid primary key default gen_random_uuid(), company_id uuid, title text not null,
      origin listing_origin not null default 'scraped', application_method application_method not null default 'external',
      status listing_status not null default 'published', application_deadline date, description text,
      apply_url text, source_url text, source_verified_at timestamptz, source_checked_at timestamptz,
      consecutive_failures int default 0, source_status text, kaynak_durumu text,
      city text, country_code text, uzaktan boolean
    );
    insert into public.companies (id, name) values ('c0000000-0000-4000-8000-000000000001', 'Örnek');
    insert into public.listings (title, company_id, application_deadline, description, apply_url, source_verified_at, city, application_method, origin, status, consecutive_failures, source_status) values
      ('temiz',         'c0000000-0000-4000-8000-000000000001', null,                          '${UZUN}', 'https://a', now(),                     'İstanbul', 'external', 'scraped', 'published', 0, 'acik'),
      ('gecmis',        null, current_date - 3,                                               '${UZUN}', 'https://a', now(),                     'İstanbul', 'external', 'scraped', 'published', 0, 'acik'),
      ('adressiz',      null, null,                                                           '${UZUN}', null,        now(),                     'İstanbul', 'external', 'manual',  'published', 0, null),
      ('erisilemeyen',  null, null,                                                           '${UZUN}', 'https://a', now() - interval '20 days', 'İstanbul', 'external', 'scraped', 'published', 4, 'erisilemedi'),
      ('site ici',      null, null,                                                           '${UZUN}', null,        null,                      'İstanbul', 'internal', 'employer_posted', 'published', 0, null),
      ('kisa konumsuz', null, null,                                                           'kısa',    'https://a', now(),                     null,       'external', 'scraped', 'published', 0, 'acik'),
      ('kapali gecmis', null, current_date - 30,                                              'kısa',    null,        null,                      null,       'external', 'scraped', 'closed',    9, 'erisilemedi');
  `);
  await db.exec(await readFile(GOC, 'utf8'));
});

const kalite = async () => (await olarak('authenticated', YONETICI, 'select public.yonetim_ilan_kalitesi() as j')).rows[0].j;

test('her kural doğru ilanı yakalıyor; kapalı ilan sayılmıyor', async () => {
  const k = await kalite();
  assert.equal(k.yayinda, 6);
  const sorun = Object.fromEntries(k.ilanlar.map((i) => [i.baslik, i.sorunlar]));
  assert.ok(!('temiz' in sorun));
  assert.ok(!('kapali gecmis' in sorun), 'kapalı ilan listede olmamalı');
  assert.deepEqual(sorun.gecmis, ['son_tarih_gecti']);
  assert.deepEqual(sorun.adressiz, ['basvuru_yolu_yok']);
  assert.deepEqual(sorun.erisilemeyen, ['erisilemiyor', 'ardisik_hata', 'dogrulama_eski']);
  assert.deepEqual(sorun['kisa konumsuz'], ['kisa_aciklama', 'konumsuz']);
  assert.equal(k.sorunlu, 4);
  assert.equal(k.kurallar.son_tarih_gecti, 1);
});

test('site içi başvurulu ilan adres ve doğrulama kurallarından muaf', async () => {
  const k = await kalite();
  assert.ok(!k.ilanlar.some((i) => i.baslik === 'site ici'));
});

test('sıralama: önce kritik, sonra uyarı, sonra bilgi', async () => {
  const k = await kalite();
  assert.deepEqual(k.ilanlar.map((i) => i.baslik), ['adressiz', 'gecmis', 'erisilemeyen', 'kisa konumsuz']);
});

test('salt okuma: ilanlar değişmiyor', async () => {
  const once = (await db.query('select count(*)::int n from public.listings where status = \'published\'')).rows[0].n;
  await kalite();
  const sonra = (await db.query('select count(*)::int n from public.listings where status = \'published\'')).rows[0].n;
  assert.equal(sonra, once);
});

test('yönetici dışına kapalı', async () => {
  await assert.rejects(olarak('authenticated', OGRENCI, 'select public.yonetim_ilan_kalitesi()'), /Yetkisiz/);
  await assert.rejects(olarak('anon', null, 'select public.yonetim_ilan_kalitesi()'), /permission denied/);
});

test('arayüz etiketleri sunucu kurallarıyla aynı kümede; süzgeç çalışıyor', () => {
  const goc = readFileSync(GOC, 'utf8');
  for (const k of KURALLAR) assert.ok(goc.includes(`'${k.kod}'`), k.kod);
  const l = [{ baslik: 'A', sirket: 'X', sorunlar: ['konumsuz'] }, { baslik: 'B', sirket: 'Y', sorunlar: ['son_tarih_gecti'] }];
  assert.deepEqual(ilanlariSuz(l, { kural: 'son_tarih_gecti' }).map((x) => x.baslik), ['B']);
  assert.deepEqual(ilanlariSuz(l, { arama: 'x' }).map((x) => x.baslik), ['A']);
  for (const blok of goc.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});
