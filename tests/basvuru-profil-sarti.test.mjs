import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  BAŞVURUDA OKUL, BÖLÜM VE PROFİL FOTOĞRAFI ZORUNLU (20270224010000).
  Gerçek başvuruda (KVKK onaylı, internal/email_application, öğrencinin
  kendisi) eksik bilgi reddediliyor; takip kaydı ve sunucu işlemleri etkilenmiyor.
*/

const GOC = new URL('../supabase/migrations/20270224010000_basvuruda_okul_bolum_foto.sql', import.meta.url);
const EKSIK = '11111111-1111-4111-8111-111111111111';
const TAM = '22222222-2222-4222-8222-222222222222';
const FOTOSUZ = '33333333-3333-4333-8333-333333333333';
const ILAN = 'aaaaaaaa-0000-4000-8000-000000000001';
const ILAN2 = 'aaaaaaaa-0000-4000-8000-000000000002';
let db;

async function olarak(kimlik, sql, params = []) {
  await db.exec('set role authenticated');
  await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try { return await db.query(sql, params); } finally { await db.exec('reset role; reset request.jwt.claim.sub'); }
}
const basvur = (kim, ilan, yontem = 'internal', riza = true) => olarak(kim,
  `insert into public.applications (listing_id, student_id, application_method, contact_share_consent_at) values ($1, $2, $3::application_method, ${riza ? 'now()' : 'null'})`,
  [ilan, kim, yontem]);

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
    grant usage on schema public to authenticated;
    create type application_method as enum ('internal', 'external', 'email_application');
    create table public.profiles (id uuid primary key, avatar_url text);
    create table public.student_profiles (id uuid primary key, university text, department text);
    create table public.social_profiles (profile_id uuid primary key, avatar_path text);
    create table public.applications (id serial primary key, listing_id uuid, student_id uuid, application_method application_method,
      contact_share_consent_at timestamptz, unique (listing_id, student_id));
    grant insert, select on public.applications to authenticated;
    grant usage on sequence public.applications_id_seq to authenticated;
    insert into public.profiles values ('${EKSIK}', null), ('${TAM}', null), ('${FOTOSUZ}', null);
    insert into public.student_profiles values ('${EKSIK}', '  ', null), ('${TAM}', 'İTÜ', 'Bilgisayar Mühendisliği'), ('${FOTOSUZ}', 'ODTÜ', 'Fizik');
    insert into public.social_profiles values ('${TAM}', 'avatar/tam.webp'), ('${FOTOSUZ}', null);
  `);
  await db.exec(await readFile(GOC, 'utf8'));
});

test('eksik okul, bölüm ve fotoğraf: gerçek başvuru reddediliyor, eksikler adıyla yazıyor', async () => {
  await assert.rejects(basvur(EKSIK, ILAN), /Başvuru için profilinde okul, bölüm, profil fotoğrafı gerekli/);
  await assert.rejects(basvur(FOTOSUZ, ILAN), /profil fotoğrafı gerekli/);
  await assert.rejects(basvur(FOTOSUZ, ILAN, 'email_application'), /profil fotoğrafı/);
});

test('tam profil başvurabiliyor; fotoğraf profiles.avatar_url’den de sayılıyor', async () => {
  await basvur(TAM, ILAN);
  await db.exec(`update public.profiles set avatar_url = 'https://ornek/foto.jpg' where id = '${FOTOSUZ}'`);
  await basvur(FOTOSUZ, ILAN2);
  const n = (await db.query('select count(*)::int n from public.applications')).rows[0].n;
  assert.equal(n, 2);
});

test('takip kaydı (dış ilan, onaysız) ve sunucu işlemleri etkilenmiyor', async () => {
  await basvur(EKSIK, ILAN, 'external', false);
  await db.query(`insert into public.applications (listing_id, student_id, application_method, contact_share_consent_at)
                  values ($1, $2, 'internal', now())`, [ILAN2, EKSIK]);
  const n = (await db.query(`select count(*)::int n from public.applications where student_id = '${EKSIK}'`)).rows[0].n;
  assert.equal(n, 2);
});

test('başkası adına ekleme kuralı atlatamıyor ama kural yalnız kendi başvurusunda çalışıyor', async () => {
  /* auth.uid() farklı: kural uygulanmıyor (RLS bu tabloda başkası adına eklemeyi zaten engelliyor). */
  const r = readFileSync(GOC, 'utf8');
  assert.match(r, /auth\.uid\(\) <> new\.student_id/);
  for (const y of r.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.ok(!y.includes(';'), y.slice(0, 60));
});

test('arayüz: pencerede okul/bölüm ve fotoğraf zorunlu, eksikse gönder kapalı', () => {
  const d = readFileSync(new URL('../src/components/ApplyDialog.tsx', import.meta.url), 'utf8');
  assert.match(d, /profilEksikleri\.length > 0/);
  assert.match(d, /Okulu ve bölümü kaydet/);
  assert.match(d, /Başvuru için gerekli; şirket seni fotoğrafınla görür/);
  assert.doesNotMatch(d, /eklemeden de başvurabilirsin/);
  const a = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.match(a, /onOkulBolumKaydet=\{/);
});
