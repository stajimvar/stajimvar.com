import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  YÖNETİCİ — BÖLÜM VE ALAN DÜZELTME EKRANI (Faz B-2, kullanıcı isteği 8 Aralık 2026)
  Gerekçeli düzeltme, işlem kaydı, yetkisiz kullanıcıya kapalı.
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const sayfa = oku('src/components/yonetim/AlanDuzeltmeSayfasi.tsx');
const sorgu = oku('src/lib/queries/alan-duzeltme.ts');
const kabuk = oku('src/components/yonetim/YonetimKabuk.tsx');
const panel = oku('src/components/yonetim/YonetimPaneli.tsx');
const app = oku('src/App.tsx');
const goc = oku('supabase/migrations/20270228010000_b2_mesleki_alan_secimi.sql');

test('menü ve adres: alanduzelt, yalnız yönetici kapısının içinde', () => {
  assert.match(kabuk, /\{ kimlik: 'alanduzelt', etiket: 'Bölüm ve Alan Düzeltme', ikon: UserCog, grup: 'platform' \}/);
  assert.match(panel, /alanduzelt: `\$\{YOL_ONEKI\}\/alanduzelt`,/);
  assert.match(panel, /\{etkin === 'alanduzelt' && <AlanDuzeltmeSayfasi \/>\}/);
  assert.match(app, /'\/yonetim\/alanduzelt',\s*\]\);/);
  /* YENI_PANEL_YOLLARI dalı yönetici değilse paneli çizmiyor. */
  assert.match(app, /if \(YENI_PANEL_YOLLARI\.has\(temizYol\)[\s\S]{0,400}if \(!isAdmin\) \{/);
});

test('yazma yalnız iki RPC: tabloya doğrudan yazma yok', () => {
  const kod = yorumsuz(sorgu);
  assert.match(kod, /db\.rpc\('sosyal_bolum_duzelt', \{ p_profile_id: profilId, p_bolum_slug: bolumSlug, p_gerekce: gerekce \}\)/);
  assert.match(kod, /db\.rpc\('yonetici_mesleki_alan_duzelt', \{ p_profile_id: profilId, p_alan_slug: alanSlug, p_gerekce: gerekce \}\)/);
  assert.doesNotMatch(kod, /\.(insert|update|upsert|delete)\(/);
});

test('sunucu yetkisi ve gerekçe: yonetici_mesleki_alan_duzelt is_admin ve 5 karakter istiyor, iz yazıyor', () => {
  const f = goc.slice(goc.indexOf('create or replace function public.yonetici_mesleki_alan_duzelt'));
  assert.match(f, /if not public\.is_admin\(\) then/);
  assert.match(f, /length\(btrim\(p_gerekce\)\) < 5/);
  assert.match(f, /insert into public\.social_profile_denetim/);
  assert.match(goc, /revoke all on function public\.yonetici_mesleki_alan_duzelt\(uuid, text, text\) from public, anon;/);
});

test('ekran: gerekçe olmadan düğmeler kapalı; alan düzeltmesi yalnız ortak programda', () => {
  assert.match(sayfa, /const gerekceGecerli = gerekce\.trim\(\)\.length >= 5;/);
  assert.match(sayfa, /disabled=\{!yeniBolum \|\| yeniBolum === ayrinti\.bolumSlug \|\| !gerekceGecerli \|\| islemde\}/);
  assert.match(sayfa, /disabled=\{!yeniAlan \|\| yeniAlan === alanBilgisi\?\.alan\.slug \|\| !gerekceGecerli \|\| islemde\}/);
  assert.match(sayfa, /const ortakProgram = Boolean\(ayrinti\?\.bolumId\) && alanBilgisi\?\.kaynak !== 'bolum';/);
});

test('ekran: işlem kaydı gösteriliyor; CV ile katalog farkı uyarısı; telefonda okunuyor (hover yok)', () => {
  assert.match(sayfa, /denetimKayitlari\(secili\)/);
  assert.match(sayfa, /İşlem kaydı/);
  assert.match(sayfa, /CV'deki bölüm metni ile profildeki katalog bölümü farklı/);
  assert.doesNotMatch(yorumsuz(sayfa), /title=|onMouseEnter|group-hover/);
});
