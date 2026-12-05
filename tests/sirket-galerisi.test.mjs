import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* ŞİRKET FOTOĞRAF GALERİSİ (20270208010000): yazma yalnız şirket üyesine. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const GOC = oku('supabase/migrations/20270208010000_sirket_fotograf_galerisi.sql');
const KOD = GOC.replace(/\/\*[\s\S]*?\*\//g, '');

test('tablo: okuma herkese, yazma/güncelleme yalnız şirket üyesine, silme üye ya da yönetici', () => {
  assert.match(KOD, /for select to anon, authenticated\s+using \(true\)/);
  assert.match(KOD, /for insert to authenticated\s+with check \(public\.is_company_member\(company_id\)\)/);
  assert.match(KOD, /for update to authenticated\s+using \(public\.is_company_member\(company_id\)\)\s+with check \(public\.is_company_member\(company_id\)\)/);
  assert.match(KOD, /for delete to authenticated\s+using \(public\.is_company_member\(company_id\) or public\.is_admin\(\)\)/);
  assert.match(KOD, /enable row level security/);
});

test('satırın dosya yolu kendi şirket klasöründe (başka şirketin dosyası bağlanamaz)', () => {
  assert.match(KOD, /check \(dosya_yolu like company_id::text \|\| '\/%' and dosya_yolu !~ '\\.\\.'\)/);
});

test('yalnız açıklama ve sıra güncellenebiliyor; şirket ve yol değiştirilemiyor', () => {
  assert.match(KOD, /grant update \(aciklama, sira\) on public\.sirket_fotograflari to authenticated/);
  assert.doesNotMatch(KOD, /grant update \([^)]*(company_id|dosya_yolu)/);
});

test('depolama: yükleme/silme ilk klasörün üyesi olunan şirket olmasını istiyor; 2 MB, yalnız görsel', () => {
  assert.match(KOD, /'sirket-galerisi', 'sirket-galerisi', true, 2097152, array\['image\/jpeg', 'image\/png', 'image\/webp'\]/);
  assert.match(KOD, /bucket_id = 'sirket-galerisi' and public\.sirket_galeri_klasoru_uye_mi\(name\)/);
  assert.match(KOD, /then public\.is_company_member\(\(\(storage\.foldername\(nesne\)\)\[1\]\)::uuid\)\s+else false/);
});

test('şirket başına en fazla 12 fotoğraf (sunucu) ve arayüz aynı sınırı söylüyor', () => {
  assert.match(KOD, />= 12 then/);
  assert.match(oku('src/lib/sirket-galerisi.ts'), /export const GALERI_EN_FAZLA = 12;/);
});

test('göç yorumlarında noktalı virgül yok', () => {
  for (const blok of GOC.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});

test('boş galeride örnek fotoğraf yok: boş durum yazısı', () => {
  assert.match(oku('src/components/sirket-profili/SirketKariyerSayfasi.tsx'), /henüz fotoğraf eklemedi/);
});
