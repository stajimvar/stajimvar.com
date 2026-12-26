/**
 * GEÇERLİ OKUL LİSTESİ (26 Aralık 2026)
 *
 * Türkiye listesi elle bakılan TR_UNIVERSITIES; yurt dışı Hipo'nun açık
 * listesi (MIT, github.com/Hipo/university-domains-list). İki çıktı aynı
 * kaynaktan: istemcinin önerdiği JSON ile sunucunun kabul ettiği tablo.
 *
 *   node scripts/okul-listesi-uret.mjs <indirilen.json> <goc.sql>
 */
import fs from 'node:fs';
import { katla } from '../src/lib/il-bul.mjs';

const [kaynak, goc] = process.argv.slice(2);
const kod = fs.readFileSync('src/data/turkeyData.ts', 'utf8');
const govde = kod.slice(kod.indexOf('TR_UNIVERSITIES'), kod.indexOf('TR_DEPARTMENTS'));
const turkiye = [...govde.matchAll(/^\s+(?:'((?:[^'\\]|\\.)*)'|"([^"]*)"),?/gm)].map((m) => (m[1] ?? m[2]).replace(/\\'/g, "'"));
const gorulen = new Set(turkiye.map(katla));
const dunya = [];
for (const o of JSON.parse(fs.readFileSync(kaynak, 'utf8'))) {
  const ad = o.name.normalize('NFC').trim().replace(/\s+/g, ' ');
  /* Türkiye okulları kendi listemizden; bozuk harfli ve "| Old" kayıtlar dışarıda. */
  if (o.alpha_two_code === 'TR' || /[\uFFFD|<>]/.test(ad) || ad.length < 3 || ad.length > 160) continue;
  const anahtar = katla(ad);
  if (gorulen.has(anahtar)) continue;
  gorulen.add(anahtar);
  dunya.push(ad);
}
dunya.sort((a, b) => (a < b ? -1 : 1));
fs.writeFileSync('src/data/dunya-universiteleri.json', `${JSON.stringify(dunya, null, 0).replaceAll('","', '",\n"')}\n`);
if (goc) {
  const sablon = fs.readFileSync(goc, 'utf8');
  const liste = [...turkiye, ...dunya].join('\n');
  if (liste.includes('$okullar$')) throw new Error('ayraç listede geçiyor');
  fs.writeFileSync(goc, sablon.replace(/\$okullar\$[\s\S]*?\$okullar\$/, () => `$okullar$\n${liste}\n$okullar$`));
}
console.log({ turkiye: turkiye.length, dunya: dunya.length });
