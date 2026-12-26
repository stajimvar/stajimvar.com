import test, { before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

import { BOLUM_ADLARI } from '../src/data/bolum-adlari.mjs';
import { ILAN_REHBERLERI } from '../src/lib/ilan-editor-ozeti.mjs';

/*
  İLK EDİTÖR ÖZETLERİ (göç 20270331020000)

  Özetler bu göçte sabit veri. Test göçü PGlite'ta, tablo göçünün üstünde
  çalıştırıyor: her satır kısıtlardan geçmeli, bölüm ve rehber adları
  sitede var olmalı, metinde bağlantı ya da iletişim bilgisi olmamalı.
  Şirket metni kesim anından sonra değişmiş ilana özet yazılmamalı.
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const TABLO = oku('supabase/migrations/20270331010000_ilan_ozetleri.sql');
const VERI = oku('supabase/migrations/20270331020000_ilan_ozetleri_ilk_yazim.sql');
const IDLER = [...VERI.matchAll(/\('([0-9a-f-]{36})'::uuid/g)].map((m) => m[1]);
const SONRA_DEGISEN = IDLER[0];

let db;
before(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    grant usage on schema public to anon, authenticated, service_role;
    create table public.listings (id uuid primary key, title text, description text, status text,
      content_updated_at timestamptz not null default '2026-12-20T10:00:00Z');
  `);
  for (const id of IDLER) {
    await db.query(`insert into public.listings (id, title, description, status) values ($1, 'Başlık', 'Metin', 'published')`, [id]);
  }
  await db.query(`update public.listings set content_updated_at = '2026-12-22T08:00:00Z' where id = $1`, [SONRA_DEGISEN]);
  await db.exec(TABLO);
  await db.exec(VERI);
});

test('göç her ilanı bir kez ve tekrarsız listeliyor', () => {
  assert.ok(IDLER.length >= 350, `${IDLER.length} özet`);
  assert.equal(new Set(IDLER).size, IDLER.length);
});

test('kesimden sonra metni değişen ilana özet yazılmıyor, diğerleri geçerli yazılıyor', async () => {
  const { rows } = await db.query('select listing_id, gecersiz_at from public.ilan_ozetleri');
  assert.equal(rows.length, IDLER.length - 1);
  assert.ok(!rows.some((r) => r.listing_id === SONRA_DEGISEN));
  assert.ok(rows.every((r) => r.gecersiz_at === null));
});

test('göçü ikinci kez çalıştırmak bir şey değiştirmiyor', async () => {
  await db.exec(VERI);
  const { rows } = await db.query('select count(*)::int n from public.ilan_ozetleri');
  assert.equal(rows[0].n, IDLER.length - 1);
});

test('bölüm ve rehber adları sitede var; özet iki paragraf, bağlantı ve iletişim bilgisi yok', async () => {
  const bolumler = new Set(BOLUM_ADLARI.map(([slug]) => slug));
  const { rows } = await db.query('select listing_id, ozet, bolumler, rehber from public.ilan_ozetleri');
  for (const r of rows) {
    for (const b of r.bolumler) assert.ok(bolumler.has(b), `${r.listing_id}: bilinmeyen bölüm ${b}`);
    if (r.rehber) assert.ok(ILAN_REHBERLERI.has(r.rehber), `${r.listing_id}: bilinmeyen rehber ${r.rehber}`);
    assert.ok(r.ozet.split(/\n\s*\n/).length >= 2, `${r.listing_id}: tek paragraf`);
    assert.doesNotMatch(r.ozet, /https?:|www\.|@|\+?\d[\d ]{8,}\d/, `${r.listing_id}: bağlantı ya da iletişim bilgisi`);
  }
});
