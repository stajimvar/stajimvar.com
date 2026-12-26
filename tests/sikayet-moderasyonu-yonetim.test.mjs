import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  YÖNETİCİ — ŞİKÂYET MODERASYONU EKRANI (Y2, göç 20270313010000 / PR #617)
  Kuyruk, durum + not, paylaşımı gerekçeyle kaldırma ve geri alma.
  Yetki sunucuda (is_admin); ekran yalnız yöneticiye çiziliyor.
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const sayfa = oku('src/components/yonetim/SikayetlerSayfasi.tsx');
const sorgu = oku('src/lib/queries/sikayet-moderasyonu.ts');
const kabuk = oku('src/components/yonetim/YonetimKabuk.tsx');
const panel = oku('src/components/yonetim/YonetimPaneli.tsx');
const app = oku('src/App.tsx');

test('menü ve adres: sikayetler, platform grubunda, yalnız yönetici kapısının içinde', () => {
  assert.match(kabuk, /\{ kimlik: 'sikayetler', etiket: 'Şikâyetler', ikon: Flag, grup: 'platform' \}/);
  assert.match(kabuk, /\| 'sikayetler'/);
  assert.match(panel, /sikayetler: `\$\{YOL_ONEKI\}\/sikayetler`,/);
  assert.match(panel, /\{etkin === 'sikayetler' && <SikayetlerSayfasi \/>\}/);
  const kume = app.slice(app.indexOf('const YENI_PANEL_YOLLARI'), app.indexOf(']);', app.indexOf('const YENI_PANEL_YOLLARI')));
  assert.match(kume, /'\/yonetim\/sikayetler'/);
  assert.match(app, /if \(YENI_PANEL_YOLLARI\.has\(temizYol\)[\s\S]{0,400}if \(!isAdmin\) \{/);
});

test('yazma yalnız dört RPC: tabloya doğrudan yazma ve from() yok', () => {
  const kod = yorumsuz(sorgu);
  assert.match(kod, /db\.rpc\('yonetici_sikayetler', \{ p_durum: durum, p_adet: SAYFA_ADEDI, p_oncesi: oncesi \}\)/);
  assert.match(kod, /db\.rpc\('yonetici_sikayet_durumu', \{ p_rapor: raporId, p_durum: durum, p_not: not \}\)/);
  assert.match(kod, /db\.rpc\('yonetici_paylasimi_kaldir', \{ p_post: postId, p_gerekce: gerekce \}\)/);
  assert.match(kod, /db\.rpc\('yonetici_paylasimi_geri_al', \{ p_post: postId \}\)/);
  assert.equal((kod.match(/db\.rpc\(/g) ?? []).length, 4);
  assert.doesNotMatch(kod, /\.(insert|update|upsert|delete)\(/);
  assert.doesNotMatch(kod, /db\.from\(/);
  /* Sayfa sorgu katmanını atlamıyor. */
  assert.doesNotMatch(yorumsuz(sayfa), /supabase|\.rpc\(|\.from\('/);
});

test('medya: özel kovadan oturumla indirme; imzalı ya da genel adres yok; nesne adresi bırakılıyor', () => {
  const kod = yorumsuz(sorgu);
  assert.match(kod, /db\.storage\.from\('sosyal-paylasim'\)\.download\(yol\)/);
  assert.doesNotMatch(kod + yorumsuz(sayfa), /createSignedUrl|getPublicUrl/);
  assert.match(sayfa, /URL\.createObjectURL\(blob\)/);
  assert.match(sayfa, /URL\.revokeObjectURL\(nesneAdresi\)/);
});

test('hata cümleleri: yetki, kayıt bulunamadı, bağlantı', () => {
  assert.match(sorgu, /kod === '42501'\) return new Error\('Bu işlem için yönetici yetkisi gerekiyor\.'\)/);
  assert.match(sorgu, /kod === 'P0002'\) return new Error\('Kayıt bulunamadı/);
  assert.match(sorgu, /return new Error\('Sunucuya ulaşılamadı\. Bağlantını kontrol edip yeniden dene\.'\)/);
});

test('kaldırma: gerekçe 5–1000 ve onay kutusu olmadan düğme kapalı; geri alma iki adımlı', async () => {
  assert.match(sorgu, /export const KALDIRMA_GEREKCESI_EN_AZ = 5;/);
  assert.match(sorgu, /export const KALDIRMA_GEREKCESI_EN_COK = 1000;/);
  assert.match(sayfa, /const kaldirHazir = kaldirmaGerekcesiGecerli\(gerekce\) && onay;/);
  assert.match(sayfa, /disabled=\{!kaldirHazir \|\| islemde\}[\s\S]{0,120}Kaldırmayı onayla/);
  assert.match(sayfa, /onClick=\{\(\) => setAdim\('geriAl'\)\}/);
  assert.match(sayfa, /Geri almayı onayla/);
  /* "Paylaşımı kaldır" düğmesi doğrudan RPC çağırmıyor, önce onay adımını açıyor. */
  assert.match(sayfa, /onClick=\{\(\) => setAdim\('kaldir'\)\}>\s*Paylaşımı kaldır/);
});

test('süzgeç: açılır liste, varsayılan Yeni; yatay çip satırı yok; imleçli "Daha fazla"', () => {
  assert.match(sayfa, /React\.useState<Suzgec>\('yeni'\)/);
  assert.match(sayfa, /<select value=\{suzgec\}/);
  assert.doesNotMatch(sayfa, /KmSecici|role="tablist"/);
  assert.match(sayfa, /sikayetleriGetir\(suzgec === 'tumu' \? null : suzgec, son\.olusturma\)/);
  assert.match(sayfa, /Daha fazla/);
});

test('telefonda okunuyor: hover ya da title ile gizli bilgi yok; dört durum çiziliyor', () => {
  const kod = yorumsuz(sayfa);
  assert.doesNotMatch(kod, /title=|onMouseEnter|group-hover/);
  assert.match(kod, /<KmIskelet/);
  assert.match(kod, /<KmBant ton="kritik" rol="alert">\{hata\}<\/KmBant>/);
  assert.match(kod, /Henüz şikâyet yok\./);
  assert.match(kod, /Hedef artık yok; silinmiş olabilir\./);
});

test('sebep etiketleri kullanıcının gördüğü sözlükten (MesajSikayet)', () => {
  assert.match(sayfa, /import \{ SEBEPLER \} from '\.\.\/mesaj\/MesajSikayet';/);
  assert.match(oku('src/components/mesaj/MesajSikayet.tsx'), /export const SEBEPLER/);
});
