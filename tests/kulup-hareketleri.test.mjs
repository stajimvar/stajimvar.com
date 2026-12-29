import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { EN_SIK_MS, hareketCumlesi, hareketDeposu, rozetYazisi, toplamHareket } from '../src/lib/kulup-hareketleri.mjs';

/* Kulüplerim'deki yeni hareket sayısı (28 Aralık 2026, kullanıcı isteği). */

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, ' ');
const soz = () => {
  let coz;
  let reddet;
  const p = new Promise((c, r) => { coz = c; reddet = r; });
  return { p, coz, reddet };
};
const kur = () => {
  const d = { saat: 0, okumalar: [], bakislar: [] };
  d.depo = hareketDeposu({
    simdi: () => d.saat,
    getir: () => { const s = soz(); d.okumalar.push(s); return s.p; },
    bildir: (id) => { const s = soz(); d.bakislar.push({ id, ...s }); return s.p; },
  });
  return d;
};
const satir = (sektorId, adet) => ({ sektorId, adet });

test('rozet: 0 yok, 1-9 sayı, 10 "9+"; toplam da aynı', () => {
  assert.deepEqual([0, 1, 9, 10, 23].map(rozetYazisi), ['', '1', '9', '9+', '9+']);
  assert.equal(hareketCumlesi(3), '3 yeni gönderi veya yorum');
  assert.equal(hareketCumlesi(10), '9’dan fazla yeni gönderi veya yorum');
  assert.equal(toplamHareket([satir('a'), satir('b'), satir('c')], new Map([['a', 2], ['c', 5]])), 7);
});

test('en sık dakikada bir; hata sessiz ve eldeki sayı duruyor', async () => {
  const d = kur();
  const ilk = d.depo.tazele('ben');
  d.okumalar[0].coz([satir('a', 3)]);
  await ilk;
  assert.equal(d.depo.oku().get('a'), 3);
  d.saat = EN_SIK_MS - 1;
  await d.depo.tazele('ben');
  assert.equal(d.okumalar.length, 1);
  d.saat = EN_SIK_MS;
  const ikinci = d.depo.tazele('ben');
  d.okumalar[1].reddet(new Error('ağ'));
  await ikinci;
  assert.equal(d.depo.oku().get('a'), 3);
});

test('bakınca rozet o an siliniyor; yoldaki eski yanıt geri getirmiyor, sonraki okuma getiriyor', async () => {
  const d = kur();
  const okuma = d.depo.tazele('ben');
  const bakis = d.depo.bakildi('a');
  d.bakislar[0].coz();
  await bakis;
  d.okumalar[0].coz([satir('a', 3), satir('b', 2)]);
  await okuma;
  assert.deepEqual([...d.depo.oku()], [['a', 0], ['b', 2]]);
  /* Bakış sunucuya işlenmeden başlayan okuma da eski sayılıyor. */
  const b = d.depo.bakildi('b');
  assert.equal(d.depo.oku().get('b'), 0);
  d.saat = EN_SIK_MS;
  const ikinci = d.depo.tazele('ben');
  d.bakislar[1].coz();
  await b;
  d.okumalar[1].coz([satir('a', 1), satir('b', 2)]);
  await ikinci;
  assert.deepEqual([...d.depo.oku()], [['a', 1], ['b', 0]]);
});

test('hesap değişince eski hesabın sayısı ve geç yanıtı kalmıyor', async () => {
  const d = kur();
  const eski = d.depo.tazele('ben');
  const yeni = d.depo.tazele('baskasi');
  d.okumalar[1].coz([satir('b', 1)]);
  await yeni;
  d.okumalar[0].coz([satir('a', 9)]);
  await eski;
  assert.deepEqual([...d.depo.oku()], [['b', 1]]);
});

test('bakıldı yalnız başarılı yüklemeden sonra ve sayfa görünürken; zamanlayıcı yok', () => {
  const kanca = oku('src/components/sosyal/useKulupHareketleri.ts');
  assert.match(kanca, /if \(!kullaniciId \|\| okumaNo === 0\) return;/);
  assert.match(kanca, /if \(document\.visibilityState !== 'visible'\) return;[\s\S]*?void depo\.bakildi\(sektorId\);/);
  assert.doesNotMatch(kanca, /setInterval|setTimeout/);
  const akis = oku('src/components/sosyal/KulupAkisi.tsx');
  assert.match(akis, /setDurum\('bosta'\);\s*if \(!oncesi\) setOkumaNo\(\(n\) => n \+ 1\);\s*\} catch \{/);
  assert.match(akis, /useKulupBakisi\(kulup\.sektorId, kullaniciId, akis\);/);
  assert.match(oku('src/components/sosyal/KulupSayfasi.tsx'), /useKulupBakisi\(topluluk\.sektorId, uye \? kullaniciId : null, akis\);/);
});

test('rozet satırda, "Tümünü göster"de ve telefon şeridinde; sayı sözle de okunuyor', () => {
  const parca = oku('src/components/sosyal/ToplulukKulupleri.tsx');
  assert.equal(parca.match(/<HareketRozeti adet=/g).length, 2);
  /* İki yerde de aria-label: satır ve gizli kulüpler. */
  assert.equal(parca.match(/aria-label=\{[^\n]*hareketliAd\(/g).length, 2);
  const serit = oku('src/components/sosyal/BaglantiSeridi.tsx');
  assert.equal(serit.match(/<Rozet adet=/g).length, 3);
  assert.equal(serit.match(/hareketCumlesi\(/g).length, 2);
  assert.match(parca, /`\$\{ad\}, \$\{hareketCumlesi\(adet\)\}`/);
  assert.match(parca, /toplamHareket\(kulupler\.slice\(ILK_KULUP_ADEDI\), hareketler\)/);
  assert.match(oku('src/components/LegalPage.tsx'), /Kulübe son bakış:/);
});
