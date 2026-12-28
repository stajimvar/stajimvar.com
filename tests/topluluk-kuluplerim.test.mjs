import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

/* Topluluk'tan çıkmadan kulüplerine bakma (28 Aralık 2026, kullanıcı isteği). */

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, ' ');
const agim = oku('src/components/sosyal/AgimSayfasi.tsx');
const parca = oku('src/components/sosyal/ToplulukKulupleri.tsx');
const akis = oku('src/components/sosyal/KulupAkisi.tsx');
const kutu = oku('src/components/sosyal/YaziPaylasimKutusu.tsx');
const app = oku('src/App.tsx');

test('seçim adreste: gezinme ve geri tuşu sorguyu da yeniliyor', () => {
  assert.equal(app.split('setSorgu(window.location.search);').length, 3);
  assert.match(app, /kulupSlug=\{new URLSearchParams\(sorgu\)\.get\('kulup'\)\}/);
  assert.match(parca, /`\/agim\?kulup=\$\{encodeURIComponent\(slug\)\}`/);
  assert.match(parca, /href=\{kulupAkisYolu\(kulup\.slug\)\}/);
});

test('yalnız üye olunan kulüp açılıyor; bilinmeyen adres normal akış', () => {
  assert.match(agim, /kulupler\.find\(\(k\) => k\.uyeMiyim && k\.slug === istenenSlug\) \?\? null/);
  assert.match(agim, /const istenenSlug = bolum === 'akis' \? kulupSlug : null;/);
});

test('kutu ve liste kulübe bağlı: yarım yazı ve geç cevap başka kulübe geçmiyor', () => {
  assert.match(agim, /<YaziPaylasimKutusu\s+key=\{seciliKulup\?\.sektorId \?\? 'akis'\}\s+taslak=\{taslak\(seciliKulup\?\.sektorId \?\? 'akis'\)\}\s+kulupId=\{seciliKulup\?\.sektorId\}/);
  assert.match(agim, /<KulupAkisPaneli\s+key=\{seciliKulup\.sektorId\}/);
  assert.match(akis, /if \(sira !== istek\.current\) return;/);
  /* Kulüpten dönünce eski "Cevapla" isteği kutuyu yeniden açmıyor. */
  assert.match(kutu, /const sonIstek = React\.useRef\(soruIstegi\?\.no \?\? 0\);/);
});

test('kulüp görünümünde soru kartı, sekmeler, keşfet ve alan kartı yok', () => {
  const kulup = agim.slice(agim.indexOf('{seciliKulup ? (\n'), agim.indexOf(") : bolum === 'kesfet' ? ("));
  assert.ok(kulup.includes('<KulupAkisPaneli'));
  assert.doesNotMatch(kulup, /soruKarti|Paylaşım türü|kulupSatiri/);
  assert.match(agim, /\{!kulupte && !uyelerOkunuyor && takipBlogu\}\s*\{!kulupte && bolum !== 'kesfet' && !uyelerOkunuyor && !kuluplerAkista/);
  assert.match(akis, /Bu kulüpte henüz paylaşım yok\. İlkini sen yaz\./);
});

test('Kulüplerim: altı satır, taç sözle de anlatılıyor, şirkette yok; telefonda tek düğme', () => {
  assert.match(parca, /const ILK_KULUP_ADEDI = 6;/);
  assert.match(parca, /<span className="sr-only">Kurucu Üye<\/span>/);
  assert.match(parca, /'Tüm kulüpler' : 'Bir kulübe katıl'/);
  assert.match(agim, /!benim\?\.sirketId && <Kuluplerim/);
  assert.match(agim, /!genisEkran && bolum === 'akis' && !benim\?\.sirketId && <KulupSecici/);
  assert.match(parca, /if \(veri\.durum === 'hata'\) return null;\s*if \(kulupler\.length === 0\) \{[\s\S]*?Bir kulübe katıl[\s\S]*?\}\s*const toplam = [^\n]*\s*const sec/);
  assert.doesNotMatch(parca, /overflow-x-auto/);
  /* Keşfet yalnız üye olunmayanları öneriyor. */
  assert.match(parca, /veri\.kulupler\.filter\(\(k\) => !k\.uyeMiyim\)\.slice\(0, KESFET_ADEDI\)/);
});

test('sol sütunda iç kaydırma yok; ekrandan uzunsa alt kenarı yapışıyor', () => {
  const sol = agim.slice(agim.indexOf('style={{ top: solUst }}') - 80, agim.indexOf('<main'));
  assert.ok(sol.includes('ref={setSolSutun}'));
  assert.doesNotMatch(agim.slice(agim.indexOf('<aside')), /overflow-y-auto|max-h-\[/);
  assert.match(oku('src/components/sosyal/useYapiskanUst.ts'), /min\(\$\{UST\}px, calc\(100dvh - \$\{boy \+ ALT_BOSLUK\}px\)\)/);
  assert.match(parca, /title=\{kulup\.ad\}/);
});
