/** YENİ ÜYELİK SUNUCUDA KAPALI (30 Aralık 2026) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { YENI_UYELIK_ACIK } from '../src/lib/acik-site.mjs';

const goc = readFileSync(new URL('../supabase/migrations/20270421010000_yeni_uyelik_kapali.sql', import.meta.url), 'utf8');

test('kimlik servisi yeni hesap açamıyor; eski hesap güncelleniyor, geri alma çalışıyor', async () => {
  assert.equal(YENI_UYELIK_ACIK, false, 'arayüz açıldıysa sunucu kapısı da açılmalı');
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role supabase_auth_admin login;
    create schema auth; create table auth.users (email text primary key, last_sign_in_at timestamptz);
    grant usage on schema auth, public to supabase_auth_admin;
    grant select, insert, update on auth.users to supabase_auth_admin;
    insert into auth.users values ('eski@ornek.com', null);
  `);
  await db.exec(goc);
  const ekle = (e) => db.query('insert into auth.users (email) values ($1)', [e]);
  await ekle('goc@ornek.com'); // postgres etkilenmiyor
  await db.exec('set session authorization supabase_auth_admin');
  await assert.rejects(ekle('yeni@ornek.com'), /Üyelik yenileniyor/);
  const g = await db.query("update auth.users set last_sign_in_at = now() where email = 'eski@ornek.com'");
  assert.equal(g.affectedRows, 1);
  await db.exec('set session authorization postgres');
  await db.exec('create or replace function public.yeni_uyelik_acik() returns boolean language sql stable as $$ select true $$');
  await db.exec('set session authorization supabase_auth_admin');
  await ekle('yeni@ornek.com');
  await db.close();
});
