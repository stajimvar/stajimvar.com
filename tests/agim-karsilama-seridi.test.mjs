import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Ağım: karşılama şeridinin yerinde mesleki alan kartı (Faz C); ikinci h1 yok', () => {
  const agim = oku('src/components/sosyal/AgimSayfasi.tsx');
  /*
    8 Aralık 2026 (kullanıcı kararı, Faz C): "Topluluğunu burada büyüt."
    şeridi kalktı; orta sütunun başında kullanıcının mesleki alanı ve
    gerçek sayılar duruyor (MeslekiAlanKarti).
  */
  assert.doesNotMatch(agim, /Topluluğunu burada büyüt/);
  /* B-2: kart alan tamamlama için kullanıcı ve bölümü de alıyor. */
  assert.match(agim, /<MeslekiAlanKarti\s+veri=\{alanVerisi\}\s+bolumVar=\{Boolean\(benim\?\.bolumId\)\}\s+onNavigate=\{onNavigate\}/);
  assert.equal((agim.match(/<h1[\s>]/g) ?? []).length, 2, 'giriş gerekli ekranı + telefon çubuğu; yeni h1 eklenmedi');
});
