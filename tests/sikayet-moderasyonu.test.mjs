import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  Y2a — ŞİKÂYET MODERASYONU (20270313010000)

  Yönetici şikâyet kuyruğunu görür, durumu günceller, paylaşımı kaldırır
  ve geri alır. Kaldırılan paylaşım yazar dahil herkese kapanır. Yönetici
  yalnız şikâyet edilen paylaşımın dosyasını okuyabilir. İstemci inceleme
  ve kaldırma sütunlarına yazamaz. Bağımlı yardımcılar B-1 testindeki
  canlı tanımlarla, storage şeması sosyal-depolama testindeki taklitle kuruluyor.
*/

const B1 = new URL('../supabase/migrations/20270227010000_b1_mesleki_alan_akis.sql', import.meta.url);
const GOC = new URL('../supabase/migrations/20270313010000_sikayet_moderasyonu.sql', import.meta.url);
const GERI = new URL('../supabase/geri-al/20270313010000_sikayet_moderasyonu.sql', import.meta.url);
const BASVURU = new URL('../supabase/migrations/20261121010000_basvuru_aday_incelemesi.sql', import.meta.url);

const AYSE = '11111111-1111-4111-8111-111111111111'; // Tekstil, şikâyet edilen paylaşımın yazarı
const BURAK = '22222222-2222-4222-8222-222222222222'; // Tekstil, şikâyetçi
const CEM = '33333333-3333-4333-8333-333333333333'; // Tekstil, ikinci şikâyetçi
const YONETICI = '99999999-9999-4999-8999-999999999999';
const TEKSTIL = 'aaaaaaaa-0000-4000-8000-000000000001';
const B_TEKSTIL = 'bbbbbbbb-0000-4000-8000-000000000001';
const P1 = 'cccccccc-0000-4000-8000-000000000001'; // şikâyet edilen
const P2 = 'cccccccc-0000-4000-8000-000000000002'; // şikâyet edilmeyen
const MESAJ = 'dddddddd-0000-4000-8000-000000000001';
const DOSYA1 = `${AYSE}/${P1}/a.jpg`;
const DOSYA1B = `${AYSE}/${P1}/b.jpg`;
const DOSYA2 = `${BURAK}/${P2}/a.jpg`;
let db;
let oncekiGorunur;

async function olarak(kimlik, sql, params = []) {
  await db.exec('set role authenticated');
  await db.exec(`set request.jwt.claim.sub='${kimlik}'`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub');
  }
}
const kod = async (p) => {
  try {
    await p;
    return null;
  } catch (e) {
    return e.code ?? e.message;
  }
};
const gorunur = async (kim, post) =>
  (await olarak(kim, 'select sosyal_gizli.paylasim_gorunur($1) g', [post]))[0].g;
const okunan = async (kim) => (await olarak(kim, 'select id from public.posts')).map((r) => r.id).sort();
const medya = async (kim) => (await olarak(kim, 'select storage_path from public.post_media')).map((r) => r.storage_path).sort();
const dosyalar = async (kim) =>
  (await olarak(kim, `select name from storage.objects where bucket_id = 'sosyal-paylasim'`)).map((r) => r.name).sort();
const akis = async (kim) => (await olarak(kim, 'select id from public.akis_paylasimlari(50)')).map((r) => r.id).sort();
const prosrc = async (ad) => (await db.query('select prosrc from pg_proc where proname = $1', [ad])).rows[0]?.prosrc;
const blok = (src, bas) => {
  const a = src.indexOf(bas);
  return src.slice(a, src.indexOf('$$;', a) + 3);
};

