import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ASAMA_ANAHTARI,
  STAJ_ASAMALARI,
  VARSAYILAN_ASAMA,
  asamalaraAyir,
  asamayiSakla,
  kayitliAsama,
} from '../src/lib/staj-asamalari.mjs';
import { bakilanDeposuKur, BAKILAN_ANAHTARI } from '../src/lib/bakilan-ilanlar.mjs';

const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => fs.readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');

/** Verideki Staj yazıları: `slug` ile onu izleyen ilk `konu` aynı kayda ait. */
function stajSluglari() {
  const dizin = 'src/data/rehber-yazilari';
  const dosyalar = ['src/data/rehberler.tsx', ...fs.readdirSync(path.join(KOK, dizin)).filter((d) => d.endsWith('.tsx')).map((d) => `${dizin}/${d}`)];
  return dosyalar.flatMap((d) =>
    [...oku(d).matchAll(/^ +slug: '([a-z0-9-]+)',$[\s\S]*?^ +konu: '([a-z]+)'/gm)].filter((e) => e[2] === 'staj').map((e) => e[1]),
  );
}

test('Staj konusundaki her rehber tam bir aşamada', () => {
  const veride = stajSluglari();
  assert.ok(veride.length >= 28, `veri okunamadı: ${veride.length}`);
  const asamada = STAJ_ASAMALARI.flatMap((a) => a.sluglar);
  assert.deepEqual(asamada.filter((s, i) => asamada.indexOf(s) !== i), [], 'iki aşamada birden');
  /* Yeni Staj rehberi eklendiyse src/lib/staj-asamalari.mjs içinde bir aşamaya koy. */
  assert.deepEqual([...asamada].sort(), [...veride].sort());
});

test('aşamaya eklenmesi unutulan rehber listeden kaybolmuyor, sıra okuma sırası', () => {
  const rehberler = [{ slug: 'yeni-yazi' }, { slug: 'kis-staji' }, { slug: 'staj-nasil-bulunur' }, { slug: 'staj-sunumu' }];
  const sonuc = asamalaraAyir(rehberler);
  assert.deepEqual(sonuc.map((a) => a.rehberler.map((r) => r.slug)), [
    ['staj-nasil-bulunur', 'kis-staji', 'yeni-yazi'],
    [],
    [],
    ['staj-sunumu'],
  ]);
});

test('seçilen aşama cihazda kalıyor; bozuk ya da kapalı depo varsayılana iniyor', () => {
  const kayit = new Map();
  const depo = { getItem: (k) => kayit.get(k) ?? null, setItem: (k, v) => kayit.set(k, v) };
  assert.equal(kayitliAsama(() => depo), VARSAYILAN_ASAMA);
  asamayiSakla(() => depo, 'stajda');
  assert.equal(kayitliAsama(() => depo), 'stajda');
  kayit.set(ASAMA_ANAHTARI, 'baska');
  assert.equal(kayitliAsama(() => depo), 'yer');
  const kapali = () => {
    throw new Error('kapalı');
  };
  assert.equal(kayitliAsama(kapali), 'yer');
  assert.doesNotThrow(() => asamayiSakla(kapali, 'evrak'));
  assert.equal(kayitliAsama(() => null), 'yer');
});

test('okunan rehberler "Baktın" ile aynı depoda değil, aynı kuralla ayrı anahtarda', () => {
  const kayit = new Map();
  const depo = { getItem: (k) => kayit.get(k) ?? null, setItem: (k, v) => kayit.set(k, v) };
  const okunan = bakilanDeposuKur(() => depo, 'deneme');
  okunan.ekle('kis-staji');
  assert.equal(kayit.get('deneme'), '["kis-staji"]');
  assert.equal(kayit.has(BAKILAN_ANAHTARI), false);
});

test('seçici gerçek sekme listesi, kapalı aşamaların kartları da DOM’da', () => {
  const kaynak = oku('src/components/StajAsamalari.tsx');
  assert.match(kaynak, /role="tablist"/);
  assert.match(kaynak, /'aria-selected': id === aktif\.id/);
  assert.match(kaynak, /ArrowRight/);
  assert.match(kaynak, /hidden=\{a\.id !== aktif\.id\}/);
  /* Yazıyı açmak yetmiyor: işaret gövdenin sonuna bağlı. */
  assert.match(oku('src/components/GuidePages.tsx'), /useSonunaGelinceOkundu\(icerikRef, rehber\?\.slug\)/);
});

test('önizlemedeki işveren logoları dosyada var ve beyaz kutuda boş görünen TUSAŞ yok', () => {
  const kaynak = oku('src/components/YolHaritasi.tsx');
  const liste = [...kaynak.match(/const ONIZLEME_ISVERENLER = \[([\s\S]*?)\]/)[1].matchAll(/'([a-z0-9-]+)'/g)].map((e) => e[1]);
  assert.equal(liste.includes('tusas'), false);
  for (const kod of liste) assert.ok(fs.existsSync(path.join(KOK, `public/isveren-logolari/${kod}.png`)), kod);
});
