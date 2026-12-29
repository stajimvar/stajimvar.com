import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALT_BILGI_SUTUNLARI } from '../src/lib/alt-bilgi-baglantilari.mjs';

const oku = (y) => fs.readFileSync(new URL(`../src/${y}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const h = oku('components/Header.tsx');

test('misafirin alt menüsünde "Giriş yap"; oturum okunurken Profil yerinde kalıyor', () => {
  assert.doesNotMatch(h, /mobil-isveren-btn/);
  assert.match(h, /\{!isLoggedIn && !oturumOkunuyor && onOpenLogin && \(\s*<button\s*id="mobil-giris-btn"/);
  assert.match(h, /\{\(isLoggedIn \|\| oturumOkunuyor\) && \(/);
  assert.match(oku('App.tsx'), /oturumOkunuyor=\{!sessionReady && oturumIziVar\(/);
  /* Köşedeki ikinci giriş kapısı telefonda yok. */
  assert.match(h, /id="header-login-btn"[\s\S]{0,500}className="hidden sm:inline-flex/);
});

test('işveren yolu kapanmadı: giriş penceresindeki satır ve alt bilgi', () => {
  const m = oku('components/AuthModal.tsx');
  assert.match(m, /mode === 'login' && role !== 'company' && baglam === 'ogrenci' && \(\s*<a\s*href="\/isveren"/);
  assert.match(m, /min-h-11[^"]*text-sm[^"]*"\s*>\s*Şirket misin\? <span[^>]*>İlan ver<\/span>/);
  assert.ok(ALT_BILGI_SUTUNLARI.some((s) => s.links.some((l) => l.href.startsWith('/isveren'))));
});
