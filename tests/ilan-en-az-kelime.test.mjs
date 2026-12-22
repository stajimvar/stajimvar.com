import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { randomUUID } from 'node:crypto';
import { INCE_ILAN_ESIGI, ilanKelimeSayisi, metinKelimeSayisi } from '../src/lib/ilan-kelime-sayisi.mjs';
import * as seo from '../src/lib/seo/ilan-sayfasi.mjs';
import { ACIKLAMA_EN_AZ_KELIME, KELIME_IPUCU, ilanSorunlari } from '../src/lib/ilan-formu.mjs';
import { IS_TANIMI_ALANLARI } from '../src/lib/pozisyonlar.mjs';

/*
  İŞVEREN İLANI EN AZ 50 KELİME (22 Aralık 2026, göç 20270401010000)

  Kullanıcı "50 harf sınırı" dedi; uygulanan 50 KELİME, çünkü site 50
  kelimenin altındaki ilanı dizine sokmuyor (ilanInceMi) ve 50 harf bunu
  çözmezdi. Üç yer aynı eşiği ve aynı sayımı kullanmalı: SEO kuralı, form,
  sunucunun yayın kontrolü.

  Sunucu kısmı izole PGlite'ta; kurulum tests/ilan-icin-sirket-profili.test.mjs
  ile aynı (oradan alındı), ardından bu göç uygulanıyor.
*/

const GOC = new URL('../supabase/migrations/20261120010000_ilan_otomatik_kontrol.sql', import.meta.url);
const ULKE_GOCU = new URL('../supabase/migrations/20261213010000_ilan_ulke_alani.sql', import.meta.url);
const PROFIL_GOCU = new URL('../supabase/migrations/20270129010000_ilan_icin_sirket_profili_zorunlu.sql', import.meta.url);
const KELIME_GOCU = new URL('../supabase/migrations/20270401010000_ilan_en_az_50_kelime.sql', import.meta.url);

const SAHIP = '11111111-1111-4111-8111-111111111111';
const YONETICI = '55555555-5555-4555-8555-555555555555';
const SIRKET = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

/* Yerliimalat'ın 21 Aralık ilanları gibi: 200 karakterin üstünde, 27 kelime. */
const INCE_METIN =
  'Mekatronik mühendisliği bölümünde okuyan öğrencilerimizi stajyer olarak aramıza katmak istiyoruz. ' +
  'Üretim hattımızda otomasyon sistemlerinin bakımında ve yeni projelerde ekibimize destek olacak ' +
  'arkadaşları bekliyoruz, başvurularınızı kısa sürede bekliyoruz.';

const DOLU_METIN =
  'Staj süresince üretim ve otomasyon ekibinin işlerinde yer alacaksın:\n' +
  '- PLC programlarının okunmasına ve küçük değişikliklerin test edilmesine destek olmak\n' +
  '- Üretim hattındaki sensör ve sürücülerin periyodik bakım kayıtlarını tutmak\n' +
  '- Arıza kayıtlarını inceleyip kök neden analizlerine katılmak\n' +
  '- Teknik çizimleri SolidWorks ve AutoCAD üzerinde güncellemek\n' +
  'Aradığımız beceriler:\n' +
  '- Mekatronik, elektrik-elektronik ya da makine mühendisliği öğrencisi olmak\n' +
  '- Temel PLC ve elektrik devresi bilgisi\n' +
  '- Excel ile veri düzenleyebilmek ve ekip çalışmasına yatkın olmak';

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
async function taslak(kim, metin) {
  sira += 1;
  const [r] = await olarak(kim,
    `insert into public.listings (company_id, title, city, work_type, term, duration, is_paid, stipend_text,
                                  description, origin, status, gonderim_anahtari, country_code)
     values ($1, $2, 'İstanbul', 'On-site', 'All Year', '20 iş günü', true, 'Asgari staj ücreti', $3,
             'employer_posted', 'draft', $4, 'TR')
     returning id`,
    [SIRKET, `Kelime Sınaması Stajyeri ${sira}`, metin, randomUUID()]);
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
  await db.exec(await readFile(KELIME_GOCU, 'utf8'));
  await db.exec(`grant select on public.listings to service_role;
    insert into public.companies (id, name, verified, logo_url, industry, location, description)
      values ('${SIRKET}', 'Örnek Teknoloji', true, 'https://ornek.com/logo.png', 'Bilişim', 'İstanbul',
              'Yazılım geliştiriyoruz.');
    insert into public.company_members (company_id, user_id, recruiter_role, is_owner) values
      ('${SIRKET}', '${SAHIP}', 'Owner', true);`);
});

/* ------------------------------------------------------------ istemci */

test('eşik üç yerde aynı: SEO, form, sunucu (50 kelime)', () => {
  assert.equal(INCE_ILAN_ESIGI, 50);
  assert.equal(ACIKLAMA_EN_AZ_KELIME, INCE_ILAN_ESIGI);
  assert.equal(seo.INCE_ILAN_ESIGI, INCE_ILAN_ESIGI);
  /* SEO kuralı aynı işlevi kullanıyor (kopya değil). */
  assert.equal(seo.ilanKelimeSayisi, ilanKelimeSayisi);
  const sql = fs.readFileSync(KELIME_GOCU, 'utf8');
  assert.match(sql, /function public\.ilan_kelime_en_az\(\)[\s\S]*?select 50 \$\$/);
});

