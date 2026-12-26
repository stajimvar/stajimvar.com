import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Şirket deneyiminde küfür süzgeci + panelde uygunsuz ad düzeltme (20 Aralık 2026). */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const GOC = oku('supabase/migrations/20270329060000_deneyim_suzgeci_panel_ad_duzeltme.sql');

test('şirket deneyimi metin kuralından geçiyor', () => {
  assert.match(GOC, /before insert or update of baslik, metin, pozisyon, surec on public\.sirket_deneyimleri/);
  assert.match(GOC, /'deneyim-uygunsuz'/);
  const kod = oku('src/lib/sirket-deneyimleri.ts');
  assert.match(kod, /\[g\.baslik, g\.metin, g\.pozisyon, g\.surec\]\.some\(\(m\) => uygunsuzMetinMi\(m\)\)/);
});

test('panel uygunsuz adları işaretliyor, başa alıyor ve yönetici düzeltebiliyor', () => {
  assert.match(GOC, /if not public\.is_admin\(\) then/);
  assert.match(GOC, /if public\.uygunsuz_ad_mi\(ad\) then/);
  assert.match(GOC, /'kullanici' \|\| left\(replace\(p_kisi::text, '-', ''\), 8\)/);
  assert.match(GOC, /order by uygunsuz_ad desc, updated_at desc nulls last/);
  const sayfa = oku('src/components/yonetim/OgrencilerSayfasi.tsx');
  assert.match(sayfa, /<KmRozet ton="kritik">Uygunsuz ad<\/KmRozet>/);
  assert.match(sayfa, /Adı düzelt/);
  assert.match(oku('supabase/tests/yorum-kufur-suzgeci.test.sql'), /GECTI  yonetici olmayan ad duzeltemedi/);
});
