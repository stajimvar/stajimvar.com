import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

/*
  KAYNAK SAĞLIĞI (20270211010000) — gerçek Postgres (PGlite), üretime dokunmadan.

  Göç OLDUĞU GİBİ uygulanıyor; üstüne senaryolar kuruluyor:
    başarılı tarama, geçici 429, 403, kalıcı 404/410, zaman aşımı,
    ardışık başarısızlık eşiği, otomatik yeniden deneme (bekleme),
    yönetici duraklatma/devam + işlem kaydı, yetkisiz erişim,
    uyarının seri başına bir kez üretilmesi, ilanlara dokunulmaması.
*/

const GOC = new URL('../supabase/migrations/20270211010000_kaynak_sagligi.sql', import.meta.url);
const YONETICI = '11111111-1111-4111-8111-111111111111';
const OGRENCI = '22222222-2222-4222-8222-222222222222';

const K = {
  saglikli: 'a0000000-0000-4000-8000-000000000001',
  oran: 'a0000000-0000-4000-8000-000000000002',
  engel: 'a0000000-0000-4000-8000-000000000003',
  ölü: 'a0000000-0000-4000-8000-000000000004',
  zaman: 'a0000000-0000-4000-8000-000000000005',
  yeni: 'a0000000-0000-4000-8000-000000000006',
  kismi: 'a0000000-0000-4000-8000-000000000007',
  dokuz: 'a0000000-0000-4000-8000-000000000008',
};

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

/* n koşu, en yenisi şimdi−1 saat, birer saat arayla geriye; durum/hata dizisi en eskiden en yeniye. */
function kosular(kaynak, dizi) {
  const n = dizi.length;
  return dizi
    .map(([durum, hata], i) => {
      const saat = n - i;
      const h = hata ? `'${hata.replace(/'/g, "''")}'` : 'null';
      return `('${kaynak}', now() - interval '${saat} hours', now() - interval '${saat} hours' + interval '20 seconds', '${durum}', ${h}, ${durum === 'failed' ? 0 : 5}, ${durum === 'failed' ? 0 : 1})`;
    })
    .join(',\n');
}
const tekrar = (adet, oge) => Array.from({ length: adet }, () => oge);

