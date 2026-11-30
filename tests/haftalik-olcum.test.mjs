import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* HAFTALIK ÖLÇÜM (30 Kasım 2026): denetimin "haftalık izlenecek sayılar"ı panelde. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('göç: yalnız yönetici, anonim çağıramaz, ekip başvurusu sayılmıyor, kurucu şirketleri ayrı', () => {
  const g = oku('supabase/migrations/20270202010000_haftalik_olcum.sql');
  assert.match(g, /if not public\.is_admin\(\) then/);
  assert.match(g, /security definer\nset search_path = public/);
  assert.match(g, /revoke all on function public\.yonetim_haftalik_olcum\(\) from public, anon;/);
  assert.match(g, /p\.role = 'admin'\)/);
  for (const id of ['32065e10-', 'c45398eb-', 'b06a206a-', '1db9b3ef-']) assert.ok(g.includes(id), id);
  /* Şirket tablosuna işaret eklenmiyor (kurucu şirketlerine dokunulmuyor). */
  assert.doesNotMatch(g, /alter table/i);
  for (const alan of ['yeniOgrenci', 'basvuruDis', 'basvuruKurucu', 'yonlendirme', 'disIsverenIlan'])
    assert.ok(g.includes(`'${alan}'`), alan);
});

test('panel: tablo telefonda kayıyor, anlamı düz metinle yazıyor, hata sıfır göstermiyor', () => {
  const s = oku('src/components/yonetim/OzetSayfasi.tsx');
  assert.match(s, /<Kart baslik="Haftalık seyir \(son 8 hafta\)">/);
  assert.match(s, /overflow-x-auto/);
  assert.match(s, /Marka dışı Google\s+tıklaması Search Console'da\./);
  assert.match(s, /haftalikHata \? \(\s*<BosDurum mesaj="Haftalık ölçüm alınamadı" \/>/);
  assert.match(oku('src/lib/queries/index.ts'), /rpc\('yonetim_haftalik_olcum' as never\)/);
});
