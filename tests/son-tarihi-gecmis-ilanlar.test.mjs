import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

/*
  SON TARİHİ GEÇMİŞ 4 İLAN (20270214010000): yalnız onaylanan dört kimlik,
  yalnız hâlâ yayında ve son günü geçmişse kapanıyor; silme yok.
*/
const GOC = readFileSync(new URL('../supabase/migrations/20270214010000_son_tarihi_gecmis_4_ilan.sql', import.meta.url), 'utf8');
const ID = ['b1b9b508-6699-4fe4-980d-9c159b2a79ff', 'bf46a932-de4a-4d2f-bba7-b3a364168120', 'f04b6f76-d46d-4fd7-bae6-34ecdeb59fd3', 'd81d46fd-7a60-4446-9bd2-15b730731fb3'];

test('göç yalnız onaylanan dört kimliği içeriyor, silme yok, kurucu şirket yok', () => {
  const kimlikler = [...GOC.matchAll(/'([0-9a-f-]{36})'/g)].map((m) => m[1]);
  assert.deepEqual(kimlikler.sort(), [...ID].sort());
  assert.doesNotMatch(GOC, /\bdelete\b/i);
  assert.doesNotMatch(GOC, /Modmere|Ogulsize|Modilce|StajımVar/);
  for (const blok of GOC.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});

test('yalnız yayında ve son günü geçmiş olan kapanıyor', async () => {
  const db = new PGlite();
  await db.exec(`
    create table public.listings (id uuid primary key, status text, application_deadline date,
      closed_at timestamptz, closure_reason text, deactivated_at timestamptz, deactivation_reason text);
    insert into public.listings (id, status, application_deadline) values
      ('${ID[0]}', 'published', current_date - 90),
      ('${ID[1]}', 'published', current_date + 10),
      ('${ID[2]}', 'closed', current_date - 30),
      ('${ID[3]}', 'published', current_date - 6),
      ('00000000-0000-4000-8000-000000000009', 'published', current_date - 5);
  `);
  await db.exec(GOC);
  const r = Object.fromEntries((await db.query('select id, status, closure_reason from public.listings')).rows.map((x) => [x.id, x]));
  assert.equal(r[ID[0]].status, 'closed');
  assert.equal(r[ID[0]].closure_reason, 'son başvuru tarihi geçti');
  assert.equal(r[ID[1]].status, 'published', 'son günü uzatılmış ilan açık kalmalı');
  assert.equal(r[ID[2]].closure_reason, null, 'zaten kapalı ilana dokunulmamalı');
  assert.equal(r[ID[3]].status, 'closed');
  assert.equal(r['00000000-0000-4000-8000-000000000009'].status, 'published', 'listede olmayan ilana dokunulmamalı');
});
