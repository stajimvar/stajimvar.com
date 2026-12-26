import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { TR_UNIVERSITIES } from '../src/data/turkeyData.ts';
import { translateError } from '../src/lib/auth-sozlesmesi.mjs';
import { LISE_DESENI, LISE_DUZEYI_MESAJI, LISE_MESAJI, OKUL_KISALTMALARI, OKUL_MESAJI, okulDuzelt, okulListedeMi, okulOnerileri, okulSorunu } from '../src/lib/gercek-okul.mjs';
import { taslakOlustur, taslaktanYama } from '../src/lib/profil-taslagi.mjs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const DUNYA = JSON.parse(oku('src/data/dunya-universiteleri.json'));
const GOC = oku('supabase/migrations/20270406010000_yalniz_gercek_okul.sql');

test('uydurma okul ret, gerçek okul kabul', () => {
  for (const ad of ['Seks okulu', 'Uydurma Üniversitesi', 'Üniversite', 'Kocaeli']) assert.equal(okulSorunu(ad, '', DUNYA), OKUL_MESAJI, ad);
  for (const ad of ['Ankara Üniversitesi', 'University of Bristol', 'Tabriz University']) assert.equal(okulSorunu(ad, '', DUNYA), null, ad);
});

test('küçük harfli ve aksansız yazım listedeki birebir yazıma çevriliyor', () => {
  for (const [ham, son] of [
    ['ankara universitesi', 'Ankara Üniversitesi'],
    [' university  of bristol ', 'University of Bristol'],
    ['ecole polytechnique', 'École Polytechnique'],
    [' Uydurma  Okul ', 'Uydurma  Okul'],
    [null, ''],
  ]) {
    assert.equal(okulDuzelt(ham, DUNYA), son);
  }
  /* Listedeki her ad kendisi kalıyor: sunucu birebir eşleşme istiyor. */
  for (const ad of [...TR_UNIVERSITIES, ...DUNYA]) assert.equal(okulDuzelt(ad, DUNYA), ad);
});

test('kayıtlı eski ad değişmeden kabul; değişince liste kuralı', () => {
  assert.equal(okulSorunu('Kocaeli', 'Kocaeli', DUNYA), null);
  assert.equal(okulSorunu('Kocaeli Okulu', 'Kocaeli', DUNYA), OKUL_MESAJI);
});

test('dünya listesi yüklenemediyse yurt dışı okulu haksız yere reddedilmiyor', () => {
  assert.equal(okulSorunu('University of Bristol', '', null), null);
  assert.equal(okulListedeMi('University of Bristol', null), false);
  assert.equal(okulDuzelt('ankara universitesi', null), 'Ankara Üniversitesi');
});

test('lise: adında lise/kolej geçmeli, uygunsuz olmamalı; listedeki okul da kabul', () => {
  for (const ad of ['Kabataş Erkek Lisesi', 'KADIKÖY LİSESİ', 'Robert Kolej', 'Lincoln High School', 'Ege Üniversitesi'])
    assert.equal(okulSorunu(ad, '', DUNYA, 'lise'), null, ad);
  for (const ad of ['Seks Lisesi', 'Uydurma']) assert.equal(okulSorunu(ad, '', DUNYA, 'lise'), LISE_MESAJI, ad);
  assert.equal(okulSorunu('Kabataş Erkek Lisesi', '', DUNYA, 'lisans'), LISE_DUZEYI_MESAJI);
  assert.equal(okulSorunu('Kabataş Erkek Lisesi', '', DUNYA, ''), LISE_DUZEYI_MESAJI);
  /* Ana okul (düzey verilmiyor) ve liseyle ilgisi olmayan ad: mesaj aynı. */
  assert.equal(okulSorunu('Kabataş Erkek Lisesi', '', DUNYA), OKUL_MESAJI);
  assert.equal(okulSorunu('Uydurma Üniversitesi', '', DUNYA, ''), OKUL_MESAJI);
  assert.equal(/yeni ~\* '([^']+)'/.exec(GOC)[1], LISE_DESENI.source);
});

