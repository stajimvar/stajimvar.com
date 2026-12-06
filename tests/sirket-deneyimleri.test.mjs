import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  ŞİRKET DENEYİMLERİ (20270212010000) — gerçek Postgres (PGlite), üretime dokunmadan.

  Güvenlik incelemesinin üç bulgusu burada kilitli:
    1) şikâyet politikası RLS'e takılıp her şikâyeti reddetmiyor,
    2) yönetici kararı gördüğü sürüme bağlı (yarışta eski metin yayınlanmıyor),
    3) yalnız ÖĞRENCİ rolündeki hesap deneyim yazabiliyor.
  Ayrıca: herkese açık listede yazar kimliği yok, yönetici uçları anonim
  ve öğrenciye kapalı, düzenleme yeniden incelemeye düşürüyor.
*/

const GOC = new URL('../supabase/migrations/20270212010000_sirket_deneyimleri.sql', import.meta.url);
const YONETICI = '11111111-1111-4111-8111-111111111111';
const OGRENCI = '22222222-2222-4222-8222-222222222222';
const OGRENCI2 = '33333333-3333-4333-8333-333333333333';
const SIRKETCI = '44444444-4444-4444-8444-444444444444';
const SIRKET = 'c0000000-0000-4000-8000-000000000001';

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

