import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { uygunsuzMetinMi } from '../src/lib/uygunsuz-ad.mjs';

/* Örnekler supabase/tests/yorum-kufur-suzgeci.test.sql ile aynı. */
const ENGEL = [
  'siktir git', 'Ananı sikerim', 'orospu çocuğu', 'amk ya', 'AQ', 'göt herif', 'Salak mısın',
  'yavşak', 'fuck this', 'tam bir s1kt1r', 'gerizekalı', 'pezevenk', 'sakso', 'domalt',
];
const SERBEST = [
  'Çok güzel olmuş, tebrikler!', 'Şikâyet ettim ama dönüş yok', 'Bugün çok sikildim', 'sıkça soruluyor',
  'I got the offer at 8am', '5G projesi', 'Read the book', 'She seeks interns', 'Zekalı bir çözüm',
  'Analiz raporu hazır', 'Saksofon çalıyorum', 'Sikke koleksiyonu', 'Ama bence de öyle', 'Bob ile konuştum',
];

test('yorumdaki küfürler engelleniyor', () => {
  for (const m of ENGEL) assert.equal(uygunsuzMetinMi(m), true, m);
});

test('masum cümleler serbest', () => {
  for (const m of SERBEST) assert.equal(uygunsuzMetinMi(m), false, m);
});

test('sunucu yorum kapısında süzüyor; SQL testi aynı örneklerle CI’da', () => {
  const goc = readFileSync(new URL('../supabase/migrations/20270329030000_yorum_kufur_suzgeci.sql', import.meta.url), 'utf8');
  assert.match(goc, /if public\.uygunsuz_metin_mi\(NEW\.metin\) then\s+raise exception 'yorum-uygunsuz'/);
  const sql = readFileSync(new URL('../supabase/tests/yorum-kufur-suzgeci.test.sql', import.meta.url), 'utf8');
  for (const m of [...ENGEL, ...SERBEST]) assert.ok(sql.includes(`'${m.replace(/'/g, "''")}'`), m);
  assert.match(readFileSync(new URL('../.github/workflows/pr-dogrulama.yml', import.meta.url), 'utf8'), /yorum-kufur-suzgeci\.test\.sql/);
  assert.match(readFileSync(new URL('../src/lib/queries/sosyal.ts', import.meta.url), 'utf8'), /if \(uygunsuzMetinMi\(temiz\)\)/);
});