const tablo = async () => {
  const r = await db.query('select * from public.kaynak_saglik_tablosu()');
  return Object.fromEntries(r.rows.map((x) => [x.kaynak_id, x]));
};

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
    grant usage on schema public to anon, authenticated, service_role;

    create table public.profiles (id uuid primary key, role text not null);
    create function public.is_admin() returns boolean language sql stable security definer set search_path = public
      as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
    create function public.is_company_member(uuid) returns boolean language sql stable as $$ select false $$;
    grant execute on function public.is_admin() to anon, authenticated;

    create type public.ingest_status as enum ('ok', 'partial', 'failed');
    create table public.sources (
      id uuid primary key, slug text not null, name text not null, adapter text not null, is_enabled boolean not null default true);
    create table public.import_runs (
      id uuid primary key default gen_random_uuid(), source_id uuid not null references public.sources(id),
      started_at timestamptz not null, finished_at timestamptz, status public.ingest_status not null,
      error_text text, fetched_count int default 0, created_count int default 0, updated_count int default 0);
    create table public.listings (id uuid primary key default gen_random_uuid(), source_id uuid, status text not null);

    create table public.notifications (
      id uuid primary key default gen_random_uuid(), recipient_id uuid not null, type text not null,
      title text not null, body text, target_url text, dedupe_key text, created_at timestamptz default now());
    create unique index notifications_dedupe_key_idx on public.notifications (dedupe_key) where dedupe_key is not null;
    create function public.yoneticilere_bildir(p_tur text, p_baslik text, p_govde text, p_hedef text, p_anahtar text)
      returns void language plpgsql security definer set search_path = public as $$
      begin
        insert into public.notifications (recipient_id, type, title, body, target_url, dedupe_key)
        select p.id, p_tur, p_baslik, p_govde, p_hedef, p_anahtar || ':' || p.id::text
          from public.profiles p where p.role = 'admin'
        on conflict (dedupe_key) where dedupe_key is not null do nothing;
      end $$;

    insert into auth.users values ('${YONETICI}'), ('${OGRENCI}');
    insert into public.profiles values ('${YONETICI}', 'admin'), ('${OGRENCI}', 'student');
  `);
  await db.exec(await readFile(GOC, 'utf8'));

  const kaynaklar = Object.entries(K).map(([ad, id]) => `('${id}', '${ad}', '${ad}', 'official_jsonld', true)`).join(',');
  await db.exec(`insert into public.sources (id, slug, name, adapter, is_enabled) values ${kaynaklar};`);
  await db.exec(`
    insert into public.import_runs (source_id, started_at, finished_at, status, error_text, fetched_count, created_count) values
    ${kosular(K.saglikli, tekrar(10, ['ok']))},
    ${kosular(K.oran, [...tekrar(4, ['ok']), ...tekrar(7, ['failed', 'HTTPError: 429 Client Error: Too Many Requests for url: https://x.wd3.myworkdayjobs.com/a'])])},
    ${kosular(K.engel, [...tekrar(5, ['ok']), ...tekrar(2, ['failed', 'HTTPError: 403 Client Error: Forbidden for url: https://x'])])},
    ${kosular(K.ölü, [...tekrar(3, ['ok']), ...tekrar(30, ['failed', 'HTTPError: 410 Client Error: Gone for url: https://join.com/x/744000404123'])])},
    ${kosular(K.zaman, [...tekrar(3, ['ok']), ...tekrar(6, ['failed', "ReadTimeout: HTTPSConnectionPool(host='jobs.workable.com', port=443): Read timed out."])])},
    ${kosular(K.yeni, [['ok']])},
    ${kosular(K.kismi, [...tekrar(5, ['ok']), ['partial', 'ANOMALY_ZERO_RESULT']])},
    ${kosular(K.dokuz, [...tekrar(8, ['ok']), ['failed', 'HTTPError: 404 Client Error: Not Found for url: https://x'], ...tekrar(1, ['ok'])])};
    insert into public.listings (source_id, status) values
      ('${K.ölü}', 'published'), ('${K.ölü}', 'closed'), ('${K.oran}', 'published'), ('${K.zaman}', 'closed');
  `);
});

test('hata sınıfı: 429/Workday kesici, 403, 404, 410, 5xx, zaman aşımı, DNS, ayrıştırma ayrı', async () => {
  const s = async (h) => (await db.query('select public.kaynak_hata_sinifi($1) s', [h])).rows[0].s;
  assert.equal(await s('HTTPError: 429 Client Error: Too Many Requests for url: https://a'), 'oran_siniri');
  assert.equal(await s('WorkdayKesici: Workday (wd3) bu koşuda 429 veriyor; istek gönderilmedi'), 'oran_siniri');
  assert.equal(await s('HTTPError: 403 Client Error: Forbidden for url: https://a'), 'erisim_engeli');
  assert.equal(await s('HTTPError: 404 Client Error: Not Found for url: https://a'), 'bulunamadi');
  assert.equal(await s('HTTPError: 410 Client Error: Gone for url: https://a/744000404123'), 'kaldirildi', 'adresteki rakamlar 404 sayılmamalı');
  assert.equal(await s('HTTPError: 502 Server Error: Bad Gateway for url: https://a'), 'sunucu_hatasi');
  assert.equal(await s("ReadTimeout: HTTPSConnectionPool(host='a', port=443): Read timed out."), 'zaman_asimi');
  assert.equal(await s('ConnectionError: Failed to resolve: NameResolutionError'), 'dns');
  assert.equal(await s('JSONDecodeError: Expecting value'), 'ayristirma');
  assert.equal(await s('ANOMALY_ZERO_RESULT'), 'sifir_sonuc');
  assert.equal(await s(null), null);
  const kalici = async (x) => (await db.query('select public.kaynak_hatasi_kalici_mi($1) k', [x])).rows[0].k;
  for (const x of ['bulunamadi', 'kaldirildi', 'ayristirma']) assert.equal(await kalici(x), true, x);
  for (const x of ['oran_siniri', 'erisim_engeli', 'zaman_asimi', 'dns', 'sunucu_hatasi', 'sifir_sonuc', 'diger']) assert.equal(await kalici(x), false, x);
});

test('durum makinesi: sağlıklı, uyarılı, erişilemiyor, hatalı, yetersiz veri, kısmi', async () => {
  const t = await tablo();
  assert.equal(t[K.saglikli].durum, 'saglikli');
  assert.equal(t[K.saglikli].ardisik, 0);
  assert.equal(t[K.oran].durum, 'erisilemiyor', '7 ardışık 429 = geçici erişim sorunu, kalıcı hata değil');
  assert.equal(t[K.oran].son_hata_sinifi, 'oran_siniri');
  assert.equal(t[K.engel].durum, 'uyarili', '2 ardışık 403 eşiğin altında');
  assert.equal(t[K.ölü].durum, 'hatali', '30 ardışık 410 = kalıcı');
  assert.equal(t[K.ölü].ardisik, 30);
  assert.equal(t[K.zaman].durum, 'erisilemiyor', '6 ardışık zaman aşımı eşikte, geçici');
  assert.equal(t[K.yeni].durum, 'yetersiz_veri');
  assert.equal(t[K.kismi].durum, 'uyarili', 'kısmi tarama başarısız sayılmıyor ama uyarı');
  assert.equal(t[K.kismi].ardisik, 0);
  assert.equal(t[K.dokuz].durum, 'saglikli', 'tek seferlik hata, sonra başarı: seri sıfırlanır');
});

test('metrikler: toplam, başarı, 24s/7g, son başarı/hata, süre, yeni ve kapanan ilan', async () => {
  const t = await tablo();
  const o = t[K.ölü];
  assert.equal(o.toplam, 33);
  assert.equal(o.basarili, 3);
  assert.equal(o.basarisiz, 30);
  assert.equal(o.kosu_24s, 23, 'son 24 saatte 23 koşu (1–23 saat önce)');
  assert.equal(o.basarili_24s, 0);
  assert.equal(o.yayinda_ilan, 1);
  assert.equal(o.kapanan_ilan, 1);
  assert.equal(Number(o.ortalama_sure_sn), 20);
  assert.equal(Number(o.yeni_ilan), 3);
  assert.ok(o.son_hata_at > o.son_basari_at);
  assert.match(o.son_hata, /410/);
});

test('otomatik yeniden deneme: eşik altında her koşu, geçici 3/12 saat, kalıcı 6/24 saat', async () => {
  const b = async (n, s) => (await db.query('select public.kaynak_bekleme_saati($1, $2) b', [n, s])).rows[0].b;
  assert.equal(await b(0, null), 0);
  assert.equal(await b(2, 'oran_siniri'), 0);
  assert.equal(await b(3, 'oran_siniri'), 3);
  assert.equal(await b(12, 'zaman_asimi'), 12);
  assert.equal(await b(3, 'kaldirildi'), 6);
  assert.equal(await b(24, 'bulunamadi'), 24);
  const t = await tablo();
  assert.equal(t[K.saglikli].sonraki_deneme_at, null, 'sağlıklı kaynak beklemiyor');
  const fark = (new Date(t[K.ölü].sonraki_deneme_at) - new Date(t[K.ölü].son_kosu_at)) / 3600000;
  assert.equal(fark, 24);
});

test('uyarı: yalnız kritik + yayında ilanı olan kaynak, seri başına bir kez', async () => {
  const ilk = (await db.query('select public.kaynak_uyarilarini_uret() n')).rows[0].n;
  /* ölü (hatalı, 1 yayında ilan) ve oran (erişilemiyor, 1 yayında ilan); zaman aşımının yayında ilanı yok. */
  assert.equal(ilk, 2);
  await db.query('select public.kaynak_uyarilarini_uret()');
  const n = (await db.query(`select count(*)::int n from public.notifications where type = 'yonetici_kaynak_sorunu'`)).rows[0].n;
  assert.equal(n, 2, 'ikinci koşu yeni bildirim üretmemeli');
  const hedef = (await db.query(`select target_url from public.notifications where target_url like '%${K.ölü}'`)).rows;
  assert.equal(hedef.length, 1);
});

test('yönetici: duraklat (gerekçe zorunlu), plan duraklatılmış görür, devam, tarama iste; hepsi işlem kaydında', async () => {
  await assert.rejects(
    olarak('authenticated', YONETICI, `select public.yonetim_kaynak_islemi($1, 'duraklat', '')`, [K.ölü]),
    /gerekçe/,
  );
  await olarak('authenticated', YONETICI, `select public.yonetim_kaynak_islemi($1, 'duraklat', 'Ölü adres, temizlenecek')`, [K.ölü]);
  let t = await tablo();
  assert.equal(t[K.ölü].durum, 'duraklatildi');
  const plan = (await db.query(`select * from public.kaynak_tarama_plani() where kaynak_id = $1`, [K.ölü])).rows[0];
  assert.equal(plan.duraklatildi, true);
  await assert.rejects(
    olarak('authenticated', YONETICI, `select public.yonetim_kaynak_islemi($1, 'tarama_iste', null)`, [K.ölü]),
    /önce devam/,
  );
  await olarak('authenticated', YONETICI, `select public.yonetim_kaynak_islemi($1, 'devam', null)`, [K.ölü]);
  await olarak('authenticated', YONETICI, `select public.yonetim_kaynak_islemi($1, 'tarama_iste', null)`, [K.ölü]);
  t = await tablo();
  assert.equal(t[K.ölü].durum, 'hatali');
  assert.ok(t[K.ölü].manuel_istendi_at);
  const kayit = (await db.query(`select islem, yonetici_id from public.yonetim_islem_kayitlari where hedef_id = $1 order by created_at, islem`, [K.ölü])).rows;
  assert.deepEqual(kayit.map((x) => x.islem).sort(), ['kaynak_devam', 'kaynak_duraklat', 'kaynak_tarama_iste']);
  assert.ok(kayit.every((x) => x.yonetici_id === YONETICI));
});

test('yetkisiz: öğrenci ve anonim yönetici işlevlerini çalıştıramıyor, iç tabloları okuyamıyor', async () => {
  await assert.rejects(olarak('authenticated', OGRENCI, 'select public.yonetim_kaynak_sagligi()'), /yalnizca yonetici|permission denied/);
  await assert.rejects(olarak('authenticated', OGRENCI, `select public.yonetim_kaynak_islemi($1, 'duraklat', 'deneme gerekçe')`, [K.oran]), /yalnizca yonetici|permission denied/);
  await assert.rejects(olarak('anon', null, 'select public.yonetim_kaynak_sagligi()'), /permission denied/);
  await assert.rejects(olarak('authenticated', OGRENCI, 'select * from public.kaynak_saglik_tablosu()'), /permission denied/);
  await assert.rejects(olarak('authenticated', OGRENCI, 'select * from public.kaynak_tarama_plani()'), /permission denied/);
  await assert.rejects(olarak('authenticated', OGRENCI, 'select public.kaynak_uyarilarini_uret()'), /permission denied/);
  const kayit = await olarak('authenticated', OGRENCI, 'select count(*)::int n from public.yonetim_islem_kayitlari');
  assert.equal(kayit.rows[0].n, 0, 'öğrenci işlem kaydını göremiyor');
  await assert.rejects(
    olarak('authenticated', YONETICI, `insert into public.yonetim_islem_kayitlari (islem, hedef_tur) values ('sahte', 'kaynak')`),
    /permission denied/,
    'işlem kaydına doğrudan yazılamıyor',
  );
  const yonetici = await olarak('authenticated', YONETICI, 'select jsonb_array_length(public.yonetim_kaynak_sagligi()) n');
  assert.equal(yonetici.rows[0].n, 8);
});

test('kaynak hatası ilanlara dokunmuyor: göç ilan tablosuna yazmıyor', async () => {
  const durumlar = (await db.query(`select status, count(*)::int n from public.listings group by 1 order by 1`)).rows;
  assert.deepEqual(durumlar, [{ status: 'closed', n: 2 }, { status: 'published', n: 2 }]);
  const kod = (await readFile(GOC, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /update\s+public\.listings|delete\s+from\s+public\.listings/i);
});

test('göç yorumlarında noktalı virgül yok', async () => {
  const goc = await readFile(GOC, 'utf8');
  for (const blok of goc.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});
