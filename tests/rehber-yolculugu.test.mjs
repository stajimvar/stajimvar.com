import { UYE_GIRISI_ACIK } from '../src/lib/acik-site.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { konuEylemi } from '../src/lib/rehber-eylemleri.mjs';
import { onerilenRehberler } from '../src/lib/rehber-onerileri.mjs';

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

test('kart ızgarası telefonda tek, tablet ve bilgisayarda iki sütun; tek kalan kart yayılıyor', () => {
  assert.ok(YOLCULUK.includes('`grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 ${'));
  assert.match(YOLCULUK, /i === kartlar\.length - 1 && i % 2 === 0 \? 'sm:col-span-2' : ''/);
  assert.match(YOLCULUK, /relative flex h-full overflow-hidden/);
  /* `block` iki satırlık kesmeyi iptal ediyordu. */
  assert.doesNotMatch(YOLCULUK, /className="[^"]*line-clamp-2[^"]*\bblock\b/);
  assert.match(YOLCULUK, /md:grid-cols-5/);
});

test('kartlar düğme değil gerçek bağlantı', () => {
  /* Orta tuş, yeni sekme ve arama motorları için gerçek <a href> şart. */
  assert.match(YOLCULUK, /<a\s+href=\{yol\}\s+onClick=\{icTiklama\(onNavigate, yol\)\}/);
  assert.match(YOLCULUK, /if \(olay\.metaKey \|\| olay\.ctrlKey \|\| olay\.shiftKey \|\| olay\.altKey \|\| olay\.button !== 0\) return;/);
  /* Kategori menüsü de adresli: ?konu= yeni sekmede aynı listeyi açıyor. */
  assert.match(REHBER, /href=\{adres\}/);
});

test('sayfanın tek h1i ve metni değişmedi', () => {
  /* Tasarım değişti, arama motorunun gördüğü başlık değişmedi. */
  assert.equal((REHBER.match(/<h1\b/g) ?? []).length, 1);
  assert.match(REHBER, /<h1[^>]*>\s*Öğrenci rehberleri, tek listede\.\s*<\/h1>/);
});

test('bilgisayarda pano çizilmiyor; konular solda, araçlar tek yerde', () => {
  /* Pano yalnız dar dalda: gizlemek yetmez, gizli görsel yine iniyor. */
  const dar = REHBER.slice(REHBER.indexOf('{genis ? (\n          /* Konu'));
  const [genisDal, darDal] = dar.split(') : (\n          <>');
  assert.doesNotMatch(genisDal, /<RehberBannerPanosu/);
  assert.match(genisDal, /<YanAraclar onNavigate=\{onNavigate\} \/>/);
  assert.match(darDal, /<RehberBannerPanosu onNavigate=\{onNavigate\} \/>/);
  /* Aynı kural alt bölümde: fotoğraflı kartlar yalnız geniş dalda. */
  assert.match(genisDal, /<RehberAltBolum/);
  assert.match(genisDal, /\{!sirketHesabi && <IlanKutusu /);
  assert.match(darDal, /\{darAltBolum\}/);
  assert.equal((REHBER.match(/<RehberAltBolum|<IlanKutusu/g) ?? []).length, 2);
});

test('konu kısayolu yalnız karşılığı olan konuda', () => {
  assert.equal(konuEylemi('cv').yol, UYE_GIRISI_ACIK ? '/cv' : '/basvuru-sablonu');
  assert.equal(konuEylemi('kariyer'), null);
  assert.equal(konuEylemi('isveren'), null);
});

/* 29 Aralık 2026, kullanıcı onaylı görsel: kısa listenin altını yakın konu dolduruyor. */
test('öneriler gerçek öğrenci rehberi, ekrandakini tekrarlamıyor, sınırı aşmıyor', () => {
  const r = (slug, konu, kategori = 'ogrenci') => ({ slug, konu, kategori });
  const hepsi = [
    ...['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((x) => r(`kariyer-${x}`, 'kariyer')),
    r('cv-a', 'cv'), r('staj-a', 'staj'), r('staj-b', 'staj'), r('burs-a', 'burs'),
    r('staj-sigortasi-kim-yapar', 'staj'), r('isv-a', 'isveren', 'isveren'),
  ];
  const slug = (d) => onerilenRehberler(hepsi, d).map((x) => x.slug);
  assert.deepEqual(slug({ konu: 'staj', asama: 'bitti', ekrandakiler: [r('staj-a', 'staj')] }),
    ['a', 'b', 'c', 'd', 'e', 'f'].map((x) => `kariyer-${x}`));
  assert.equal(slug({ konu: 'staj', asama: 'yer', ekrandakiler: [r('staj-a', 'staj')] })[0], 'cv-a');
  assert.deepEqual(slug({ konu: 'isveren', ekrandakiler: [r('isv-a', 'isveren')] }), ['staj-sigortasi-kim-yapar']);
  const arama = slug({ konu: 'staj', ekrandakiler: [r('staj-a', 'staj')], enFazla: 10 });
  assert.equal(arama[0], 'staj-b');
  assert.ok(!arama.includes('staj-a') && !arama.includes('isv-a') && arama.length <= 10);
  /* Bölümde sayaç yok; "x/N okundu" yalnız konunun kendi listesinden. */
  assert.match(REHBER, /<KonuIlerlemesi rehberler=\{sonuclar\} \/>/);
});

test('alt bölümün görselleri tembel, ölçülü ve dosyada; metin eksilmedi', () => {
  const alt = fs.readFileSync(path.join(KOK, 'src/components/RehberAltBolum.tsx'), 'utf8');
  assert.equal((alt.match(/<img/g) ?? []).length, (alt.match(/loading="lazy"/g) ?? []).length);
  const tabanlar = [...alt.matchAll(/(?:taban|gorsel)="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(tabanlar.length, 5);
  /* Kullanıcı kutudaki insan fotoğrafını istemedi; yerinde sitenin çizimi. */
  assert.ok(tabanlar.includes('/anasayfa-gorselleri/rehber-basvuru-256'));
  for (const t of tabanlar) {
    for (const uzanti of ['avif', 'webp']) assert.ok(fs.existsSync(path.join(KOK, `public${t}.${uzanti}`)), `${t}.${uzanti}`);
  }
  assert.match(alt.replace(/\s+/g, ' '), /yazılmıyor; mekanizma anlatılıp güncel rakam için resmî kaynağa yönlendiriliyor\. Eksik veya hatalı gördüğün bir şey olursa bize yaz\./);
});
