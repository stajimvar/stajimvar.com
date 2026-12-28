/**
 * TÜM KULÜPLER SAYFASI (19 Aralık 2026, kullanıcı tasarımı): afiş, kategori
 * süzgeci, arama, kart ızgarası, kurallar. Üye sayısı yok; Katıl yalnız
 * bölüme açık kulüpte.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { KULUP_GORSELI_OLANLAR, KULUP_KATEGORILERI, kulupKategorisi, kulupAramaEslesir } from '../src/lib/kulup-kategorileri.mjs';

const SAYFA = readFileSync(new URL('../src/components/sosyal/TopluluklarSayfasi.tsx', import.meta.url), 'utf8');

test('33 kulübün her biri bir kategoride; bilinmeyen Diğer', () => {
  const kulup = readFileSync(new URL('../src/components/sosyal/SektorKulupleri.tsx', import.meta.url), 'utf8');
  const sluglar = [...kulup.matchAll(/^\s+'([a-z-]+)': [A-Za-z0-9]+,$/gm)].map((m) => m[1]);
  assert.equal(sluglar.length, 33);
  const idler = new Set(KULUP_KATEGORILERI.map((k) => k.id));
  for (const s of sluglar) assert.ok(idler.has(kulupKategorisi(s)), s);
  assert.equal(kulupKategorisi('yeni-sektor'), 'diger');
});

test('arama Türkçe ve aksan duyarsız', () => {
  assert.ok(kulupAramaEslesir('İnşaat, Mimarlık ve Yapı', 'insaat'));
  assert.ok(kulupAramaEslesir('Bilişim ve Yazılım', 'BILISIM'));
  assert.ok(!kulupAramaEslesir('Hukuk ve Adalet', 'tekstil'));
  assert.ok(kulupAramaEslesir('Hukuk ve Adalet', '  '));
});

test('kart: üye sayısı yok, Katıl her öğrenciye, şirket/resmî hesapta İncele; kurallar bölümü var', () => {
  assert.doesNotMatch(SAYFA, /\{topluluk\.uyeSayisi\}/);
  /* Üyede düğme yok (Üye / Kurucu Üye etiketi), katılabilene Katıl, ötekinde İncele. */
  assert.match(SAYFA, /\{topluluk\.uyeMiyim \? \(/);
  assert.match(SAYFA, /\) : katilabilirMi \? \(/);
  assert.match(SAYFA, /İncele <ChevronRight/);
  assert.match(SAYFA, /id="kulup-kurallari"/);
  assert.match(SAYFA, /href="#kulup-kurallari"/);
  for (const f of ['afis-800.avif', 'afis-800.webp', 'afis-1547.avif', 'afis-1547.webp']) {
    assert.ok(existsSync(new URL(`../public/kulup-gorselleri/${f}`, import.meta.url)), f);
  }
});

test('kart görselleri: 33 kulübün hepsinin iki biçimi de var; yeni kulüp HTML kart çiziyor', () => {
  assert.equal(KULUP_GORSELI_OLANLAR.size, 33);
  for (const s of KULUP_GORSELI_OLANLAR) {
    for (const e of ['avif', 'webp']) {
      assert.ok(existsSync(new URL(`../public/kulup-gorselleri/kart-${s}.${e}`, import.meta.url)), `${s}.${e}`);
    }
  }
  assert.match(SAYFA, /KULUP_GORSELI_OLANLAR\.has\(topluluk\.slug\) \?/);
});
