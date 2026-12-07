import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  CRM VERİ ZENGİNLEŞTİRME (20270222010000) — gerçek Postgres (PGlite).
  Mevcut şirket satırları değişmiyor, yazma yalnız yönetici uçlarından,
  dolu alan onaysız ezilmiyor, ön izleme yazmıyor, doğrulandı kaynaksız
  olmuyor, ad.soyad adresi şirket alanına girmiyor.
*/

const CEKIRDEK = new URL('../supabase/migrations/20270221010000_crm_cekirdek_uyum.sql', import.meta.url);
const GOC = new URL('../supabase/migrations/20270222010000_crm_veri_zenginlestirme.sql', import.meta.url);
const YONETICI = '11111111-1111-4111-8111-111111111111';
const OGRENCI = '22222222-2222-4222-8222-222222222222';
const DIS = 'd0000000-0000-4000-8000-000000000001';
const UYE = 'd0000000-0000-4000-8000-000000000002';
const BOS = 'd0000000-0000-4000-8000-000000000003';
let db;
let A; let B; let C;

async function olarak(rol, kimlik, sql, params = []) {
  await db.exec(`set role ${rol}`);
  if (kimlik) await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try { return await db.query(sql, params); } finally { await db.exec('reset role; reset request.jwt.claim.sub'); }
}
const yon = async (sql, params = []) => (await olarak('authenticated', YONETICI, sql, params)).rows;
const KOLONLAR = 'id,company_id,ad,sektor,web_sitesi,alan_adi,genel_eposta,ik_eposta,telefon,sehir,linkedin_url,buyukluk,calisan_sayisi,aciklama,kaynak,notlar,asama,alici_sinifi,statu_kaniti,statu_dogrulandi_at,iys_durumu,iys_notu,iys_kontrol_at,onay_kaniti,onay_at,arsiv_at,created_by,created_at,updated_at';
const ozet = async () => (await db.query(`select count(*)::int n, md5(string_agg(row(${KOLONLAR})::text, '|' order by id)) h from public.crm_companies`)).rows[0];
const kayitlarOzeti = async () => (await db.query(`select count(*)::int n, md5(coalesce(string_agg(row(v.*)::text, '|' order by id), '')) h from public.crm_veri_kayitlari v`)).rows[0];
let ONCE;

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    create table public.profiles (id uuid primary key, role text, full_name text);
    create function public.is_admin() returns boolean language sql stable security definer set search_path = public
      as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
    grant execute on function public.is_admin() to anon, authenticated;
    insert into public.profiles values ('${YONETICI}', 'admin', 'Yönetici Bir'), ('${OGRENCI}', 'student', 'Öğrenci');
    create table public.companies (id uuid primary key, name text, slug text, website_url text, industry text, location text,
      description text, claimed_at timestamptz);
    create table public.company_members (company_id uuid, user_id uuid, created_at timestamptz default now());
    create table public.listings (id serial, company_id uuid, status text, origin text, posted_at timestamptz, created_at timestamptz default now(),
      apply_url text, source_url text, city text);
    insert into public.companies values
      ('${DIS}', 'Örnek Lojistik', 'ornek-lojistik', 'https://www.orneklojistik.com', 'Lojistik', 'İzmir', null, null),
      ('${UYE}', 'Üye Yazılım', 'uye-yazilim', null, null, null, null, now()),
      ('${BOS}', 'Boş Şirket', 'bos-sirket', null, null, null, null, null);
    insert into public.company_members values ('${UYE}', '${YONETICI}', now());
    insert into public.listings (company_id, status, origin, apply_url, city) values
      ('${UYE}', 'published', 'employer_posted', 'https://kariyer.uyeyazilim.com.tr/ilan/1', 'İstanbul'),
      ('${UYE}', 'published', 'scraped', 'https://jobs.lever.co/uye/2', 'Istanbul'),
      ('${UYE}', 'published', 'scraped', 'https://www.uyeyazilim.com.tr/staj', 'Ankara'),
      ('${DIS}', 'published', 'scraped', 'https://apply.workable.com/ornek/3', 'İzmir');
  `);
  await db.exec(await readFile(CEKIRDEK, 'utf8'));
  await yon('select public.crm_platform_aktar()');
  await db.exec(`update public.crm_companies set genel_eposta = 'info@orneklojistik.com' where ad = 'Örnek Lojistik'`);
  ONCE = await ozet();
  await db.exec(await readFile(GOC, 'utf8'));
  const ids = await db.query(`select id, ad from public.crm_companies order by ad`);
  for (const r of ids.rows) {
    if (r.ad === 'Örnek Lojistik') A = r.id;
    if (r.ad === 'Üye Yazılım') B = r.id;
    if (r.ad === 'Boş Şirket') C = r.id;
  }
});

test('göç mevcut şirket satırlarını değiştirmiyor; dolu değerler "bulundu" kaydı alıyor', async () => {
  assert.deepEqual(await ozet(), ONCE, 'şirket sayısı ve satır içerikleri aynı');
  const r = await db.query(`select alan, deger, durum, kaynak_turu from public.crm_veri_kayitlari where crm_company_id = $1 order by alan`, [A]);
  assert.deepEqual(r.rows.map((x) => x.alan), ['genel_eposta', 'sehir', 'sektor', 'web_sitesi']);
  assert.ok(r.rows.every((x) => x.durum === 'bulundu' && x.kaynak_turu === 'platform_aktarimi'));
  const k = await db.query(`select kariyer_sayfasi, iletisim_sayfasi from public.crm_companies`);
  assert.ok(k.rows.every((x) => x.kariyer_sayfasi === null && x.iletisim_sayfasi === null));
});

test('yetki: öğrenci ve anonim erişemiyor; yönetici tabloya doğrudan yazamıyor', async () => {
  await assert.rejects(olarak('authenticated', OGRENCI, 'select public.crm_veri_listesi()'), /Yetkisiz/);
  await assert.rejects(olarak('authenticated', OGRENCI, `select public.crm_veri_kaydet($1, 'telefon', '02120000000', 'bulundu')`, [A]), /Yetkisiz/);
  await assert.rejects(olarak('anon', null, 'select public.crm_veri_genel_bakis()'), /permission denied/);
  const g = await olarak('authenticated', OGRENCI, 'select count(*)::int n from public.crm_veri_kayitlari');
  assert.equal(g.rows[0].n, 0);
  await assert.rejects(yon(`insert into public.crm_veri_kayitlari (crm_company_id, alan, durum) values ($1, 'telefon', 'eksik')`, [A]), /permission denied/);
  await assert.rejects(yon(`update public.crm_veri_kayitlari set durum = 'dogrulandi'`), /permission denied/);
});

test('kayıt şirkete yazmıyor; kontrol tarihi ve kontrol eden yazılıyor', async () => {
  const once = await ozet();
  await yon(`select public.crm_veri_kaydet($1, 'telefon', '+90 212 000 00 00', 'bulundu', 'sirket_sitesi', 'https://orneklojistik.com/iletisim')`, [A]);
  assert.deepEqual(await ozet(), once, 'şirket kaydı değişmedi');
  const k = (await db.query(`select * from public.crm_veri_kayitlari where crm_company_id = $1 and alan = 'telefon'`, [A])).rows[0];
  assert.equal(k.kontrol_eden, YONETICI);
  assert.ok(k.kontrol_at);
  assert.equal(k.uygulandi_at, null);
});

test('doğrulandı: kaynak URL olmadan reddediliyor, URL ile kabul', async () => {
  await assert.rejects(yon(`select public.crm_veri_kaydet($1, 'sektor', 'Lojistik', 'dogrulandi', 'sirket_sitesi', null)`, [A]), /kaynak URL/);
  await assert.rejects(yon(`select public.crm_veri_kaydet($1, 'sektor', 'Lojistik', 'dogrulandi', 'sirket_sitesi', 'orneklojistik.com')`, [A]), /kaynak URL/);
  await yon(`select public.crm_veri_kaydet($1, 'sektor', 'Lojistik', 'dogrulandi', 'sirket_sitesi', 'https://orneklojistik.com/hakkimizda')`, [A]);
  const k = (await db.query(`select durum, kaynak_url, kontrol_eden from public.crm_veri_kayitlari where crm_company_id = $1 and alan = 'sektor'`, [A])).rows[0];
  assert.equal(k.durum, 'dogrulandi');
  assert.equal(k.kontrol_eden, YONETICI);
});

test('e-posta: ad.soyad İK alanına girmiyor; ik@ giriyor; belirsiz adres uyarıyla giriyor', async () => {
  const tur = async (e) => (await db.query('select public.crm_eposta_turu($1) t', [e])).rows[0].t;
  assert.equal(await tur('ayse.yilmaz@firma.com'), 'kisisel');
  assert.equal(await tur('ahmet_kaya@firma.com'), 'kisisel');
  assert.equal(await tur('ik@firma.com'), 'kurumsal');
  assert.equal(await tur('hr.turkey@firma.com'), 'kurumsal');
  assert.equal(await tur('kariyer@firma.com.tr'), 'kurumsal');
  assert.equal(await tur('insan.kaynaklari@firma.com'), 'kurumsal');
  assert.equal(await tur('ayse@firma.com'), 'belirsiz');
  assert.equal(await tur('a.yilmaz@firma.com'), 'belirsiz');

  await assert.rejects(yon(`select public.crm_veri_kaydet($1, 'ik_eposta', 'Ayse.Yilmaz@firma.com', 'bulundu')`, [B]), /Kişisel iş adresi/);
  await assert.rejects(yon(`select public.crm_veri_kaydet($1, 'ik_eposta', 'ayse.yilmaz@firma.com', 'arastiriliyor')`, [B]), /Kişisel iş adresi/);
  const ok = (await yon(`select public.crm_veri_kaydet($1, 'ik_eposta', 'IK@uyeyazilim.com.tr', 'bulundu') r`, [B]))[0].r;
  assert.equal(ok.uyari, null);
  const u = (await yon(`select public.crm_veri_kaydet($1, 'genel_eposta', 'mehmet@uyeyazilim.com.tr', 'bulundu') r`, [B]))[0].r;
  assert.match(u.uyari, /kişiye ait olabilir/);
  const d = (await db.query(`select deger from public.crm_veri_kayitlari where crm_company_id = $1 and alan = 'ik_eposta'`, [B])).rows[0];
  assert.equal(d.deger, 'ik@uyeyazilim.com.tr', 'küçük harfe çevrildi');
  /* Şirket formu da ad.soyad adresini kaydedemiyor. */
  await assert.rejects(yon(`update public.crm_companies set ik_eposta = 'ayse.yilmaz@firma.com' where id = $1`, [B]), /Kişisel iş adresi/);
});

test('uygulama: boş alan dolar; dolu ve farklı alan onaysız ezilmiyor; onayla eski/yeni kaydediliyor', async () => {
  await yon(`select public.crm_veri_uygula($1, 'ik_eposta')`, [B]);
  assert.equal((await db.query(`select ik_eposta from public.crm_companies where id = $1`, [B])).rows[0].ik_eposta, 'ik@uyeyazilim.com.tr');

  await yon(`select public.crm_veri_kaydet($1, 'genel_eposta', 'iletisim@orneklojistik.com', 'bulundu', 'sirket_sitesi', 'https://orneklojistik.com/iletisim')`, [A]);
  await assert.rejects(yon(`select public.crm_veri_uygula($1, 'genel_eposta')`, [A]), /Çakışma/);
  await assert.rejects(yon(`select public.crm_veri_uygula($1, 'genel_eposta', false)`, [A]), /Çakışma/);
  assert.equal((await db.query(`select genel_eposta from public.crm_companies where id = $1`, [A])).rows[0].genel_eposta, 'info@orneklojistik.com');

  const s = (await yon(`select public.crm_veri_uygula($1, 'genel_eposta', true) r`, [A]))[0].r;
  assert.equal(s.sonuc, 'uzerine_yazildi');
  assert.equal((await db.query(`select genel_eposta from public.crm_companies where id = $1`, [A])).rows[0].genel_eposta, 'iletisim@orneklojistik.com');
  const log = (await db.query(`select ayrinti from public.crm_activity_logs where crm_company_id = $1 and tur = 'veri_uygulandi' order by id desc limit 1`, [A])).rows[0];
  assert.equal(log.ayrinti.eski, 'info@orneklojistik.com');
  assert.equal(log.ayrinti.yeni, 'iletisim@orneklojistik.com');
  /* Kayıt durumu korunuyor, uygulandı damgası var. */
  const k = (await db.query(`select durum, uygulandi_at from public.crm_veri_kayitlari where crm_company_id = $1 and alan = 'genel_eposta'`, [A])).rows[0];
  assert.equal(k.durum, 'bulundu');
  assert.ok(k.uygulandi_at);
  /* Aynı değer: yazma yok, "ayni". */
  assert.equal((await yon(`select public.crm_veri_uygula($1, 'genel_eposta') r`, [A]))[0].r.sonuc, 'ayni');
  /* Araştırılıyor durumundaki bilgi uygulanamaz. */
  await yon(`select public.crm_veri_kaydet($1, 'linkedin_url', null, 'arastiriliyor')`, [C]);
  await assert.rejects(yon(`select public.crm_veri_uygula($1, 'linkedin_url')`, [C]), /Yalnız "bulundu"/);
});

test('biçim: iş ilanı sitesi resmî site olamaz; LinkedIn şirket sayfası; telefon', async () => {
  await assert.rejects(yon(`select public.crm_veri_kaydet($1, 'web_sitesi', 'https://jobs.lever.co/uye', 'bulundu')`, [B]), /iş ilanı/);
  await assert.rejects(yon(`select public.crm_veri_kaydet($1, 'linkedin_url', 'https://www.linkedin.com/in/ayse', 'bulundu')`, [B]), /LinkedIn şirket/);
  await assert.rejects(yon(`select public.crm_veri_kaydet($1, 'telefon', 'abc', 'bulundu')`, [B]), /Telefon/);
  await yon(`select public.crm_veri_kaydet($1, 'linkedin_url', 'https://tr.linkedin.com/company/uye-yazilim', 'bulundu')`, [B]);
  await yon(`select public.crm_veri_kaydet($1, 'kariyer_sayfasi', 'https://jobs.lever.co/uye', 'bulundu')`, [B]);
});

test('şirket formundaki değişiklik zenginleştirme kaydına yansıyor', async () => {
  await yon(`update public.crm_companies set telefon = '0212 111 22 33' where id = $1`, [C]);
  const k = (await db.query(`select deger, durum, kaynak_turu, kontrol_eden from public.crm_veri_kayitlari where crm_company_id = $1 and alan = 'telefon'`, [C])).rows[0];
  assert.deepEqual([k.deger, k.durum, k.kaynak_turu, k.kontrol_eden], ['0212 111 22 33', 'bulundu', 'yonetici_girisi', YONETICI]);
  await yon(`update public.crm_companies set telefon = null where id = $1`, [C]);
  const e = (await db.query(`select deger, durum from public.crm_veri_kayitlari where crm_company_id = $1 and alan = 'telefon'`, [C])).rows[0];
  assert.deepEqual([e.deger, e.durum], [null, 'eksik']);
});

test('CSV: ön izleme hiçbir şey yazmıyor; yalnız seçilen hücre uygulanıyor; çakışma ayrıca onay istiyor', async () => {
  const satirlar = [
    { crm_id: C, sehir: 'Bursa', sehir_kaynak_url: 'https://bos.example/iletisim', sektor: 'Tekstil' },
    { alan_adi: 'orneklojistik.com', genel_eposta: 'bilgi@orneklojistik.com', telefon: '0232 000 00 00' },
    { sirket_adi: 'Olmayan Şirket', telefon: '0212 000 00 00' },
    { crm_id: C, ik_eposta: 'ali.veli@bos.example' },
    { crm_id: C, linkedin_url: 'https://linkedin.com/company/bos', linkedin_url_durum: 'dogrulandi' },
    { crm_id: C, web_sitesi_durum: 'bulunamadi' },
  ];
  const s0 = await ozet();
  const k0 = await kayitlarOzeti();
  const l0 = (await db.query('select count(*)::int n from public.crm_activity_logs')).rows[0].n;
  const on = (await yon(`select public.crm_veri_toplu($1::jsonb) r`, [JSON.stringify(satirlar)]))[0].r;
  assert.equal(on.onizleme, true);
  assert.deepEqual(await ozet(), s0, 'ön izleme şirketlere yazmadı');
  assert.deepEqual(await kayitlarOzeti(), k0, 'ön izleme kayıtlara yazmadı');
  assert.equal((await db.query('select count(*)::int n from public.crm_activity_logs')).rows[0].n, l0, 'ön izleme geçmişe yazmadı');

  const h = (satir, alan) => on.hucreler.find((x) => x.satir === satir && x.alan === alan);
  assert.equal(h(1, 'sehir').sonuc, 'doldur');
  assert.equal(h(1, 'sektor').sonuc, 'doldur');
  assert.equal(h(2, 'genel_eposta').sonuc, 'cakisma');
  assert.equal(h(2, 'genel_eposta').eslesme, 'alan_adi');
  assert.equal(h(2, 'telefon').sonuc, 'doldur');
  assert.equal(h(3, 'telefon').sonuc, 'eslesmedi');
  assert.equal(h(4, 'ik_eposta').sonuc, 'hatali');
  assert.equal(h(5, 'linkedin_url').sonuc, 'hatali', 'doğrulandı kaynaksız');
  assert.equal(h(6, 'web_sitesi').sonuc, 'kayit');

  const secim = [
    { satir: 1, alan: 'sehir' },
    { satir: 2, alan: 'genel_eposta' },
    { satir: 6, alan: 'web_sitesi' },
  ];
  const uy = (await yon(`select public.crm_veri_toplu($1::jsonb, $2::jsonb) r`, [JSON.stringify(satirlar), JSON.stringify(secim)]))[0].r;
  assert.equal(uy.uygulanan, 2);
  assert.equal(uy.atlanan, 1, 'çakışma onaysız atlandı');
  const c = (await db.query(`select sehir, sektor from public.crm_companies where id = $1`, [C])).rows[0];
  assert.equal(c.sehir, 'Bursa');
  assert.equal(c.sektor, null, 'seçilmeyen hücre uygulanmadı');
  assert.equal((await db.query(`select genel_eposta, telefon from public.crm_companies where id = $1`, [A])).rows[0].genel_eposta, 'iletisim@orneklojistik.com');
  const w = (await db.query(`select durum from public.crm_veri_kayitlari where crm_company_id = $1 and alan = 'web_sitesi'`, [C])).rows[0];
  assert.equal(w.durum, 'bulunamadi');
  const kayit = (await db.query(`select kaynak_turu, kaynak_url from public.crm_veri_kayitlari where crm_company_id = $1 and alan = 'sehir'`, [C])).rows[0];
  assert.deepEqual([kayit.kaynak_turu, kayit.kaynak_url], ['csv', 'https://bos.example/iletisim']);

  const uy2 = (await yon(`select public.crm_veri_toplu($1::jsonb, $2::jsonb) r`, [JSON.stringify(satirlar), JSON.stringify([{ satir: 2, alan: 'genel_eposta', uzerineYaz: true }])]))[0].r;
  assert.equal(uy2.uygulanan, 1);
  assert.equal((await db.query(`select genel_eposta from public.crm_companies where id = $1`, [A])).rows[0].genel_eposta, 'bilgi@orneklojistik.com');
});

test('liste, öneriler ve genel bakış gerçek tablolardan', async () => {
  const liste = (await yon('select public.crm_veri_listesi() r'))[0].r;
  assert.equal(liste.length, 3);
  const b = liste.find((x) => x.id === B);
  assert.equal(b.aktifIlan, 3);
  assert.equal(b.uye, true);
  assert.equal(b.turkiye, true);
  assert.equal(b.oncelik, 4 + 1 + 3 + 0 + 2 + 1, 'aktif + 3 ilan + Türkiye + üye + çok eksik');
  assert.ok(b.eksik.includes('web_sitesi'));

  const alanlar = (await yon('select public.crm_veri_sirket($1) r', [B]))[0].r;
  const web = alanlar.find((x) => x.alan === 'web_sitesi');
  assert.deepEqual(web.oneriler.map((o) => o.deger), ['https://uyeyazilim.com.tr'], 'iş ilanı sitesi ve kariyer alt alanı öneri değil');
  assert.equal(web.mevcut, null, 'öneri şirkete yazılmadı');
  const kariyer = alanlar.find((x) => x.alan === 'kariyer_sayfasi');
  assert.deepEqual(kariyer.oneriler.map((o) => o.deger), ['https://kariyer.uyeyazilim.com.tr']);
  assert.ok(alanlar.find((x) => x.alan === 'sehir').oneriler.length >= 2);
  const ik = alanlar.find((x) => x.alan === 'ik_eposta');
  assert.equal(ik.kayit.kontrolEden, 'Yönetici Bir');

  const g = (await yon('select public.crm_veri_genel_bakis() r'))[0].r;
  assert.equal(g.toplamSirket, 3);
  assert.equal(g.alanlar.length, 9);
  assert.equal(g.alanlar.find((x) => x.alan === 'ik_eposta').dolu, 1);
  assert.equal(g.alanlar.find((x) => x.alan === 'sektor').dogrulandi, 1);
  assert.ok(g.son7 > 0);
  assert.ok(g.kuyruk.length > 0 && g.kuyruk.length <= 5);
  assert.equal(g.kuyruk[0].id, B, 'en yüksek öncelik ilk sırada');
});

test('şirket sayısı tüm işlemlerden sonra aynı; göç yorumlarında noktalı virgül yok; dış istek yok', async () => {
  assert.equal((await ozet()).n, ONCE.n);
  const goc = readFileSync(GOC, 'utf8');
  for (const y of goc.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.ok(!y.includes(';'), `yorumda noktalı virgül: ${y.slice(0, 60)}`);
  const kod = goc.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /net\.http_|http_post|api\.resend|delete from public\.crm_companies|drop table/i);
});
