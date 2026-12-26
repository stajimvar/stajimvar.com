import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { okulBolumUyarisi, okulBolumUyumu } from '../src/lib/okul-bolumleri.mjs';

/* Okul–bölüm uyumu (20 Aralık 2026): "ODTÜ – Tıp" gibi olmayan eşleşmeler. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const veri = JSON.parse(oku('src/data/universite-bolumleri.json'));

test('YÖK Atlas listesine göre uyum', () => {
  assert.equal(okulBolumUyumu(veri, 'Orta Doğu Teknik Üniversitesi', 'Tıp'), 'uyumsuz');
  assert.equal(okulBolumUyumu(veri, 'Orta Doğu Teknik Üniversitesi', 'Bilgisayar Mühendisliği'), 'uyumlu');
  assert.equal(okulBolumUyumu(veri, 'orta doğu teknik üniversitesi', 'bilgisayar mühendisliği'), 'uyumlu');
  assert.equal(okulBolumUyumu(veri, 'University of Bristol', 'Makine Mühendisliği'), 'bilinmiyor');
  assert.equal(okulBolumUyumu(veri, 'Orta Doğu Teknik Üniversitesi', ''), 'bilinmiyor');
  assert.equal(okulBolumUyumu(null, 'Orta Doğu Teknik Üniversitesi', 'Tıp'), 'bilinmiyor');
  assert.match(okulBolumUyarisi(veri, 'Orta Doğu Teknik Üniversitesi', 'Tıp'), /programları arasında görünmüyor/);
  assert.equal(okulBolumUyarisi(veri, 'Orta Doğu Teknik Üniversitesi', 'Bilgisayar Mühendisliği'), null);
});

test('formda yumuşak uyarı, panelde işaret ve sıfırlama', () => {
  assert.match(oku('src/components/OgrenciTemelBilgileri.tsx'), /okulBolumUyarisi\(bilgi\.university, bilgi\.department\)/);
  assert.match(oku('src/components/profil/KayitListeleri.tsx'), /okulBolumUyarisi\(e\.okul, e\.bolum\)/);
  const panel = oku('src/components/yonetim/OgrencilerSayfasi.tsx');
  assert.match(panel, /Okulda bu bölüm yok/);
  assert.match(panel, /Yalnız okul–bölüm uyuşmayanlar/);
  const goc = oku('supabase/migrations/20270329070000_panel_okul_bolum_sifirla.sql');
  assert.match(goc, /if not public\.is_admin\(\) then/);
  assert.match(goc, /set university = null, faculty = null, department = null/);
});