const DENEYIM = `insert into public.sirket_deneyimleri (company_id, iliski, puan, baslik, metin)
  values ($1, 'stajyer', 4, 'Öğretici bir yaz stajı', 'Ekip yardımseverdi, gerçek projelerde çalıştım ve çok şey öğrendim.') returning id`;

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin;
    create schema auth;
    grant usage on schema auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated, service_role;

    create table public.profiles (id uuid primary key, role text not null);
    create table public.student_profiles (id uuid primary key);
    create table public.companies (id uuid primary key, name text not null, slug text not null);
    create table public.company_members (company_id uuid, user_id uuid);
    create function public.app_role() returns text language sql stable security definer set search_path = public
      as $$ select role from public.profiles where id = auth.uid() $$;
    create function public.is_admin() returns boolean language sql stable security definer set search_path = public
      as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
    create function public.is_company_member(uuid) returns boolean language sql stable security definer set search_path = public
      as $$ select exists (select 1 from public.company_members where company_id = $1 and user_id = auth.uid()) $$;
    grant execute on function public.app_role(), public.is_admin(), public.is_company_member(uuid) to anon, authenticated;

    insert into auth.users values ('${YONETICI}'), ('${OGRENCI}'), ('${OGRENCI2}'), ('${SIRKETCI}');
    insert into public.profiles values ('${YONETICI}', 'admin'), ('${OGRENCI}', 'student'), ('${OGRENCI2}', 'student'), ('${SIRKETCI}', 'company');
    insert into public.student_profiles values ('${OGRENCI}'), ('${OGRENCI2}'), ('${SIRKETCI}');
    insert into public.companies values ('${SIRKET}', 'Örnek Şirket', 'ornek-sirket');
  `);
  await db.exec(await readFile(GOC, 'utf8'));
});

test('öğrenci deneyim yazar; öğrenci profili olsa da şirket rolündeki hesap yazamaz', async () => {
  const r = await olarak('authenticated', OGRENCI, DENEYIM, [SIRKET]);
  assert.equal(r.rows.length, 1);
  await assert.rejects(olarak('authenticated', SIRKETCI, DENEYIM, [SIRKET]), /row-level security/);
});

test('yayında olmayan deneyim herkese açık listede yok; yayınlanınca var ve yazar kimliği dönmüyor', async () => {
  let l = (await olarak('anon', null, 'select public.sirket_deneyimleri_listele($1) as j', [SIRKET])).rows[0].j;
  assert.equal(l.deneyimler.length, 0);

  const y = (await olarak('authenticated', YONETICI, 'select public.yonetim_sirket_deneyimleri() as j')).rows[0].j;
  assert.equal(y.length, 1);
  await olarak('authenticated', YONETICI, 'select public.yonetim_sirket_deneyimi_karari($1, $2, $3)', [y[0].id, 'yayinla', y[0].guncel]);

  l = (await olarak('anon', null, 'select public.sirket_deneyimleri_listele($1) as j', [SIRKET])).rows[0].j;
  assert.equal(l.deneyimler.length, 1);
  assert.equal(l.ozet.adet, 1);
  assert.ok(!('yazar_id' in l.deneyimler[0]));
  assert.doesNotMatch(JSON.stringify(l), new RegExp(OGRENCI));
});

test('bulgu 1: başka bir öğrenci yayındaki deneyimi şikâyet edebiliyor (RLS her şikâyeti reddetmiyor)', async () => {
  const id = (await db.query('select id from public.sirket_deneyimleri limit 1')).rows[0].id;
  await olarak('authenticated', OGRENCI2, `insert into public.sirket_deneyim_sikayetleri (deneyim_id, neden) values ($1, 'yaniltici')`, [id]);
  const s = await db.query('select count(*)::int as n from public.sirket_deneyim_sikayetleri');
  assert.equal(s.rows[0].n, 1);
  await assert.rejects(
    olarak('authenticated', OGRENCI2, `insert into public.sirket_deneyim_sikayetleri (deneyim_id, neden) values ($1, 'hakaret')`, [id]),
    /duplicate key/,
  );
  /* Şikâyet eden, deneyim satırını yine de doğrudan okuyamıyor. */
  const g = await olarak('authenticated', OGRENCI2, 'select count(*)::int as n from public.sirket_deneyimleri');
  assert.equal(g.rows[0].n, 0);
});

test('yayında olmayan deneyim şikâyet edilemiyor', async () => {
  await db.exec(`update public.sirket_deneyimleri set durum = 'beklemede'`);
  const id = (await db.query('select id from public.sirket_deneyimleri limit 1')).rows[0].id;
  await assert.rejects(
    olarak('authenticated', YONETICI, `insert into public.sirket_deneyim_sikayetleri (deneyim_id, neden) values ($1, 'diger')`, [id]),
    /row-level security/,
  );
});

test('bulgu 2: yazar yönetici incelerken metni değiştirirse eski sürüme verilen karar uygulanmıyor', async () => {
  const y = (await olarak('authenticated', YONETICI, 'select public.yonetim_sirket_deneyimleri() as j')).rows[0].j;
  const eski = y[0];
  await new Promise((r) => setTimeout(r, 5));
  await olarak('authenticated', OGRENCI, `update public.sirket_deneyimleri set metin = 'Sonradan değiştirilmiş, yöneticinin okumadığı yeni bir metin burada duruyor.' where id = $1`, [eski.id]);
  await assert.rejects(
    olarak('authenticated', YONETICI, 'select public.yonetim_sirket_deneyimi_karari($1, $2, $3)', [eski.id, 'yayinla', eski.guncel]),
    /incelerken değişti/,
  );
  const d = (await db.query('select durum from public.sirket_deneyimleri where id = $1', [eski.id])).rows[0];
  assert.equal(d.durum, 'beklemede');
});

test('yazar düzenleyince yayındaki deneyim yeniden incelemeye düşüyor; durumu kendisi değiştiremiyor', async () => {
  const id = (await db.query('select id from public.sirket_deneyimleri limit 1')).rows[0].id;
  const g = (await db.query('select updated_at from public.sirket_deneyimleri where id = $1', [id])).rows[0].updated_at;
  await olarak('authenticated', YONETICI, 'select public.yonetim_sirket_deneyimi_karari($1, $2, $3)', [id, 'yayinla', g]);
  await olarak('authenticated', OGRENCI, `update public.sirket_deneyimleri set puan = 2 where id = $1`, [id]);
  assert.equal((await db.query('select durum from public.sirket_deneyimleri where id = $1', [id])).rows[0].durum, 'beklemede');
  await assert.rejects(
    olarak('authenticated', OGRENCI, `update public.sirket_deneyimleri set durum = 'yayinda' where id = $1`, [id]),
    /permission denied/,
  );
});

test('yönetici uçları öğrenciye ve anonim kullanıcıya kapalı', async () => {
  await assert.rejects(olarak('authenticated', OGRENCI, 'select public.yonetim_sirket_deneyimleri()'), /Yetkisiz/);
  await assert.rejects(olarak('anon', null, 'select public.yonetim_sirket_deneyimleri()'), /permission denied/);
  await assert.rejects(olarak('anon', null, 'select public.ogrenci_hesabi_mi()'), /permission denied/);
  await assert.rejects(olarak('anon', null, 'select public.sirket_deneyimi_yayinda_mi(gen_random_uuid())'), /permission denied/);
});

test('göç yorum bloklarında noktalı virgül yok; arayüz karara sürümü geçiriyor', () => {
  const goc = readFileSync(GOC, 'utf8');
  for (const blok of goc.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
  const ui = readFileSync(new URL('../src/components/yonetim/DeneyimOnaylari.tsx', import.meta.url), 'utf8');
  assert.match(ui, /yonetimDeneyimKarari\(d\.id, d\.guncel,/);
});
