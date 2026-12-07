import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  ENGELLEME ARAYÜZÜ VE ENGELLEDİKLERİM (20270225010000)

  Kullanıcı kararı (8 Aralık 2026): engelleme, engeli kaldırma ve
  Engellediklerim ekranı. `blocks`, RLS'i ve bağlantıyı silen tetikleyici
  canlıdakiyle aynı biçimde kuruluyor; göç yalnız listeyi ekliyor.
*/

const GOC = new URL('../supabase/migrations/20270225010000_engellediklerim.sql', import.meta.url);
const AYSE = '11111111-1111-4111-8111-111111111111';
const BURAK = '22222222-2222-4222-8222-222222222222';
const CEM = '33333333-3333-4333-8333-333333333333';
const SIRKET = '44444444-4444-4444-8444-444444444444';
const GIZLI = '55555555-5555-4555-8555-555555555555';   // yayında değil
const ESKI = '66666666-6666-4666-8666-666666666666';    // yayında değil ama Ayşe ile sohbeti var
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

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon; grant execute on function auth.uid() to authenticated, anon;
    grant usage on schema public to authenticated, anon;
    create table public.profiles (id uuid primary key);
    create table public.companies (id uuid primary key, logo_url text);
    create table public.social_profiles (profile_id uuid primary key references public.profiles(id), username text, gorunen_ad text, avatar_path text, sirket_id uuid, yayinda_mi boolean not null default true);
    create table public.sohbetler (id uuid primary key default gen_random_uuid(), kisi_a uuid, kisi_b uuid);
    create table public.connections (requester_id uuid, addressee_id uuid, durum text);
    create table public.blocks (
      blocker_id uuid not null references public.profiles(id) on delete cascade,
      blocked_id uuid not null references public.profiles(id) on delete cascade,
      created_at timestamptz not null default now(),
      primary key (blocker_id, blocked_id),
      constraint kendini_engelleyemez check (blocker_id <> blocked_id)
    );
    alter table public.blocks enable row level security;
    create policy "kendi engellerini yonetir" on public.blocks for all to authenticated
      using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
    grant select, insert, delete on public.blocks to authenticated;
    create function public.engel_baglantiyi_kaldir() returns trigger language plpgsql security definer set search_path = public as $$
    begin
      delete from public.connections
       where (requester_id = new.blocker_id and addressee_id = new.blocked_id)
          or (requester_id = new.blocked_id and addressee_id = new.blocker_id);
      return new;
    end $$;
    create trigger blocks_baglantiyi_kaldir after insert on public.blocks for each row execute function public.engel_baglantiyi_kaldir();

    insert into public.profiles values ('${AYSE}'), ('${BURAK}'), ('${CEM}'), ('${SIRKET}'), ('${GIZLI}'), ('${ESKI}');
    insert into public.companies values ('${SIRKET}', 'https://ornek/logo.png');
    insert into public.social_profiles values
      ('${AYSE}', 'ayse', 'Ayşe', 'a.webp', null, true),
      ('${BURAK}', 'burak', 'Burak', null, null, true),
      ('${CEM}', 'cem', null, null, null, true),
      ('${SIRKET}', 'ornek-sirket', 'Örnek Şirket', null, '${SIRKET}', true),
      ('${GIZLI}', 'gizli', 'Gizli Kişi', 'g.webp', null, false),
      ('${ESKI}', 'eski', 'Eski Sohbet', null, null, false);
    insert into public.sohbetler (kisi_a, kisi_b) values (least('${AYSE}'::uuid, '${ESKI}'::uuid), greatest('${AYSE}'::uuid, '${ESKI}'::uuid));
    insert into public.connections values ('${AYSE}', '${BURAK}', 'kabul'), ('${AYSE}', '${CEM}', 'kabul');
  `);
  await db.exec(await readFile(GOC, 'utf8'));
});

test('engel: istemci kendi adına yazıyor, bağlantı siliniyor, başkası adına yazamıyor', async () => {
  await olarak(AYSE, `insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [AYSE, BURAK]);
  const baglanti = (await db.query(`select count(*)::int n from public.connections where '${BURAK}' in (requester_id, addressee_id)`)).rows[0].n;
  assert.equal(baglanti, 0);
  await assert.rejects(olarak(CEM, `insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [AYSE, CEM]));
  await assert.rejects(olarak(AYSE, `insert into public.blocks (blocker_id, blocked_id) values ($1, $1)`, [AYSE]));
});

test('engellediklerim: yalnız kendi engellerini, adıyla döndürüyor; engelleneni göstermiyor', async () => {
  await olarak(AYSE, `insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [AYSE, SIRKET]);
  const ayse = await olarak(AYSE, 'select * from public.engellediklerim()');
  assert.deepEqual(ayse.map((r) => r.kullanici_adi).sort(), ['burak', 'ornek-sirket']);
  const sirket = ayse.find((r) => r.profil_id === SIRKET);
  assert.equal(sirket.logo_url, 'https://ornek/logo.png');
  /* Burak, Ayşe'nin onu engellediğini bu listeden öğrenemiyor. */
  assert.deepEqual(await olarak(BURAK, 'select * from public.engellediklerim()'), []);
});

