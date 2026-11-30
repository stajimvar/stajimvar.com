import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { randomUUID } from 'node:crypto';
import { ilanIcinProfilEksikleri, ILAN_ICIN_ZORUNLU_PROFIL } from '../src/lib/ilan-icin-profil.mjs';

/*
  İLAN İÇİN ŞİRKET PROFİLİ ZORUNLU (20270129010000, 30 Kasım 2026)

  Arayüz: yeni ilan formu profilde logo, sektör, konum ve "şirket
  hakkında" dolmadan açılmıyor. Sunucu: aynı dört alan boşsa yayın
  kontrolü "düzeltme gerekiyor" döndürüyor.

  Sunucu kısmı izole PGlite'ta; kurulum tests/ilan-ulke-alani.test.mjs
  ile aynı (oradan alındı), ardından bu göç uygulanıyor.
*/

const GOC = new URL('../supabase/migrations/20261120010000_ilan_otomatik_kontrol.sql', import.meta.url);
const ULKE_GOCU = new URL('../supabase/migrations/20261213010000_ilan_ulke_alani.sql', import.meta.url);
const PROFIL_GOCU = new URL('../supabase/migrations/20270129010000_ilan_icin_sirket_profili_zorunlu.sql', import.meta.url);

const SAHIP = '11111111-1111-4111-8111-111111111111';
const YONETICI = '55555555-5555-4555-8555-555555555555';
const SIRKET = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const IYI_METIN =
  'Ekibimizde ürün geliştirme süreçlerine destek olacak bir stajyer arıyoruz. Staj süresince ' +
  'tasarım ve test aşamalarında deneyimli mühendislerle birlikte çalışacak, haftalık ekip ' +
  'toplantılarına katılacak ve gerçek projelerde sorumluluk alacaksın. Üniversitelerin ilgili ' +
  'bölümlerinde okuyan öğrencilerin başvurularını bekliyoruz.';

let db;

function iddia(kim) {
  if (kim === 'anon') return { role: 'anon' };
  if (kim === 'service_role') return { role: 'service_role' };
  return { role: 'authenticated', sub: kim };
}

async function olarak(kim, sql, params = []) {
  const rol = kim === 'anon' ? 'anon' : kim === 'service_role' ? 'service_role' : 'authenticated';
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify(iddia(kim))]);
  await db.query(`select set_config('test.yonetici', $1, false)`, [kim === YONETICI ? 'evet' : '']);
  await db.exec(`set role ${rol}`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec(`reset role`);
    await db.query(`select set_config('request.jwt.claims', '', false), set_config('test.yonetici', '', false)`);
  }
}

let sira = 0;
async function taslak(kim) {
  sira += 1;
  const [r] = await olarak(kim,
    `insert into public.listings (company_id, title, city, work_type, term, duration, is_paid, stipend_text,
                                  description, origin, status, gonderim_anahtari, country_code)
     values ($1, $2, 'İstanbul', 'On-site', 'All Year', '20 iş günü', true, 'Asgari staj ücreti', $3,
             'employer_posted', 'draft', $4, 'TR')
     returning id`,
    [SIRKET, `Profil Sınaması Stajyeri ${sira}`, IYI_METIN, randomUUID()]);
  return r.id;
}

const gonder = async (kim, id) =>
  (await olarak(kim, `select public.ilan_yayina_gonder($1) as s`, [id]))[0].s;

