import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

/*
  GÜNLÜK ÖLÇÜM (20270216010000) — gerçek Postgres (PGlite). Tanımlar
  haftalık ölçümle aynı: kurucu ayrı, ekip başvurusu sayılmıyor, gün
  İstanbul saatiyle, boş gün sıfırla geliyor, yalnız yönetici.
*/
const GOC = new URL('../supabase/migrations/20270216010000_gunluk_olcum.sql', import.meta.url);
const YONETICI = '11111111-1111-4111-8111-111111111111';
const OGRENCI = '22222222-2222-4222-8222-222222222222';
const KURUCU = '32065e10-e4b8-4158-b136-c918c6b1ec05';
const DIS = 'd0000000-0000-4000-8000-000000000001';
let db;

async function olarak(rol, kimlik, sql) {
  await db.exec(`set role ${rol}`);
  if (kimlik) await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try { return await db.query(sql); } finally { await db.exec('reset role; reset request.jwt.claim.sub'); }
}

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    create table public.profiles (id uuid primary key, role text, created_at timestamptz default now());
    create function public.is_admin() returns boolean language sql stable security definer set search_path = public
      as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
    grant execute on function public.is_admin() to anon, authenticated;
    create table public.listings (id uuid primary key default gen_random_uuid(), company_id uuid, origin text, created_at timestamptz default now());
    create table public.applications (id serial, listing_id uuid, student_id uuid, application_method text, applied_at timestamptz);
    insert into public.profiles (id, role, created_at) values ('${YONETICI}', 'admin', now() - interval '90 days'), ('${OGRENCI}', 'student', now());
    insert into public.listings (id, company_id, origin, created_at) values
      ('a0000000-0000-4000-8000-000000000001', '${KURUCU}', 'internal', now() - interval '90 days'),
      ('a0000000-0000-4000-8000-000000000002', '${DIS}', 'employer_posted', now());
    insert into public.applications (listing_id, student_id, application_method, applied_at) values
      ('a0000000-0000-4000-8000-000000000001', '${OGRENCI}', 'internal', now()),
      ('a0000000-0000-4000-8000-000000000002', '${OGRENCI}', 'internal', now()),
      ('a0000000-0000-4000-8000-000000000002', '${OGRENCI}', 'external', now() - interval '3 days'),
      ('a0000000-0000-4000-8000-000000000002', '${YONETICI}', 'internal', now());
  `);
  await db.exec(await readFile(GOC, 'utf8'));
});

test('gün gün sayım: kurucu ayrı, ekip başvurusu yok, boş gün sıfır', async () => {
  const g = (await olarak('authenticated', YONETICI, 'select public.yonetim_gunluk_olcum(14) as j')).rows[0].j;
  assert.equal(g.length, 14);
  const bugun = g[0];
  assert.equal(bugun.yeniOgrenci, 1);
  assert.equal(bugun.basvuruDis, 1, 'yönetici başvurusu sayılmamalı');
  assert.equal(bugun.basvuruKurucu, 1);
  assert.equal(bugun.disIsverenIlan, 1);
  assert.equal(g.reduce((a, x) => a + x.yonlendirme, 0), 1);
  assert.ok(g.slice(4).every((x) => x.basvuruDis === 0 && x.yeniOgrenci === 0));
});

test('dönem 7–60 arasında sınırlanıyor', async () => {
  assert.equal((await olarak('authenticated', YONETICI, 'select public.yonetim_gunluk_olcum(500) as j')).rows[0].j.length, 60);
  assert.equal((await olarak('authenticated', YONETICI, 'select public.yonetim_gunluk_olcum(1) as j')).rows[0].j.length, 7);
});

test('yalnız yönetici', async () => {
  await assert.rejects(olarak('authenticated', OGRENCI, 'select public.yonetim_gunluk_olcum(14)'), /yalnizca yonetici/);
  await assert.rejects(olarak('anon', null, 'select public.yonetim_gunluk_olcum(14)'), /permission denied/);
});

test('göç yorumlarında noktalı virgül yok', async () => {
  const goc = await readFile(GOC, 'utf8');
  for (const blok of goc.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});