test('göçteki liste = Türkiye listesi ∪ dünya listesi', () => {
  const goc = new Set(GOC.split('$okullar$')[1].split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
  const bizim = new Set([...TR_UNIVERSITIES, ...DUNYA]);
  assert.deepEqual([...bizim].filter((x) => !goc.has(x)), []);
  assert.deepEqual([...goc].filter((x) => !bizim.has(x)), []);
});

test('öneriler: boşken yalnız Türkiye, sonra önce Türkiye ardından dünya; sonuç yoksa boş', () => {
  assert.deepEqual(okulOnerileri('', DUNYA, 8), TR_UNIVERSITIES.slice(0, 8));
  assert.ok(okulOnerileri('bristol', DUNYA, 8).includes('University of Bristol'));
  assert.equal(okulOnerileri('ankara', DUNYA, 8)[0].startsWith('Ankara'), true);
  assert.deepEqual(okulOnerileri('seks okulu', DUNYA, 8), []);
  assert.deepEqual(okulOnerileri('bristol', null, 8), []);
});

test('dünya listesi webde yalnız dinamik import ile geliyor; başarısız yükleme saklanmıyor', () => {
  const dosyalar = readdirSync(new URL('../src/', import.meta.url), { recursive: true }).map(String).filter((d) => /\.(tsx?|mjs)$/.test(d));
  const anan = dosyalar.filter((d) => /(from|import)\s*\(?\s*['"][^'"]*dunya-universiteleri\.json/.test(oku(`src/${d.replaceAll('\\', '/')}`)));
  assert.deepEqual(anan, [anan.find((d) => d.endsWith('dunyaOkullari.ts'))]);
  const k = oku('src/lib/dunyaOkullari.ts');
  assert.match(k, /import\('\.\.\/data\/dunya-universiteleri\.json'\)/);
  assert.doesNotMatch(k, /from '[^']*dunya-universiteleri/);
  assert.match(k, /\.catch\(\(\) => \{\s+yukleme = null;/);
});

test('sunucu reddi anlaşılır cümle; bütün okul alanları ortak bileşende', () => {
  assert.equal(translateError('okul_listede_yok'), 'Okulunu listeden seç.');
  assert.match(oku('src/lib/queries/index.ts'), /okul_listede_yok'\)\) throw new Error\(translateError\(error\.message\)\)/);
  for (const d of ['OgrenciTemelBilgileri', 'ApplyDialog', 'CvOlusturucu', 'profil/KayitListeleri']) {
    const k = oku(`src/components/${d}.tsx`);
    assert.match(k, /<OkulAlani/, d);
    assert.doesNotMatch(k, /TR_UNIVERSITIES/, d);
  }
});

test('profil düzenleme: hata doğru alanda; ek eğitim değişmediyse karışmıyor', () => {
  const s = { university: 'Kocaeli', department: 'Hukuk', educations: [{ id: 'e1', school: 'Eski Okul', level: 'lisans' }] };
  const dene = (degistir) => {
    const t = taslakOlustur(s);
    degistir(t.egitimler);
    return taslaktanYama(t, s, { dunyaOkullari: DUNYA });
  };
  let r = dene((e) => (e[0].bolum = 'İktisat'));
  assert.deepEqual([r.hatalar, r.yama.university, r.yama.educations], [[], 'Kocaeli', undefined]);
  r = dene((e) => (e[0].okul = 'Seks okulu'));
  assert.deepEqual(r.hatalar, [{ bolum: 'egitim', alan: 'universite', mesaj: OKUL_MESAJI }]);
  r = dene((e) => (e[1].okul = 'university of bristol'));
  assert.deepEqual([r.hatalar, r.yama.educations[0].school], [[], 'University of Bristol']);
  r = dene((e) => Object.assign(e[1], { okul: 'Uydurma', duzey: 'lise' }));
  assert.deepEqual(r.hatalar, [{ bolum: 'egitim', alan: 'egitim-e1-okul', mesaj: LISE_MESAJI }]);
});

test('kısaltma: listedeki birebir ada çevriliyor, öneride en üstte; belirsiz kısaltma yok', () => {
  for (const [k, ad] of Object.entries(OKUL_KISALTMALARI)) {
    assert.ok(TR_UNIVERSITIES.includes(ad), `${k}: ${ad}`);
    for (const yazim of [k, k.toLocaleLowerCase('tr-TR')]) {
      assert.equal(okulDuzelt(yazim, DUNYA), ad);
      assert.equal(okulSorunu(yazim, '', DUNYA), null);
      const o = okulOnerileri(yazim, DUNYA, 8);
      assert.equal(o[0], ad);
      assert.equal(new Set(o).size, o.length);
    }
  }
  for (const k of ['AÜ', 'İÜ', 'BÜ', 'MÜ']) assert.equal(okulSorunu(k, '', DUNYA), OKUL_MESAJI, k);
});
