import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  CRM ÇEKİRDEĞİ VE HUKUKİ UYUM (20270221010000) — gerçek Postgres (PGlite).
  Yetki, mevcut şirket verisinin korunması, mükerrer engeli, işlem geçmişi,
  alıcı uygunluğu (tacir istisnası koşulsuz değil, kişi tacir sayılmıyor),
  ret → engel + 3 iş günü, içe aktarma ön izlemesi ve genel bakış.
*/

const GOC = new URL('../supabase/migrations/20270221010000_crm_cekirdek_uyum.sql', import.meta.url);
const YONETICI = '11111111-1111-4111-8111-111111111111';
const OGRENCI = '22222222-2222-4222-8222-222222222222';
const KURUCU = '32065e10-e4b8-4158-b136-c918c6b1ec05';
const DIS = 'd0000000-0000-4000-8000-000000000001';
const UYE = 'd0000000-0000-4000-8000-000000000002';
let db;

async function olarak(rol, kimlik, sql, params = []) {
  await db.exec(`set role ${rol}`);
  if (kimlik) await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try { return await db.query(sql, params); } finally { await db.exec('reset role; reset request.jwt.claim.sub'); }
}
const yon = async (sql, params = []) => (await olarak('authenticated', YONETICI, sql, params)).rows;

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
    create table public.companies (id uuid primary key, name text, slug text, website_url text, industry text, location text,
      description text, claimed_at timestamptz);
    create table public.company_members (company_id uuid, user_id uuid, created_at timestamptz default now());
    create table public.listings (id serial, company_id uuid, status text, origin text, posted_at timestamptz, created_at timestamptz default now());
    insert into public.companies values
      ('${KURUCU}', 'StajımVar', 'stajimvar', 'https://stajimvar.com', 'Teknoloji', 'İstanbul', null, null),
      ('${DIS}', 'Örnek Lojistik', 'ornek-lojistik', 'https://www.orneklojistik.com/kariyer', 'Lojistik', 'İzmir', 'Lojistik şirketi', null),
      ('${UYE}', 'Üye Yazılım', 'uye-yazilim', 'https://uyeyazilim.com', 'Yazılım', 'Ankara', null, now());
    insert into public.company_members values ('${UYE}', '${YONETICI}', now());
    insert into public.listings (company_id, status, origin) values ('${UYE}', 'published', 'employer_posted'), ('${DIS}', 'published', 'scraped');
  `);
  await db.exec(await readFile(GOC, 'utf8'));
});

test('CRM tabloları ve uçları yönetici dışına kapalı', async () => {
  await assert.rejects(olarak('authenticated', OGRENCI, 'select public.crm_genel_bakis()'), /Yetkisiz/);
  await assert.rejects(olarak('anon', null, 'select public.crm_genel_bakis()'), /permission denied/);
  const g = await olarak('authenticated', OGRENCI, 'select count(*)::int n from public.crm_companies');
  assert.equal(g.rows[0].n, 0, 'öğrenci satır göremez');
  await assert.rejects(olarak('authenticated', OGRENCI, `insert into public.crm_companies (ad) values ('X Şirketi')`), /row-level security/);
  await assert.rejects(olarak('authenticated', YONETICI, `select public.crm_uygunluk('a@b.co','kisisel_is','tacir','x','iys_dogrulandi','y','yapildi',null)`), /permission denied/);
});

test('platform aktarımı: mevcut şirketler değişmiyor, kurucu aktarılmıyor, tekrarında mükerrer yok, aşama türetiliyor', async () => {
  const once = (await db.query('select md5(string_agg(row(c.*)::text, \'|\' order by id)) h from public.companies c')).rows[0].h;
  const n1 = (await yon('select public.crm_platform_aktar() n'))[0].n;
  const n2 = (await yon('select public.crm_platform_aktar() n'))[0].n;
  assert.equal(n1, 2);
  assert.equal(n2, 0);
  const sonra = (await db.query('select md5(string_agg(row(c.*)::text, \'|\' order by id)) h from public.companies c')).rows[0].h;
  assert.equal(sonra, once, 'companies tablosu aynı kalmalı');
  const r = await yon('select ad, asama, alan_adi from public.crm_companies order by ad');
  assert.deepEqual(r.map((x) => x.ad), ['Örnek Lojistik', 'Üye Yazılım']);
  assert.equal(r.find((x) => x.ad === 'Üye Yazılım').asama, 'ilan_yayinladi');
  assert.equal(r.find((x) => x.ad === 'Örnek Lojistik').alan_adi, 'orneklojistik.com');
});

test('aynı alan adı ve aynı e-posta ikinci kez eklenemiyor', async () => {
  await assert.rejects(yon(`insert into public.crm_companies (ad, web_sitesi) values ('Kopya', 'http://ORNEKLOJISTIK.com/')`), /duplicate key/);
  await yon(`insert into public.crm_companies (ad, web_sitesi, genel_eposta) values ('Yeni Tekstil', 'https://yenitekstil.com.tr', 'info@yenitekstil.com.tr')`);
  await assert.rejects(yon(`insert into public.crm_companies (ad, genel_eposta) values ('Başka', 'INFO@yenitekstil.com.tr')`), /duplicate key/);
});

test('aşama değişikliği işlem geçmişine yazılıyor; yönetici geçmişe yazamıyor', async () => {
  await yon(`update public.crm_companies set asama = 'arastiriliyor' where ad = 'Yeni Tekstil'`);
  const g = await yon(`select a.tur, a.ayrinti from public.crm_activity_logs a join public.crm_companies c on c.id = a.crm_company_id where c.ad = 'Yeni Tekstil' order by a.id`);
  assert.deepEqual(g.map((x) => x.tur), ['sirket_eklendi', 'asama_degisti']);
  assert.equal(g[1].ayrinti.yeni, 'arastiriliyor');
  await assert.rejects(yon(`insert into public.crm_activity_logs (tur, ozet) values ('x', 'y')`), /permission denied/);
});

test('uygunluk: varsayılan kapalı; kişi tacir sayılmıyor; tacir istisnası kanıtsız işlemiyor', async () => {
  const sid = (await yon(`select id from public.crm_companies where ad = 'Yeni Tekstil'`))[0].id;
  await yon(`insert into public.crm_contacts (crm_company_id, ad, eposta, veri_kaynagi) values ($1, 'Ayşe Yılmaz', 'ayse@yenitekstil.com.tr', 'Şirket web sitesi')`, [sid]);
  const kisi = async () => (await yon(`select k from jsonb_array_elements(public.crm_kisi_listesi()) k`)).map((x) => x.k).find((k) => k.ad === 'Ayşe Yılmaz');
  let k = await kisi();
  assert.equal(k.aliciSinifi, 'dogrulanmadi');
  assert.equal(k.uygunluk.durum, 'hukuki_kontrol_bekliyor');

  /* Kişi tacir işaretlense bile kişisel iş adresi önceden onay ve aydınlatma istiyor. */
  await yon(`update public.crm_contacts set alici_sinifi = 'tacir', statu_kaniti = 'Ticaret sicil', iys_durumu = 'istisna_degerlendirildi' where ad = 'Ayşe Yılmaz'`);
  k = await kisi();
  assert.equal(k.uygunluk.durum, 'onay_gerekli');

  const sirket = async () => (await yon(`select s from jsonb_array_elements(public.crm_sirket_listesi()) s`)).map((x) => x.s).find((s) => s.ad === 'Yeni Tekstil');
  let s = await sirket();
  assert.equal(s.uygunluk.durum, 'hukuki_kontrol_bekliyor');
  await yon(`update public.crm_companies set alici_sinifi = 'tacir', iys_durumu = 'istisna_degerlendirildi' where ad = 'Yeni Tekstil'`);
  s = await sirket();
  assert.equal(s.uygunluk.durum, 'hukuki_kontrol_bekliyor', 'kanıt yokken istisna uygulanmıyor');
  await yon(`update public.crm_companies set statu_kaniti = 'MERSİS no ve ticaret sicil gazetesi' where ad = 'Yeni Tekstil'`);
  s = await sirket();
  assert.equal(s.uygunluk.durum, 'kontrolleri_tamam');
});

test('ret: engel listesine girer, alıcı engellenir, son tarih 3 iş günü (hafta sonu atlanır)', async () => {
  /* Cuma 10:00 → Çarşamba */
  const cuma = '2026-12-04T10:00:00+03:00';
  await yon(`select public.crm_ret_kaydet('Ayse@yenitekstil.com.tr', 'eposta_yaniti', $1::timestamptz, 'Yanıtla ret')`, [cuma]);
  const r = (await yon(`select son_tarih, islendi_at from public.crm_opt_out_requests`))[0];
  assert.equal(new Date(r.son_tarih).toISOString().slice(0, 10), '2026-12-09');
  assert.ok(r.islendi_at, 'hemen işlenmiş');
  const k = (await yon(`select k from jsonb_array_elements(public.crm_kisi_listesi()) k`)).map((x) => x.k).find((x) => x.ad === 'Ayşe Yılmaz');
  assert.equal(k.uygunluk.durum, 'engelli');
  assert.equal(k.iysDurumu, 'ret_alindi');
  /* Alan adı engeli tüm adresleri kapsar. */
  await yon(`insert into public.crm_suppressions (alan_adi, neden) values ('yenitekstil.com.tr', 'yonetici_karari')`);
  const s = (await yon(`select s from jsonb_array_elements(public.crm_sirket_listesi()) s`)).map((x) => x.s).find((x) => x.ad === 'Yeni Tekstil');
  assert.equal(s.uygunluk.durum, 'engelli');
});

test('içe aktarma: ön izleme yazmıyor; yeni, mevcut, dosyada mükerrer, eksik ve hatalı e-posta ayrılıyor', async () => {
  const satirlar = [
    { company_name: 'Mavi Gıda', website: 'https://mavigida.com', email: 'iletisim@mavigida.com', contact_name: 'Can Demir', source: 'LinkedIn' },
    { company_name: 'Mavi Gıda Kopya', website: 'mavigida.com' },
    { company_name: 'Örnek Lojistik', website: 'orneklojistik.com' },
    { company_name: '', website: 'bos.com' },
    { company_name: 'Hatalı', website: 'hatali.com', hr_email: 'yok-et' },
  ];
  const on = (await yon(`select public.crm_ice_aktar($1::jsonb, false) j`, [JSON.stringify(satirlar)]))[0].j;
  assert.deepEqual(on.satirlar.map((x) => x.durum), ['yeni', 'dosyada_mukerrer', 'mevcut', 'eksik', 'yeni']);
  assert.ok(on.satirlar[4].nedenler.includes('İK e-postası hatalı'));
  assert.equal(on.eklenen, 0);
  assert.equal((await yon(`select count(*)::int n from public.crm_companies where ad = 'Mavi Gıda'`))[0].n, 0);
  const uy = (await yon(`select public.crm_ice_aktar($1::jsonb, true) j`, [JSON.stringify(satirlar)]))[0].j;
  assert.equal(uy.eklenen, 2);
  const kisi = await yon(`select veri_kaynagi from public.crm_contacts where ad = 'Can Demir'`);
  assert.equal(kisi[0].veri_kaynagi, 'LinkedIn', 'kişinin veri kaynağı kaydediliyor');
});

test('genel bakış gerçek tablolardan; e-posta modülü yok diye işaretli', async () => {
  const g = (await yon('select public.crm_genel_bakis() j'))[0].j;
  assert.equal(g.toplam, 5);
  assert.equal(g.ilanYayinlayan, 1);
  assert.equal(g.epostaModulu, false);
  assert.equal(g.uyum.retBildiren, 1);
  assert.equal(g.uyum.engelListesi, 2);
  assert.ok(g.uyum.engelli >= 2);
  assert.equal(g.aylik.length, 12);
});

test('göç yorumlarında noktalı virgül yok; e-posta gönderimi yok', () => {
  const goc = readFileSync(GOC, 'utf8');
  for (const blok of goc.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
  const kod = goc.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /net\.http_post|api\.resend|gmail/i);
});
