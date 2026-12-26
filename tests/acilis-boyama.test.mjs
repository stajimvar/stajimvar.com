import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/*
  AÇILIŞTA ÇIPLAK METİN GÖRÜNMESİN

  Soğuk açılışta sayfanın bir an stilsiz göründüğü bildirildi: ön render
  edilmiş SEO metni, dış CSS gelmeden çizilip ekranda kalıyordu (FOUC).

  Yirmi kez elle yenileyip bakmak yerine burada sebep sınanıyor. Elle
  bakmak yalnızca bakılan sayfayı ve o günkü ağ hızını kanıtlar; buradaki
  koşullar üretilen BÜTÜN sayfalar için geçerli ve bir daha bozulursa
  derleme değil test kırılır.

  Sınanan zincir:
    1. Satır içi kritik stil, ilk script'ten ve gövdeden ÖNCE geliyor.
    2. O stil ön render metnini gizliyor (yani metin hiç boyanmıyor).
    3. Dış stil dosyası module script'inden önce isteniyor.
    4. #root'un İLK çocuğu ya görünür ön render gövdesi ya da açılış
       iskeleti; gizli SEO metni her zaman ondan SONRA geliyor.
    5. JS kapalıyken noscript metni geri açıyor — SEO bozulmuyor.
    6. body'nin açık bir arka planı var: beyazdan griye sıçrama olmuyor.
*/

const DIST = path.resolve(import.meta.dirname, '..', 'dist');

function sayfalar() {
  if (!fs.existsSync(DIST)) return [];
  const bulunan = [];
  const gez = (dizin) => {
    for (const oge of fs.readdirSync(dizin, { withFileTypes: true })) {
      const tam = path.join(dizin, oge.name);
      /* _onrender/: kenar çiziminin BOŞ kabuğu ve raporlar — sayfa değil. */
      if (oge.isDirectory()) { if (oge.name !== '_onrender') gez(tam); }
      /* gorsel-kontrol: mobilin görünmez WebView'i açıyor, boyanacak içeriği yok. */
      else if (oge.name.endsWith('.html') && tam !== path.join(DIST, 'gorsel-kontrol.html')) bulunan.push(tam);
    }
  };
  gez(DIST);
  return bulunan;
}

const HEPSI = sayfalar();

test('derleme çıktısı var', () => {
  /* dist yoksa test anlamsız; "npm run build" çalışmadan koşuluyor demektir. */
  if (!HEPSI.length) {
    console.log('dist yok — açılış boyama testi atlandı');
    return;
  }
  assert.ok(HEPSI.length > 100, `beklenenden az sayfa: ${HEPSI.length}`);
});

test('her sayfada açılış boyama zinciri kurulu', () => {
  if (!HEPSI.length) return;


  for (const dosya of HEPSI) {
    const ad = path.relative(DIST, dosya);
    const h = fs.readFileSync(dosya, 'utf8');

    const stil = h.indexOf('<style>');
    const script = h.indexOf('<script');
    const govde = h.indexOf('<body');
    assert.ok(stil !== -1, `${ad}: satır içi kritik stil yok`);
    assert.ok(stil < script, `${ad}: kritik stil ilk script'ten sonra geliyor`);
    assert.ok(stil < govde, `${ad}: kritik stil gövdeden sonra geliyor`);

    const kritik = h.slice(stil, h.indexOf('</style>', stil));
    assert.match(
      kritik.replace(/\s+/g, ''),
      /\[data-seo-prerender\]\{display:none/,
      `${ad}: ön render metni kritik stille gizlenmiyor`
    );
    assert.match(kritik.replace(/\s+/g, ''), /background:#/, `${ad}: gövdeye arka plan verilmemiş`);

    const css = h.indexOf('<link rel="stylesheet"');
    const modul = h.indexOf('<script type="module"');
    if (css !== -1 && modul !== -1) {
      assert.ok(css < modul, `${ad}: stil dosyası module script'inden sonra isteniyor`);
    }

    /*
      İKİ AÇILIŞ BİÇİMİ

      Anasayfa ön render edilmiş GERÇEK içerikle açılıyor
      (`data-onrender-govde`): ilk ilan kartları JavaScript inmeden
      ekranda. Orada iskelet YOK ve olmamalı — gerçek içeriğin üstüne
      nabız atan gri kutu koymak "yükleniyor" deyip aynı yere içeriği
      basmak olurdu.

      Öteki sayfalarda gösterilecek görünür bir gövde henüz yok; onlar
      iskeletle açılıyor. İkisinden BİRİ her sayfada bulunmak zorunda,
      yoksa açılışta boş ekran olur.
    */
    const iskelet = h.indexOf('id="acilis-iskeleti"');
    const gorunur = h.indexOf('<div data-onrender-govde>');
    const onRender = h.indexOf('<div data-seo-prerender>');
    const kok = h.indexOf('<div id="root">');
    assert.ok(kok !== -1, `${ad}: #root bulunamadı`);

    const ilk = gorunur !== -1 ? gorunur : iskelet;
    assert.ok(ilk !== -1, `${ad}: ne görünür ön render gövdesi ne açılış iskeleti var`);
    assert.ok(kok < ilk, `${ad}: açılış içeriği #root içinde değil`);
    if (gorunur !== -1) {
      assert.equal(iskelet, -1, `${ad}: görünür içerik varken iskelet de basılmış`);
    }
    if (onRender !== -1) {
      assert.ok(ilk < onRender, `${ad}: gizli SEO metni görünür içerikten önce geliyor`);
    }

    assert.match(
      h,
      /<noscript>\s*<style>[^<]*\[data-seo-prerender\]\s*\{\s*display:\s*block/,
      `${ad}: JS kapalıyken SEO metni görünmüyor`
    );
  }
});
