import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/*
  ARA KATMAN YANITLARINDA GÜVENLİK BAŞLIKLARI (28 Kasım 2026)

  public/_headers Pages Function yanıtlarına uygulanmıyor; /yonetim, /cv,
  şirket paneli gibi kabuk adresleri başlıksız çıkıyordu (canlıda ölçüldü).
  functions/_middleware.ts her yanıtı guvenlikBasliklariniTamamla'dan
  geçiriyor. Bu test iki listenin ayrışmamasını ve sarmalayıcının
  kaldırılmamasını koruyor.
*/

const oku = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const araKatman = oku('functions/_middleware.ts');

function genelBlok() {
  const satirlar = oku('public/_headers').split('\n');
  const bas = satirlar.indexOf('/*');
  const basliklar = {};
  for (const s of satirlar.slice(bas + 1)) {
    if (s && !/^\s/.test(s)) break;
    const m = s.trim().match(/^([A-Za-z-]+):\s*(.+)$/);
    if (m && !s.trim().startsWith('#')) basliklar[m[1]] = m[2];
  }
  return basliklar;
}

function araKatmanBasliklari() {
  const blok = araKatman.slice(araKatman.indexOf('const GUVENLIK_BASLIKLARI'));
  const govde = blok.slice(0, blok.indexOf('};'));
  const basliklar = {};
  for (const m of govde.matchAll(/'([A-Za-z-]+)':\s*\n?\s*("([^"]*)"|'([^']*)')/g)) basliklar[m[1]] = m[3] ?? m[4];
  return basliklar;
}

test('ara katman güvenlik başlıkları _headers genel bloğuyla aynı', () => {
  const genel = genelBlok();
  const ara = araKatmanBasliklari();
  assert.ok(Object.keys(ara).length >= 6, 'ara katman başlık listesi okunamadı');
  for (const [ad, deger] of Object.entries(ara)) {
    assert.equal(deger, genel[ad], `${ad} ara katmanda _headers'tan farklı`);
  }
  for (const ad of ['Strict-Transport-Security', 'X-Frame-Options', 'Content-Security-Policy']) {
    assert.ok(ara[ad], `${ad} ara katman listesinde yok`);
  }
});

test('onRequest her yanıtı güvenlik başlığı sarmalayıcısından geçiriyor', () => {
  assert.match(
    araKatman,
    /export const onRequest: PagesFunction<Ortam> = async \(baglam\) =>\n\s*guvenlikBasliklariniTamamla\(await istegiIsle\(baglam\)/,
  );
  /* Var olan başlığın üzerine yazılmıyor (statik dosyaların _headers değeri kalıyor). */
  assert.match(araKatman, /if \(!yeni\.headers\.has\(ad\)\) yeni\.headers\.set\(ad, deger\);/);
});

test('çerçeve izni yalnız gömülü araç adresinde; ara katman ile _headers aynı adresi söylüyor', () => {
  /* 27 Aralık 2026: ilan kutucuğu ikinci gömülü adres; joker yok. */
  assert.match(araKatman, /const GOMULU_ADRESLER = new Set\(\['\/gomulu\/staj-gunu-hesaplama', '\/gomulu\/staj-ilanlari'\]\);/);
  assert.match(araKatman, /frame-ancestors \*; upgrade-insecure-requests/);
  assert.match(oku('public/_headers'), /\n\/gomulu\/staj-gunu-hesaplama\n/);
  assert.match(oku('public/_headers'), /\n\/gomulu\/staj-ilanlari\n/);
});
