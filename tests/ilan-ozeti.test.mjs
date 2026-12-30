import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ilanOzeti, kisaAciklamaMi, OZET_NOTU } from '../src/lib/ilan-ozeti.mjs';
import { ilanGorunurGovde } from '../src/lib/seo/ilan-sayfasi.mjs';

/* 6 Aralık 2026: kısa/boş açıklamalı ilana, yalnız elimizdeki bilgiden özet. */

const taranan = {
  id: '11111111-2222-4333-8444-555555555555', title: 'Software Engineering Intern', description: '',
  city: 'İstanbul', country_code: 'TR', work_type: 'Hybrid', application_deadline: '2099-01-31',
  application_method: 'external', apply_url: 'https://ornek.invalid/ilan', duration: '6 ay',
  companies: { name: 'Örnek Şirket', slug: 'ornek', description: 'Örnek Şirket yazılım geliştiren bir teknoloji şirketidir.', industry: 'Teknoloji' },
};

test('kısa açıklamada özet var; 200+ karakterde yok', () => {
  assert.equal(kisaAciklamaMi(''), true);
  assert.equal(kisaAciklamaMi('x'.repeat(250)), false);
  assert.deepEqual(ilanOzeti({ ...taranan, description: 'x'.repeat(250) }, { ad: 'A' }), []);
});

test('özet yalnız bilinen bilgiden: başlık, şirket, şehir, çalışma şekli, süre, son tarih, başvuru yolu, tanıtım', () => {
  const p = ilanOzeti(taranan, { ad: 'Örnek Şirket', tanitim: taranan.companies.description }, { harici: true });
  const m = p.join(' ');
  assert.match(m, /“Software Engineering Intern”, Örnek Şirket tarafından yayımlanan bir staj ilanıdır\./);
  assert.match(m, /Konum: İstanbul\./);
  assert.match(m, /Çalışma şekli: hibrit\./);
  assert.match(m, /Süre: 6 ay\./);
  assert.match(m, /Son başvuru tarihi: /);
  assert.match(m, /şirketin kendi kariyer sayfasından/);
  assert.match(m, /Örnek Şirket hakkında: Örnek Şirket yazılım geliştiren/);
  /* Uydurma yok: görev ve nitelik maddesi yazılmıyor. */
  assert.doesNotMatch(m, /sorumluluklar(ın)?:|aranan nitelikler:/i);
});

test('varsayılan çalışma şekli ve olmayan bilgi yazılmıyor', () => {
  const p = ilanOzeti({ title: 'Stajyer', description: null, work_type: 'On-site', country_code: 'TR' }, { ad: 'B' }, { harici: false });
  const m = p.join(' ');
  assert.doesNotMatch(m, /Çalışma şekli/, 'varsayılan On-site kaynağın söylediği değil');
  assert.doesNotMatch(m, /Konum:/);
  assert.match(m, /İlanda son başvuru tarihi yazmıyor\./);
  assert.match(m, /StajımVar üzerinden başvuru alınmıyor\./);
});

test('ilk HTML aynı özeti ayrı bölümde ve notuyla veriyor; JSON-LD açıklaması değişmiyor', () => {
  const html = ilanGorunurGovde(taranan, (s) => s);
  assert.match(html, /<section class="sv-ozet"><h2>İlan özeti<\/h2>/);
  assert.ok(html.includes(OZET_NOTU.slice(0, 40)));
  const uzun = ilanGorunurGovde({ ...taranan, description: 'Gerçek ilan metni. '.repeat(20) }, (s) => s);
  assert.doesNotMatch(uzun, /sv-ozet/);
});

test('ilan sayfası özeti aynı kütüphaneden çiziyor', () => {
  const s = readFileSync(new URL('../src/components/ListingPage.tsx', import.meta.url), 'utf8');
  assert.match(s, /import \{ OZET_NOTU, ilanOzeti \} from '\.\.\/lib\/ilan-ozeti\.mjs';/);
  /* 28 Aralık 2026: özet ayrı kutuda değil, "Kısaca" bölümünde; kimin yazdığı altında. */
  assert.match(s, />Kısaca</);
  assert.match(s, /\{editor \? EDITOR_OZETI_NOTU : OZET_NOTU\}/);
});
