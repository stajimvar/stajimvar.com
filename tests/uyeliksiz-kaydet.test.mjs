/** ÜYELİKSİZ KAYDETME VE BAŞVURU E-POSTASI (30 Aralık 2026) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { CIHAZ_SAHIBI, EN_COK_KAYIT, KAYITLI_ILAN_ANAHTARI as A, cihazKayitlari, cihazKaydiYaz } from '../src/lib/cihaz-kayitlari.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');
const depo = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

test('cihaz kaydı: ekle, tekrar ekle, çıkar; bozuk ve kapalı depo', () => {
  assert.equal(CIHAZ_SAHIBI, 'cihaz');
  const d = depo();
  cihazKaydiYaz(A, 'a', true, () => d);
  cihazKaydiYaz(A, 'b', true, () => d);
  cihazKaydiYaz(A, 'a', true, () => d);
  assert.deepEqual(cihazKayitlari(A, () => d), ['b', 'a']);
  cihazKaydiYaz(A, 'b', false, () => d);
  assert.deepEqual(cihazKayitlari(A, () => d), ['a']);
  for (let i = 0; i < EN_COK_KAYIT + 5; i += 1) cihazKaydiYaz(A, `x${i}`, true, () => d);
  assert.equal(cihazKayitlari(A, () => d).length, EN_COK_KAYIT);
  d.setItem(A, '{bozuk');
  assert.deepEqual(cihazKayitlari(A, () => d), []);
  assert.throws(() => cihazKaydiYaz(A, 'a', true, () => null));
  assert.deepEqual(cihazKayitlari(A, () => { throw new Error('kapalı'); }), []);
});

test('cihaz kaydı sunucuya gitmiyor', () => {
  const s = oku('src/lib/opportunities.ts');
  assert.equal((s.match(/if \(userId === CIHAZ_SAHIBI\) return cihaz/g) ?? []).length, 4);
});

test('göç: öğrenci site içi başvuru ekleyemiyor, dış kayıt ve sunucu işlemi etkilenmiyor; e-postayı yalnız yönetici yazıyor', async () => {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create function public.is_admin() returns boolean language sql stable as $$ select coalesce(current_setting('test.admin', true), '') = '1' $$;
    create table public.listings (id uuid primary key, status text);
    create table public.applications (listing_id uuid, student_id uuid, application_method text);
    grant usage on schema public, auth to anon, authenticated;
    grant select on public.listings to anon, authenticated;
    grant insert on public.applications to authenticated;
    insert into public.listings values ('00000000-0000-4000-8000-000000000001','published'), ('00000000-0000-4000-8000-000000000002','draft');
  `);
  await db.exec(oku('supabase/migrations/20270420010000_basvuru_epostasi_ve_site_ici_basvuru_kapali.sql'));
  const u = '00000000-0000-4000-8000-0000000000aa';
  const ekle = (yontem) => db.query(`insert into public.applications values ('00000000-0000-4000-8000-000000000001','${u}','${yontem}')`);
  await ekle('internal'); // oturumsuz sunucu işlemi
  await db.exec(`set test.uid = '${u}'; set role authenticated;`);
  await assert.rejects(ekle('internal'), /başvuru alınmıyor/);
  await assert.rejects(ekle('email_application'), /başvuru alınmıyor/);
  await ekle('external');
  const yaz = (ilan, e) => db.query(`insert into public.ilan_basvuru_epostalari (listing_id, eposta) values ('00000000-0000-4000-8000-00000000000${ilan}', '${e}')`);
  await assert.rejects(yaz(1, 'ik@ornek.com'), /row-level security/);
  await db.exec("set test.admin = '1'");
  await yaz(1, 'ik@ornek.com');
  await yaz(2, 'ik@taslak.com');
  await assert.rejects(yaz(1, 'gecersiz'), /check constraint/);
  await db.exec("set test.admin = ''; reset role; set role anon;");
  const { rows } = await db.query('select eposta from public.ilan_basvuru_epostalari');
  assert.deepEqual(rows, [{ eposta: 'ik@ornek.com' }], 'taslağın adresi görünmüyor');
  await assert.rejects(yaz(1, 'x@y.com'), /permission denied/);
  await db.close();
});