test('gizli profil sızmıyor: yayında olmayanın adı ancak sohbet varsa dönüyor', async () => {
  await olarak(CEM, `insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [CEM, GIZLI]);
  const [gizli] = await olarak(CEM, 'select * from public.engellediklerim()');
  assert.equal(gizli.profil_id, GIZLI);
  assert.equal(gizli.kullanici_adi, null);
  assert.equal(gizli.gorunen_ad, null);
  assert.equal(gizli.avatar_path, null);
  await olarak(AYSE, `insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [AYSE, ESKI]);
  const eski = (await olarak(AYSE, 'select * from public.engellediklerim()')).find((r) => r.profil_id === ESKI);
  assert.equal(eski.kullanici_adi, 'eski');
  await olarak(AYSE, `delete from public.blocks where blocker_id = $1 and blocked_id = $2`, [AYSE, ESKI]);
  await olarak(CEM, `delete from public.blocks where blocker_id = $1 and blocked_id = $2`, [CEM, GIZLI]);
});

test('engeli kaldırma yalnız kendi satırını siliyor; bağlantı geri gelmiyor', async () => {
  await olarak(BURAK, `delete from public.blocks where blocker_id = $1 and blocked_id = $2`, [AYSE, BURAK]);
  assert.equal((await db.query(`select count(*)::int n from public.blocks where blocked_id = '${BURAK}'`)).rows[0].n, 1);
  await olarak(AYSE, `delete from public.blocks where blocker_id = $1 and blocked_id = $2`, [AYSE, BURAK]);
  assert.equal((await db.query(`select count(*)::int n from public.blocks where blocked_id = '${BURAK}'`)).rows[0].n, 0);
  const baglanti = (await db.query(`select count(*)::int n from public.connections where '${BURAK}' in (requester_id, addressee_id)`)).rows[0].n;
  assert.equal(baglanti, 0);
});

test('oturumsuz çağrı listeyi göremiyor', async () => {
  await db.exec('set role anon');
  try {
    await assert.rejects(db.query('select * from public.engellediklerim()'));
  } finally {
    await db.exec('reset role');
  }
});

test('göç: tablo/sütun eklemiyor, satır değiştirmiyor; yorumlarda ; yok', () => {
  const s = readFileSync(GOC, 'utf8');
  const kod = s.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /create table|alter table|insert into|update |delete from|drop /i);
  for (const y of s.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.ok(!y.includes(';'), y.slice(0, 60));
});

test('arayüz: profilde ve sohbette Engelle, ayarlarda Engellediklerim', () => {
  const oku = (y) => readFileSync(new URL(y, import.meta.url), 'utf8');
  const menu = oku('../src/components/sosyal/EngelMenusu.tsx');
  assert.match(menu, /etiket: 'Engelle'/);
  assert.match(menu, /engellensin mi\?/);
  assert.match(menu, /Bağlantınız varsa kalkar; engeli kaldırsan da geri gelmez/);
  assert.match(oku('../src/components/sosyal/SosyalProfilGorunumu.tsx'), /<EngelMenusu[\s\S]*?onEngellendi=\{\(\) => onNavigate\?\.\('\/ayarlar\/engellenenler'\)\}/);
  assert.match(oku('../src/components/mesaj/SohbetEkrani.tsx'), /<EngelMenusu[\s\S]*?onNavigate\(kutuYolu\('gelen'\)\)/);
  const sayfa = oku('../src/components/sosyal/EngellediklerimSayfasi.tsx');
  assert.match(sayfa, /Engeli kaldır/);
  assert.match(sayfa, /Engellediğin kimse yok\./);
  const app = oku('../src/App.tsx');
  assert.match(app, /temizYol === '\/ayarlar\/engellenenler'/);
  assert.match(app, /href="\/ayarlar\/engellenenler"/);
  assert.match(oku('../functions/_middleware.ts'), /'\/ayarlar\/engellenenler'/);
  const veri = oku('../src/lib/queries/engel.ts');
  assert.match(veri, /from\('blocks'\)\.insert\(\{ blocker_id: benId, blocked_id: hedefId \}\)/);
  assert.match(veri, /rpc\('engellediklerim'\)/);
});
