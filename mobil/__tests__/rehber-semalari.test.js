/**
 * Rehber şemaları (mobil B6-3): 11 SVG şemanın yerel PNG kopyası. Düz JS +
 * fs + crypto. SVG değişirse ya da web yeni bir şema eklerse burası kırılır;
 * PNG yeniden üretilip haritaya yazılmalı (src/veri/rehber-semalari.ts).
 */
const { createHash } = require('crypto');
const { existsSync, readdirSync, readFileSync, statSync } = require('fs');
const { join } = require('path');

const MOBIL = join(__dirname, '..');
const KOK = join(MOBIL, '..');
const harita = readFileSync(join(MOBIL, 'src/veri/rehber-semalari.ts'), 'utf8');
const kayitlar = [...harita.matchAll(/'(\/rehber-gorseller\/([a-z0-9-]+)\.svg)': \{ gorsel: require\('\.\.\/\.\.\/assets\/rehber-semalari\/([a-z0-9-]+)\.png'\), svgSha256: '([0-9a-f]{64})' \}/g)].map(
  (m) => ({ yol: m[1], ad: m[2], png: m[3], sha: m[4] }),
);

test('haritada 11 kayıt; her kaydın PNG dosyası var ve adı SVG ile aynı', () => {
  expect(kayitlar).toHaveLength(11);
  for (const k of kayitlar) {
    expect(k.png).toBe(k.ad);
    const dosya = join(MOBIL, 'assets/rehber-semalari', `${k.png}.png`);
    expect([k.png, existsSync(dosya)]).toEqual([k.png, true]);
    expect(readFileSync(dosya).subarray(1, 4).toString()).toBe('PNG');
  }
});

test('svgSha256 depodaki public/rehber-gorseller/<ad>.svg ile aynı (SVG değişirse PNG yeniden üretilmeli)', () => {
  for (const k of kayitlar) {
    const svg = readFileSync(join(KOK, 'public/rehber-gorseller', `${k.ad}.svg`));
    expect([k.ad, createHash('sha256').update(svg).digest('hex')]).toEqual([k.ad, k.sha]);
  }
});

test('web kaynağındaki (src/data) bütün şema yolları haritada; harita fazlası yok', () => {
  const yollar = new Set();
  const dolas = (klasor) => {
    for (const ad of readdirSync(klasor)) {
      const yol = join(klasor, ad);
      if (statSync(yol).isDirectory()) dolas(yol);
      else for (const m of readFileSync(yol, 'utf8').matchAll(/\/rehber-gorseller\/[a-z0-9-]+\.svg/g)) yollar.add(m[0]);
    }
  };
  dolas(join(KOK, 'src/data'));
  expect([...yollar].sort()).toEqual(kayitlar.map((k) => k.yol).sort());
});
