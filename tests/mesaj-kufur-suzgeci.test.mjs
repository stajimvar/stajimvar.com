import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Mesajlarda küfür süzgeci (19 Aralık 2026): yorumlardaki metin kuralı. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('sunucu mesajlar tablosunda süzüyor, istemci önceden uyarıyor', () => {
  const goc = oku('supabase/migrations/20270329050000_mesaj_kufur_suzgeci.sql');
  assert.match(goc, /before insert or update of metin on public\.mesajlar/);
  assert.match(goc, /public\.uygunsuz_metin_mi\(NEW\.metin\)[\s\S]*?'mesaj-uygunsuz'/);
  const sorgu = oku('src/lib/queries/mesajlasma.ts');
  assert.match(sorgu, /'mesaj-uygunsuz': 'Mesajında uygunsuz bir ifade var\. Düzeltip yeniden gönder\.'/);
  assert.match(sorgu, /if \(uygunsuzMetinMi\(metin\)\) \{/);
  assert.match(oku('supabase/tests/yorum-kufur-suzgeci.test.sql'), /mesaj_metin_kontrol_tg/);
});