before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create schema sosyal_gizli; create schema storage;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public, sosyal_gizli, storage to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    create function public.is_admin() returns boolean language sql stable as $$ select coalesce(auth.uid() = '${YONETICI}'::uuid, false) $$;
    grant execute on function public.is_admin() to anon, authenticated;

    create table public.profiles (id uuid primary key);
    create table public.mesleki_alanlar (id uuid primary key, ad text);
    create table public.bolum_mesleki_alanlari (department_id uuid primary key, alan_id uuid references public.mesleki_alanlar(id));
    create table public.social_profiles (profile_id uuid primary key references public.profiles(id), username text, gorunen_ad text,
      department_id uuid, sirket_id uuid, resmi_mi boolean default false, yayinda_mi boolean default true);
    create table public.connections (requester_id uuid, addressee_id uuid, durum text);
    create table public.blocks (blocker_id uuid, blocked_id uuid);
    create table public.takipler (takipci_id uuid, hedef_id uuid);
    create table public.community_members (sector_id uuid, profile_id uuid);
    create table public.posts (id uuid primary key, author_id uuid, aciklama text, kitle text, durum text default 'hazir',
      archived_at timestamptz, created_at timestamptz default now());
    create table public.post_media (post_id uuid not null references public.posts(id) on delete cascade, sira int not null,
      storage_path text not null, primary key (post_id, sira));
    create table public.reports (
      id uuid primary key default gen_random_uuid(),
      reporter_id uuid not null references public.profiles(id) on delete cascade,
      hedef_tur text not null constraint reports_hedef_tur_check check (hedef_tur in ('profil', 'paylasim', 'mesaj')),
      hedef_id uuid not null, sebep text not null, aciklama text, created_at timestamptz not null default now());
    create table public.mesajlar (id uuid primary key, sohbet_id uuid, gonderen uuid, metin text, created_at timestamptz default now());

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
    create function sosyal_gizli.paylasim_sahibi(hedef_post uuid) returns uuid language sql stable security definer set search_path = public as $$
      select author_id from public.posts where id = hedef_post $$;
    create function sosyal_gizli.paylasim_dosyasi_gorunur(nesne_adi text) returns boolean language plpgsql stable security definer set search_path = public as $$
      declare parcalar text[] := string_to_array(coalesce(nesne_adi, ''), '/'); post_kimligi uuid;
      begin
        if array_length(parcalar, 1) is distinct from 3 then return false; end if;
        begin post_kimligi := parcalar[2]::uuid; exception when others then return false; end;
        return sosyal_gizli.paylasim_gorunur(post_kimligi);
      end $$;
    grant execute on all functions in schema sosyal_gizli to authenticated;

    /* Canlı politikalar ve yetkiler (20260921020000, 20260923070000, 20260924010000, 20260925010000). */
    alter table public.posts enable row level security;
    create policy "kendi paylasimini yonetir" on public.posts for all to authenticated
      using (author_id = auth.uid()) with check (author_id = auth.uid());
    create policy "ayni sektordeki paylasim okunur" on public.posts for select to authenticated
      using ((author_id = auth.uid()) or ((archived_at is null) and sosyal_gizli.paylasim_gorunur(id)));
    grant select, insert, delete on public.posts to authenticated;
    grant update (aciklama, kitle, archived_at) on public.posts to authenticated;

    alter table public.post_media enable row level security;
    create policy "paylasim gorseli okunur" on public.post_media for select to authenticated
      using (sosyal_gizli.paylasim_sahibi(post_id) = auth.uid() or sosyal_gizli.paylasim_gorunur(post_id));
    create policy "kendi gorselini yonetir" on public.post_media for all to authenticated
      using (sosyal_gizli.paylasim_sahibi(post_id) = auth.uid()) with check (sosyal_gizli.paylasim_sahibi(post_id) = auth.uid());
    grant select, insert, update, delete on public.post_media to authenticated;

    alter table public.reports enable row level security;
    create policy "kendi sikayetini yazar" on public.reports for insert to authenticated with check (reporter_id = auth.uid());
    create policy "kendi sikayetini okur" on public.reports for select to authenticated using (reporter_id = auth.uid() or public.is_admin());
    grant select, insert on public.reports to authenticated;

    /* Storage taklidi (tests/sosyal-depolama.test.mjs). */
    create table storage.buckets (id text primary key, name text not null, public boolean not null default false);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text not null references storage.buckets(id),
      name text not null, owner uuid, unique (bucket_id, name));
    alter table storage.objects enable row level security;
    create function storage.foldername(name text) returns text[] language sql immutable as $$
      select (string_to_array(name, '/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
    grant execute on function storage.foldername(text) to anon, authenticated;
    grant select, insert, update, delete on storage.objects to authenticated;
    create policy "sosyal paylasim dosyasi kitlesine acik" on storage.objects for select to authenticated
      using (bucket_id = 'sosyal-paylasim' and ((storage.foldername(name))[1] = auth.uid()::text or sosyal_gizli.paylasim_dosyasi_gorunur(name)));
    create policy "sosyal avatar herkese" on storage.objects for select to authenticated using (bucket_id = 'sosyal-avatar');

    insert into public.profiles values ('${AYSE}'), ('${BURAK}'), ('${CEM}'), ('${YONETICI}');
    insert into public.mesleki_alanlar values ('${TEKSTIL}', 'Tekstil ve Moda');
    insert into public.bolum_mesleki_alanlari values ('${B_TEKSTIL}', '${TEKSTIL}');
    insert into public.social_profiles (profile_id, username, gorunen_ad, department_id) values
      ('${AYSE}', 'ayse', 'Ayşe', '${B_TEKSTIL}'), ('${BURAK}', 'burak', 'Burak', '${B_TEKSTIL}'),
      ('${CEM}', 'cem', null, '${B_TEKSTIL}');
    insert into public.posts (id, author_id, aciklama, kitle, created_at) values
      ('${P1}', '${AYSE}', 'şikâyet edilen', 'alan-toplulugum', now() - interval '2 minutes'),
      ('${P2}', '${BURAK}', 'temiz', 'alan-toplulugum', now() - interval '1 minutes');
    insert into public.post_media values ('${P1}', 2, '${DOSYA1B}'), ('${P1}', 1, '${DOSYA1}'), ('${P2}', 1, '${DOSYA2}');
    insert into storage.buckets values ('sosyal-paylasim', 'sosyal-paylasim', false), ('sosyal-avatar', 'sosyal-avatar', false);
    insert into storage.objects (bucket_id, name) values ('sosyal-paylasim', '${DOSYA1}'), ('sosyal-paylasim', '${DOSYA1B}'),
      ('sosyal-paylasim', '${DOSYA2}'), ('sosyal-avatar', '${AYSE}/x.jpg');
    insert into public.mesajlar values ('${MESAJ}', gen_random_uuid(), '${AYSE}', 'kaba mesaj', now());
  `);
  await db.exec(await readFile(B1, 'utf8'));
  oncekiGorunur = await prosrc('paylasim_gorunur');
  await db.exec(await readFile(GOC, 'utf8'));

  /* Şikâyetler istemci yoluyla, sütun yetkisi daraltılmışken. */
  const ekle = (kim, tur, hedef) =>
    olarak(kim, `insert into public.reports (reporter_id, hedef_tur, hedef_id, sebep) values ($1, $2, $3, 'uygunsuz')`, [kim, tur, hedef]);
  await ekle(BURAK, 'paylasim', P1);
  await ekle(CEM, 'paylasim', P1);
  await ekle(BURAK, 'mesaj', MESAJ);
  await ekle(CEM, 'profil', AYSE);
});

test('yönetici olmayan dört RPC\'yi de çağıramaz: 42501; anon yetkisi yok', async () => {
  const r = (await db.query(`select id from public.reports limit 1`)).rows[0].id;
  assert.equal(await kod(olarak(AYSE, 'select * from public.yonetici_sikayetler()')), '42501');
  assert.equal(await kod(olarak(AYSE, `select public.yonetici_sikayet_durumu($1, 'reddedildi')`, [r])), '42501');
  assert.equal(await kod(olarak(AYSE, `select * from public.yonetici_paylasimi_kaldir($1, 'gerekçe metni')`, [P1])), '42501');
  assert.equal(await kod(olarak(AYSE, 'select public.yonetici_paylasimi_geri_al($1)', [P1])), '42501');
  for (const f of ['yonetici_sikayetler(text, integer, timestamptz)', 'yonetici_sikayet_durumu(uuid, text, text)',
    'yonetici_paylasimi_kaldir(uuid, text)', 'yonetici_paylasimi_geri_al(uuid)']) {
    const y = (await db.query(`select has_function_privilege('anon', 'public.${f}', 'execute') a,
      has_function_privilege('authenticated', 'public.${f}', 'execute') b`)).rows[0];
    assert.deepEqual(y, { a: false, b: true }, f);
  }
});

test('istemci şikâyetin inceleme sütunlarını yazamaz; yeni şikâyet "yeni" başlar', async () => {
  assert.equal(await kod(olarak(BURAK, `insert into public.reports (reporter_id, hedef_tur, hedef_id, sebep, durum)
    values ($1, 'paylasim', $2, 'x', 'reddedildi')`, [BURAK, P2])), '42501');
  assert.equal(await kod(olarak(BURAK, `insert into public.reports (reporter_id, hedef_tur, hedef_id, sebep, yonetici_notu)
    values ($1, 'paylasim', $2, 'x', 'not')`, [BURAK, P2])), '42501');
  assert.equal(await kod(olarak(BURAK, `update public.reports set durum = 'reddedildi'`)), '42501');
  assert.equal(await kod(olarak(BURAK, `delete from public.reports`)), '42501');
  const d = (await db.query(`select distinct durum from public.reports`)).rows.map((r) => r.durum);
  assert.deepEqual(d, ['yeni']);
});

test('yönetici kuyruğu görür: şikâyetçi, aynı hedef sayısı, üç tür önizleme, süzgeç ve imleç', async () => {
  const l = await olarak(YONETICI, 'select * from public.yonetici_sikayetler()');
  assert.equal(l.length, 4);
  const p = l.find((r) => r.hedef_tur === 'paylasim' && r.sikayetci_kullanici_adi === 'burak');
  assert.equal(p.ayni_hedef_sayisi, 2);
  assert.equal(p.durum, 'yeni');
  assert.equal(p.sikayetci_id, BURAK);
  assert.deepEqual(
    { ...p.onizleme },
    { aciklama: 'şikâyet edilen', yazar_id: AYSE, yazar_kullanici_adi: 'ayse', yazar_gorunen_ad: 'Ayşe', durum: 'hazir',
      archived_at: null, yonetici_kaldirdi_at: null, yonetici_kaldirma_gerekcesi: null, medya: [DOSYA1, DOSYA1B] },
  );
  const m = l.find((r) => r.hedef_tur === 'mesaj');
  assert.equal(m.onizleme.metin, 'kaba mesaj');
  assert.equal(m.onizleme.gonderen_id, AYSE);
  assert.equal(m.onizleme.gonderen_kullanici_adi, 'ayse');
  const pr = l.find((r) => r.hedef_tur === 'profil');
  assert.deepEqual(pr.onizleme, { profile_id: AYSE, kullanici_adi: 'ayse', gorunen_ad: 'Ayşe' });
  /* En yeni önce + imleç. */
  const zaman = l.map((r) => new Date(r.created_at).getTime());
  assert.deepEqual([...zaman].sort((a, b) => b - a), zaman);
  assert.equal((await olarak(YONETICI, 'select * from public.yonetici_sikayetler(null, 2)')).length, 2);
  assert.equal((await olarak(YONETICI, 'select * from public.yonetici_sikayetler(null, 50, $1)', [l[0].created_at])).length,
    l.filter((r) => new Date(r.created_at) < new Date(l[0].created_at)).length);
  assert.equal(await kod(olarak(YONETICI, `select * from public.yonetici_sikayetler('bilinmeyen')`)), '22023');
});

test('durum güncelleme inceleyeni, zamanı ve notu yazar; geçersiz durum 22023', async () => {
  const r = (await db.query(`select id from public.reports where hedef_tur = 'profil'`)).rows[0].id;
  const [s] = await olarak(YONETICI, `select * from public.yonetici_sikayet_durumu($1, 'reddedildi', '  asılsız  ')`, [r]);
  assert.equal(s.durum, 'reddedildi');
  assert.equal(s.inceleyen, YONETICI);
  assert.equal(s.yonetici_notu, 'asılsız');
  assert.ok(s.incelenme_at);
  /* Not verilmezse önceki not kalır. */
  const [t] = await olarak(YONETICI, `select * from public.yonetici_sikayet_durumu($1, 'inceleniyor')`, [r]);
  assert.equal(t.yonetici_notu, 'asılsız');
  assert.equal(await kod(olarak(YONETICI, `select public.yonetici_sikayet_durumu($1, 'kapandi')`, [r])), '22023');
  assert.equal(await kod(olarak(YONETICI, `select public.yonetici_sikayet_durumu(gen_random_uuid(), 'reddedildi')`)), 'P0002');
  assert.equal((await olarak(YONETICI, `select * from public.yonetici_sikayetler('inceleniyor')`)).length, 1);
});

test('depolama: yönetici yalnız şikâyet edilen paylaşımın dosyasını okur', async () => {
  assert.deepEqual(await dosyalar(YONETICI), [DOSYA1, DOSYA1B].sort());
  /* Normal kullanıcı için bir şey değişmedi. */
  assert.deepEqual(await dosyalar(BURAK), [DOSYA1, DOSYA1B, DOSYA2].sort());
});

test('istemci posts.yonetici_kaldirdi_at ve gerekçeyi yazamaz', async () => {
  assert.equal(await kod(olarak(BURAK, `update public.posts set yonetici_kaldirdi_at = now() where id = $1`, [P2])), '42501');
  assert.equal(await kod(olarak(BURAK, `update public.posts set yonetici_kaldirma_gerekcesi = 'xxxxx' where id = $1`, [P2])), '42501');
  assert.equal(await kod(olarak(BURAK, `insert into public.posts (id, author_id, kitle, yonetici_kaldirma_gerekcesi)
    values (gen_random_uuid(), $1, 'alan-toplulugum', 'yönetici kaldırdı')`, [BURAK])), '42501');
  const y = (await db.query(`select has_column_privilege('authenticated', 'public.posts', 'yonetici_kaldirdi_at', 'update') a,
    has_column_privilege('authenticated', 'public.posts', 'archived_at', 'update') b`)).rows[0];
  assert.deepEqual(y, { a: false, b: true });
});

test('kaldırma: yazar dahil herkese kapanır, şikâyetler kapanır, yönetici dosyayı görmeye devam eder', async () => {
  assert.equal(await kod(olarak(YONETICI, `select * from public.yonetici_paylasimi_kaldir($1, ' kısa ')`, [P1])), '22023');
  assert.ok(await gorunur(AYSE, P1));
  assert.ok(await gorunur(BURAK, P1));
  assert.deepEqual(await akis(BURAK), [P1, P2].sort());

  const [k] = await olarak(YONETICI, `select * from public.yonetici_paylasimi_kaldir($1, 'Taciz içeriyor')`, [P1]);
  assert.equal(k.post_id, P1);
  assert.equal(k.kapatilan_sikayet, 2);
  assert.ok(k.yonetici_kaldirdi_at);

  for (const kim of [AYSE, BURAK, CEM]) {
    assert.equal(await gorunur(kim, P1), false, kim);
    assert.ok(!(await okunan(kim)).includes(P1), kim);
    assert.ok(!(await medya(kim)).includes(DOSYA1), kim);
    assert.ok(!(await dosyalar(kim)).includes(DOSYA1), kim);
    assert.ok(!(await akis(kim)).includes(P1), kim);
  }
  /* Şikâyet edilmeyen paylaşım ve avatar kovası etkilenmiyor. */
  assert.deepEqual(await akis(BURAK), [P2]);
  assert.equal((await olarak(AYSE, `select count(*)::int n from storage.objects where bucket_id = 'sosyal-avatar'`))[0].n, 1);
  /* Yazar kaldırılan paylaşımı düzenleyemez, silemez, medya ekleyemez. */
  assert.equal((await olarak(AYSE, `update public.posts set archived_at = now() where id = $1 returning id`, [P1])).length, 0);
  assert.equal((await olarak(AYSE, `delete from public.posts where id = $1 returning id`, [P1])).length, 0);
  assert.equal(await kod(olarak(AYSE, `insert into public.post_media values ($1, 3, $2)`, [P1, `${AYSE}/${P1}/c.jpg`])), '42501');

  const d = (await db.query(`select durum, inceleyen from public.reports where hedef_id = $1`, [P1])).rows;
  assert.deepEqual(d, [{ durum: 'islem_yapildi', inceleyen: YONETICI }, { durum: 'islem_yapildi', inceleyen: YONETICI }]);
  /* Yönetici kuyruktan ve dosyadan kanıtı görmeye devam ediyor. */
  assert.deepEqual(await dosyalar(YONETICI), [DOSYA1, DOSYA1B].sort());
  const l = await olarak(YONETICI, `select onizleme from public.yonetici_sikayetler('islem_yapildi')`);
  assert.equal(l.length, 2);
  assert.equal(l[0].onizleme.yonetici_kaldirma_gerekcesi, 'Taciz içeriyor');
  assert.ok(l[0].onizleme.yonetici_kaldirdi_at);
});

test('başvuru incelemesi RPC\'si kaldırılan paylaşımı döndürmez (tanımda koşul)', async () => {
  const src = await prosrc('basvuru_aday_paylasimlari');
  assert.match(src, /and p\.archived_at is null\n\s+and p\.yonetici_kaldirdi_at is null/);
  /* Tek fark eklenen satır. */
  const eski = blok(readFileSync(BASVURU, 'utf8'), 'create or replace function public.basvuru_aday_paylasimlari');
  const yeni = blok(readFileSync(GOC, 'utf8'), 'create or replace function public.basvuru_aday_paylasimlari');
  assert.equal(yeni.replace('             and p.yonetici_kaldirdi_at is null\n', ''), eski);
});

test('geri al: paylaşım yeniden görünür', async () => {
  const [g] = await olarak(YONETICI, 'select public.yonetici_paylasimi_geri_al($1) g', [P1]);
  assert.equal(g.g, true);
  assert.ok(await gorunur(AYSE, P1));
  assert.ok(await gorunur(BURAK, P1));
  assert.deepEqual(await akis(BURAK), [P1, P2].sort());
  assert.ok((await dosyalar(AYSE)).includes(DOSYA1));
  assert.ok((await medya(BURAK)).includes(DOSYA1));
});

test('göç yalnız ekleyici: tablo/sütun düşürme, satır silme yok; paylasim_gorunur tek satır farklı', () => {
  const s = readFileSync(GOC, 'utf8');
  const kod_ = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--.*$/gm, '');
  assert.doesNotMatch(kod_, /\bdrop\s+(table|column|schema)\b/i);
  assert.doesNotMatch(kod_, /\bdelete\s+from\b/i);
  assert.doesNotMatch(kod_, /\btruncate\b/i);
  assert.doesNotMatch(kod_, /\bdrop\s+constraint\b/i);
  const eski = blok(readFileSync(B1, 'utf8'), 'create or replace function sosyal_gizli.paylasim_gorunur');
  const yeni = blok(s, 'create or replace function sosyal_gizli.paylasim_gorunur');
  assert.equal(yeni.replace('      and p.yonetici_kaldirdi_at is null\n', ''), eski);
});

test('geri alma dosyası eski tanımları bayt bayt döndürür, yeni nesneleri kaldırır, sütunları korur', async () => {
  const geri = readFileSync(GERI, 'utf8');
  assert.ok(geri.includes(blok(readFileSync(B1, 'utf8'), 'create or replace function sosyal_gizli.paylasim_gorunur')));
  assert.ok(geri.includes(blok(readFileSync(BASVURU, 'utf8'), 'create or replace function public.basvuru_aday_paylasimlari')));
  await db.exec(geri);
  assert.equal(await prosrc('paylasim_gorunur'), oncekiGorunur);
  const r = (await db.query(`select
    (select count(*)::int from pg_proc where proname like 'yonetici_%') rpc,
    (select count(*)::int from pg_proc where proname in ('paylasim_kaldirildi', 'paylasim_dosyasi_kaldirildi', 'sikayetli_paylasim_dosyasi_mi')) yardimci,
    (select count(*)::int from pg_policies where policyname like 'yonetici%' and tablename in ('posts', 'post_media', 'objects')) politika,
    (select count(*)::int from information_schema.columns where table_name = 'reports' and column_name = 'durum') sutun,
    has_table_privilege('authenticated', 'public.reports', 'insert') ekleme`)).rows[0];
  assert.deepEqual(r, { rpc: 0, yardimci: 0, politika: 0, sutun: 1, ekleme: true });
  assert.ok(!(await prosrc('basvuru_aday_paylasimlari')).includes('yonetici_kaldirdi_at'));
  /* Veri varken sütun düşürme onaysız reddedilir. */
  await db.exec(`update public.posts set yonetici_kaldirdi_at = now(), yonetici_kaldirma_gerekcesi = 'deneme' where id = '${P2}'`);
  const hata = await kod(db.exec(`set geri_al.sutunlar = 'evet'; ${geri}`));
  assert.ok(hata, 'onaysız düşürme durmalı');
  await db.exec('rollback; reset geri_al.sutunlar');
  assert.equal((await db.query(`select count(*)::int n from information_schema.columns where table_name = 'posts' and column_name = 'yonetici_kaldirdi_at'`)).rows[0].n, 1);
});
