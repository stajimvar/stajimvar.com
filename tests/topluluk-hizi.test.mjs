/**
 * TOPLULUK HIZI VE TELEFON ÖNERİ ŞERİDİ (22 Aralık 2026, kullanıcı isteği):
 * akış yalnız kendi sorgusunu bekliyor, öneriler gruplar hâlinde soruluyor,
 * telefonda alan kartı kısa ve kişiler yana kaydırılan kartlarda.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gruplaSec } from '../src/lib/oneri-secimi.mjs';

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const AGIM = oku('src/components/sosyal/AgimSayfasi.tsx');
const PARCA = oku('src/components/sosyal/MeslekiAlanParcalari.tsx');
const KART = oku('src/components/sosyal/AkisKarti.tsx');

test('gruplaSec: sıra ve sınır tek tek sormakla aynı; yeterli bulununca duruyor', async () => {
  const adaylar = Array.from({ length: 23 }, (_, i) => i);
  const uygun = (n) => n % 3 !== 0;
  let sorulan = 0;
  let ayniAnda = 0;
  let enCok = 0;
  const sonuc = await gruplaSec(
    adaylar,
    async (n) => {
      sorulan += 1;
      ayniAnda += 1;
      enCok = Math.max(enCok, ayniAnda);
      /* Yanıtlar ters sırada dönüyor; liste yine aday sırasında. */
      await new Promise((r) => setTimeout(r, 10 - (n % 5) * 2));
      ayniAnda -= 1;
      return uygun(n);
    },
    5,
  );
  assert.deepEqual(sonuc, adaylar.filter(uygun).slice(0, 5));
  assert.equal(sorulan, 10, 'ikinci gruptan sonra durdu');
  assert.equal(enCok, 5);
});

test('gruplaSec: kuralı sorulamayan kişi önerilmiyor', async () => {
  const sonuc = await gruplaSec([1, 2, 3], async (n) => { if (n === 2) throw new Error('ağ'); return true; }, 5);
  assert.deepEqual(sonuc, [1, 3]);
  assert.deepEqual(await gruplaSec([], async () => true, 5), []);
});

test('akış öteki okumaları beklemiyor; beğeni ve kayıt bilinmeden düğmeler pasif', () => {
  const etki = AGIM.slice(AGIM.indexOf('akisiGetir({\n'), AGIM.indexOf('}, [kullaniciId, oturumHazir, tazeleme]);'));
  assert.ok(etki.length > 0);
  assert.doesNotMatch(etki, /await /);
  assert.match(etki, /setAkis\(paylasimlar\);\s*setDurum\('hazir'\);/);
  assert.match(etki, /onKimlikler: \(idler\) => \{/);
  assert.match(AGIM, /profilDurumu === 'hazir' \? \(benim\?\.bolumId \?\? null\) : undefined/);
  assert.match(AGIM, /kayitBilinmiyor=\{kayitlilar === null\}/);
  assert.match(KART, /disabled=\{!begeni\}/);
  assert.match(KART, /disabled=\{kayitBilinmiyor\}/);
});

test('kırılım kancası oturum kapısının üstünde: /agim doğrudan açılınca sayfa çökmüyor', () => {
  const kanca = AGIM.indexOf('useGenisEkran(LG_SORGUSU)');
  assert.ok(kanca > 0 && kanca < AGIM.indexOf('if (!oturumHazir) {'));
  assert.doesNotMatch(AGIM.slice(AGIM.indexOf('if (!oturumHazir) {')), /React\.use[A-Z]\w+[(<]|= use[A-Z]\w+\(/);
});

test('telefon alan kartı kısa; ayrıntı ve "Alanımı değiştir" Alanım görünümünde', () => {
  assert.match(AGIM, /sade=\{bolum === 'akis'\}/);
  const sade = PARCA.slice(PARCA.indexOf('  if (sade) {'), PARCA.indexOf('Mesleki alanın</p>'));
  assert.match(sade, /flex h-21 items-center/);
  assert.match(sade, /'\/agim\/alanim'/);
  assert.match(sade, /'\/agim\/kesfet'/);
  assert.match(sade, /min-h-11/);
  /* Yüklenirken aynı yükseklik. */
  assert.match(PARCA, /sade \? 'h-21 lg:h-40' : 'h-40'/);
});

test('öneri şeridi: bağlantı modeli, kimse yoksa çizilmiyor, sorgu sürerken "kimse yok" denmiyor', () => {
  const serit = PARCA.slice(PARCA.indexOf('const OneriKarti'));
  assert.match(serit, /Bağlantı kur/);
  assert.doesNotMatch(serit, /Takip et/);
  assert.match(serit, /if \(!yukleniyor && kisiler\.length === 0\) return null;/);
  assert.match(serit, /snap-x snap-mandatory/);
  assert.match(serit, /href="\/agim\/kesfet"/);
  assert.match(PARCA, /\) : !veri\.oneriHazir \? \(/);
});
