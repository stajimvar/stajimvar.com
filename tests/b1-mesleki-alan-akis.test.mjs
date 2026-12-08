import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  FAZ B-1 — MESLEKİ ALAN VE AKIŞ ERİŞİM KURALLARI (20270227010000)

  Kullanıcı kararları (8 Aralık 2026): aynı alanın paylaşımları akışta,
  resmî duyurular herkese, şirket paylaşımları akışta yalnız takipçiye
  (şirket profili herkese açık), resmî hesap alan sınırından muaf.
  Bağımlı yardımcılar canlıdaki tanımlarıyla kuruluyor.
*/

const GOC = new URL('../supabase/migrations/20270227010000_b1_mesleki_alan_akis.sql', import.meta.url);
const GERI = new URL('../supabase/geri-al/20270227010000_b1_mesleki_alan_akis.sql', import.meta.url);

const AYSE = '11111111-1111-4111-8111-111111111111'; // Tekstil
const BURAK = '22222222-2222-4222-8222-222222222222'; // Tekstil
const CEM = '33333333-3333-4333-8333-333333333333'; // Finans, Ayşe ile bağlantılı
const RESMI = '44444444-4444-4444-8444-444444444444'; // resmî hesap, bölümü Tekstil
const SIRKET = '55555555-5555-4555-8555-555555555555'; // şirket sayfası
const FATMA = '66666666-6666-4666-8666-666666666666'; // bölümsüz
const TEKSTIL = 'aaaaaaaa-0000-4000-8000-000000000001';
const FINANS = 'aaaaaaaa-0000-4000-8000-000000000002';
const B_TEKSTIL = 'bbbbbbbb-0000-4000-8000-000000000001';
const B_FINANS = 'bbbbbbbb-0000-4000-8000-000000000002';
let db;

async function olarak(kimlik, sql, params = []) {
  await db.exec('set role authenticated');
  await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub');
  }
}
const akis = async (kim, adet = 20) =>
  (await olarak(kim, 'select id from public.akis_paylasimlari($1)', [adet])).map((r) => r.id).sort();
