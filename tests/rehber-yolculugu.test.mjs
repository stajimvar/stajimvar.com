import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/*
  ÖĞRENCİ REHBERİ İŞVEREN REHBERİ DÜZENİNDE (kullanıcı isteği, 12 Aralık 2026)

  Kullanıcı iki ekran görüntüsü gönderdi ve öğrenci /rehber sayfasının
  İşveren rehberi gibi görünmesini istedi: başlık, büyük "Yol haritası"
  kartı, numaralı adım kartları. Sol filtre, sağ sütun ve konu şeridi
  kalktı; 77 yazı konu bölümleri ve "Tümünü gör" ile hâlâ erişilebilir.

  Eski StajYollari bloğu bu düzende yer almadığı için silindi; onun
  testindeki iki kural (bağlantılar gerçek sayfalara gitsin, zorunlu staj
  sırası korunsun) buraya taşındı.
*/

const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => fs.readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');

const REHBER = oku('src/components/RehberMerkezi.tsx');
const YOLCULUK = oku('src/components/RehberYolculugu.tsx');
const ISVEREN = oku('src/sirket/IsverenRehberi.tsx');

function mevcutSluglar() {
  const bulunan = new Set();
  const dizin = path.join(KOK, 'src/data/rehber-yazilari');
  const dosyalar = fs
    .readdirSync(dizin)
    .filter((d) => d.endsWith('.tsx'))
    .map((d) => path.join(dizin, d));
  dosyalar.push(path.join(KOK, 'src/data/rehberler.tsx'));
  for (const dosya of dosyalar) {
    for (const e of fs.readFileSync(dosya, 'utf8').matchAll(/slug: '([a-z0-9-]+)'/g)) bulunan.add(e[1]);
  }
  return bulunan;
}

/*
  19 Aralık 2026: "Tümü" ekranı (yol haritası kartı, altı adımlık staj
  yolculuğu, konu bölümleri) kullanıcı kararıyla kalktı. Sayfa doğrudan
  seçili konunun kartlarıyla açılıyor; varsayılan konu "Staj".
*/
const menuBlogu = REHBER.slice(REHBER.indexOf('const KATEGORI_MENUSU'), REHBER.indexOf('] as const;', REHBER.indexOf('const KATEGORI_MENUSU')));
const menuKonulari = [...menuBlogu.matchAll(/id: '([a-z]+)'/g)].map((e) => e[1]);

test('"Tümü" yok; varsayılan konu Staj ve adresi /rehber', () => {
  assert.doesNotMatch(menuBlogu, /'tumu'/);
  assert.equal(menuKonulari[0], 'staj');
  assert.match(REHBER, /const VARSAYILAN_KONU: KonuId = 'staj';/);
  assert.match(REHBER, /React\.useState<Sekme>\(baslangicKonusu \?\? VARSAYILAN_KONU\)/);
  assert.match(REHBER, /const adres = id === VARSAYILAN_KONU \? '\/rehber' : `\/rehber\?\$\{KONU_PARAMETRESI\}=\$\{id\}`;/);
  assert.doesNotMatch(REHBER, /<YolHaritasiKarti/);
  assert.doesNotMatch(REHBER, /STAJ_ADIMLARI|konuBolumleri/);
});

test('her öğrenci yazısının konusu menüde: hiçbir rehber sayfadan erişilemez kalmıyor', () => {
  const konular = new Set();
  const dizin = path.join(KOK, 'src/data/rehber-yazilari');
  const dosyalar = fs.readdirSync(dizin).filter((d) => d.endsWith('.tsx')).map((d) => path.join(dizin, d));
  dosyalar.push(path.join(KOK, 'src/data/rehberler.tsx'));
  for (const dosya of dosyalar) {
    for (const e of fs.readFileSync(dosya, 'utf8').matchAll(/konu: '([a-z]+)'/g)) konular.add(e[1]);
  }
  /* İşveren yazıları ayrı kapıdan (şirketler için kartı) açılıyor. */
  konular.delete('isveren');
  const eksik = [...konular].filter((k) => !menuKonulari.includes(k));
  assert.deepEqual(eksik, [], 'Bu konuların yazılarına menüden yol yok: ' + eksik.join(', '));
});

test('kartlar işveren rehberiyle aynı ızgarayı ve ölçüyü kullanıyor', () => {
  const izgara = 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3';
  assert.ok(ISVEREN.includes(izgara), 'işveren rehberinin ızgarası değişmiş; ikisi birlikte güncellenmeli');
  assert.ok(YOLCULUK.includes(izgara));
  /* 19 Aralık 2026: yatay kart — fotoğraf solda sabit oranlı sütun, kart satırda eşit yükseklikte. */
  assert.match(YOLCULUK, /w-\[38%\] max-w-\[200px\] shrink-0/);
  assert.match(YOLCULUK, /flex h-full min-w-0 overflow-hidden/);
  /* Fotoğraf bağlantısı ikinci kopya: odak sırasında ve ekran okuyucuda yok. */
  assert.match(YOLCULUK, /tabIndex=\{-1\}\s*aria-hidden="true"/);
  assert.match(YOLCULUK, /md:grid-cols-5/);
  /* Numaralı adımda ekran okuyucu da sırayı duyuyor. */
  assert.match(YOLCULUK, /sr-only">Adım \{adim\.no\}/);
});

test('kartlar düğme değil gerçek bağlantı', () => {
  /* Orta tuş, yeni sekme ve arama motorları için gerçek <a href> şart. */
  assert.match(YOLCULUK, /<a href=\{yol\} onClick=\{icTiklama\(onNavigate, yol\)\}/);
  assert.match(YOLCULUK, /if \(olay\.metaKey \|\| olay\.ctrlKey \|\| olay\.shiftKey \|\| olay\.altKey \|\| olay\.button !== 0\) return;/);
  /* Kategori menüsü de adresli: ?konu= yeni sekmede aynı listeyi açıyor. */
  assert.match(REHBER, /href=\{adres\}/);
});

test('sayfanın tek h1i ve metni değişmedi', () => {
  /* Tasarım değişti, arama motorunun gördüğü başlık değişmedi. */
  assert.equal((REHBER.match(/<h1\b/g) ?? []).length, 1);
  assert.match(REHBER, /<h1[^>]*>\s*Öğrenci rehberleri, tek listede\.\s*<\/h1>/);
});