const kurallar = (g) => g.map((x) => x.kural);
const gerekceler = async (id) =>
  (await db.query(`select kontrol_gerekceleri, kontrol_kural_surumu from public.listings where id = $1`, [id])).rows[0];

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin;
    create schema auth;
    grant usage on schema auth to anon, authenticated, service_role;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub', '')::uuid $$;
    grant usage on schema public to anon, authenticated, service_role;

    create function public.is_admin() returns boolean language sql stable security definer
      set search_path = public as $$ select coalesce(current_setting('test.yonetici', true), '') = 'evet' $$;
    grant execute on function public.is_admin() to anon, authenticated, service_role;

    create type public.listing_status as enum ('draft', 'published', 'closed', 'archived');
    create type public.listing_origin as enum ('scraped', 'internal', 'manual', 'employer_posted');
    create type public.work_type as enum ('On-site', 'Hybrid', 'Remote');
    create type public.listing_term as enum ('Summer 2026', 'Long-term 2026', 'All Year');
    create type public.listing_category as enum ('Diger');
    create type public.application_method as enum ('internal', 'external', 'email_application');

    create table public.companies(
      id uuid primary key, name text, slug text, verified boolean not null default false,
      website_url text, hr_email text, vkn text, mersis text, claimed_at timestamptz,
      dogrulama_notu text, dogrulama_reddi_at timestamptz, updated_at timestamptz default now());
    create table public.company_members(
      company_id uuid, user_id uuid, recruiter_role text not null default 'Recruiter',
      is_owner boolean not null default false);
    create table public.company_claims(id uuid, company_id uuid, contact_name text, contact_title text,
      work_email text, note text, status text, created_at timestamptz);
    create table public.department_requests(id uuid, requested_department text, universite text,
      aciklama text, status text, created_at timestamptz);

    create function public.is_company_member(p uuid) returns boolean language sql stable security definer
      set search_path = public as $$
      select exists (select 1 from company_members where company_id = p and user_id = auth.uid()) $$;
    grant execute on function public.is_company_member(uuid) to authenticated;

    create table public.listings(
      id uuid primary key default gen_random_uuid(),
      company_id uuid not null references public.companies(id),
      title text not null, department text, work_type public.work_type not null default 'On-site',
      city text, mandatory_staj_accepted boolean, voluntary_staj_accepted boolean,
      is_paid boolean, stipend_text text, duration text,
      term public.listing_term not null default 'All Year', application_deadline date,
      min_grade_level text, required_skills text[] not null default '{}',
      preferred_skills text[] not null default '{}', description text,
      responsibilities text[] not null default '{}', perks text[] not null default '{}',
      category public.listing_category not null default 'Diger',
      status public.listing_status not null default 'draft', posted_at timestamptz,
      created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
      origin public.listing_origin not null default 'employer_posted',
      apply_url text, application_method public.application_method not null default 'internal',
      insurance_note text, source_status text, country_code text,
      review_note text, reviewed_at timestamptz, reviewed_by uuid);
    alter table public.listings enable row level security;
    create policy "sirket kendi ilanlarini yonetir" on public.listings for all
      using (is_company_member(company_id)) with check (is_company_member(company_id));
    create policy "yayindaki ilanlar herkese acik" on public.listings for select
      using (status = 'published' or is_company_member(company_id));
    create policy "yonetici ilanlari yonetir" on public.listings for all
      using (is_admin()) with check (is_admin());
    create policy "otomasyon" on public.listings for all to service_role using (true) with check (true);

    grant select (id, company_id, title, city, description, status, origin, posted_at, created_at,
                  application_deadline, duration, is_paid, stipend_text, work_type, term)
      on public.listings to anon, authenticated;
    grant insert (company_id, title, city, work_type, term, department, duration, is_paid, stipend_text,
                  description, application_deadline, origin, status, posted_at)
      on public.listings to authenticated;
    grant update (title, city, work_type, term, department, duration, is_paid, stipend_text, description,
                  application_deadline, status, posted_at, mandatory_staj_accepted, voluntary_staj_accepted)
      on public.listings to authenticated;
    grant all on public.listings to service_role;

    create function public.guard_listing_publish() returns trigger language plpgsql as $$ begin return new; end $$;
    create trigger listings_publish_guard before insert or update on public.listings
      for each row execute function public.guard_listing_publish();
  `);

  await db.exec(`alter table public.companies add column logo_url text, add column industry text,
                   add column location text, add column description text;`);
  await db.exec(await readFile(GOC, 'utf8'));
  await db.exec(await readFile(ULKE_GOCU, 'utf8'));
  await db.exec(await readFile(PROFIL_GOCU, 'utf8'));
  await db.exec(`grant select on public.listings to service_role;
    insert into public.companies (id, name, verified) values ('${SIRKET}', 'Örnek Teknoloji', true);
    insert into public.company_members (company_id, user_id, recruiter_role, is_owner) values
      ('${SIRKET}', '${SAHIP}', 'Owner', true);`);
});

/* ------------------------------------------------------------ arayüz */

test('zorunlu liste dört alan: logo, sektör, konum, şirket hakkında', () => {
  assert.deepEqual(ILAN_ICIN_ZORUNLU_PROFIL.map((x) => x.alan), ['logoUrl', 'industry', 'location', 'description']);
  assert.deepEqual(
    ilanIcinProfilEksikleri({ logoUrl: '', industry: ' ', location: 'İstanbul', description: 'x', websiteUrl: '' })
      .map((x) => x.ad),
    ['Logo', 'Sektör'],
  );
  assert.deepEqual(ilanIcinProfilEksikleri({ logoUrl: 'a', industry: 'b', location: 'c', description: 'd' }), []);
  /* Profil okunamadıysa şirket kilitlenmiyor; sunucu kontrolü yine geçerli. */
  assert.deepEqual(ilanIcinProfilEksikleri(null), []);
});

test('panel yeni ilanda eksik profil varsa formu değil profil ekranını açıyor; düzenleme kilitlenmiyor', () => {
  const panel = fs.readFileSync('src/sirket/SirketPaneli.tsx', 'utf8');
  assert.match(panel, /const profilEksikleri = duzenlenenId \? \[\] : ilanIcinProfilEksikleri\(profil\);/);
  assert.match(panel, /<IlanOncesiProfil eksikler=\{profilEksikleri\} onNavigate=\{onNavigate\} \/>/);
  const ekran = fs.readFileSync('src/sirket/IlanOncesiProfil.tsx', 'utf8');
  assert.match(ekran, /İlan oluşturmadan önce şirket profilinizi tamamlayın/);
  assert.match(ekran, /'\/sirket\/profil\/duzenle\?sonra=ilan'/);
  const form = fs.readFileSync('src/sirket/SirketProfilFormu.tsx', 'utf8');
  assert.match(form, /get\('sonra'\) === 'ilan'\) \{\s*onNavigate\?\.\('\/sirket\/ilan\/yeni'\)/);
  for (const etiket of ['Sektör', 'Konum', 'Şirket hakkında']) {
    assert.match(form, new RegExp(`<Alan etiket="${etiket}" zorunlu`));
  }
});

/* ------------------------------------------------------------ sunucu */

test('profil boşken işveren ilanı yayına çıkmıyor; dört eksik ayrı ayrı yazılıyor', async () => {
  const id = await taslak(SAHIP);
  const s = await gonder(SAHIP, id);
  assert.equal(s.durum, 'duzeltme_gerekiyor');
  const g = await gerekceler(id);
  const k = kurallar(g.kontrol_gerekceleri);
  for (const kural of ['sirket.logo', 'sirket.sektor', 'sirket.konum', 'sirket.hakkinda']) {
    assert.ok(k.includes(kural), JSON.stringify(g.kontrol_gerekceleri));
  }
  assert.match(g.kontrol_gerekceleri.find((x) => x.kural === 'sirket.logo').mesaj, /logonu ekle/);
});

test('yalnız logo eksikse yalnız logo isteniyor; profil tamamlanınca ilan yayında', async () => {
  await db.exec(`update public.companies set industry = 'Bilişim', location = 'İstanbul',
                   description = 'Yazılım geliştiriyoruz.' where id = '${SIRKET}'`);
  const id = await taslak(SAHIP);
  assert.equal((await gonder(SAHIP, id)).durum, 'duzeltme_gerekiyor');
  assert.deepEqual(kurallar((await gerekceler(id)).kontrol_gerekceleri), ['sirket.logo']);

  await db.exec(`update public.companies set logo_url = 'https://ornek.com/logo.png' where id = '${SIRKET}'`);
  const tam = await taslak(SAHIP);
  assert.equal((await gonder(SAHIP, tam)).durum, 'yayinda');
  assert.match((await gerekceler(tam)).kontrol_kural_surumu, /^ilan-kontrol-4/);
});

test('kural işlevleri istemciye kapalı', async () => {
  await assert.rejects(olarak(SAHIP, `select public.ilan_kontrol_kurallari_ulke(l) from public.listings l limit 1`));
  await assert.rejects(olarak(SAHIP, `select public.ilan_kontrol_kurallari(l) from public.listings l limit 1`));
});
