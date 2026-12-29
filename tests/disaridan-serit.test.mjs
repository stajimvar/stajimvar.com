import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bolumGorunenAdi } from '../src/lib/bolum-gorunen-ad.mjs';

const oku = (y) => readFileSync(new URL(`../src/components/${y}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const d = oku('sosyal/DisaridanProfil.tsx');
const serit = d.slice(d.indexOf('const genisSerit'), d.indexOf('const hakkinda ='));

test('şerit `sm` ve üstünde; tam ad aria-label’da ve kısaltmayı içeriyor', () => {
  assert.match(d, /\{telefonda \? telefonBilgisi : genisSerit\}/);
  assert.match(serit, /aria-label=\{b\.etiket\}/);
  const ciftler = [...d.matchAll(/etiket: '([^']+)', kisa: '([^']+)'/g)];
  assert.equal(ciftler.length, 3);
  for (const [, tam, kisa] of ciftler) assert.ok(tam.toLocaleLowerCase('tr').includes(kisa.toLocaleLowerCase('tr')), tam);
  assert.doesNotMatch(serit, /Burada çizilmeyenler|overflow-x/);
});

test('gizlilik bilgisi kaybolmadı: kısa cümle şeridin altında, tamamı düğmede', () => {
  assert.match(serit, /Şirket yalnız fotoğraflarını görür; yazdıklarını ve kulüpleri görmez\./);
  assert.match(serit, /açık, burada görünmez\./);
  assert.match(serit, /\{SIRKET_CUMLESI\}/);
  assert.match(serit, /\{cizilmeyenler\(secilen\)\}/);
  assert.match(d, /olay\.key !== 'Escape'/);
  assert.match(d, /aria-expanded=\{acik\}/);
});

test('sağ sütun boşsa sol sütun da yok: profil ortada', () => {
  assert.match(d, /solSutun=\{yanVar \? solSutun : undefined\}/);
  assert.match(d, /!yanVar \? undefined/);
  /* Bakış değişince profil yeniden kurulmuyor: başlık iskelete dönmüyor. */
  assert.doesNotMatch(d, /key=\{secilen\}/);
});

test('bölüm adı: yalnız iki eski katalog kaydı kısalıyor, başka metne dokunulmuyor', () => {
  assert.equal(bolumGorunenAdi('Giyim Üretim Teknolojisi / Tekstil'), 'Giyim Üretim Teknolojisi');
  assert.equal(bolumGorunenAdi('İktisat / Ekonomi'), 'İktisat');
  for (const ad of ['Mekatronik / Elektronik Teknolojisi (MYO)', 'Makine / Endüstri', 'İktisat', '', null, undefined]) assert.equal(bolumGorunenAdi(ad), ad);
  assert.equal(oku('sosyal/SosyalProfilGorunumu.tsx').match(/bolumGorunenAdi\(profil\.bolumAdi\)/g)?.length, 2);
});