test('örnek ilan (27 kelime) formda kaydedilmiyor; ne ekleneceği yazıyor', () => {
  assert.equal(metinKelimeSayisi(INCE_METIN), 27);
  assert.ok(INCE_METIN.length >= 200);
  const s = ilanSorunlari({ aciklama: INCE_METIN });
  assert.equal(s.aciklama, 'İş tanımı en az 50 kelime olmalı (şu an 27).');
  assert.match(KELIME_IPUCU, /görevleri, aranan becerileri ve kullanılacak programları/);
  assert.equal(ilanSorunlari({ aciklama: DOLU_METIN }).aciklama, undefined);
});

test('kelime sayımı etiket, varlık ve fazla boşluğu saymıyor', () => {
  assert.equal(metinKelimeSayisi('  bir   iki\n\nüç  '), 3);
  assert.equal(metinKelimeSayisi('<p>bir</p><p>iki</p> &amp; üç'), 4);
  assert.equal(metinKelimeSayisi(''), 0);
  assert.equal(ilanKelimeSayisi({ description: 'bir iki', responsibilities: ['üç dört'], required_skills: ['beş'] }), 5);
});

test('her pozisyon şablonu 50 kelimeyi geçiyor: şablonla başlayan şirket takılmıyor', () => {
  for (const alan of IS_TANIMI_ALANLARI) {
    for (const s of alan.sablonlar) {
      assert.ok(metinKelimeSayisi(s.metin) >= 50, `${s.id}: ${metinKelimeSayisi(s.metin)} kelime`);
    }
  }
});

test('formda canlı kelime sayacı ve ipucu var', () => {
  const form = fs.readFileSync('src/sirket/IlanFormu.tsx', 'utf8');
  assert.match(form, /const aciklamaKelime = aciklamaKelimeSayisi\(deger\.aciklama\);/);
  assert.match(form, /\{ACIKLAMA_EN_AZ_KELIME - aciklamaKelime\} kelime daha gerekiyor\. \{KELIME_IPUCU\}/);
});

/* ------------------------------------------------------------ sunucu */

test('sunucunun kelime sayımı istemciyle aynı', async () => {
  const ornekler = [
    [INCE_METIN, [], []],
    [DOLU_METIN, [], []],
    ['<p>bir</p><p>iki</p>&nbsp;üç', [], []],
    ['  bir\n\n  iki\t üç ', ['dört beş'], ['altı']],
    [null, ['bir'], null],
    ['', [], []],
  ];
  /* Diziler Postgres dizi metni olarak gidiyor (parametre çevirisine güvenmeden). */
  const dizi = (a) => (a == null ? null : `{${a.map((x) => `"${x.replace(/["\\]/g, '\\$&')}"`).join(',')}}`);
  for (const [d, r, s] of ornekler) {
    const [satir] = (await db.query(`select public.ilan_kelime_sayisi($1::text, $2::text[], $3::text[]) as n`,
      [d, dizi(r), dizi(s)])).rows;
    assert.equal(satir.n, ilanKelimeSayisi({ description: d, responsibilities: r, required_skills: s }), JSON.stringify(d));
  }
});

test('27 kelimelik işveren ilanı yayına çıkmıyor; iş tanımına tek gerekçe düşüyor', async () => {
  const id = await taslak(SAHIP, INCE_METIN);
  assert.equal((await gonder(SAHIP, id)).durum, 'duzeltme_gerekiyor');
  const g = (await gerekceler(id)).kontrol_gerekceleri;
  assert.deepEqual(kurallar(g), ['zorunlu.kelime'], JSON.stringify(g));
  assert.equal(g[0].alan, 'description');
  assert.match(g[0].mesaj, /^İş tanımı en az 50 kelime olmalı \(şu an 27\)\. Stajyerin yapacağı görevleri/);
});

test('200 karakterden kısa metinde karakter gerekçesi yerine kelime gerekçesi', async () => {
  const id = await taslak(SAHIP, 'Stajyer arıyoruz.');
  assert.equal((await gonder(SAHIP, id)).durum, 'duzeltme_gerekiyor');
  const g = (await gerekceler(id)).kontrol_gerekceleri;
  assert.deepEqual(kurallar(g), ['zorunlu.kelime'], JSON.stringify(g));
});

test('50 kelimeyi geçen işveren ilanı yayında; kural sürümü 5', async () => {
  const id = await taslak(SAHIP, DOLU_METIN);
  assert.equal((await gonder(SAHIP, id)).durum, 'yayinda');
  assert.match((await gerekceler(id)).kontrol_kural_surumu, /^ilan-kontrol-5/);
});

test('işveren dışı ilan (toplama, yönetici) kelime kuralından geçmiyor', async () => {
  const id = await taslak(SAHIP, INCE_METIN);
  for (const kaynak of ['scraped', 'manual']) {
    const [r] = (await db.query(
      `select public.ilan_kontrol_kurallari(jsonb_populate_record(l, jsonb_build_object('origin', $2::text))) as s
         from public.listings l where l.id = $1`, [id, kaynak])).rows;
    assert.ok(!kurallar(r.s.duzeltmeler ?? []).includes('zorunlu.kelime'), `${kaynak}: ${JSON.stringify(r.s)}`);
  }
});

test('yeni işlevler istemciye kapalı', async () => {
  await assert.rejects(olarak(SAHIP, `select public.ilan_kontrol_kurallari_profil(l) from public.listings l limit 1`));
  await assert.rejects(olarak(SAHIP, `select public.ilan_kontrol_kurallari(l) from public.listings l limit 1`));
  await assert.rejects(olarak(SAHIP, `select public.ilan_kelime_sayisi('a', '{}', '{}')`));
});