const okunan = async (kim) => (await olarak(kim, 'select id from public.posts')).map((r) => r.id).sort();
const P = (n) => `cccccccc-0000-4000-8000-00000000000${n}`;

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create schema sosyal_gizli;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public, sosyal_gizli to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;

    create table public.mesleki_alanlar (id uuid primary key, ad text);
    create table public.bolum_mesleki_alanlari (department_id uuid primary key, alan_id uuid references public.mesleki_alanlar(id));
    create table public.social_profiles (profile_id uuid primary key, department_id uuid, sirket_id uuid, resmi_mi boolean default false, yayinda_mi boolean default true);
    create table public.connections (requester_id uuid, addressee_id uuid, durum text);
    create table public.blocks (blocker_id uuid, blocked_id uuid);
    create table public.takipler (takipci_id uuid, hedef_id uuid);
    create table public.community_members (sector_id uuid, profile_id uuid);
    create table public.posts (id uuid primary key, author_id uuid, kitle text, durum text default 'hazir', archived_at timestamptz, created_at timestamptz default now());

    create function sosyal_gizli.engelli_mi(hedef uuid) returns boolean language sql stable security definer set search_path = public as $$
      select exists (select 1 from public.blocks where (blocker_id = auth.uid() and blocked_id = hedef) or (blocker_id = hedef and blocked_id = auth.uid())) $$;
    create function sosyal_gizli.sosyal_gorunur(hedef uuid) returns boolean language sql stable security definer set search_path = public as $$
      select case when hedef is null or auth.uid() is null then false when hedef = auth.uid() then true
        else (exists (select 1 from public.social_profiles o where o.profile_id = hedef and o.yayinda_mi) and not sosyal_gizli.engelli_mi(hedef)) end $$;
    create function sosyal_gizli.baglanti_var(hedef uuid) returns boolean language sql stable security definer set search_path = public as $$
      select exists (select 1 from public.connections c where c.durum = 'kabul' and ((c.requester_id = auth.uid() and c.addressee_id = hedef) or (c.requester_id = hedef and c.addressee_id = auth.uid()))) $$;
    create function sosyal_gizli.ayni_toplulukta(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
      select exists (select 1 from public.community_members x join public.community_members y on y.sector_id = x.sector_id where x.profile_id = a and y.profile_id = b) $$;
    create function sosyal_gizli.mesleki_alan(kim uuid) returns uuid language sql stable security definer set search_path = public as $$
      select bma.alan_id from public.social_profiles sp join public.bolum_mesleki_alanlari bma on bma.department_id = sp.department_id
       where sp.profile_id = kim and sp.sirket_id is null $$;
    create function sosyal_gizli.paylasim_gorunur(hedef_post uuid) returns boolean language sql stable security definer set search_path = public as $$ select false $$;
    grant execute on all functions in schema sosyal_gizli to authenticated;

    alter table public.posts enable row level security;
    create policy "ayni sektordeki paylasim okunur" on public.posts for select
      using ((author_id = auth.uid()) or ((archived_at is null) and sosyal_gizli.paylasim_gorunur(id)));
    grant select on public.posts to authenticated;

    insert into public.mesleki_alanlar values ('${TEKSTIL}', 'Tekstil ve Moda'), ('${FINANS}', 'Finans');
    insert into public.bolum_mesleki_alanlari values ('${B_TEKSTIL}', '${TEKSTIL}'), ('${B_FINANS}', '${FINANS}');
    insert into public.social_profiles (profile_id, department_id, sirket_id, resmi_mi) values
      ('${AYSE}', '${B_TEKSTIL}', null, false), ('${BURAK}', '${B_TEKSTIL}', null, false),
      ('${CEM}', '${B_FINANS}', null, false), ('${RESMI}', '${B_TEKSTIL}', null, true),
      ('${SIRKET}', null, '${SIRKET}', false), ('${FATMA}', null, null, false);
    insert into public.connections values ('${AYSE}', '${CEM}', 'kabul');
    insert into public.takipler values ('${AYSE}', '${SIRKET}');
    insert into public.posts (id, author_id, kitle, created_at) values
      ('${P(1)}', '${AYSE}',   'baglantilarim',   now() - interval '6 minutes'),
      ('${P(2)}', '${BURAK}',  'alan-toplulugum', now() - interval '5 minutes'),
      ('${P(3)}', '${CEM}',    'baglantilarim',   now() - interval '4 minutes'),
      ('${P(4)}', '${RESMI}',  'resmi',           now() - interval '3 minutes'),
      ('${P(5)}', '${SIRKET}', 'sirket',          now() - interval '2 minutes'),
      ('${P(6)}', '${FATMA}',  'alan-toplulugum', now() - interval '1 minutes');
  `);
  /* Canlıdaki paylasim_gorunur'un göç öncesi hâli: geri alma dosyasındaki tanım. */
  const geri = await readFile(GERI, 'utf8');
  const a = geri.indexOf('create or replace function sosyal_gizli.paylasim_gorunur');
  await db.exec(geri.slice(a, geri.indexOf('$$;', a) + 3));
  await db.exec(await readFile(GOC, 'utf8'));
});

test('resmî hesap alandan muaf; şirket ve bölümsüz alansız', async () => {
  const r = (await db.query(`select sosyal_gizli.mesleki_alan($1) r, sosyal_gizli.mesleki_alan($2) s,
    sosyal_gizli.mesleki_alan($3) f, sosyal_gizli.mesleki_alan($4) a`, [RESMI, SIRKET, FATMA, AYSE])).rows[0];
  assert.deepEqual(r, { r: null, s: null, f: null, a: TEKSTIL });
});

test('Ayşe (Tekstil, şirketi takip ediyor, Cem ile bağlı): akış = kendi + aynı alan + resmî + takip edilen şirket', async () => {
  assert.deepEqual(await akis(AYSE), [P(1), P(2), P(4), P(5)].sort());
  /* Cem'in bağlantılarım paylaşımı okunabiliyor (profilinde) ama akışta yok. */
  assert.ok((await okunan(AYSE)).includes(P(3)));
});

test('Burak (Tekstil, takip yok): şirket paylaşımı akışta yok ama şirket profili okunabiliyor', async () => {
  assert.deepEqual(await akis(BURAK), [P(2), P(4)].sort());
  assert.ok((await okunan(BURAK)).includes(P(5)), 'şirket paylaşımı herkese açık okunur');
  /* Burak, Ayşe ile bağlı değil: Ayşe'nin bağlantılarım paylaşımını göremez. */
  assert.ok(!(await okunan(BURAK)).includes(P(1)));
});

test('alan topluluğu kitlesi mesleki alana bağlı: Cem (Finans) Burak\'ın alan paylaşımını göremez', async () => {
  assert.ok(!(await okunan(CEM)).includes(P(2)));
  assert.deepEqual(await akis(CEM), [P(3), P(4)].sort());
});

test('bölümsüz Fatma: yalnız kendi + resmî; kendi alan paylaşımı başkasına görünmez', async () => {
  assert.deepEqual(await akis(FATMA), [P(4), P(6)].sort());
  assert.ok(!(await okunan(AYSE)).includes(P(6)));
});

test('resmî hesap: resmî duyurusu herkese; akışında alan paylaşımı yok', async () => {
  assert.deepEqual(await akis(RESMI), [P(4)]);
});

test('sayfalama ve sınır: en çok 50, zaman imleci', async () => {
  const iki = await olarak(AYSE, 'select id from public.akis_paylasimlari(2)');
  assert.equal(iki.length, 2);
  const sonra = await olarak(AYSE, `select id from public.akis_paylasimlari(20, now() - interval '150 seconds')`);
  assert.deepEqual(sonra.map((r) => r.id).sort(), [P(1), P(2), P(4)].sort());
  const src = readFileSync(GOC, 'utf8');
  assert.match(src, /limit least\(greatest\(coalesce\(p_adet, 20\), 1\), 50\)/);
});

test('oturumsuz akış boş; anon çağıramaz', async () => {
  const yetki = (await db.query(`select has_function_privilege('anon', 'public.akis_paylasimlari(integer, timestamptz)', 'execute') a`)).rows[0].a;
  assert.equal(yetki, false);
  assert.equal((await db.query('select count(*)::int n from public.akis_paylasimlari()')).rows[0].n, 0);
});

test('göç tablo, sütun, satır değiştirmiyor; yorumlarda ; yok', () => {
  const s = readFileSync(GOC, 'utf8');
  const kod = s.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /^\s*(update|delete\s+from|insert\s+into|truncate|alter\s+table|create\s+table|drop\s+table)\b/im);
  assert.doesNotMatch(kod, /sectors|department_sectors|listings/);
  for (const y of s.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.ok(!y.includes(';'), y.slice(0, 60));
});

test('geri alma: eski tanımlar geri geliyor, yeni nesneler kalkıyor', async () => {
  await db.exec(await readFile(GERI, 'utf8'));
  const r = (await db.query(`select
    (select count(*)::int from pg_proc where proname = 'akis_paylasimlari') akis,
    (select count(*)::int from pg_proc where proname = 'ayni_mesleki_alanda') yardimci,
    (select prosrc like '%ayni_toplulukta(auth.uid(), p.author_id)%' from pg_proc where proname = 'paylasim_gorunur') eski_dal,
    (select prosrc not like '%resmi_mi%' from pg_proc where proname = 'mesleki_alan') eski_alan`)).rows[0];
  assert.deepEqual(r, { akis: 0, yardimci: 0, eski_dal: true, eski_alan: true });
  /* Geri alındıktan sonra resmî hesap yeniden alan alıyor (Faz A davranışı). */
  assert.equal((await db.query('select sosyal_gizli.mesleki_alan($1) a', [RESMI])).rows[0].a, TEKSTIL);
});
