/**
 * KONUM SÖZLÜĞÜ — JS'TEN SQL'E (30 Kasım 2026)
 *
 * Veritabanı tetikleyicisi (20270130010000_konum_cozumleme.sql) ilanın
 * ilini `public.konum_sozlugu` tablosuyla çözüyor. Tablo bu betiğin
 * çıktısı: il listesi ve ilçe/semt sözlüğü YALNIZ src/lib/il-bul.mjs ve
 * src/lib/konum-coz.mjs içinde yazılı, SQL elle yazılmıyor.
 *
 * Sözlük değişince:
 *   node scripts/konum-sozlugu.mjs > /tmp/sozluk.sql
 * çıktısı yeni bir göçe konur. tests/konum-cozumleme.test.mjs son göçteki
 * tablonun JS ile aynı olduğunu denetliyor; ayrışırsa test düşüyor.
 */
import { fileURLToPath } from 'node:url';
import { ILCE_IL, TR_ILLERI, katla } from '../src/lib/il-bul.mjs';
import { ILCE_ADI } from '../src/lib/konum-coz.mjs';

/** @returns {Array<{ sira: number, anahtar: string, il: string, ilce: string|null }>} */
export function sozlukSatirlari() {
  const satirlar = [];
  for (const il of TR_ILLERI) satirlar.push({ anahtar: katla(il), il, ilce: null });
  for (const [anahtar, il] of Object.entries(ILCE_IL)) {
    if (!il) continue;
    satirlar.push({ anahtar, il, ilce: ILCE_ADI[anahtar] ?? null });
  }
  return satirlar.map((s, i) => ({ sira: i + 1, ...s }));
}

const tirnak = (s) => (s == null ? 'null' : `'${String(s).replace(/'/g, "''")}'`);

/** Göçe konan `insert ... values` bloğu. */
export function sozlukSql() {
  const satirlar = sozlukSatirlari().map(
    (s) => `  (${s.sira}, ${tirnak(s.anahtar)}, ${tirnak(s.il)}, ${tirnak(s.ilce)})`,
  );
  return `insert into public.konum_sozlugu (sira, anahtar, il, ilce) values\n${satirlar.join(',\n')};`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.stdout.write(`${sozlukSql()}\n`);
}
