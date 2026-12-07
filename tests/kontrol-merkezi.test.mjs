import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('menüde yazılmamış modül yok: "yakında" ya da yer tutucu öğe konmuyor', () => {
  const kabuk = oku('src/components/yonetim/YonetimKabuk.tsx');
  const liste = kabuk.slice(kabuk.indexOf('}[] = ['), kabuk.indexOf('const GRUP_ADI'));
  assert.doesNotMatch(liste, /yakında|Yakında|hazırlanıyor/i);
});

test('tema tercihi tarayıcı deposunda ve hata yakalanarak okunuyor', () => {
  const kabuk = oku('src/components/yonetim/YonetimKabuk.tsx');
  assert.match(kabuk, /try \{\s*const t = window\.localStorage\.getItem\(TEMA_ANAHTARI\)/);
  assert.match(kabuk, /data-tema=\{koyu \? 'koyu' : undefined\}/);
  assert.match(kabuk, /'acik' \| 'koyu' \| 'sistem'/);
  assert.match(oku('src/index.css'), /\.km\[data-tema="koyu"\]/);
});

test('Kontrol Merkezi yalnız gerçek uçlardan okuyor, örnek veri içermiyor', () => {
  const s = oku('src/components/yonetim/OzetSayfasi.tsx');
  for (const f of ['fetchAdminOzet', 'fetchYonetimTrafik', 'fetchHaftalikOlcum', 'fetchKaynakSagligi', 'useCanliOturumlar']) {
    assert.ok(s.includes(f), f);
  }
  const kod = s.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /Math\.random|ornek|demo/i);
});

test('örnek veri yalnız geliştirme girişinde', () => {
  const vite = oku('vite.config.ts');
  assert.doesNotMatch(vite, /yonetim-test\.html/);
  assert.match(oku('src/dev/YonetimDevFixture.tsx'), /örnek veri · geliştirme/);
});

test('modül ekranları ortak Control Center parçalarını kullanıyor', () => {
  for (const s of ['Tarama', 'Ogrenciler', 'Basvurular', 'Sirketler', 'Ilanlar', 'Analitik', 'Canli', 'Onay']) {
    const k = oku(`src/components/yonetim/${s}Sayfasi.tsx`);
    assert.match(k, /from '\.\/km'/, s);
    assert.match(k, /<KmSayfaBasligi/, s);
  }
});

test('süzgeçler yatay çip satırı değil, açılır liste', () => {
  for (const s of ['Basvurular', 'Sirketler', 'Ilanlar']) {
    const k = oku(`src/components/yonetim/${s}Sayfasi.tsx`);
    assert.match(k, /<select/, s);
    assert.doesNotMatch(k, /role="group" aria-label="(Durum|Kaynak|Sahiplenme)"/, s);
  }
});

test('Sistem modülleri menüde, panelde ve yeni panel yollarında', () => {
  const kabuk = oku('src/components/yonetim/YonetimKabuk.tsx');
  const panel = oku('src/components/yonetim/YonetimPaneli.tsx');
  const app = oku('src/App.tsx');
  for (const k of ['gunluk', 'seo', 'otomasyonlar', 'bildirimler', 'guvenlik', 'veritabani', 'raporlar', 'ayarlar', 'kalite']) {
    assert.match(kabuk, new RegExp(`kimlik: '${k}'`), k);
    assert.ok(panel.includes(`etkin === '${k}'`), k);
    assert.ok(app.includes(`'/yonetim/${k}'`), k);
  }
});

test('Kontrol Merkezi arama sayımı ortak tanımı kullanıyor (Gmail arama değil)', () => {
  const s = oku('src/components/yonetim/OzetSayfasi.tsx');
  assert.match(s, /aramaMotoruMu\(k\.ad\)/);
  assert.doesNotMatch(s, /ARAMA_MOTORU =/);
});

test('raporlarda kişisel veri yok', () => {
  const r = oku('src/components/yonetim/RaporlarSayfasi.tsx');
  assert.doesNotMatch(r, /fetchPanelOgrencileri|eposta|e-posta'/);
});
