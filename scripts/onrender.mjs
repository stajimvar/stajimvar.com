/**
 * ÖN RENDER — tarayıcılar için gerçek HTML üretir.
 *
 * SORUN
 * -----
 * Site tek sayfa uygulaması. `curl https://stajimvar.com` ile alınan HTML'in
 * gövdesinde ÖLÇÜLDÜ: sıfır karakter görünür metin. İçeriğin tamamını
 * tarayıcıda JavaScript çiziyor.
 *
 * Googlebot JavaScript çalıştırabiliyor ama bunu ikinci bir turda, günler
 * sonra ve garantisiz yapıyor. Bir ilan sitesi için bu kabul edilemez:
 * ilan iki hafta sonra dizine girerse ilan çoktan kapanmış oluyor.
 *
 * ÇÖZÜM
 * -----
 * `vite build` bittikten sonra bu betik çalışıyor ve her adres için
 * dist/<yol>/index.html yazıyor. Dosyanın içinde:
 *   - sayfaya özgü <title>, açıklama, canonical, Open Graph
 *   - yapısal veri (ilanlarda JobPosting → Google for Jobs)
 *   - #root içinde GÖRÜNÜR metin: başlık, özet, ana bilgiler
 *
 * Cloudflare Pages önce gerçek dosyaya bakıyor; `_redirects` içindeki SPA
 * yedeği yalnızca dosya yoksa devreye giriyor. Yani bu dosyalar kazanıyor.
 *
 * GİZLEME (CLOAKING) YAPMIYORUZ
 * -----------------------------
 * Buraya basılan metin, React'in aynı sayfada çizdiği metnin aynısı.
 * Tarayıcıya bir şey, kullanıcıya başka bir şey göstermek Google'ın
 * yasakladığı bir davranış; o yüzden içerik uydurulmuyor, veritabanındaki
 * ve kayıtlardaki gerçek metin kullanılıyor.
 *
 * React `createRoot().render()` ile bağlanıyor (hydrate değil): açılışta
 * kabı temizleyip kendi ağacını kuruyor. Yani bu metin kullanıcı için
 * geçici bir ilk kare, tarayıcı için kalıcı içerik.
 */
import { kesikBaslik, stajRaporu, raporOzeti, yuzde } from '../src/lib/staj-raporu.mjs';
import { RAPOR_YOLU, RAPOR_BASLIGI, RAPOR_H1, raporOzetCumlesi, raporHtml } from '../src/lib/staj-sezonu.mjs';
import { BELGELER_YOLU, BELGELER_BASLIGI, BELGELER_H1, BELGELER_OZETI, belgelerHtml } from '../src/lib/staj-belgeleri.mjs';
import { ELCI_YOLU, ELCI_BASLIGI, ELCI_H1, ELCI_OZETI, elciHtml } from '../src/lib/kampus-elcisi.mjs';
import {
  UNIVERSITE_STAJ_YOLU,
  UNIVERSITE_LISTE_BASLIGI,
  UNIVERSITE_LISTE_H1,
  UNIVERSITE_LISTE_OZETI,
  universiteListesiHtml,
  universiteHtml,
  universiteBasligi,
  universiteH1,
  universiteOzeti,
  universiteStajYolu,
  ayniSehirdekiler,
} from '../src/lib/universite-staj.mjs';
import { takvimHtml, takvimOzeti, sirketTakvimKaydi, sirketProgramBasligi, sirketProgramAciklamasi, sirketProgramHtml } from '../src/lib/basvuru-takvimi.mjs';
import { sayaclariDuzenle, sayacSatiri } from '../src/lib/site-sayaclari.mjs';
import { konumCoz } from '../src/lib/konum-coz.mjs';
import { firsatAramaBasligi, firsatAramaAciklamasi } from '../src/lib/seo/firsat-meta.mjs';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { rehberKayitlari } from '../src/lib/rehber-mobil-verisi.mjs';
import path from 'node:path';
import url from 'node:url';
import { kartYaz } from './og-kartlari.mjs';
import { guvenliDisAdres } from '../src/lib/guvenli-url.mjs';
import { kunye, YAZAR } from '../src/lib/rehber-kunye.mjs';
import { PANO_BOYUTLARI, panoGorseli, panoIlkGorselHtml, rehberKapagi } from '../src/lib/lcp-gorselleri.mjs';
import { ilkBoyamaSirasi, sayfaKritigi } from '../src/lib/seo/kritik-css.mjs';
import { rotaBetigi, rotaDosyalari } from '../src/lib/seo/rota-onyukleme.mjs';
import { ANASAYFA_PANOSU } from '../src/lib/anasayfa-panosu.mjs';
/*
  ORTAK MODÜLLER (12 Ekim 2026): metin araçları, ilan sayfası ve sayfa HTML
  dönüşümü kenar çizimiyle (functions/_middleware.ts) paylaşılıyor. Aynı ilan
  derlemede de kenarda da aynı çıktıyı üretsin diye kural tek yerde.
*/
import { kacir, duzMetin, ozetle, ilanYolu as ortakIlanYolu } from '../src/lib/seo/metin.mjs';
import { STAJ_ILANLARI_METNI } from '../src/lib/staj-ilanlari-metni.mjs';
import { aciklamaYapili, aciklamaHtml } from '../src/lib/firsat-aciklama.mjs';
import { firsatInceMi, seritFirsatlari as seritFirsatlariSec, ANASAYFA_BOLUMLERI, ANASAYFA_ILK_KART, ANASAYFA_TANITIM, anaSayfaSehirBaglantisi } from '../src/lib/anasayfa-baglantilari.mjs';
import { ilanSayfasi, ILAN_SECIMI, OZET_SECIMI, ozetleriBagla, istanbulBugun, benzerIlanlariSec, sonBasvuruDurumu } from '../src/lib/seo/ilan-sayfasi.mjs';
import { sayfaHtml } from '../src/lib/seo/sayfa-html.mjs';
import { ARSIV_SAYFA_BOYU, acikIlanMi, arsivSirasi, arsivYolu, arsivSayfaBasligi, arsivSayfaNumaralari } from '../src/lib/seo/ilan-arsivi.mjs';
import { zorunluVeriGetir, VeriKaynagiHatasi, azalmaKapisi } from '../src/lib/seo/veri-kaynagi.mjs';
import { bolumIlanlari } from '../src/lib/bolum-ilanlari.mjs';
import { bolumSeo, BOLUM_LISTESI_BASLIGI } from '../src/lib/seo/bolum-seo.mjs';
import { sirketSayfaBasligi, sirketYedekAciklamasi } from '../src/lib/seo/sirket-seo.mjs';
import { SABLON_DEGISIKLIKLERI, enYeniTarih } from '../src/lib/seo/sablon-tarihleri.mjs';
import { stajIlanlariBasligi, ANA_SAYFA_BASLIGI, ANA_SAYFA_ACIKLAMASI, ANA_SAYFA_H1 } from '../src/lib/seo/staj-ilanlari-basligi.mjs';
import { ilanKartlariHtml } from '../src/lib/seo/ilan-karti-html.mjs';
import { aracMetni } from '../src/lib/seo/arac-metinleri.mjs';
import { LISTE_SAYFASI_SLUGLARI, sehirSayfasi, sehirYolu } from '../src/lib/seo/sehir-ilanlari.mjs';

const kok = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
/* Testler gerçek dist'e dokunmadan koşabilsin diye çıktı kökü ortamdan değiştirilebiliyor. */
const dist = process.env.ONRENDER_DIST || path.join(kok, 'dist');
const SITE = 'https://stajimvar.com';

/* ------------------------------------------------------------------ yardımcı */

function envOku(anahtar) {
  if (process.env[anahtar]) return process.env[anahtar];
  for (const dosya of ['.env', path.join('automation', '.env')]) {
    const yol = path.join(kok, dosya);
    if (!fs.existsSync(yol)) continue;
    for (const satir of fs.readFileSync(yol, 'utf8').split(/\r?\n/)) {
      const e = satir.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (e && e[1] === anahtar) return e[2].replace(/^["']|["']$/g, '');
    }
  }
  return undefined;
}


/*
  MARKDOWN BAĞLANTISI STATİK HTML'DE DE GERÇEK BAĞLANTI

  Rehber metinlerinde bağlantılar `[yazı](/adres)` yazılıyor ve ekranda
  `metniCiz` (src/data/rehber-govde.tsx) onları <a> yapıyor. Hızlı cevap
  ve SSS cevapları burada ham string olarak kaçırılıyordu: statik HTML'de
  köşeli parantezler görünüyordu (12 rehberde ölçüldü). Bu dosyanın kendi
  kuralı "sayfada görünen metin ile statik HTML aynı şeyi söylemeli"
  diyor — söylemiyordu.

  SIRA ÖNEMLİ: önce kaçır, sonra bağlantıyı kur. Tersi olsaydı ürettiğimiz
  <a> etiketi de kaçırılır ve ekranda etiketin kendisi görünürdü. Kaçırma
  sonrası desen hâlâ tutuyor, çünkü köşeli parantez ve parantez
  kaçırılmıyor.

  Desen `rehber-govde.tsx`'teki BAGLANTI ile aynı; ikisi ayrışırsa ekran
  ve HTML yine ayrışır.
*/
const MD_BAGLANTI = /\[([^\]]+)\]\(([^)]+)\)/g;

/*
  YAPISAL VERİDE İŞARETLEME KALMAZ

  FAQPage'in cevabı DÜZ METİN alanı: `[yazı](/adres)` oraya olduğu gibi
  girerse Google'ın gördüğü metin ekranda görünenden farklı olur —
  yapısal veri ile görünen içeriğin ayrışması ceza sebebi. Bağlantı
  söz dizimi sadeleşiyor, yazı kalıyor.
*/
const baglantiyiSadelestir = (metin) =>
  String(metin ?? '').replace(MD_BAGLANTI, (_, yazi) => yazi);

const kacirBagla = (metin) =>
  kacir(metin).replace(MD_BAGLANTI, (_, yazi, adres) => {
    const dis = adres.startsWith('http');
    const ek = dis ? ' target="_blank" rel="noreferrer noopener"' : '';
    return `<a href="${adres}"${ek}>${yazi}</a>`;
  });



/* ------------------------------------------------- kayıtlardan veri çıkarma */

/**
 * TypeScript kayıtlarından alan okur.
 *
 * Kayıtlar TS; Node onları doğrudan içe aktaramıyor (tip söz dizimi var).
 * sitemap.py'da da aynı yol izleniyor: girdiler düz bir dizi ve her alan
 * tek satırda, o yüzden düzenli ifade yeterli ve kırılgan değil.
 */
function kayittanOku(dosya, alanlar) {
  const yol = path.join(kok, 'src', 'data', dosya);
  if (!fs.existsSync(yol)) return [];
  const metin = fs.readFileSync(yol, 'utf8');
  const kayitlar = [];
  const slugKalibi = /^\s{4}slug: '([a-z0-9-]+)',$/gm;

  /*
    Girdinin sınırı bir SONRAKİ slug; sabit karakter penceresi değil.

    Önce `e.index + 2400` kullanılıyordu. Rehberler uzayınca son alanlar
    (guncelleme gibi) pencerenin dışında kalıp okunamadı — ölçüldü:
    dateModified boş çıkıyordu. Sabit pencere, içerik büyüdükçe sessizce
    veri kaybettiren bir varsayım.
  */
  const yerler = [];
  let ee;
  while ((ee = slugKalibi.exec(metin))) yerler.push({ slug: ee[1], i: ee.index });

  for (let n = 0; n < yerler.length; n++) {
    const e = [null, yerler[n].slug];
    e.index = yerler[n].i;
    const parca = metin.slice(
      yerler[n].i,
      n + 1 < yerler.length ? yerler[n + 1].i : metin.length
    );
    const kayit = { slug: e[1] };
    for (const alan of alanlar) {
      // Tek satırlık ya da ' + ' ile bölünmüş çok satırlı dizeler
      const m = parca.match(new RegExp(`${alan}:\\s*((?:'(?:[^'\\\\]|\\\\.)*'\\s*\\+?\\s*)+)`, 's'));
      if (m) {
        kayit[alan] = m[1]
          .split(/'\s*\+\s*'/)
          .join('')
          .replace(/^'|'\s*$/g, '')
          .replace(/\\'/g, "'")
          .trim();
      }
    }
    kayitlar.push(kayit);
  }
  return kayitlar;
}

/**
 * Rehber kayitindaki `sss` dizilerini slug -> [{soru, cevap}] olarak okur.
 *
 * kayittanOku tek satirlik alanlar icin yazilmisti; sss ic ice nesne dizisi
 * oldugu icin ayri bir gecis gerekiyor. Yine duzenli ifade kullaniliyor
 * (Node TS dosyasini import edemiyor) ama yapi sabit: her girdi
 * `soru: '...'` ve `cevap:` + dize satirlarindan olusuyor.
 */
function sssOku() {
  const yol = path.join(kok, 'src', 'data', 'rehberler.tsx');
  if (!fs.existsSync(yol)) return {};
  const metin = fs.readFileSync(yol, 'utf8');
  const sonuc = {};

  const slugKalibi = /^\s{4}slug: '([a-z0-9-]+)',$/gm;
  const yerler = [];
  let e;
  while ((e = slugKalibi.exec(metin))) yerler.push({ slug: e[1], i: e.index });

  yerler.forEach((y, n) => {
    const parca = metin.slice(y.i, n + 1 < yerler.length ? yerler[n + 1].i : metin.length);
    const sssBas = parca.indexOf('sss: [');
    if (sssBas === -1) return;
    const sssSon = parca.indexOf('\n    ],', sssBas);
    const alan = parca.slice(sssBas, sssSon === -1 ? parca.length : sssSon);
    const sorular = [];
    const ciftKalibi = /soru: '((?:[^'\\]|\\.)*)',\s*cevap:\s*'((?:[^'\\]|\\.)*)'/g;
    let c;
    while ((c = ciftKalibi.exec(alan))) {
      sorular.push({
        soru: c[1].replace(/\\'/g, "'"),
        cevap: c[2].replace(/\\'/g, "'"),
      });
    }
    if (sorular.length) sonuc[y.slug] = sorular;
  });
  return sonuc;
}

/* --------------------------------------------- rehber gövdesini gerçekten çiz */

/**
 * Rehberlerin JSX içeriğini statik HTML'e çevirir.
 *
 * NEDEN GEREKLİ
 * -------------
 * Ön render bu adımdan önce her rehbere yalnızca başlık, özet ve sık
 * sorulanları basıyordu. Rehberin ASIL metni — tablolar, akışlar,
 * karşılaştırmalar — yalnızca tarayıcıda React çizince ortaya çıkıyordu.
 *
 * Ölçüldü: staj-nasil-bulunur sayfasında "Hangi kanal ne zaman işe yarıyor"
 * bölümünün tamamı ön render çıktısında YOKTU. Yani içeriği derinleştirmek
 * Googlebot'un ilk turunda hiçbir şey değiştirmiyordu; her şey JavaScript
 * çalıştıran ikinci tura kalıyordu. Bir ilan sitesi için bu, bütün ön render
 * işini yarım bırakmak demek.
 *
 * NASIL
 * -----
 * İçerik TSX; Node onu doğrudan içe aktaramıyor. esbuild (zaten Vite'ın
 * bağımlılığı) dosyayı geçici bir ESM paketine derliyor, sonra React'in
 * kendi sunucu çizicisi aynı ağacı HTML'e çeviriyor.
 *
 * Böylece basılan metin, kullanıcının gördüğü metnin BİREBİR aynısı oluyor —
 * elle yazılmış bir özet değil. Gizleme riski tanım gereği ortadan kalkıyor.
 *
 * Düzenli ifadeyle metin ayıklamak da denenebilirdi ama o yol bugün iki kez
 * sessiz veri kaybı üretti; asıl bileşenleri çalıştırmak tek doğru kaynak.
 */
/*
  REHBER → ÜRÜN EŞLEMESİ TEK KEZ DERLENİYOR

  Rehber sayfaları ve kurum sayfaları aynı eşlemeyi kullanıyor.
  Uygulamadan farklı bir liste basmak, tarayıcıya sayfada olmayan bir
  bağlantı göstermek olurdu.
*/
let rehberEylemleri = () => [];

async function eslemeyiYukle() {
  ({ rehberEylemleri } = await icerikDerle(
    path.join(kok, 'src', 'lib', 'rehber-eylemleri.mjs'),
    'rehber-eylemleri'
  ));
}

async function icerikDerle(girisDosyasi, ad) {
  const gecici = path.join(kok, 'node_modules', '.cache', `onrender-${ad}.mjs`);
  const esbuild = await import('esbuild');
  fs.mkdirSync(path.dirname(gecici), { recursive: true });
  await (esbuild.build || esbuild.default.build)({
    entryPoints: [girisDosyasi],
    outfile: gecici,
    bundle: true,
    format: 'esm',
    platform: 'node',
    jsx: 'automatic',
    logLevel: 'silent',
    /*
      Bağımlılıklar paketlenmiyor, Node'a bırakılıyor.

      Önce yalnızca react dışarıda bırakılmıştı; o zaman lucide-react'in
      CommonJS sürümü pakete giriyor ve esbuild'in require köprüsü
      "Dynamic require of react is not supported" hatasıyla düşüyordu
      (ölçüldü). Node bu paketleri zaten çözebiliyor; ayrıca React'in tek
      kopya kalmasını da bu garanti ediyor.
    */
    packages: 'external',
  });
  return import(url.pathToFileURL(gecici).href + `?t=${Date.now()}`);
}

/**
 * Bölüm sayfalarının içeriğini statik HTML'e çevirir.
 *
 * Rehberlerle aynı gerekçe: bölüm sayfaları da tarayıcıya yalnızca başlık ve
 * tek cümlelik özet gösteriyordu. Otuz dört sayfayla bunlar sitenin en
 * kalabalık grubu; hepsinin ince içerik görünmesi tek tek sayfalardan daha
 * ağır bir sorun.
 *
 * Kabuk/içerik ayrımı burada kritik: çizilen şey BolumIcerik, sayfanın
 * kabuğu değil. Kabuk çizilseydi her sayfa aynı başlık çubuğunu ve aynı
 * menüyü içerir, otuz dört sayfa birbirinin kopyası gibi görünürdü.
 */
async function bolumleriCiz() {
  try {
    const { BOLUMLER, OKUL_YERLESTIRIR } = await icerikDerle(path.join(kok, 'src', 'data', 'bolumler.ts'), 'bolumler');
    const { BolumIcerik } = await icerikDerle(
      path.join(kok, 'src', 'components', 'BolumIcerik.tsx'),
      'bolum-icerik'
    );
    const { renderToStaticMarkup } = await import('react-dom/server');
    const React = (await import('react')).default;

    const sonuc = {};
    for (const b of BOLUMLER) {
      sonuc[b.slug] = {
        ...b,
        /* Başlık, H1 ve açıklama tarayıcıyla ortak (lib/seo/bolum-seo.mjs). */
        seo: bolumSeo(b, { okulYerlestirir: OKUL_YERLESTIRIR.includes(b.grup) }),
        cizim: renderToStaticMarkup(React.createElement(BolumIcerik, { bolum: b })),
      };
    }
    return sonuc;
  } catch (hata) {
    console.error('ön render DURDU: bölüm içeriği çizilemedi.');
    console.error(hata?.message || hata);
    process.exit(1);
  }
}

/**
 * Kurumsal ve yasal sayfaların içeriğini statik HTML'e çevirir.
 *
 * NEDEN ÖNEMLİ
 * ------------
 * Hakkımızda, İletişim, Gizlilik ve Kullanım Koşulları sayfaları AdSense
 * incelemesinde ve arama motorunun güven değerlendirmesinde ilk bakılan
 * yerler. Sayfaların hepsi vardı ve doluydu — ama ön render edilmiyordu:
 * dist içinde hakkimizda.html hiç yoktu, adres SPA yedeğine düşüyordu.
 *
 * Yani inceleyen taraf o adreslere gidince boş bir gövde görüyordu.
 * İçeriğin var olması yetmiyor; JavaScript çalıştırmayan bir denetçi için
 * yok sayılıyor.
 *
 * LegalPage tek kaynak: tarayıcıda da bu bileşen çiziliyor.
 */
async function yasalSayfalariCiz() {
  try {
    const modul = await icerikDerle(
      path.join(kok, 'src', 'components', 'LegalPage.tsx'),
      'yasal'
    );
    const { renderToStaticMarkup } = await import('react-dom/server');
    const React = (await import('react')).default;

    const sonuc = {};
    for (const [yol, slug] of Object.entries(modul.LEGAL_ROUTES)) {
      const cizim = renderToStaticMarkup(
        React.createElement(modul.LegalPage, { slug, onBack: () => {} })
      );

      /*
        CLOUDFLARE E-POSTA GİZLEMESİNİ KAPAT.

        Cloudflare, yanıttaki mailto bağlantılarını otomatik olarak
        `/cdn-cgi/l/email-protection#...` adresine çeviriyor ve görünen metni
        JavaScript ile çözülen bir yer tutucuyla değiştiriyor.

        Ölçüldü: canlı /iletisim ve /hakkimizda sayfalarında düz adres HİÇ
        yoktu; yerine "[email protected]" yazıyordu. Spam botlarına karşı
        yararlı ama bizim için ters çalışıyor — iletişim adresi, AdSense
        incelemesinde ve arama motorunun güven değerlendirmesinde bakılan
        şeylerden biri ve JavaScript çalıştırmayan bir denetçi onu göremiyor.

        `email_off` yorumu Cloudflare'in bu bölümü atlamasını sağlıyor;
        belgelenmiş bir kaçış yolu. Yalnızca iletişim adresinin geçtiği
        kurumsal ve yasal sayfalarda kullanılıyor.
      */
      sonuc[yol] = `<!--email_off-->${cizim}<!--/email_off-->`;
    }
    return sonuc;
  } catch (hata) {
    console.error('ön render DURDU: yasal sayfalar çizilemedi.');
    console.error(hata?.message || hata);
    process.exit(1);
  }
}

/**
 * Merkez sayfaların listelerini çizer.
 *
 * /rehber ve /bolumler bu sitenin taranma kapıları: tarayıcı oradan tek
 * tek sayfalara geçiyor. Ama ölçüldü — statik HTML'lerinde HİÇ bağlantı
 * yoktu; liste yalnızca tarayıcıda React çizince ortaya çıkıyordu. Yani
 * otuz dört bölüm ve on rehber sayfasına yalnızca site haritasından
 * ulaşılabiliyordu ve aralarında sinyal taşınmıyordu.
 *
 * Çizilen şey listenin kendisi; sayfanın kabuğu değil.
 */
async function merkezListeleriniCiz() {
  try {
    const bolumModul = await icerikDerle(
      path.join(kok, 'src', 'components', 'BolumPages.tsx'),
      'bolum-listesi'
    );
    const rehberModul = await icerikDerle(
      path.join(kok, 'src', 'components', 'GuidePages.tsx'),
      'rehber-listesi'
    );
    const { renderToStaticMarkup } = await import('react-dom/server');
    const React = (await import('react')).default;
    /*
      Rehber sayfalarinin sonundaki baglanti blogu da burada ciziliyor.
      Olculdu: on rehberin dokuzunda statik HTML'de SIFIR baglanti vardi,
      yani her rehber cikmaz sokakti ve rehberden bolume giden hicbir yol
      yoktu - baglanti agi tek yonlu isliyordu.
    */
    const rehberBaglantilari = (slug, kategori) =>
      renderToStaticMarkup(
        React.createElement(rehberModul.RehberBaglantilari, { slug, kategori })
      );

    /*
      Buyuk isverenler dizini de burada ciziliyor. Bu sayfanin TEK icerigi
      kirk dort dis baglanti; on render'a girmezse tarayici basliktan baska
      hicbir sey gormuyor ve sayfa bos sayiliyor.
    */
    const programModul = await icerikDerle(
      path.join(kok, 'src', 'components', 'StajProgramlari.tsx'),
      'staj-programlari'
    );
    /*
      Isveren giris sayfasinin METNI. Arama kutusu ciziLMIYOR: o etkilesimli
      bir arac, icerik degil. Sayfanin anlattigi her sey (uc adim, bes soru,
      "sirketiniz yoksa" yolu) statik HTML'de duruyor.
    */
    const isverenModul = await icerikDerle(
      path.join(kok, 'src', 'components', 'IsverenGirisiIcerik.tsx'),
      'isveren-girisi'
    );
    const merkezModul = await icerikDerle(
      path.join(kok, 'src', 'components', 'KariyerMerkezleri.tsx'),
      'kariyer-merkezleri'
    );
    /*
      /staj-ilanlari gövdesi CANLI ROTAYLA AYNI BİLEŞENDEN çiziliyor.
      İkinci bir işaretleme yazılsaydı arama motorunun gördüğü sayfa ile
      kullanıcının gördüğü sayfa zamanla ayrışırdı.
    */
    const stajIlanlariModul = await icerikDerle(
      path.join(kok, 'src', 'components', 'StajIlanlariIcerik.tsx'),
      'staj-ilanlari'
    );

    return {
      bolumler: renderToStaticMarkup(React.createElement(bolumModul.BolumListesi, {})),
      rehberler: renderToStaticMarkup(React.createElement(rehberModul.RehberListesi, {})),
      programlar: renderToStaticMarkup(React.createElement(programModul.ProgramListesi, {})),
      isverenGirisi: renderToStaticMarkup(
        React.createElement(isverenModul.IsverenGirisiIcerik, {})
      ),
      kariyerMerkezleri: renderToStaticMarkup(
        React.createElement(merkezModul.KariyerMerkezleriIcerik, {})
      ),
      /*
        Veri ÇAĞIRANDAN geliyor: bileşen hiçbir sayı hesaplamıyor.
        `onNavigate` verilmiyor — statik HTML'de bağlantılar düz
        `<a href>` kalıyor ve tarayıcı onları izleyebiliyor.
      */
      stajIlanlari: (veri) =>
        renderToStaticMarkup(React.createElement(stajIlanlariModul.StajIlanlariIcerik, veri)),
      rehberBaglantilari,
    };
  } catch (hata) {
    console.error('ön render DURDU: merkez listeleri çizilemedi.');
    console.error(hata?.message || hata);
    process.exit(1);
  }
}

/** Yasal ve kurumsal sayfaların başlık ve açıklamaları. */
const YASAL_BILGI = {
  '/hakkimizda': [
    'Hakkımızda | StajımVar',
    'StajımVar kimdir, neden kuruldu ve ilanları nasıl derliyor? Çalışma biçimimiz ve iletişim bilgilerimiz.',
  ],
  '/iletisim': [
    'İletişim | StajımVar',
    'StajımVar ile iletişime geç: soru, öneri, ilan bildirimi ve şirket başvuruları için e-posta adresimiz.',
  ],
  '/kullanim-kosullari': [
    'Kullanım Koşulları | StajımVar',
    'StajımVar kullanım koşulları: hizmetin kapsamı, kullanıcı yükümlülükleri ve sorumluluk sınırları.',
  ],
  '/ilan-kurallari': [
    'İlan Yayınlama Kuralları | StajımVar',
    'StajımVar’da hangi ilanlar yayımlanır, hangileri yayımlanmaz? Şirketler için ilan kuralları.',
  ],
  '/ilan-bildir': [
    'İçerik ve İlan Bildirimi | StajımVar',
    'Hatalı, süresi geçmiş ya da kurallara aykırı bir ilan gördüysen nasıl bildireceğini anlatıyoruz.',
  ],
  '/gizlilik': [
    'Gizlilik Politikası | StajımVar',
    'Hangi kişisel verileri topluyoruz, neden topluyoruz, ne kadar saklıyoruz ve kimlerle paylaşıyoruz.',
  ],
  '/cerez-politikasi': [
    'Çerez Politikası | StajımVar',
    'StajımVar’da hangi çerezler kullanılıyor, ne işe yarıyorlar ve tarayıcıdan nasıl kapatılır.',
  ],
  '/kvkk-aydinlatma-metni': [
    'KVKK Aydınlatma Metni | StajımVar',
    '6698 sayılı kanun kapsamında veri sorumlusu, işleme amaçları, hukuki sebepler ve ilgili kişinin hakları.',
  ],
  '/kariyer-merkezleri-icin': [
    'Kariyer Merkezleri İçin | StajımVar',
    'Üniversite kariyer merkezleri için: öğrenci verisi nerede ve nasıl korunuyor, okulunuzla ilgili hangi bilgileri gösteriyoruz, nasıl güncellenir ya da kaldırılır.',
  ],
  '/guvenlik': [
    'Güven Merkezi | StajımVar',
    'Öğrenci verileri nerede saklanıyor, kim görebiliyor, nasıl korunuyor? Verileri satmıyoruz; önlemlerimiz ve haklarınız.',
  ],
  '/hesap-silme': [
    'Hesap silme | StajımVar',
    'StajımVar hesabını web sitesinden ya da mobil uygulamadan nasıl sileceğin, neyin silinip neyin kaldığı ve giriş yapamıyorsan ne yapacağın.',
  ],
};

async function rehberleriCiz() {
  const gecici = path.join(kok, 'node_modules', '.cache', 'onrender-rehberler.mjs');
  try {
    const esbuild = await import('esbuild');
    fs.mkdirSync(path.dirname(gecici), { recursive: true });
    await (esbuild.build || esbuild.default.build)({
      entryPoints: [path.join(kok, 'src', 'data', 'rehberler.tsx')],
      outfile: gecici,
      bundle: true,
      format: 'esm',
      platform: 'node',
      jsx: 'automatic',
      logLevel: 'silent',
      /*
        Bağımlılıklar paketlenmiyor, Node'a bırakılıyor.

        Önce yalnızca react dışarıda bırakılmıştı; o zaman lucide-react'in
        CommonJS sürümü pakete giriyor ve esbuild'in require köprüsü
        "Dynamic require of react is not supported" hatasıyla düşüyordu
        (ölçüldü). Node bu paketleri zaten çözebiliyor; ayrıca React'in tek
        kopya kalmasını da bu garanti ediyor.
      */
      packages: 'external',
    });

    const { REHBERLER } = await import(url.pathToFileURL(gecici).href + `?t=${Date.now()}`);
    const { renderToStaticMarkup } = await import('react-dom/server');

    const sonuc = {};
    for (const r of REHBERLER) {
      sonuc[r.slug] = {
        baslik: r.baslik,
        seoBaslik: r.seoBaslik,
        ozet: r.ozet,
        aciklama: r.aciklama,
        kategori: r.kategori,
        guncelleme: r.guncelleme,
        sss: r.sss || [],
        konu: r.konu,
        hizliCevap: r.hizliCevap,
        kaynaklar: r.kaynaklar || [],
        /*
          `dayanak` BURADAN DÜŞÜYORDU.

          Ölçüldü (canlı rehber/ats-uyumlu-cv): sayfanın "Bu rehber neye
          dayanıyor" bölümü ön render edilmiş HTML'de YOKTU. Sebebi bu
          satırın eksik olmasıydı — alan hiç çıkarılmadığı için aşağıdaki
          gövde onu yazamıyordu. Resmî kaynağı olmayan 19 rehber,
          JavaScript çalışmadan "neye dayandığını" hiç söylemiyordu.
        */
        dayanak: r.dayanak,
        sonrakiAdim: r.sonrakiAdim,
        govde: renderToStaticMarkup(r.icerik),
      };
    }
    return sonuc;
  } catch (hata) {
    /*
      Çizim tutmazsa sessizce devam ETME.

      Sessiz geri düşüş, sayfaların içeriksiz yayımlanması demek olurdu ve
      bunu ancak haftalar sonra arama sonuçlarından fark ederdik.
    */
    console.error('ön render DURDU: rehber içeriği çizilemedi.');
    console.error(hata?.message || hata);
    process.exit(1);
  }
}

/* ------------------------------------------------------- Supabase'ten ilanlar */

/**
 * YALNIZCA ANONİM ANAHTAR — bkz. `firsatlariGetir` ve `katalogTohumuGetir`.
 *
 * Servis anahtarı RLS'i atlıyor; herkese açık HTML üreten bir yol onu
 * kullanırsa ziyaretçinin göremeyeceği bir satır sayfaya girebilir ya da
 * statik HTML ile hidrasyon ayrışır. `envOku` `automation/.env`'i de
 * okuyor ve orada servis anahtarı bulunabiliyor — yani bu, yerelde
 * sessizce devreye giren bir fark.
 *
 * Kayıp yok, ölçüldü: `listings` okuma politikası
 * `status='published' OR is_company_member(...)`; bu sorgu zaten
 * `status=eq.published` süzüyor, yani anon aynı satırları görüyor.
 */
/**
 * StajımVar özetleri (göç 20270331010000) — ZORUNSUZ okuma.
 *
 * Okunamazsa derleme durmuyor: ilanlar özetsiz ve reklamsız çiziliyor
 * (eski görünüm). Zorunlu olsaydı tablo yayına girmeden önce koşan
 * doğrulama derlemesi kırılırdı.
 */
async function ozetleriGetir() {
  try {
    return await zorunluVeriGetir({
      kaynak: 'ilan özetleri',
      taban: envOku('SUPABASE_URL') || envOku('VITE_SUPABASE_URL'),
      anahtar: envOku('VITE_SUPABASE_ANON_KEY'),
      yol: `/rest/v1/ilan_ozetleri?select=${encodeURIComponent(OZET_SECIMI)}`,
    });
  } catch (hata) {
    console.warn(`ön render: ilan özetleri okunamadı, ilanlar özetsiz çiziliyor (${hata?.message || hata})`);
    return [];
  }
}

async function ilanlariGetir() {
  /*
    `responsibilities`, `required_skills`, `duration` ve `min_grade_level`
    19 Eylül 2026'da seçime girdi (statik HTML açıklamanın yalnız 155
    karakterini taşıyordu). Seçim artık kenar çizimiyle ORTAK
    (`ILAN_SECIMI`, src/lib/seo/ilan-sayfasi.mjs): iki yer aynı alanları
    okumazsa aynı ilan iki farklı sayfa üretirdi.

    ZORUNLU OKUMA (12 Ekim 2026): anahtar yoksa ya da sorgu başarısızsa
    eskiden `[]` dönüyordu ve derleme "yayında ilan yok" diye devam
    ediyordu. Artık `VeriKaynagiHatasi` fırlatılıyor ve derleme duruyor;
    yalnız gerçekten boş bir yanıt (`200` + `[]`) boş sayılıyor.
  */
  return zorunluVeriGetir({
    kaynak: 'yayındaki ilanlar',
    taban: envOku('SUPABASE_URL') || envOku('VITE_SUPABASE_URL'),
    anahtar: envOku('VITE_SUPABASE_ANON_KEY'),
    /*
      `alan_idleri` yalnız burada ekleniyor (kenar çizimi seçimi değişmiyor):
      bölüm sayfalarındaki ilan bloğu ilanın alanına bakıyor
      (src/lib/bolum-ilanlari.mjs). Kolon ziyaretçiye açık (göç 20261109010000).
    */
    yol: `/rest/v1/listings?status=eq.published&order=posted_at.desc.nullslast,id.asc&select=${encodeURIComponent(`${ILAN_SECIMI},alan_idleri,ilce`)}`,
  });
}

/**
 * Etkin alanlar (`sectors`) — bölüm sayfalarındaki ilan bloğu için.
 *
 * Ziyaretçi rolü etkin satırların kimlik, slug ve adını okuyabiliyor (göç
 * 20261109010000). ZORUNLU OKUMA: okunamazsa bölümlerdeki blok "ilan yok"
 * demesin diye derleme duruyor.
 */
async function sektorleriGetir() {
  return zorunluVeriGetir({
    kaynak: 'etkin alanlar',
    taban: envOku('SUPABASE_URL') || envOku('VITE_SUPABASE_URL'),
    anahtar: envOku('VITE_SUPABASE_ANON_KEY'),
    yol: '/rest/v1/sectors?aktif=eq.true&select=id,slug,ad&order=sira.asc',
  });
}

/**
 * AÇILIŞ TOHUMU — katalogun ilk sayfası.
 *
 * NEDEN AYRI ÇAĞRI
 * ----------------
 * `ilanlariGetir` düz bir REST seçimi yapıyor ve arama motoru metni için
 * yeterli. Ama istemcinin beklediği şey o değil: `useGlobalListingPreferences`
 * `get_published_listings_catalog_v3` yanıtını bekliyor — sayfalama
 * imleci, anlık görüntü kimliği ve sayaçlarıyla birlikte. Tohumun
 * istemcide doğrulamadan geçmesi için AYNI çağrıdan gelmesi gerekiyor.
 *
 * NEDEN ANONİM ANAHTAR
 * --------------------
 * Bu betiğin elinde `SUPABASE_SERVICE_ROLE_KEY` olabiliyor ve o anahtar
 * RLS'i atlıyor. Tohum herkese açık HTML'in içine giriyor; servis
 * anahtarıyla üretilmiş bir yanıt, yayımlanmaması gereken bir satırı
 * sessizce dışarı taşıyabilirdi. Bu yüzden burada YALNIZCA anonim
 * anahtar kullanılıyor: gömülen şey, siteye giren herhangi birinin
 * zaten görebileceği yanıtın aynısı.
 *
 * Başarısız olursa tohum yazılmıyor ve istemci eski yolundan — ağdan —
 * yüklüyor. Ön render durmuyor: tohum bir hızlandırma, bir gereklilik
 * değil.
 */
/**
 * TEK SAYAÇ — `ilan_sayaclari()` (20270130010000, 30 Kasım 2026).
 *
 * Rapor, /staj-ilanlari şehir dökümü ve ana sayfanın sayaç satırı bu
 * yanıttan; tarayıcı aynı işlevi çağırıyor (lib/site-sayaclari.mjs).
 * Anonim anahtar: gömülen sayı, herkesin göreceği sayı.
 *
 * ZORUNLU DEĞİL: üretim iş akışı ön render'ı göçten ÖNCE de bir kez
 * derliyor (duman testi). İşlev henüz yoksa sayı uydurulmuyor ve başka
 * bir yoldan sayılmıyor; sayaç gerektiren satırlar yazılmıyor, konsola
 * uyarı düşüyor. Dağıtım derlemesi göçlerden sonra çalışıyor.
 */
async function ilanSayaclariGetir() {
  const urlAdres = envOku('SUPABASE_URL') || envOku('VITE_SUPABASE_URL');
  const anahtar = envOku('VITE_SUPABASE_ANON_KEY');
  if (!urlAdres || !anahtar) return null;
  try {
    const yanit = await fetch(`${urlAdres}/rest/v1/rpc/ilan_sayaclari`, {
      method: 'POST',
      headers: { apikey: anahtar, Authorization: `Bearer ${anahtar}`, 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
    return sayaclariDuzenle(await yanit.json());
  } catch (hata) {
    console.log(`  UYARI: ilan sayaçları alınamadı (${hata.message}); sayaç satırları yazılmıyor`);
    return null;
  }
}

async function katalogTohumuGetir(ulke) {
  const urlAdres = envOku('SUPABASE_URL') || envOku('VITE_SUPABASE_URL');
  const anahtar = envOku('VITE_SUPABASE_ANON_KEY');
  if (!urlAdres || !anahtar) {
    console.log('  açılış tohumu atlandı (anonim anahtar yok)');
    return null;
  }
  try {
    /*
      TOHUM DA v3'TEN GELİYOR.

      v2 son başvuru tarihine bakmıyor ve şehir sayısını ham `city`
      metninden hesaplıyordu. Tohum v2'den, canlı çağrı v3'ten gelseydi
      ilk çizim ile saniyeler sonraki ekran FARKLI sayı gösterirdi —
      tam olarak bu paketin kapatmaya çalıştığı ayrışma.
    */
    const yanit = await fetch(`${urlAdres}/rest/v1/rpc/get_published_listings_catalog_v3`, {
      method: 'POST',
      headers: {
        apikey: anahtar,
        Authorization: `Bearer ${anahtar}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        p_country: ulke,
        p_cursor_posted_at: null,
        p_cursor_id: null,
        p_snapshot: null,
      }),
    });
    if (!yanit.ok) {
      console.log(`  açılış tohumu alınamadı: HTTP ${yanit.status}`);
      return null;
    }
    const veri = await yanit.json();
    if (!veri || !Array.isArray(veri.listings) || !veri.listings.length) {
      console.log('  açılış tohumu boş geldi, yazılmadı');
      return null;
    }
    /*
      ŞİRKET SINIRI SONRASI 6 KART (11 Aralık 2026): ana sayfa aynı
      şirketten en fazla 2 kart gösteriyor. 133 Baykar ilanı aynı anda
      yayına alınınca ilk sayfanın (24) neredeyse tamamı Baykar oldu ve
      ana sayfada 3 kart kaldı (ölçüldü, canlı). Sınırdan sonra 6 kart
      çıkana kadar sonraki sayfalar aynı anlık görüntüyle (snapshot)
      ekleniyor. Tohum sözleşmesi aynı: imleç ve "devamı var" son
      sayfanınki, istemci kalan sayfaları oradan istiyor.
    */
    for (let sayfa = 1; sayfa < 10 && veri.hasMore && veri.nextCursor
      && veri.listings.length < ANASAYFA_ILK_KART; sayfa++) {
      const devam = await fetch(`${urlAdres}/rest/v1/rpc/get_published_listings_catalog_v3`, {
        method: 'POST',
        headers: { apikey: anahtar, Authorization: `Bearer ${anahtar}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          p_country: ulke,
          p_cursor_posted_at: veri.nextCursor.value,
          p_cursor_id: veri.nextCursor.id,
          p_snapshot: veri.snapshot,
        }),
      });
      if (!devam.ok) break;
      const sonraki = await devam.json();
      if (!sonraki || !Array.isArray(sonraki.listings)) break;
      veri.listings = [...veri.listings, ...sonraki.listings];
      veri.hasMore = sonraki.hasMore;
      veri.nextCursor = sonraki.nextCursor ?? null;
    }
    return veri;
  } catch (hata) {
    console.log(`  açılış tohumu alınamadı: ${hata?.message || hata}`);
    return null;
  }
}

/**
 * Bütün şirket slug'ları.
 *
 * NEDEN AYRI SORGU
 * ----------------
 * Şirket SAYFALARI yalnızca yayında ilanı olanlar için yazılıyor (ince
 * içerik üretmemek için) ama bu, ilanı olmayan şirketin VAR OLMADIĞI
 * anlamına gelmiyor. Ara katman "ön render dosyası yoksa 404" kuralına
 * geçince /sirket/stajimvar 404 dönmeye başladı — gerçek, sahiplenilmiş ve
 * kendisine 301 verdiğimiz bir profil (ölçüldü, canlıda kırıldı).
 *
 * Bu liste "hangi adres GERÇEKTEN var" sorusunun cevabı; sayfa yazılıp
 * yazılmadığından bağımsız. Ara katman bunu okuyup karar veriyor.
 */
/*
  YALNIZCA ANONİM ANAHTAR — yukarıdaki `ilanlariGetir` ile aynı gerekçe.
  Kayıp yok, ölçüldü: `companies` okuma politikasının koşulu `true`,
  yani anon bütün şirketleri zaten görüyor.
*/
async function sirketSluglariniGetir() {
  const veri = await zorunluVeriGetir({
    kaynak: 'şirket adresleri',
    taban: envOku('SUPABASE_URL') || envOku('VITE_SUPABASE_URL'),
    anahtar: envOku('VITE_SUPABASE_ANON_KEY'),
    yol: '/rest/v1/companies?select=slug',
  });
  return veri.map((x) => x.slug).filter(Boolean);
}

/**
 * YALNIZCA ANONİM ANAHTAR — AYRIŞMA TANIM GEREĞİ İMKÂNSIZ OLSUN
 *
 * Burada `SUPABASE_SERVICE_ROLE_KEY || VITE_SUPABASE_ANON_KEY` yazıyordu
 * ve servis anahtarı RLS'i ATLIYOR. Sonuç: ön render, ziyaretçinin
 * çekemeyeceği bir kaydın sayfasını yazabiliyordu — statik HTML dolu,
 * hidrasyondan sonra "bulunamadı".
 *
 * Bu teorik bir risk değildi; ÖLÇÜLDÜ (15 Eylül 2026): `envOku`
 * `automation/.env` dosyasını da okuyor ve orada servis anahtarı VAR.
 * Yani yerel derleme RLS'i atlayıp üretimde çizilmeyecek sayfalar
 * üretiyordu — yerel çıktı üretimi temsil etmiyordu.
 *
 * Üretimde dağıtımı yapan iş (`cloudflare_production`) zaten yalnız
 * `VITE_SUPABASE_ANON_KEY` taşıyor; servis anahtarı orada iş düzeyinde
 * tanımlı değil. Bu değişiklik yereli üretime EŞİTLİYOR.
 *
 * Aynı gerekçe katalog tohumu için zaten yazılmıştı
 * (`katalogTohumuGetir`): herkese açık HTML'e giren şey, siteye giren
 * herhangi birinin görebileceği yanıtın aynısı olmalı.
 */
async function firsatlariGetir() {
  /*
    KATEGORİ VE TUTAR ALANLARI DA GEREKİYOR

    Seçim `opportunity_type` taşımıyordu ve kategori kapıları
    (/burslar, /yarismalar) bu yüzden BOŞ çiziliyordu:
    `firsatKategorisi(undefined)` bilinmeyen türü 'programlar'a
    düşürüyor, yani hiçbir kayıt 'burslar' süzgecine uymuyordu.
    Ölçüldü — /firsatlar 113 bağlantı alırken /burslar sıfır aldı.

    `amount_status` + `amount_text`: tutar YALNIZ kesin olduğunda
    yazılıyor (113 kaydın 1'i), o yüzden ikisi de gerekli.
  */
  const secim =
    'slug,title,organization_name,short_description,application_deadline,updated_at,status,' +
    /*
      `countries`: /yurtdisi-firsatlari kapısının bölge süzgeci bu alanı
      okuyor (`yurtDisiFirsatMi`). Taşınmadığında süzgeç hiçbir kaydı
      geçirmiyor ve sayfa boş çiziliyor — `opportunity_type` ile birebir
      aynı hata, iki kez yaşandı.
    */
    /*
      `description` ve `eligibility` 19 EYLÜL 2026'DA EKLENDİ. Ölçüldü:
      fırsat sayfalarının görünür metni ortanca 30 kelimeydi — site
      genelindeki en ince yüzey. Sebebin bir kısmı buydu: kayıtların
      %9'unda ayrıntılı açıklama ve uygunluk koşulu YAZILI olduğu hâlde
      ön render yalnız `short_description`i çekiyordu. Geri kalan %91'de
      gösterilecek fazladan bir şey yok; onların çözümü aşağıda,
      site haritası kuralında.
    */
    'description,eligibility,' +
    'opportunity_type,amount_status,amount_text,countries';
  /*
    `expired` DE ÇEKİLİYOR — SAYFASI DURUYOR

    Süresi dolan fırsatın sayfası silinmiyor (bkz. detay döngüsündeki
    açıklama): adres 200 dönmeye devam ediyor, görünür metninde
    kapandığı yazıyor, yalnız site haritasından düşüyor. Bu, `/ilan/`
    ailesinde zaten uygulanan kural.

    Satır güvenliği de aynı kümeyi okutuyor: politika
    `status='published' ... OR status='expired'`. Yani burada çekilen
    küme, tarayıcının da okuyabildiği kümeyle örtüşüyor; statik HTML'de
    olup hidrasyonda kaybolan sayfa üretmiyoruz.
  */
  /* ZORUNLU OKUMA — bkz. `ilanlariGetir`. */
  return zorunluVeriGetir({
    kaynak: 'fırsatlar',
    taban: envOku('SUPABASE_URL') || envOku('VITE_SUPABASE_URL'),
    anahtar: envOku('VITE_SUPABASE_ANON_KEY'),
    yol: `/rest/v1/opportunities?status=in.(published,expired)&select=${encodeURIComponent(secim)}`,
  });
}

/* --------------------------------------------------------------- HTML üretimi */

/*
  KABUK HER ZAMAN BOŞ KÖKLE BAŞLAR.

  Kabuk dist/index.html'den okunuyor ama bu betik ana sayfayı da AYNI
  dosyaya yazıyor. Yani ikinci kez `vite build` olmadan çalıştırıldığında
  kökün içi doluydu, `<div id="root"></div>` kalıbı eşleşmiyordu ve her
  sayfa sessizce ANA SAYFANIN gövdesini alıyordu.

  Ölçüldü: on rehberin onunda da görünür metin 217 karakter ve birebir
  aynıydı; SSS bölümü hiçbirine basılmamıştı. Yapısal veride soru vardı,
  sayfada yoktu — tam da kaçındığımız durum.

  Çözüm: kabuğu okur okumaz kökü boşalt. Böylece betik kaç kez çalışırsa
  çalışsın aynı çıktıyı üretiyor.
*/
const hamKabuk = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

/*
  AÇILIŞ İSKELETİNİ SAKLA

  #root boşaltılırken index.html'deki açılış iskeleti de siliniyordu ve ön
  render edilen sayfalar iskeletsiz kalıyordu — yani FOUC düzeltmesi
  yalnızca ön render EDİLMEYEN adreslerde çalışıyordu, ki asıl sorun tam da
  ön render edilenlerdeydi.

  İskelet burada bir kez yakalanıp her sayfaya geri konuyor. Kaynağı hâlâ
  index.html: iki yerde ayrı ayrı yazılsaydı biri değiştiğinde öteki
  sessizce eskiyecekti.
*/
const iskeletEsles = hamKabuk.match(
  /<div id="acilis-iskeleti"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/
);
const ACILIS_ISKELETI = iskeletEsles ? iskeletEsles[0] : '';
if (!ACILIS_ISKELETI) {
  console.error('ön render DURDU: index.html içinde açılış iskeleti bulunamadı.');
  process.exit(1);
}

/*
  İLK BOYAMA SIRASI

  Vite tam stili ve modül betiklerini `<head>`e yazıyor; ikisi de ön render
  gövdesinin boyanmasını geciktiriyordu. Kabuk burada sıraya giriyor: ilk
  ekranın stili satır içi, tam stil + betikler gövdenin sonunda (gerekçe ve
  ölçüm: lib/seo/kritik-css). Vite'ın çıktısına elle dokunulmuyor; kenardaki
  ara katman da aynı kabuğu okuduğu için ilan ve şehir sayfaları da kapsamda.
*/
/* Gecikmeli rota parçaları ana paketle birlikte istensin (lib/rota-parcalari). */
function rotaOnyuklemesi() {
  const varliklar = path.join(dist, 'assets');
  /* Kabuğu elle kurulmuş geçici kökte (testler) varlık yok; önyükleme de yok. */
  if (!fs.existsSync(varliklar)) return '';
  const oku = (ad) => fs.readFileSync(path.join(varliklar, ad), 'utf8');
  const dosyalar = fs.readdirSync(varliklar);
  const ilkler = [...hamKabuk.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map((m) => m[1]);
  return rotaBetigi(
    rotaDosyalari(dosyalar, oku, ilkler),
    dosyalar.filter((d) => /^supabase(-istemcisi)?-.{8}\.js$/.test(d) && !ilkler.includes(d)),
  );
}

let tamStil = '';
const kabuk = ilkBoyamaSirasi(
  hamKabuk.replace(/<div id="root">[\s\S]*?<\/div>(?=\s*<\/body>)/, '<div id="root"></div>'),
  (adres) => (tamStil += fs.readFileSync(path.join(dist, adres), 'utf8')),
  rotaOnyuklemesi(),
);
if (!kabuk) {
  console.error('ön render DURDU: dist/index.html içinde modül betiği bulunamadı.');
  process.exit(1);
}

// Boşaltma tutmadıysa devam etmek, yanlış gövdeli 200'den fazla sayfa yazmak demek.
if (!/<div id="root">\s*<\/div>/.test(kabuk)) {
  console.error('ön render DURDU: dist/index.html içindeki #root boşaltılamadı.');
  process.exit(1);
}

/**
 * Tek bir sayfanın HTML'ini yazar.
 *
 * @param {string} yol       "/bolum/mimarlik" gibi
 * @param {object} s         { baslik, aciklama, govde, jsonLd }
 */
/*
  KABUK DOSYASI — KENAR ÇİZİMİ İÇİN (12 Ekim 2026)

  Kenar (functions/_middleware.ts) yeni bir ilanı çizerken bu betiğin
  kullandığı kökü BOŞ kabuğa ihtiyaç duyuyor; `dist/index.html` artık
  anasayfanın dolu hâli. Kabuk ve açılış iskeleti `_onrender/` altına
  yazılıyor (`_headers`: noindex). İki yer aynı kabuğu kullanıyor.
*/
fs.mkdirSync(path.join(dist, '_onrender'), { recursive: true });
fs.writeFileSync(path.join(dist, '_onrender', 'kabuk.html'), kabuk, 'utf8');

/**
 * YAZILAN HER ADRES — site haritası için.
 *
 * Bu betik hangi sayfaların GERÇEKTEN yazıldığını bilen tek yer. Değer:
 * `{ dizinDisi, lastmod }`. `lastmod` yalnız içeriğin kaynağından gelen
 * gerçek bir değişiklik tarihi varsa doluyor (derleme günü YAZILMIYOR).
 */
const YAZILAN_ADRESLER = new Map();

function sayfaYaz(yol, s) {
  YAZILAN_ADRESLER.set(yol, { dizinDisi: Boolean(s.dizinDisi), lastmod: s.lastmod || null });
  const html = sayfaKritigi(sayfaHtml(kabuk, yol, s, { iskelet: ACILIS_ISKELETI }), tamStil);

  /*
    DOSYA ADI: <yol>.html — <yol>/index.html DEĞİL. Dizin + index.html
    yazılınca Pages "/bolum/mimarlik" isteğini "/bolum/mimarlik/" adresine
    308 ile yönlendiriyordu; canonical ise eğik çizgisiz. Kök sayfa istisna.
  */
  if (s.dosya) {
    fs.writeFileSync(path.join(dist, s.dosya), html, 'utf8');
  } else if (yol === '/') {
    fs.writeFileSync(path.join(dist, 'index.html'), html, 'utf8');
  } else {
    const hedef = path.join(dist, yol.replace(/^\//, '') + '.html');
    fs.mkdirSync(path.dirname(hedef), { recursive: true });
    fs.writeFileSync(hedef, html, 'utf8');
  }
}

/** Ön render gövdesi: başlık + özet + isteğe bağlı ek satırlar. */
/*
  `bolumler` DÖRDÜNCÜ PARAMETRE OLARAK EKLENDİ (19 Eylül 2026).

  Gövde bugüne kadar tek paragraf + tek liste çiziyordu. İlan sayfasının
  elinde bundan fazlası var — sorumluluklar ve aranan nitelikler ayrı
  ayrı yazılmış listeler — ve bunları tek bir `<ul>`e katmak iki farklı
  şeyi aynı şeymiş gibi gösterirdi. Her bölüm kendi `<h2>`si ile
  çiziliyor; boş bölüm hiç çizilmiyor, yani "Aranan nitelikler" başlığı
  altında boş liste kalmıyor.
*/
/*
  `ekHtml` önceden kaçışı yapılmış blok (yapılı fırsat açıklaması,
  lib/firsat-aciklama). Varsayılanı boş: öteki çağıranların çıktısı aynı.
*/
function govde(baslik, ozet, satirlar = [], bolumler = [], ekHtml = '') {
  return (
    `<main><h1>${kacir(baslik)}</h1><p>${kacir(ozet)}</p>` +
    (satirlar.length ? `<ul>${satirlar.map((x) => `<li>${kacir(x)}</li>`).join('')}</ul>` : '') +
    ekHtml +
    bolumler
      .filter((b) => b && Array.isArray(b.maddeler) && b.maddeler.length)
      .map(
        (b) =>
          `<h2>${kacir(b.baslik)}</h2><ul>${b.maddeler
            .map((m) => `<li>${kacir(m)}</li>`)
            .join('')}</ul>`
      )
      .join('') +
    '</main>'
  );
}

/* --------------------------------------------------------------------- akış */

/*
  ÜRETİLEN PAKETİ SINA

  vite.config.ts derleme başlarken anahtarların varlığını kontrol ediyor.
  Bu ikinci kontrol çıktının KENDİSİNE bakıyor: paketin içinde Supabase
  adresi gerçekten var mı?

  İki kontrol farklı şeyleri yakalıyor. Birincisi "derlerken anahtar var
  mıydı", ikincisi "pakete gerçekten girdi mi". Ölçülen olay ikinci
  soruydu: paket üretildi, dağıtıldı ve uygulama açılışta çöktü — sunucu
  200 döndüğü için hiçbir şey uyarmadı.
*/
function paketiDogrula() {
  const varliklar = path.join(dist, 'assets');
  if (!fs.existsSync(varliklar)) return;

  const dosyalar = fs.readdirSync(varliklar).filter((d) => d.endsWith('.js'));
  const bulundu = dosyalar.some((d) =>
    /https:\/\/[a-z0-9]+\.supabase\.co/.test(fs.readFileSync(path.join(varliklar, d), 'utf8'))
  );
  if (bulundu) return;

  console.error(
    [
      'ön render DURDU: derlenen pakette Supabase adresi yok.',
      'Bu paket dağıtılırsa uygulama açılışta çöker ve site açılmaz.',
      'VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY olmadan derlenmiş olabilir;',
      'bir git worktree içindeysen .env orada yoktur.',
    ].join('\n')
  );
  process.exit(1);
}

async function main() {
  await eslemeyiYukle();
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    console.error('dist/index.html yok — önce `vite build` çalışmalı');
    process.exit(1);
  }

  paketiDogrula();

  /*
    HERKESE AÇIK SUPABASE AYARI — KENAR ÇİZİMİ İÇİN

    Adres ve ANONİM anahtar zaten her ziyaretçiye giden JavaScript
    paketinde duruyor (paketiDogrula bunu sınıyor); gizli değiller. Kenar
    çizimi Pages ortam değişkenleri tanımlı değilse bunu okuyor. Servis
    anahtarı buraya ASLA yazılmıyor: okunan tek değişken VITE_SUPABASE_ANON_KEY.
  */
  {
    const genelUrl = envOku('VITE_SUPABASE_URL') || envOku('SUPABASE_URL');
    const genelAnahtar = envOku('VITE_SUPABASE_ANON_KEY');
    if (genelUrl && genelAnahtar) {
      fs.writeFileSync(
        path.join(dist, '_onrender', 'supabase-genel.json'),
        JSON.stringify({ url: genelUrl, anonKey: genelAnahtar }),
      );
    }
  }

  let sayac = 0;

  /* ---- bölümler ---- */
  const bolumHaritasi = await bolumleriCiz();
  const bolumler = Object.values(bolumHaritasi);
  const bolumYazimlari = [];
  for (const b of bolumler) {
    const sorular = b.sss || [];

    const bolumGrafik = [
      {
        '@type': 'Article',
        headline: b.seo.h1,
        description: ozetle(b.seo.aciklama),
        inLanguage: 'tr-TR',
        ...(b.guncelleme ? { dateModified: b.guncelleme } : {}),
        author: { '@type': 'Organization', name: 'StajımVar', url: SITE },
        publisher: {
          '@type': 'Organization',
          name: 'StajımVar',
          logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png` },
        },
        mainEntityOfPage: `${SITE}/bolum/${b.slug}`,
      },
    ];
    if (sorular.length > 0) {
      bolumGrafik.push({
        '@type': 'FAQPage',
        mainEntity: sorular.map((s) => ({
          '@type': 'Question',
          name: s.soru,
          acceptedAnswer: { '@type': 'Answer', text: baglantiyiSadelestir(s.cevap) },
        })),
      });
    }

    /*
      YAZIM İLANLARDAN SONRA: gövdenin sonundaki "açık staj ilanları"
      bloğu ilan verisine ve ortak kart çizimine (`gorunurIlanKartlari`)
      ihtiyaç duyuyor; ikisi de ilanlar okunduktan sonra hazır. Sayfa
      orada, aşağıda yazılıyor (bkz. `bolumIlanBlogu`).
    */
    bolumYazimlari.push({ b, bolumGrafik });
  }

  /*
    ---- rehberler ----

    Alanlar artık düzenli ifadeyle değil, kaydın kendisinden okunuyor:
    rehberleriCiz() dosyayı derleyip gerçek nesneyi döndürüyor. Böylece
    "bu alan kaç karakter içeride kaldı" sınıfından hatalar tanım gereği
    ortadan kalkıyor.
  */
  const merkezListeleri = await merkezListeleriniCiz();
  const cizilen = await rehberleriCiz();
  const rehberler = Object.entries(cizilen).map(([slug, r]) => ({ slug, ...r }));

  /*
    MOBİL REHBER VERİSİ (mobil A3): aynı çizim, ek bir dosya. Sayfalar
    bundan etkilenmiyor. Sürüm içerikten türetiliyor: uygulama değişmediyse
    yeniden indirmiyor. Sayı tutmazsa derleme DURUYOR (sessiz eksik yok).
  */
  {
    const kayitlar = rehberKayitlari(cizilen);
    if (kayitlar.length !== rehberler.length || kayitlar.some((k) => !k.html)) {
      console.error('ön render DURDU: mobil rehber verisi eksik.');
      process.exit(1);
    }
    const govde = JSON.stringify(kayitlar);
    const surum = createHash('sha256').update(govde).digest('hex').slice(0, 12);
    fs.mkdirSync(path.join(dist, 'mobil'), { recursive: true });
    fs.writeFileSync(path.join(dist, 'mobil', 'rehber-veri.json'), `{"surum":${JSON.stringify(surum)},"rehberler":${govde}}`);
  }
  for (const r of rehberler) {
    const sorular = r.sss;

    /*
      Article + FAQPage.

      FAQPage yalnizca sayfada GERCEKTEN gorunen sorular icin uretiliyor
      (GuidePages.tsx ayni listeyi ciziyor). Yapisal veride olup sayfada
      olmayan icerik Google'in kurallarina aykiri ve elle ceza sebebi.
    */
    const grafik = [
      {
        '@type': 'Article',
        headline: r.baslik,
        description: ozetle(r.aciklama || r.ozet),
        inLanguage: 'tr-TR',
        ...(r.guncelleme ? { dateModified: r.guncelleme } : {}),
        /*
          YAZAR ADI EKRANDAKİYLE BİREBİR AYNI.

          Burada 'StajımVar' yazıyordu ama görünür künye 'StajımVar
          Editör Ekibi' diyor. Yapısal veride olup ekranda olmayan (ya
          da ekranda başka türlü görünen) bilgi Google'ın kurallarına
          aykırı. Değer artık künyeyi üreten modülden geliyor, yani
          ikisi ayrışamaz.

          Tür `Person` (19 Aralık 2026): rehberleri yazan kişi kendi
          adının yazılmasını istedi; bkz. src/lib/rehber-kunye.mjs.
        */
        author: { '@type': 'Person', name: YAZAR },
        publisher: {
          '@type': 'Organization',
          name: 'StajımVar',
          logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png` },
        },
        mainEntityOfPage: `${SITE}/rehber/${r.slug}`,
      },
    ];
    if (sorular.length > 0) {
      grafik.push({
        '@type': 'FAQPage',
        mainEntity: sorular.map((s) => ({
          '@type': 'Question',
          name: s.soru,
          acceptedAnswer: { '@type': 'Answer', text: baglantiyiSadelestir(s.cevap) },
        })),
      });
    }

    await kartYaz(`rehber-${r.slug}`, {
      tur: 'rehber',
      etiket: 'ÖĞRENCİ REHBERİ',
      baslik: r.baslik,
      altMetin: r.ozet || '',
    });

    sayfaYaz(`/rehber/${r.slug}`, {
      lastmod: r.guncelleme ? String(r.guncelleme).slice(0, 10) : null,
      /*
        Kapak mobilde LCP öğesi (lib/lcp-gorselleri). Dosyası olmayan
        rehberde bağlantı yazılmıyor: olmayan dosyayı önden istemek boş
        bir 404 isteği olurdu.
      */
      onYukle: fs.existsSync(path.join(kok, 'public', 'rehber-gorselleri', `${r.slug}.avif`))
        ? [{ href: rehberKapagi(r.slug, 'avif'), type: 'image/avif' }]
        : undefined,
      gorsel: `/og/rehber-${r.slug}.png`,
      /*
        <title> H1'DEN AYRILABİLİYOR

        Arama sonucunda görünen başlıkta kurum adlarının geçmesi işe
        yarıyor; sayfadaki H1'i aynı listeyle uzatmak ise sayfayı
        bozuyor. `seoBaslik` yazılmamışsa hiçbir şey değişmiyor.
      */
      baslik: `${r.seoBaslik || r.baslik} | StajımVar`,
      aciklama: ozetle(r.aciklama || r.ozet),
      /*
        Gövde = başlık + rehberin ÇİZİLMİŞ tam içeriği + sık sorulanlar.

        r.govde, React'in aynı bileşenlerden ürettiği HTML — yani kullanıcının
        gördüğü metnin birebir aynısı. Elle özetlenmiş bir sürüm olsaydı iki
        metin zamanla birbirinden ayrılır ve fark gizlemeye dönerdi.
      */
      govde:
        `<main><h1>${kacir(r.baslik)}</h1><p>${kacir(r.ozet || '')}</p>` +
        /*
          HIZLI CEVAP ÖN RENDER'A DA GİRİYOR

          Sayfanın en doğrudan cevabı bu iki cümle; yalnızca tarayıcıda
          çizilseydi arama motoru onu hiç görmezdi. Sayfada görünen metin
          ile statik HTML'in aynı şeyi söylemesi ayrıca bir kural: yapısal
          veride ya da HTML'de olup ekranda olmayan içerik ceza sebebi.
        */
        (r.hizliCevap ? `<p><strong>${kacirBagla(r.hizliCevap)}</strong></p>` : '') +
        r.govde +
        (sorular.length
          ? `<section><h2>Sık sorulanlar</h2>${sorular
              .map((s) => `<h3>${kacir(s.soru)}</h3><p>${kacirBagla(s.cevap)}</p>`)
              .join('')}</section>`
          : '') +
        /* Resmî kaynaklar dış bağlantı: nofollow değil, gerçekten kaynak. */
        /*
          Kaynak satırı artık kurumu ve hangi cümleyi desteklediğini de
          taşıyor: statik HTML ile ekranda görünen metin aynı olmalı.
        */
        /*
          BURADAN DEVAM ET — ÖN RENDER'A DA GİRİYOR

          Bu bağlantılar yalnız tarayıcıda çiziliyordu; sunucudan gelen
          HTML'de yoktular, yani arama motoru rehberden ürüne giden yolu
          hiç görmüyordu. Kaynak uygulamayla aynı eşleme, dolayısıyla
          ekrandaki metin ile statik HTML aynı şeyi söylüyor.
        */
        ((() => {
          const eylemler = rehberEylemleri(r.slug);
          return eylemler.length
            ? `<section><h2>Buradan devam et</h2><ul>${eylemler
                .map((e) => `<li><a href="${e.yol}">${kacir(e.baslik)}</a> — ${kacir(e.aciklama)}</li>`)
                .join('')}</ul></section>`
            : '';
        })()) +
        (Array.isArray(r.kaynaklar) && r.kaynaklar.length
          ? `<section><h2>Resmî kaynaklar</h2><ul>${r.kaynaklar
              .map(
                (k) =>
                  `<li><a href="${kacir(k.adres)}" target="_blank" rel="noopener noreferrer">${kacir(k.etiket)}</a>` +
                  (k.kurum ? ` — ${kacir(k.kurum)}` : '') +
                  (k.destekledigi ? `<br/>Neyi doğruluyor: ${kacir(k.destekledigi)}` : '') +
                  '</li>'
              )
              .join('')}</ul></section>`
          : '') +
        /*
          KÜNYE ÖN RENDER'A GİRİYOR — EKRANDAKİYLE AYNI KAYNAKTAN

          Buradaki alanlar `src/lib/rehber-kunye.mjs` tarafından
          hesaplanıyor ve `GuidePages.tsx` aynı işlevi çağırıyor. İki
          yerde ayrı ayrı yazılsaydı zamanla ayrışırlardı — "dayanak"
          bölümünün ön render'da hiç olmaması tam olarak böyle oluştu.

          Yazar KURUM: rehberleri tek bir gerçek kişi yazmıyor ve
          olmayan bir yazar adı uydurmak yanlış beyan olurdu. JSON-LD
          de aynı kurumu gösteriyor.
        */
        ((() => {
          const k = kunye(r);
          const parcalar = [];
          if (k.dayanak) {
            parcalar.push(
              `<section><h2>Bu rehber neye dayanıyor</h2><p>${kacir(k.dayanak)}</p></section>`
            );
          }
          parcalar.push(
            '<section><h2>Künye</h2><ul>' +
              `<li>Hazırlayan: ${kacir(k.yazar)}</li>` +
              (k.tarih ? `<li>Son güncelleme: ${kacir(k.tarih)}</li>` : '') +
              `<li><a href="${k.bildirimYolu}">Hatalı bilgi bildir</a></li>` +
              '</ul></section>'
          );
          return parcalar.join('');
        })()) +
        /* Sıradaki adım bir İÇ bağlantı: rehberden ürüne sinyal taşıyor. */
        (r.sonrakiAdim
          ? `<p><a href="${kacir(r.sonrakiAdim.yol)}">${kacir(r.sonrakiAdim.etiket)}</a></p>`
          : '') +
        merkezListeleri.rehberBaglantilari(r.slug, r.kategori) +
        '</main>',
      jsonLd: { '@context': 'https://schema.org', '@graph': grafik },
    });
    sayac++;
  }

  /* ---- kurumsal ve yasal sayfalar ---- */
  const yasalCizimler = await yasalSayfalariCiz();
  for (const [yol, cizim] of Object.entries(yasalCizimler)) {
    const bilgi = YASAL_BILGI[yol];
    if (!bilgi) {
      /*
        Yeni bir yasal sayfa eklenip başlığı yazılmazsa sessizce genel
        başlıkla yayımlanmasın: aynı <title> taşıyan iki sayfa, tarayıcı
        için ikisini de zayıflatıyor.
      */
      console.error(`ön render DURDU: ${yol} için başlık ve açıklama tanımlı değil.`);
      process.exit(1);
    }
    sayfaYaz(yol, { baslik: bilgi[0], aciklama: bilgi[1], govde: cizim });
    sayac++;
  }

  /* ---- sabit sayfalar ---- */
  /*
    DÖRDÜNCÜ ALAN: ÖN RENDER KABUĞUNUN <h1>'İ

    Bu, tarayıcının ve ilk boyamanın gördüğü başlık; React yüklenince
    uygulamanın kendi h1'i onun yerine geçiyor. İkisi farklı şey
    söylediğinde aynı sayfanın iki başlığı oluyor ve indekslenen, kullanıcının
    gördüğü değil.

    Dört ana sekme aynı cümleyi kuruyor ("<ne var>, tek listede."); burada da
    birebir aynısı yazılı. Ana sayfada zaten öyleydi, diğer üçü ayrı
    düşmüştü: "Öğrenci Fırsatları", "Öğrenci Rotası", "Öğrencilik, işini
    bilene kolay."

    <title> alanları KASITLI olarak farklı: onlar arama sonucunda görünüyor
    ve anahtar kelimeyle başlıyor. Başlık cümlesi sayfanın kendini tanıtma
    biçimi, title ise arama sonucundaki adı — ikisinin aynı olması gerekmiyor.
  */
  /*
    FIRSATLAR SABİTLERDEN ÖNCE ÇEKİLİYOR

    /firsatlar, /burslar, /kyk, /yurtdisi-firsatlari ve /yarismalar
    sayfalarının gövdesi bu veriyle yazılıyor ve o sayfalar aşağıdaki
    `sabitler` döngüsünde basılıyor. Ölçüldü (canlı, 14 Eylül 2026):
    /burslar'ın ilk HTML'inde 69 karakter metin ve SIFIR bağlantı vardı;
    /firsatlar'da 88 karakter, sıfır bağlantı. Yani 113 fırsat sayfasının
    tarama kapısı bomboştu — tarayıcı oradan tek bir fırsata bile
    geçemiyordu.
  */
  const firsatlar = await firsatlariGetir();
  const { firsatKategorisi, yurtDisiFirsatMi, firsatDurumu } = await icerikDerle(
    path.join(kok, 'src', 'lib', 'firsat-kategori.mjs'),
    'firsat-kategori'
  );

  /**
   * SÜRESİ GEÇTİ Mİ? — ARAYÜZLE AYNI FONKSİYONDAN
   *
   * Burada kendi eşiği olan bir predicate vardı:
   *
   *   !(deadline && new Date(deadline).getTime() < Date.now())
   *
   * Bu bir DAMGA karşılaştırmasıydı; arayüz ise `firsatDurumu` ile
   * TÜRKİYE TAKVİM GÜNÜ karşılaştırıyor (`calendarDay`,
   * Europe/Istanbul). İkisi son başvuru gününde ayrışıyordu:
   *
   *   Tarihler 00:00 UTC olarak saklanıyor. "Son başvuru 15 Eylül"
   *   Türkçede 15 Eylül DAHİL demek; damga karşılaştırması ise kaydı
   *   15 Eylül saat 03:00 TRT'de kapanmış sayıyordu — kendi son
   *   gününün sabahında, bir gün erken.
   *
   * ÖLÇÜLDÜ (canlı, 15 Eylül 2026): son başvurusu "geçmiş" görünen 10
   * kaydın 8'inin tarihi O GÜNDÜ ve Türkiye gününe göre HÂLÂ AÇIKTI.
   * Sekizinin de sayfası üretilmiyordu; biri (btso-yuksekogrenim-bursu)
   * arama sonuçlarında gösterim alırken canlıda HTTP 404 dönüyordu.
   *
   * Bu, deponun iki kez düzelttiği hatanın aynısı: kural arayüzde bir,
   * ön render'da bir daha yazılmıştı (`firsatKategorisi` ve
   * `yurtDisiFirsatMi` de böyle ayrışmıştı). Kural artık TEK YERDE.
   */
  const firsatSuresiGectiMi = (f) =>
    firsatDurumu(f.status, f.application_deadline) === 'expired';

  /**
   * DETAY SAYFASININ <title> METNİ — KURUM ADINI İKİ KEZ YAZMIYOR
   *
   * Şablon `${title} — ${organization_name} | StajımVar` idi ve kayıtların
   * çoğunda başlık kurumun adını ZATEN taşıyor. Ölçüldü (canlı,
   * 15 Eylül 2026): yayındaki 112 kaydın **47'sinde** kurum adı başlığın
   * içinde geçiyor, yani ek tamamen tekrar:
   *
   *   "Erciyes Organ Nakli Vakfı Bursu — Erciyes Organ Nakli Vakfı | StajımVar"
   *
   * Aynı ölçümde 112 başlığın **71'i 60 karakteri aşıyor** (ortalama 65),
   * yani arama sonucunda kırpılıyor. Tekrarı atmak, kırpılan yerde
   * ayırt edici bilgiye yer açıyor.
   *
   * Kurum adı başlıkta GEÇMİYORSA ek korunuyor: orada gerçekten yeni
   * bilgi taşıyor (65 kayıt bu durumda).
   *
   * Karşılaştırma Türkçe küçük harfle: "İ" ile "i" ayrımı yapılmazsa
   * "İhsan Arslan Vakfı" gibi kayıtlarda tekrar yakalanamazdı.
   */
  const firsatBasligi = (f) => {
    const kurum = (f.organization_name || '').trim();
    if (!kurum) return f.title;
    const kucuk = (s) => s.toLocaleLowerCase('tr-TR');
    return kucuk(f.title).includes(kucuk(kurum)) ? f.title : `${f.title} — ${kurum}`;
  };

  /**
   * Bir kategorinin fırsat listesi — GERÇEK KAYITLAR, UYDURMA YOK.
   *
   * Satırda yalnız veritabanında DOLU olan alanlar yazılıyor:
   *
   *   son başvuru tarihi   113 kaydın 30'unda dolu; boş olanda
   *                        "Takvim açıklanmadı" yazıyor. Tarih
   *                        uydurmak, öğrenciyi olmayan bir son güne
   *                        göre plan yaptırmak olurdu.
   *   tutar                yalnız `amount_status = 'kesin'` ve
   *                        `amount_text` dolu olduğunda. 113 kaydın
   *                        yalnız 1'i bu durumda.
   *
   * "KARŞILIKSIZ" DİYE BİR ETİKET YOK: `repayable` alanı 113 kaydın
   * 104'ünde NULL. Doğrulanmamış bir sınıflandırmayı yazmak, öğrenciye
   * geri ödemesiz sandığı bir krediyi önermek olabilirdi.
   */
  const firsatListesi = (kategori, tur = null, bolge = null) => {
    const hepsi = firsatlar
      /*
        BÖLGE SÜZGECİ /yurtdisi-firsatlari İÇİN

        Ölçüt arayüzle AYNI fonksiyondan (`yurtDisiFirsatMi`): ülke
        alanında Türkiye dışı bir ülke var mı. "Ülke alanı boş =
        Türkiye" bir varsayım olurdu; boş alanlı kayıt yurt dışı
        tarafına KOYULMUYOR, hakkında bir iddia da taşınmıyor.
      */
      .filter((f) => (bolge === 'yurtdisi' ? yurtDisiFirsatMi(f) : true))
      .filter((f) => (kategori ? firsatKategorisi(f.opportunity_type) === kategori : true))
      /*
        TÜR SÜZGECİ /kyk İÇİN: o sayfa "burslar" kategorisinin içinde
        yalnız KYK kaynağını gösteriyor ve arayüz de aynı şeyi yapıyor
        (`burslar.filter((item) => item.opportunityType === 'kyk')`).
        Aynı kural, iki yerde ayrı yazılmasın diye burada da tür
        karşılaştırması.
      */
      .filter((f) => (tur ? f.opportunity_type === tur : true))
      .filter((f) => (f.short_description || '').trim())
      .sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'tr'));
    /*
      KAPI LİSTELERİ AÇIK KAYITLARI TAŞIYOR

      Süresi geçmiş kaydın sayfası DURUYOR (aşağıdaki detay döngüsü onu
      da yazıyor), ama kategori kapısının ana listesi "şu an
      başvurabileceğin fırsatlar" vaadi taşıyor. Kapanmış kaydı o
      listeye koymak, okuyucuyu kapanmış bir başvuruya yönlendirmek
      olurdu. Süzgeç arayüzle aynı fonksiyondan.

      KAPANMIŞ AMA AYRINTISI DERLENMİŞ KAYITLAR AYRI BÖLÜMDE (31 Ekim 2026)

      Yapılı açıklaması olan (lib/firsat-aciklama) kapanmış kayıt
      koşulları, belgeleri ve takvimi anlatan bir sayfa; öğrenci onu
      bir sonraki dönem için arıyor. Ona hiçbir sayfadan bağlantı
      verilmiyordu (ölçüldü: dist'te sıfır iç bağlantı). Ana listeye
      karışmıyor; "Başvuru dönemi kapandı" diye etiketlenmiş ayrı bir
      bölümde duruyor — arayüzün "Süresi dolanlar" arşiviyle aynı ayrım.
    */
    const kayitlar = hepsi.filter((f) => !firsatSuresiGectiMi(f));
    const kapananlar = hepsi.filter((f) => firsatSuresiGectiMi(f) && aciklamaYapili(f.description));
    if (!kayitlar.length && !kapananlar.length) return '';

    const satir = (f, kapandi) => {
        const notlar = [];
        if (f.organization_name) notlar.push(kacir(f.organization_name));
        if (kapandi) notlar.push('Başvuru dönemi kapandı');
        /*
          BOŞ TARİH, "KURUM AÇIKLAMADI" DEMEK DEĞİL

          Önce boş `application_deadline` için "Takvim açıklanmadı"
          yazıyordu. O bir ÇIKARIM: alan boşsa kurumun takvimi
          açıklamadığı sonucu çıkmaz — kayıt henüz derlenmemiş,
          kaynak okunamamış ya da tarih başka bir alanda olabilir.
          Doğrulanmamış bir olumsuzlamayı kuruma atfetmek, öğrenciye
          "beklemeye gerek yok" demek olurdu.

          Tarih doluysa tarih yazılıyor; boşsa okuyucu resmî kaynağa
          gönderiliyor. Bu ikinci cümle bir iddia değil, bir yönlendirme.
        */
        /*
          TARİH HAM DİZEDEN OKUNUYOR, Date ARİTMETİĞİNDEN DEĞİL

          `application_deadline` saatsiz gelebiliyor ("2026-09-14") ve
          `new Date()` onu UTC gece yarısı sayıyor. Derleme UTC'nin
          BATISINDA koşsaydı `toLocaleDateString` bir gün ERKEN tarih
          yazardı — öğrenciye son günü yanlış söylemek. Aynı tuzak bu
          depoda daha önce ölçülmüş ve `firsat-kategori.mjs` içinde
          `calendarDay` ile çözülmüş.

          Ölçüldü (bu derleme): 27 tarihin 27'si ham değerle birebir
          aynı. Yine de biçimlendirme artık yıl-ay-gün parçalarından
          yapılıyor; ortam değişse de kaymıyor.
        */
        const AYLAR = [
          'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
          'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
        ];
        const gunAyYil = String(f.application_deadline || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
        notlar.push(
          gunAyYil
            ? `Son başvuru: ${Number(gunAyYil[3])} ${AYLAR[Number(gunAyYil[2]) - 1]} ${gunAyYil[1]}`
            : 'Başvuru takvimi için resmî kaynağı kontrol edin'
        );
        if (f.amount_status === 'kesin' && (f.amount_text || '').trim()) {
          notlar.push(kacir(f.amount_text.trim()));
        }
        return (
          `<li><a href="/firsatlar/${kacir(f.slug)}">${kacir(f.title)}</a>` +
          ` — ${notlar.join(' · ')}<p>${kacir(ozetle(f.short_description, 160))}</p></li>`
        );
      };

    return (
      (kayitlar.length
        ? `<section><h2>${kayitlar.length} kayıt</h2><ul>${kayitlar.map((f) => satir(f, false)).join('')}</ul></section>`
        : '') +
      (kapananlar.length
        ? '<section><h2>Başvurusu kapanan, ayrıntısı derlenmiş kayıtlar</h2>' +
          '<p>Bu dönemin başvuruları kapandı. Koşullar, belgeler ve takvim bir sonraki döneme hazırlanmak için duruyor.</p>' +
          `<ul>${kapananlar.map((f) => satir(f, true)).join('')}</ul></section>`
        : '')
    );
  };

  const { STAJ_TAKVIMI } = await icerikDerle(
    path.join(kok, 'src', 'data', 'basvuruTakvimi.ts'),
    'basvuru-takvimi'
  );
  const STAJ_BELGELERI = JSON.parse(fs.readFileSync(path.join(kok, 'src', 'data', 'staj-belgeleri.json'), 'utf8')).belgeler;
  /* Üniversite staj rehberleri (27 Aralık 2026): veri data/universite-stajlari.json, metin lib/universite-staj.mjs. */
  const UNIVERSITE_STAJLARI = JSON.parse(
    fs.readFileSync(path.join(kok, 'src', 'data', 'universite-stajlari.json'), 'utf8')
  ).universiteler;
  const { KARIYER_MERKEZLERI } = await icerikDerle(path.join(kok, 'src', 'data', 'kariyerMerkezleri.ts'), 'kariyer-merkezleri-veri');
  const { SEZON_2027 } = await icerikDerle(
    path.join(kok, 'src', 'data', 'stajSezonu2027.ts'),
    'staj-sezonu-2027'
  );
  const sabitler = [
    ['/rehber', 'Öğrenci rehberi | StajımVar', "Stajdan bursa, KYK'dan yurda; öğrencilikte ihtiyaç duyacağın bilgiler resmî kaynağıyla, adım adım.", 'Öğrenci rehberleri, tek listede.'],
    ['/bolumler', BOLUM_LISTESI_BASLIGI, `${bolumler.length} bölüm için: staj nerede yapılır, stajyer ne iş yapar, ne öğrenmeli.`, 'Bölüme göre staj'],
    /*
      BAŞLIK STAJ ARAÇLARINI ÖNE ALIYOR

      Eski açıklama "Net hesaplama, YKS sıralama tahmini" ile başlıyordu:
      staj sitesinin araç sayfasını sınav sorgularına eşliyordu. Sıra
      düzeltildi; sınav araçları hâlâ sayfada ve açıklamada, ama sonda.
    */
    ['/araclar', 'Staj hesaplama araçları | StajımVar', 'Staj ücreti ve staj günü hesaplama; ayrıca net hesaplama ve YKS sıralama tahmini.', 'Staj hesaplama araçları'],
    ['/araclar/net-hesaplama', 'Net hesaplama (TYT, AYT, KPSS) | StajımVar', 'Doğru ve yanlış sayını gir, netini gör. TYT, AYT ve KPSS için.', 'Net hesaplama'],
    /* Yıl başlıkta (30 Kasım 2026): tablo 2025 ÖSYM dağılımı (src/data/yks2025.ts). */
    ['/araclar/siralama-tahmini', 'YKS sıralama tahmini (2025 dağılımı) | StajımVar', 'Bu hesap 2025 ÖSYM dağılımıdır: YKS puanın 2025 tablosunda kaçıncı sıraya denk geliyor?', 'Sıralama tahmini: 2025 ÖSYM dağılımı'],
    ['/araclar/staj-ucreti-hesaplama', 'Staj ücreti hesaplama | StajımVar', '3308 sayılı kanuna göre stajyere en az ne kadar ödenmesi gerektiğini hesapla.', 'Staj ücreti hesaplama'],
    ['/araclar/staj-gunu-hesaplama', 'Staj günü hesaplama | StajımVar', '20 veya 30 iş günü staj hangi tarihte biter? Resmî tatiller düşülerek.', 'Staj günü hesaplama'],
    ['/isveren', 'Stajyer İlanı Ver | Ücretsiz Şirket Hesabı | StajımVar', 'Staj ilanınızı ücretsiz yayınlayın. Başvurular şirket panelinize düşer; adayın özgeçmişini görür, görüşmeye davet eder ve teklif gönderirsiniz.', 'Doğru stajyeri daha kolay bulun.'],
    /* Rehber kendi adresine taşındı; /isveren artık ürünün kapısı. */
    ['/stajyer-nasil-alinir', 'Stajyer nasıl alınır? İşveren rehberi | StajımVar', 'Sigorta kimde, ücret zorunlu mu, okulla hangi evrak imzalanır — sırayla.', 'İlk stajyeriniz için yol haritası'],
    /* 2027 başvuru takvimi (26 Aralık 2026): veri data/basvuruTakvimi.ts, metin lib/basvuru-takvimi.mjs. */
    ['/staj-takvimi', 'Staj takvimi 2027: yaz stajı başvuru tarihleri | StajımVar', takvimOzeti(STAJ_TAKVIMI), 'Staj takvimi 2027'],
    /* 2027 staj sezonu raporu (26 Aralık 2026): dondurulmuş veri data/stajSezonu2027.ts, metin lib/staj-sezonu.mjs. */
    [RAPOR_YOLU, RAPOR_BASLIGI, raporOzetCumlesi(SEZON_2027), RAPOR_H1],
    /* Staj belgeleri şablonları (27 Aralık 2026): veri data/staj-belgeleri.json, metin lib/staj-belgeleri.mjs. */
    [BELGELER_YOLU, BELGELER_BASLIGI, BELGELER_OZETI, BELGELER_H1],
    /* Kampüs elçileri (28 Aralık 2026): metin lib/kampus-elcisi.mjs. */
    [ELCI_YOLU, ELCI_BASLIGI, ELCI_OZETI, ELCI_H1],
    [UNIVERSITE_STAJ_YOLU, UNIVERSITE_LISTE_BASLIGI, UNIVERSITE_LISTE_OZETI, UNIVERSITE_LISTE_H1],
    ['/staj-programlari', 'Büyük işverenlerde staj başvurusu | StajımVar', 'Aselsan, TUSAŞ, Turkcell, Tüpraş ve diğerleri stajı kendi kariyer sayfasından alıyor. Doğrulanmış başvuru adresleri.', 'Büyük işverenlerde staj'],
    ['/isveren/ilan-ver', 'Stajyer ilanı ver | StajımVar', 'Staj ilanı yayınlamak ücretsiz. Şirket sayfanızı sahiplenin, ilanlarınızı kendiniz girin.', 'Stajyer ilanı ver'],
    ['/universite-kariyer-merkezleri', 'Üniversite kariyer merkezleri | StajımVar', 'Staj formu, sigorta yazısı ve onay imzası kendi okulundan çıkıyor. Kariyer merkezlerinin doğrulanmış adresleri.', 'Üniversite kariyer merkezleri'],
    ['/firsatlar', 'Fırsatlar | StajımVar', 'Bursları, öğrenci programlarını, yarışmaları ve kariyer etkinliklerini keşfet.', 'Fırsatlar'],
    /* /kesfet KALDIRILDI (11 Eylül 2026): bölüm kapandı, adres _redirects ile /firsatlar'a 301 alıyor. Statik sayfa yazılsaydı yönlendirmeyi gölgeleyebilirdi. */
    ['/burslar', 'Burs Fırsatları | StajımVar', 'Resmî kaynağı doğrulanmış burs fırsatlarını takip et.', 'Burs Fırsatları'],
    ['/kyk', 'KYK Duyuruları | StajımVar', 'KYK burs, kredi ve resmî duyurularını takip et.', 'KYK Duyuruları'],
    ['/yurtdisi-firsatlari', 'Yurtdışı Fırsatları | StajımVar', 'Yurtdışı eğitim, değişim ve hareketlilik fırsatlarını takip et.', 'Yurtdışı Fırsatları'],
    ['/yarismalar', 'Yarışmalar ve Hackathonlar | StajımVar', 'Resmî kaynaklı öğrenci yarışmalarını ve hackathonları takip et.', 'Yarışmalar ve Hackathonlar'],
    ['/firsat-takvimi', 'Fırsat Takvimi | StajımVar', 'Yaklaşan fırsat son başvuru tarihlerini takip et.', 'Fırsat Takvimi'],
  ];
  /*
    /rehber ve /bolumler'e listeleri de basılıyor: bu iki sayfa tarayıcının
    tek tek içerik sayfalarına geçtiği kapı. Listesiz hâlleri yalnızca
    başlık ve tek cümleden ibaretti ve hiçbir bağlantı taşımıyorlardı.
  */
  /*
    /isveren'in SSS'i hem GÖRÜNÜR metin hem FAQPage yapısal verisi olarak
    basılıyor. Kaynak tek: src/data/isveren-sss.ts. İkisini ayrı yazmak,
    arama motoruna sayfada olmayan bir cevap göstermek olurdu.
  */
  const { ISVEREN_SSS } = await icerikDerle(
    path.join(kok, 'src', 'data', 'isveren-sss.ts'),
    'isveren-sss'
  );
  const isverenSssHtml =
    '<section><h2>Sıkça sorulanlar</h2>' +
    ISVEREN_SSS.map(
      (m) => `<h3>${kacir(m.soru)}</h3><p>${kacir(m.cevap)}</p>`
    ).join('') +
    '</section>';
  const isverenSssJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: ISVEREN_SSS.map((m) => ({
      '@type': 'Question',
      name: m.soru,
      acceptedAnswer: { '@type': 'Answer', text: m.cevap },
    })),
  };

  const EK_LISTE = {
    /*
      FIRSAT KAPILARI ARTIK LİSTE TAŞIYOR

      Bu beş sayfa tarayıcının tek tek fırsat sayfalarına geçtiği kapı.
      Listesiz hâllerinde yalnız başlık ve tek cümleden ibaretlerdi ve
      hiçbir bağlantı taşımıyorlardı (ölçüldü: 69 ve 88 karakter, sıfır
      bağlantı). Aynı kalıp /rehber ve /bolumler için de uygulanmıştı.

      Kategori kuralı PAYLAŞILAN modülden (`firsatKategorisi`): arayüzün
      süzgeci de aynı tablodan besleniyor, yani ön render ile ekranda
      görünen liste aynı mantığı kullanıyor. İkinci bir tablo tutmak,
      arama motoruna sayfada olmayan bir kayıt göstermek olurdu.
    */
    '/firsatlar': firsatListesi(null),
    '/burslar': firsatListesi('burslar'),
    '/yarismalar': firsatListesi('yarismalar'),
    '/kyk': firsatListesi('burslar', 'kyk'),
    '/yurtdisi-firsatlari': firsatListesi('programlar', null, 'yurtdisi'),
    '/isveren': isverenSssHtml,
    '/rehber': merkezListeleri.rehberler,
    '/bolumler': merkezListeleri.bolumler,
    '/staj-programlari': merkezListeleri.programlar,
    '/staj-takvimi': takvimHtml(STAJ_TAKVIMI),
    [RAPOR_YOLU]: raporHtml(SEZON_2027),
    [BELGELER_YOLU]: belgelerHtml(STAJ_BELGELERI),
    [ELCI_YOLU]: elciHtml(),
    [UNIVERSITE_STAJ_YOLU]: universiteListesiHtml(UNIVERSITE_STAJLARI),
    '/isveren/ilan-ver': merkezListeleri.isverenGirisi,
    '/universite-kariyer-merkezleri': merkezListeleri.kariyerMerkezleri,
  };

  const EK_JSONLD = { '/isveren': isverenSssJsonLd };

  for (const [yol, baslik, aciklama, h1] of sabitler) {
    /* Araç sayfaları: hesaplayıcı yalnız tarayıcıda çiziliyor; ilk HTML'e ne yaptığı ve örneği (lib/seo/arac-metinleri). */
    const ek = (EK_LISTE[yol] || '') + aracMetni(yol);
    sayfaYaz(yol, {
      baslik,
      aciklama,
      govde: `<main><h1>${kacir(h1)}</h1><p>${kacir(aciklama)}</p>${ek}</main>`,
      ...(EK_JSONLD[yol] ? { jsonLd: EK_JSONLD[yol] } : {}),
    });
    sayac++;
  }

  /*
    ÜNİVERSİTE STAJ REHBERLERİ (27 Aralık 2026): her okul için bir sayfa.
    Metin bileşenle (UniversiteStaj.tsx) aynı işlevden; `lastmod` verinin
    kontrol günü, derleme günü değil.
  */
  for (const u of UNIVERSITE_STAJLARI) {
    const kariyerMerkezi = KARIYER_MERKEZLERI.find((m) => m.universite === u.universite)?.url ?? null;
    sayfaYaz(universiteStajYolu(u.slug), {
      baslik: universiteBasligi(u),
      aciklama: universiteOzeti(u),
      lastmod: u.kontrol,
      govde:
        `<main><h1>${kacir(universiteH1(u))}</h1><p>${kacir(universiteOzeti(u))}</p>` +
        universiteHtml(u, { ayniSehir: ayniSehirdekiler(u, UNIVERSITE_STAJLARI), kariyerMerkezi }) +
        '</main>',
    });
    sayac++;
  }

  /* ---- ilanlar: JobPosting ---- */
  const ilanlar = await ilanlariGetir();
  ozetleriBagla(ilanlar, await ozetleriGetir());
  /* `firsatlar` yukarıda, sabitlerden önce çekildi: kategori kapıları onu kullanıyor. */
  /*
    Şehir adı arayüzde konumEtiketi ile düzeltiliyor ("Turkey - Istanbul" →
    "İstanbul", "Zincirlikuyu, Istanbul" → "Zincirlikuyu, İstanbul") ama ön
    render edilen HTML ham hâlde kalıyordu — yani arama motorunun okuduğu
    metin yanlış yazımdaydı. Aynı modül burada da derlenip kullanılıyor;
    ikinci bir şehir sözlüğü tutmak ikisinin ayrışmasına davetiye olurdu.
  */
  const { konumEtiketi, calismaEtiketi, ilanKonumEtiketi } = await icerikDerle(path.join(kok, 'src', 'lib', 'sehir.ts'), 'sehir');

  /*
    GÖRÜNÜR İLAN KARTLARI — `/` VE `/staj-ilanlari` ORTAK (14 Ekim 2026)

    İki adres artık aynı listeyi çiziyor (App → MatchedInternshipsView);
    JavaScript inmeden görünen kartlar da aynı işaretleme olmalı. Kartlar
    istemcinin ilk çizimde kullandığı katalog TOHUMUNDAN geliyor: başka bir
    listeden yazılsaydı React devreye girdiğinde ilanlar değişirdi.
    Şehir adı ham geliyor ("Istanbul"); arayüzle aynı sözlükten geçiyor.
  */
  /*
    KART TASARIMI REACT KARTINA YAKIN (14 Ekim 2026)

    JavaScript'siz ilk HTML'in kartları yalnız metindi (başlık, şirket ·
    şehir, özet): bağımsız bir okuyucu ve arama motorunun ilk okuması
    görselsiz bir liste görüyordu. Artık InternshipCard'ın iskeleti:
    80×80 şirket logosu, başlık, şirket, şehir · çalışma şekli ve
    "İlanı incele". Ölçüler canlı React kartından alındı (index.html'deki
    `.sv-kart*` stilleri). Kaydet düğmesi yok: oturum ve etkileşim istiyor,
    çalışmayan bir düğme çizilmiyor.

    LOGO KAYNAĞI: katalog tohumundaki `companies.logo_url` — React kartının
    okuduğu alanın aynısı (mappers → companyLogo). Yalnız HTTPS ya da
    kökten göreli adres (guvenliLogoAdresi). Logo yoksa uydurma görsel
    YOK: CompanyLogo'nun yedeği, şirket adının baş harfleri, aynı renk
    sırasıyla (lib/logo-yedegi.mjs).

    YÜKLEME: sabit 80×80 (width/height + aspect-ratio) — görsel inince satır
    oynamıyor. İlk ekranda kalan ilk 3 logo hemen, kalanı loading="lazy".
  */
  /*
    Kart işaretlemesi src/lib/seo/ilan-karti-html.mjs'te (14 Ekim 2026):
    şehir sayfası kenarda da çiziliyor, iki yer tek kaynaktan. Konum ve
    çalışma etiketi burada derlenen lib/sehir'den veriliyor.
  */
  const kartEtiketleri = {
    konum: (i) => (i.il || i.city ? ilanKonumEtiketi(i) : ''),
    calisma: calismaEtiketi,
  };
  const gorunurIlanKartlari = (liste) => ilanKartlariHtml(liste, kartEtiketleri);

  /* ------------------------------------- bölüm sayfaları: açık ilanlar ---- */
  /*
    BÖLÜM SAYFASINDA GÜNCEL STAJ İLANLARI (14 Ekim 2026)

    Bölüm sayfası bölümü anlatıyordu ama ilk HTML'de tek bir ilana
    bağlanmıyordu (42 sayfanın 42'sinde 0 ilan bağlantısı; uygulamadaki
    blok yalnız JavaScript ile ve başlık tahminiyle geliyordu). Seçim
    kuralı src/lib/bolum-ilanlari.mjs: uygulama da aynısını çağırıyor.
    Kartlar /staj-ilanlari ve ana sayfadaki kartların aynısı. Yapısal
    veri EKLENMİYOR: liste bir JobPosting değil, ilanların kendi
    sayfasında zaten var.

    Eşleşen ilan yoksa uydurma ya da dolgu ilan yok: tek cümle ve
    /staj-ilanlari bağlantısı. Haritada olmayan bölüme (sağlık) blok
    konmuyor.
  */
  const sektorler = await sektorleriGetir();

  /*
    STAJ İLANLARI RAPORU (28 Kasım 2026) — /staj-raporu

    Yayındaki ilanlardan hesaplanan istatistikler; tarayıcıdaki sayfa
    (StajRaporu.tsx) aynı işlevi çağırıyor (lib/staj-raporu). Her
    derlemede yeniden hesaplanıyor; tarih sayfada yazıyor.
  */
  const ilanSayaclari = await ilanSayaclariGetir();
  /* Yöntem cümleleri tek yerde: sayaçlı ve sayaçsız sayfa aynı yöntemi anlatıyor. */
  const RAPOR_YONTEMI = [
    'Sayım, raporun tarihinde StajımVar’da yayında olan staj ilanlarını kapsar; kapanan ilanlar ve son başvuru tarihi geçmiş ilanlar sayılmaz. İlan listesindeki sayılarla aynı sorgudan gelir.',
    'İl, ilanın konum metninden çıkarılır; ilçe bulunduğu ile sayılır. Konumu boş olan, birden fazla şehir yazan ya da okunamayan ilan il dağılımına girmez; bu yüzden illerin toplamı Türkiye sayısından az olabilir.',
    'Uzaktan ve hibrit yalnız ilanında açıkça belirtilenlerdir; yerinde sayısı bilinmeyenle karıştığı için ayrıca verilmez.',
    'Ücret oranı, ilanında ücretli olduğu belirtilenlerdir; ücret bilgisi olmayan ilan ücretsiz sayılmaz.',
    'Bu sayfadaki sayıları kaynak göstererek kullanabilirsiniz: “Kaynak: StajımVar staj ilanları raporu (stajimvar.com/staj-raporu)”.',
  ];
  if (ilanSayaclari) {
    const r = stajRaporu(ilanSayaclari);
    const tarih = istanbulBugun();
    const liste = (x) => x.map((k) => `${k.ad}: ${k.sayi} ilan`);
    sayfaYaz('/staj-raporu', {
      baslik: 'Staj ilanları raporu: şehir, ülke, ücret ve uzaktan | StajımVar',
      aciklama: ozetle(raporOzeti(r)),
      lastmod: tarih,
      govde: govde(
        'Staj ilanları raporu',
        `${raporOzeti(r)} Veriler ${tarih} itibarıyla StajımVar'da yayındaki ilanlardan hesaplandı.`,
        [
          `Yayındaki staj ilanı: ${r.toplam}`,
          `İlan veren şirket: ${r.sirketSayisi}`,
          `Son 30 günde eklenen ilan: ${r.son30Gun}`,
          `Türkiye: ${r.turkiye} ilan (${yuzde(r.turkiyeOrani)}) · yurt dışı: ${r.yurtdisi} ilan (${yuzde(r.yurtdisiOrani)})` +
            (r.ulkesiz ? ` · ülkesi belirtilmemiş: ${r.ulkesiz}` : ''),
          `Uzaktan: ${r.uzaktan} ilan (${yuzde(r.uzaktanOrani)}) · hibrit: ${r.hibrit} ilan (${yuzde(r.hibritOrani)})`,
          `Ücretli olduğunu belirten ilan: ${r.ucretliBelirten} (${yuzde(r.ucretliBelirtenOrani)})`,
        ],
        [
          { baslik: kesikBaslik("Türkiye'de en çok staj ilanı olan iller", r.enCokIl.length, r.ilToplami, 'il'), maddeler: liste(r.enCokIl) },
          { baslik: kesikBaslik('Yurt dışında en çok staj ilanı olan ülkeler', r.enCokUlke.length, r.ulkeToplami, 'ülke'), maddeler: liste(r.enCokUlke) },
          { baslik: 'En çok staj ilanı olan alanlar', maddeler: liste(r.enCokAlan) },
          { baslik: 'En çok staj ilanı veren şirketler', maddeler: liste(r.enCokSirket) },
          {
            baslik: 'Yöntem',
            maddeler: RAPOR_YONTEMI,
          },
        ]
      ),
    });
    console.log(`  Staj raporu: ${r.toplam} ilan, ${r.sirketSayisi} şirket`);
  } else {
    /* Sayaç yoksa sayfa sayısız yazılıyor; sayılar tarayıcıda yükleniyor. */
    sayfaYaz('/staj-raporu', {
      baslik: 'Staj ilanları raporu: şehir, ülke, ücret ve uzaktan | StajımVar',
      aciklama: 'StajımVar’da yayındaki staj ilanlarından hesaplanan güncel istatistikler.',
      lastmod: istanbulBugun(),
      govde: govde(
        'Staj ilanları raporu',
        'StajımVar’da yayındaki staj ilanlarından hesaplanan güncel istatistikler. Sayılar sayfa açıldığında yükleniyor.',
        [],
        [{ baslik: 'Yöntem', maddeler: RAPOR_YONTEMI }],
      ),
    });
  }
  const bolumIlanBlogu = (b) => {
    const sonuc = bolumIlanlari({ bolumSlug: b.slug, ilanlar, sektorler });
    if (!sonuc.uygun) return { html: '', adet: 0 };
    const baslik = sonuc.alan?.ad ? `${sonuc.alan.ad} alanında açık staj ilanları` : 'Açık staj ilanları';
    const icerik = sonuc.ilanlar.length
      ? gorunurIlanKartlari(sonuc.ilanlar) +
        '<p class="sv-tum-ilanlar"><a href="/staj-ilanlari">Tüm staj ilanları →</a></p>'
      : '<p class="sv-bolum-ilan-yok">Şu anda bu alanda açık staj ilanı yok. ' +
        '<a href="/staj-ilanlari">Tüm staj ilanlarına göz at →</a></p>';
    return {
      html: `<section class="sv-bolum-ilanlari" aria-labelledby="bolum-ilanlari-baslik"><h2 id="bolum-ilanlari-baslik">${kacir(baslik)}</h2>${icerik}</section>`,
      adet: sonuc.ilanlar.length,
    };
  };
  const bolumIlanOzeti = {};
  for (const { b, bolumGrafik } of bolumYazimlari) {
    const blok = bolumIlanBlogu(b);
    if (blok.html) bolumIlanOzeti[b.slug] = blok.adet;
    sayfaYaz(`/bolum/${b.slug}`, {
      /* Şablon tarihi de sayılıyor (lib/seo/sablon-tarihleri.mjs). */
      lastmod: enYeniTarih(b.guncelleme, SABLON_DEGISIKLIKLERI.bolum),
      baslik: b.seo.baslik,
      aciklama: ozetle(b.seo.aciklama),
      // Gövde = başlık + BolumIcerik'in çizilmiş hâli (kullanıcının gördüğünün aynısı) + açık ilanlar.
      govde: `<main><h1>${kacir(b.seo.h1)}</h1>${b.cizim}${blok.html}</main>`,
      jsonLd: { '@context': 'https://schema.org', '@graph': bolumGrafik },
    });
    sayac++;
  }
  {
    const degerler = Object.values(bolumIlanOzeti);
    console.log(
      `  bölüm ilanları: ${degerler.length} bölümde blok, ${degerler.filter((n) => n > 0).length} bölümde ilan, ` +
        `${degerler.reduce((a, n) => a + n, 0)} kart`,
    );
    fs.mkdirSync(path.join(dist, '_onrender'), { recursive: true });
    fs.writeFileSync(path.join(dist, '_onrender', 'bolum-ilanlari.json'), JSON.stringify(bolumIlanOzeti, null, 2));
  }

  /* ---------------------------------------------- /staj-ilanlari ---- */
  /*
    "STAJ İLANLARI" ARAMA NİYETİNİN BİRİNCİL SAYFASI

    Ana sayfa markayı ve ürünün tamamını anlatıyor; ölçüldü (Search
    Console): "staj" içeren sorgularda 137 gösterim, ana sayfadan tek
    tıklama yok ve tam "staj ilanları" sorgusunda ana sayfa hiç gösterim
    almıyor. Bu sayfanın tek konusu ilan aramak.

    SABİTLER LİSTESİNDE DEĞİL, BURADA: gövdesi gerçek ilan verisi
    istiyor ve o veri (`ilanlar`) ancak bu satırdan sonra elde. Sayılar
    hesaplanmıyor, SAYILIYOR — uydurulan tek bir rakam yok.
  */
  /*
    /staj-ilanlari TÜRKİYE KAPISI (17 Eylül 2026)

    Ön render'daki sayfa Türkiye görünümünün metnini taşıyor ("Türkiye
    genelindeki..."). Sayılar, şehir dökümü ve son ilanlar da yalnız Türkiye
    sınıfındaki ilanlardan (lib/ilan-cografyasi.mjs): Paris/Berlin Türkiye
    şehri gibi sunulmuyor. İlan sayfaları ve site haritası bundan
    etkilenmiyor — her yayındaki ilan kendi sayfasında kalıyor.
  */
  const { ilanCografyasi: cografya } = await import('../src/lib/ilan-cografyasi.mjs');
  const turkiyeIlanlari = ilanlar.filter((i) => cografya({ countryCode: i.country_code ?? null, city: i.city ?? null }) === 'turkiye');
  /*
    Ön render sayaçları canlı katalogla AYNI kaynaktan gelsin diye
    TR katalogu burada bir kez çağrılıyor. Anonim anahtarla: gömülen
    sayı, siteye giren herkesin zaten göreceği sayı.
  */
  const katalogSayaclari = await katalogTohumuGetir('TR');
  if (!katalogSayaclari) {
    console.log('  UYARI: katalog sayaçları alınamadı, yerel sayım kullanılıyor (ayrışabilir)');
  }
  /* İlk ekranın kartları: ana sayfayla aynı tohum, aynı sıra (aşağıda). */
  let stajIlanlariKartlari = [];
  const stajIlanlariVerisi = (() => {
    const sehirSayaci = new Map();
    const sirketler = new Set();
    for (const ilan of turkiyeIlanlari) {
      const sirket = ilan.companies?.name;
      if (sirket) sirketler.add(sirket);
      /*
        ŞEHİR DÖKÜMÜ HAM METİNDEN DEĞİL (30 Kasım 2026): "Besiktas",
        "FABRIKA, İstanbul", "İstanbul, İzmir, Bursa, Ankara" burada ayrı
        şehir oluyordu. Yedek sayım da artık il kuralıyla (lib/konum-coz,
        veritabanıyla aynı); asıl döküm aşağıda tek sayaçtan.
      */
      const { il } = konumCoz({ city: ilan.city, country_code: ilan.country_code });
      if (il) sehirSayaci.set(il, (sehirSayaci.get(il) || 0) + 1);
    }

    /* En yeni ilanlar: `posted_at` yoksa `created_at`. İkisi de yoksa sona. */
    const zaman = (i) => new Date(i.posted_at || i.created_at || 0).getTime() || 0;
    /*
      LİSTE KATALOG TOHUMUNDAN (12 Ekim 2026): istemci ilk çizimde aynı
      tohumu kullanıyor (aşağıda `tohum`), yani ön render ile React'in ilk
      listesi aynı sırada. Tohum alınamadıysa yerel sıralama yedek.
    */
    const kaynakListe = Array.isArray(katalogSayaclari?.listings) && katalogSayaclari.listings.length
      ? katalogSayaclari.listings
      : turkiyeIlanlari.slice().sort((a, b) => zaman(b) - zaman(a));
    stajIlanlariKartlari = kaynakListe.slice(0, 12);

    return {
      gorunum: 'turkiye',
      /*
        SAYAÇLAR KATALOG SÖZLEŞMESİNDEN, BURADAN DEĞİL.

        Bu blok sayıları kendi eliyle hesaplıyordu ve katalogun
        DÖRDÜNCÜ uygulaması oluyordu. Ölçüldü (22 Eylül 2026): ön
        render "105 ilan, 76 şirket, 8 şehir" yazıyordu, canlı katalog
        ise 104 / 7 diyordu. İki fark:

          · son başvurusu geçmiş ilan burada eleniyordu (105 vs 104)
          · şehir, HAM `city` metninden türetilen etiketle sayılıyordu;
            "İstanbul" ile "Istanbul" ayrı sayılıyordu (8 vs 7)

        Artık `katalogSayaclari` v3 RPC'sinden geliyor — ekranın
        saniyeler sonra göstereceği sayının aynısı. Çağrı başarısız
        olursa buradaki yerel sayım yedek kalıyor: sayfa sayısız
        kalmaktansa yaklaşık bir sayı göstersin, ama bu durumda
        ayrışma yeniden mümkün olduğu için konsola yazılıyor.
      */
      toplam: katalogSayaclari?.total ?? turkiyeIlanlari.length,
      sirketToplam: katalogSayaclari?.companyTotal ?? sirketler.size,
      sehirToplam: katalogSayaclari?.cityTotal ?? sehirSayaci.size,
      dogrulananToplam: katalogSayaclari?.verifiedTotal,
      sonKontrol: katalogSayaclari?.lastVerifiedAt ?? null,
      sehirler: ilanSayaclari
        ? ilanSayaclari.iller.slice(0, 12).map((x) => ({ ad: x.il, adet: x.adet }))
        : [...sehirSayaci.entries()]
            .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'))
            .slice(0, 12)
            .map(([ad, adet]) => ({ ad, adet })),
    };
  })();

  sayfaYaz('/staj-ilanlari', {
    baslik: stajIlanlariBasligi(),
    aciklama:
      "Şirketlerin resmî kariyer sayfalarından derlenen güncel staj ilanları: Türkiye'den ve yurt dışından, şehre, bölüme ve staj türüne göre filtrele, başvuru sayfasına doğrudan ulaş.",
    /*
      GÖRÜNÜR GÖVDE ANA SAYFANIN DÜZENİNDE (14 Ekim 2026)

      Bu adres bir okuma sayfasıydı (`govde`, sade `.sv-metin` düzeni) ve
      React de aynı metni çiziyordu. Artık canlı sayfa ana sayfadaki
      gerçek listeyi çiziyor; ön render da aynı iskeleti yazıyor — üst
      çubuk, yan sütun yer tutucuları, h1, ilk ilan kartları — ve SEO
      bilgi bölümü listenin ALTINDA, canlıdakiyle aynı bileşenden. Metin,
      bağlantılar ve h1 ilk HTML'de kalıyor; JavaScript açılınca ekran
      sıçramıyor.
    */
    gorunurGovde:
      '<div class="sv-cubuk"></div>' +
      '<div class="sv-govde">' +
      '<div class="sv-kutu sv-yan"></div>' +
      '<main class="sv-liste">' +
      `<h1>${kacir(STAJ_ILANLARI_METNI.turkiye.h1)}</h1>` +
      `<p class="sv-giris">${kacir(STAJ_ILANLARI_METNI.turkiye.aciklama)}</p>` +
      gorunurIlanKartlari(stajIlanlariKartlari) +
      merkezListeleri.stajIlanlari(stajIlanlariVerisi) +
      '</main>' +
      '<div class="sv-kutu sv-yan"></div>' +
      '</div>',
    govde: '',
    /*
      KATALOG TOHUMU BU SAYFADA DA (12 Ekim 2026)

      React bu sayfayı ilk çizdiğinde katalog henüz gelmemişti: sayılar
      kutusu ve ilan listesi yoktu, veri gelince ekleniyor ve alttaki
      kutuları ~215 piksel itiyordu (ölçüldü: CLS 0,56 telefonda, 0,33
      masaüstünde — canlıda da aynı). Anasayfadaki tohumun aynısı burada da
      gömülüyor; kanca (useGlobalListingPreferences) onu ağ beklemeden
      kullanıyor.
    */
    tohum: katalogSayaclari ? { country: 'TR', page: katalogSayaclari } : null,
    lastmod: ilanlar.map((i) => String(i.updated_at || '').slice(0, 10)).filter(Boolean).sort().pop() || null,
  });
  sayac++;

  /*
    TÜM AÇIK İLANLAR — /staj-ilanlari/sayfa/<n> (12 Ekim 2026)

    Sunucudan gelen HTML'de yalnız en yeni 12 ilan bağlıydı; geri kalanına
    giden yol JavaScript'li liste ya da site haritasıydı. Sayfalı tam liste
    her ilana gerçek bir <a href> veriyor. Sıra ve süzgeç istemciyle ortak
    (src/lib/seo/ilan-arsivi.mjs). Her sayfa kendine canonical; şehir ya da
    bölüm için ayrı (birbirinin kopyası) sayfa üretilmiyor.
  */
  {
    const aciklar = ilanlar.filter((i) => acikIlanMi(i)).sort(arsivSirasi);
    const toplamSayfa = Math.max(1, Math.ceil(aciklar.length / ARSIV_SAYFA_BOYU));
    for (let n = 1; n <= toplamSayfa; n++) {
      const dilim = aciklar.slice((n - 1) * ARSIV_SAYFA_BOYU, n * ARSIV_SAYFA_BOYU);
      const satirlar = dilim
        .map((i) => {
          const alt = [i.companies?.name, i.city ? konumEtiketi(i.city) : '', i.work_type ? calismaEtiketi(i.work_type) : '']
            .filter(Boolean)
            .join(' · ');
          return `<li><a href="${ortakIlanYolu(i)}">${kacir(i.title)}</a>${alt ? ` — ${kacir(alt)}` : ''}</li>`;
        })
        .join('');
      /*
        Numaralı sayfa bağlantıları (13 Ekim 2026): yalnız önceki/sonraki
        varken son sayfa 7 tık derindeydi. Liste React ile ortak
        (arsivSayfaNumaralari).
      */
      const numaralar =
        toplamSayfa > 1
          ? arsivSayfaNumaralari(n, toplamSayfa)
              .map((k) =>
                k === null
                  ? '<span aria-hidden="true">…</span>'
                  : k === n
                    ? `<span aria-current="page">${k}</span>`
                    : `<a href="${arsivYolu(k)}">${k}</a>`
              )
              .join(' ')
          : '';
      const gezinme = [
        n > 1 ? `<a href="${arsivYolu(n - 1)}">← Önceki sayfa</a>` : '',
        numaralar,
        n < toplamSayfa ? `<a href="${arsivYolu(n + 1)}">Sonraki sayfa →</a>` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      sayfaYaz(arsivYolu(n), {
        baslik: arsivSayfaBasligi(n, toplamSayfa),
        aciklama: `Açık staj ilanlarının tamamı, en yeniden eskiye: sayfa ${n}/${toplamSayfa}.`,
        lastmod: dilim.map((i) => String(i.updated_at || '').slice(0, 10)).filter(Boolean).sort().pop() || null,
        govde:
          '<main><nav aria-label="Sayfa yolu"><a href="/staj-ilanlari">Staj ilanları</a> › Tüm açık ilanlar</nav>' +
          '<h1>Tüm staj ilanları</h1>' +
          /* Kapsam yazılı: Türkiye kapısındaki sayıyla karışmasın (14 Ekim 2026). */
          `<p>Tüm ülkelerden ${aciklar.length} açık ilan, en yeniden eskiye · sayfa ${n}/${toplamSayfa}</p>` +
          `<ul>${satirlar}</ul>` +
          (gezinme ? `<nav aria-label="Sayfalar"><p>${gezinme}</p></nav>` : '') +
          '</main>',
      });
      sayac++;
    }
    console.log(`  tüm açık ilanlar: ${aciklar.length} ilan, ${toplamSayfa} sayfa`);
  }

  /*
    ŞEHİR SAYFALARI — /staj-ilanlari/istanbul (14 Ekim 2026)

    Kural, sayfalama ve işaretleme src/lib/seo/sehir-ilanlari.mjs'te; ara
    katman aynı sayfayı her istekte canlı veriden çiziyor (kapanan ilan
    listeden çıkıyor). Buradaki dosyalar kenarın yedeği ve site
    haritasının kaynağı. Eşiğin altında kalırsa sayfa noindex alıyor ve
    haritaya girmiyor. Konu sayfaları (yaz stajı, 12 Aralık 2026) aynı döngüde.
  */
  for (const slug of LISTE_SAYFASI_SLUGLARI) {
    const ilk = sehirSayfasi({ slug, sayfa: 1, ilanlar, etiketler: kartEtiketleri });
    for (let n = 1; n <= ilk.toplamSayfa; n++) {
      const bu = n === 1 ? ilk : sehirSayfasi({ slug, sayfa: n, ilanlar, etiketler: kartEtiketleri });
      sayfaYaz(sehirYolu(slug, n), bu.s);
      sayac++;
    }
    console.log(`  şehir sayfası ${slug}: ${ilk.adet} ilan, ${ilk.toplamSayfa} sayfa${ilk.s.dizinDisi ? ' (eşik altı: noindex)' : ''}`);
  }
  /*
    Derleme damgası: kenar, veri okunamadığında bu dosyaları yedek olarak
    sunuyor; damga ondan eskiyse yedek yerine 503 veriyor (bayat liste
    kapanmış ilanları sınırsız süre göstermesin). Bkz. kenar-sehir.mjs.
  */
  fs.writeFileSync(path.join(dist, '_onrender', 'sehir-derleme.json'), JSON.stringify({ zaman: new Date().toISOString() }));

  /*
    ESKİ ADRESLER İÇİN KALICI YÖNLENDİRME

    İlan adresleri bir zamanlar ham kimlikti (/ilan/<uuid>) ve o adresler
    hâlâ arama sonuçlarında duruyor. SPA yedeği yüzünden 200 dönüyorlardı:
    ziyaretçi doğru ilanı görmüyordu ve arama motoru aynı içeriği iki
    adreste indeksliyordu.

    Yönlendirme haritası burada üretiliyor çünkü doğru hedefi ancak burada
    biliyoruz: ilanın kimliği ile başlığından türeyen slug. Elle yazılan bir
    liste, başlık değiştiğinde sessizce yanlış hedefe giderdi.
  */
  const eskiAdresler = [];

  /*
    İLAN SAYFALARI — ORTAK MODÜLDEN (12 Ekim 2026)

    Başlık, meta açıklama, GÖRÜNÜR gövde, JobPosting ve kırıntı yolu
    `src/lib/seo/ilan-sayfasi.mjs` içinde; kenar çizimi (functions/
    _middleware.ts) aynı fonksiyonu çağırıyor. Bu dosyalar artık kenar
    çizimi düşerse kullanılan YEDEK: canlı istek yayındaki veriden
    çiziliyor, yani yeni ilan bir sonraki dağıtımı beklemiyor.

    Kurallar (ayrıntısı modülde):
      · açıklama, sorumluluklar ve nitelikler KESİLMEDEN, görünür metinde
        ve yapısal veride aynı
      · konum yalnız kaynaktaki şehir/ülkeden; ülke kodu yoksa JobPosting
        yazılmıyor (eksik alanla yazmak Search Console hatası)
      · süresi dolan ilanın sayfası kalıyor, kapandığı yazıyor, JobPosting
        kaldırılıyor ve site haritasına girmiyor
  */
  const ilanVeriEksikleri = [];
  const bugunTR = istanbulBugun();
  for (const i of ilanlar) {
    const onek = String(i.id).split('-')[0];
    /* Benzer ilanlar: kenar çizimiyle aynı seçim (benzerIlanlariSec). */
    const { yol, s, eksik, suresiGecti } = ilanSayfasi(i, konumEtiketi, Date.now(), {
      benzerler: benzerIlanlariSec(i, ilanlar),
    });
    /* Tam kimlik ve yalnızca önek: ikisi de kanonik adrese gidiyor (kenar düşerse). */
    eskiAdresler.push(`/ilan/${i.id}   ${yol}   301`);
    eskiAdresler.push(`/ilan/${onek}   ${yol}   301`);
    if (eksik.length && !suresiGecti) {
      ilanVeriEksikleri.push({ yol, sirket: i.companies?.name || null, eksik });
    }

    await kartYaz(`ilan-${onek}`, {
      tur: 'ilan',
      etiket: 'STAJ İLANI',
      baslik: i.title,
      altMetin: [i.companies?.name, i.city ? konumEtiketi(i.city) : ''].filter(Boolean).join(' · '),
    });

    if (suresiGecti || s.dizinDisi) HARITADAN_DISLANAN.add(yol);
    sayfaYaz(yol, { ...s, lastmod: String(i.content_updated_at || i.updated_at || i.posted_at || i.created_at || '').slice(0, 10) || null });
    sayac++;
  }
  /*
    KAYNAK VERİSİ EKSİK İLANLAR — RAPOR

    Uydurulmadan çözülemeyen alanlar (şehri ve ülke kodu olmayan iş yerinde
    ilan gibi) burada listeleniyor. Dosya `_onrender/` altında: noindex,
    yönetim incelemesi için. Veri düzeltmesi bu betiğin işi değil.
  */
  fs.writeFileSync(
    path.join(dist, '_onrender', 'ilan-veri-eksikleri.json'),
    JSON.stringify({ tarih: bugunTR, adet: ilanVeriEksikleri.length, ilanlar: ilanVeriEksikleri }, null, 2),
  );
  console.log(`  JobPosting yazılamayan açık ilan (kaynak verisi eksik): ${ilanVeriEksikleri.length}`);

  /*
    Yönlendirmeler `_redirects` dosyasının BAŞINA yazılıyor: dosyadaki
    son kural `/* -> /index.html 200` her şeyi yakalıyor ve Cloudflare
    Pages ilk eşleşen kuralı uyguluyor. Sonda kalan bir kural hiç
    çalışmazdı.
  */
  if (eskiAdresler.length) {
    const dosya = path.join(dist, '_redirects');
    const mevcut = fs.existsSync(dosya) ? fs.readFileSync(dosya, 'utf8') : '';
    const baslik = [
      '# ESKİ İLAN ADRESLERİ — ön render tarafından üretiliyor',
      '# scripts/onrender.mjs; elle düzenlenmez',
    ].join('\n');
    const govdeMetni = eskiAdresler.join('\n');
    fs.writeFileSync(dosya, baslik + '\n' + govdeMetni + '\n\n' + mevcut, 'utf8');
    console.log(`  ${eskiAdresler.length} eski ilan adresi 301'e bağlandı`);
  }

  for (const f of firsatlar) {
    /*
      SÜRESİ GEÇEN KAYDIN SAYFASI SİLİNMİYOR

      Eskiden `continue` ile atlanıyordu ve adres canlıda HTTP 404
      dönüyordu — arama sonuçlarında sıralanan bir sayfa bir günde yok
      oluyordu. Artık `/ilan/` ailesindeki kuralın aynısı geçerli:

        sayfa DURUYOR (200) · görünür metninde KAPANDIĞI yazıyor ·
        site haritasından DÜŞÜYOR

      Arayüz bu durumu zaten çiziyor (OpportunityDetailPage: başvuru
      düğmesi gizleniyor, "Bu fırsatın süresi doldu" uyarısı çıkıyor);
      statik HTML de aynı şeyi söylemek zorunda, yoksa ilk HTML ile
      hidrasyon sonrası ekran ayrışırdı.
    */
    const suresiGecti = firsatSuresiGectiMi(f);
    await kartYaz(`firsat-${f.slug}`, {
      tur: 'firsat',
      etiket: 'ÖĞRENCİ FIRSATI',
      baslik: f.title,
      altMetin: f.organization_name || '',
    });

    const firsatYolu = `/firsatlar/${f.slug}`;
    /*
      YAPILI AÇIKLAMA (31 Ekim 2026, lib/firsat-aciklama)

      Çok satırlı açıklama başlık, madde ve kaynak bağlantısıyla bölüm
      bölüm basılıyor; koşullar da onun içinde yazılı olduğu için ayrı
      "Kimler başvurabilir" bölümü tekrar edilmiyor. Detay sayfası aynı
      kuralı uyguluyor. Tek satırlık açıklama eski yoldan geçiyor.
    */
    const yapili = aciklamaYapili(f.description);

    /*
      Süresi geçmiş fırsat haritaya girmiyor; sayfası duruyor ve görünür
      metninde kapandığı yazıyor. `/ilan/` ailesinde uygulanan kuralın
      aynısı — iki aile ayrı davranırsa hangi adresin haritada olduğu
      tahmin edilemez hale gelirdi.

      İSTİSNA (31 Ekim 2026): yapılı açıklaması olan kayıt. Onun sayfası
      bir ilan değil, bursun koşullarını, belgelerini ve takvimini
      anlatan kalıcı bir sayfa; öğrenci onu başvuru dönemi dışında da
      arıyor ("BTSO burs başvurusu"). Kapı listelerinde de ayrı bölümde
      bağlanıyor (firsatListesi).
    */
    if (suresiGecti && !yapili) HARITADAN_DISLANAN.add(firsatYolu);

    /*
      İÇERİĞİ OLMAYAN FIRSAT HARİTAYA GİRMİYOR (19 Eylül 2026)

      Ölçüldü: 121 fırsat sayfasının görünür metni ortanca 30 kelime —
      sitedeki en ince yüzey. Kayıtların yalnız %9'unda `description`
      ya da `eligibility` var; geri kalanında sayfa "başlık + kurum +
      son başvuru + koşullar resmî kaynakta"dan ibaret ve her kayıtta
      aynı kalıp. Yüzlerce böyle sayfayı dizine sokmak, arama motoruna
      birbirinin kopyası ince sayfalar sunmak demek.

      Sayfa DURUYOR: adres 200 dönüyor, fırsatı arayan kullanıcı
      buradan resmî kaynağa gidiyor. Kaydın ayrıntısı yazıldığı anda
      sayfa kendiliğinden haritaya giriyor — kural içeriğe bakıyor,
      kaydın kendisine değil.
    */
    /* 24 Kasım 2026: kelime eşiği; kural ana sayfa şeridiyle ortak (lib/anasayfa-baglantilari → firsatInceMi). */
    const firsatInce = firsatInceMi(f);
    if (firsatInce) HARITADAN_DISLANAN.add(firsatYolu);

    sayfaYaz(firsatYolu, {
      lastmod: f.updated_at ? String(f.updated_at).slice(0, 10) : null,
      dizinDisi: firsatInce,
      gorsel: `/og/firsat-${f.slug}.png`,
      /* 28 Kasım 2026: aramadaki soruya cevap — lib/seo/firsat-meta. */
      baslik: `${firsatAramaBasligi(firsatBasligi(f))} | StajımVar`,
      aciklama: ozetle(firsatAramaAciklamasi({ sonTarih: f.application_deadline, suresiGecti, kisa: f.short_description })),
      govde: govde(
        f.title,
        /*
          AYRINTILI AÇIKLAMA VARSA O DA YAZILIYOR (19 Eylül 2026).
          `short_description` arama sonucu için yazılmış tek cümle;
          `description` ise kaydın kendi ayrıntısı. İkisi de varken
          yalnız birincisini basmak, elimizdeki metni saklamaktı.
        */
        (yapili ? [f.short_description || ''] : [f.short_description || '', duzMetin(f.description)])
          .filter(Boolean)
          .join(' '),
        [
          f.organization_name,
          /*
            KAPANDIĞI GÖRÜNÜR METİNDE YAZIYOR

            "Başvuru dönemi kapandı" ifadesi doğrulanmış tek şeye
            dayanıyor: kaydın kendi son başvuru tarihi. Tarihin kendisi
            yoksa bu satır da yazılmıyor — çünkü o durumda kaydın
            kapandığını bilmiyoruz (`firsatDurumu` tarihsiz kaydı zaten
            'active' sayıyor).

            "Başvurusu açık" DENMİYOR: açık olduğunu kaynağın kendi
            sayfasında görmeden iddia edemeyiz.
          */
          f.application_deadline &&
            `${suresiGecti ? 'Başvuru dönemi kapandı — son başvuru' : 'Son başvuru'}: ` +
              `${f.application_deadline.slice(0, 10)}`,
        ].filter(Boolean),
        yapili ? [] : [{ baslik: 'Kimler başvurabilir', maddeler: [duzMetin(f.eligibility)].filter(Boolean) }],
        yapili ? aciklamaHtml(f.description, kacir) : ''
      ),
    });
    sayac++;
  }

  /*
    ---- keşfet etkinlikleri: KALDIRILDI ----

    Keşfet bölümü 11 Eylül 2026'da kapandı: 163 kayıt arşivlendi,
    /kesfet ve /kesfet/* adresleri 301 ile /firsatlar'a iniyor
    (public/_redirects). Burada üretilen `Event` yapısal verisi ve
    /kesfet/<slug> sayfaları artık üretilmiyordu — sorgu
    `status=eq.published` süzdüğü için sıfır satır dönüyordu — ama
    kod duruyordu.

    NEDEN TAMAMEN SİLİNDİ
    Search Console 12 Eylül 2026'da 7 adet Event yapısal veri
    uyarısı bildirdi (image/performer/offers/organizer eksik). Uyarılar
    kapanmadan ÖNCE taranmış sayfalara aitti; canlıda tek Event
    işaretlemesi kalmamıştı. Ama kod yerinde durdukça tek bir kaydın
    arşivden çıkması eksik alanlı Event sayfalarını geri getirirdi.
    Ölü kod her derlemede discover_events'e gereksiz bir istek de
    atıyordu.
  */

  /*
    ---- şirket sayfaları ----

    NEDEN ÖN RENDER GEREKİYOR
    -------------------------
    /sirket/<slug> adresleri uygulama içinde çiziliyordu; ön render
    edilmedikleri için sunucudan gelen HTML ana sayfanın kabuğuydu. Sonuç
    ölçüldü: şirket sayfasının canonical'ı, paylaşım etiketleri ve yapısal
    verisi ANA SAYFAYI gösteriyordu. Yani arama motoru için kırk şirket
    sayfası da ana sayfanın kopyasıydı ve paylaşıldığında ana sayfa kartı
    çıkıyordu.

    Yalnızca yayında ilanı OLAN şirketler yazılıyor: ilanı olmayan şirket
    sayfası boş bir kart demek ve ince içerik arama motorunda sitenin
    tamamına zarar veriyor.
  */
  const sirketler = new Map();
  /*
    AÇIK İLAN (5 Aralık 2026): son başvuru günü geçmiş ilan şirket
    sayfasında sayılmıyor ve listelenmiyor — React sayfası
    (fetchCompanyPage) ve katalogla aynı kural. Önce "Yayındaki staj
    ilanı: 6" yazıp kapanmış ilanı da açık gibi gösteriyordu.
  */
  const bugunTr = istanbulBugun();
  for (const i of ilanlar) {
    if (i.application_deadline && String(i.application_deadline).slice(0, 10) < bugunTr) continue;
    const s = i.companies || {};
    if (!s.slug) continue;
    if (!sirketler.has(s.slug)) sirketler.set(s.slug, { ...s, ilanlar: [] });
    sirketler.get(s.slug).ilanlar.push(i);
  }

  for (const [slug, s] of sirketler) {
    const adet = s.ilanlar.length;
    const sehirler = [...new Set(s.ilanlar.map((i) => i.city).filter(Boolean))].map((c) => konumEtiketi(c));
    /* Başlık ve yedek açıklama tarayıcıyla ortak (lib/seo/sirket-seo.mjs). */
    const baslik = sirketSayfaBasligi(s.name);
    const aciklama = ozetle(s.description || sirketYedekAciklamasi({ ad: s.name, adet, sehirler }), 155);

    /* Boş alan satır üretmiyor: "Sektör: —" yazmak bilgi vermiyor. */
    const kunye = [
      s.industry && `Sektör: ${kacir(s.industry)}`,
      s.location && `Merkez: ${kacir(s.location)}`,
      sehirler.length && `İlan verilen şehirler: ${kacir(sehirler.join(', '))}`,
      `Yayındaki staj ilanı: ${adet}`,
      guvenliDisAdres(s.website_url) &&
        `Kariyer sayfası: <a href="${guvenliDisAdres(s.website_url)}" rel="nofollow noopener" target="_blank">${kacir(
          String(s.website_url).replace(/^https?:\/\//i, '')
        )}</a>`,
    ].filter(Boolean);

    const liste =
      '<ul>' +
      s.ilanlar
        .map((i) => {
          const yol = ortakIlanYolu(i);
          const yer = i.city ? konumEtiketi(i.city) : '';
          return `<li><a href="${yol}">${kacir(i.title)}</a>${yer ? ` — ${kacir(yer)}` : ''}</li>`;
        })
        .join('') +
      '</ul>';

    /*
      TEK İLANLI ŞİRKET SAYFASI HARİTAYA GİRMİYOR (19 Eylül 2026)

      AdSense sitemizi "Düşük değere sahip içerik" gerekçesiyle geri
      çevirdi (panel, 19 Eylül 2026). Ölçüldü: ilanı olan 143 şirket
      sayfasının 112'sinde TEK ilan var, 22'sinde iki. Tek ilanlı sayfa
      bir merkez değil, bağlantı verdiği ilanın sarmalayıcısı: görünür
      metni ortanca 78 kelime ve o metnin neredeyse tamamı her şirkette
      aynı kalıp cümleler. Şirket kaydının kendi anlatısı da yok —
      ölçüldü, 203 şirketin 2'sinde `description` dolu.

      Üç ve üzeri ilanı olan sayfa GERÇEK bir merkez (örneğin Baykar'ın
      altı ilanı); o haritada kalıyor. Eşik ilan sayısına bakıyor,
      şirkete değil: bir şirket üçüncü ilanını açtığında sayfası
      kendiliğinden haritaya giriyor.

      Sayfa SİLİNMİYOR: adres 200 dönüyor, ilan sayfalarından ve iç
      bağlantılardan erişiliyor. Yalnız "bunu da dizine al" demiyoruz.
    */
    /*
      24 Kasım 2026: AdSense ikinci retti. Üç ilanlı sayfa da ölçüldü:
      80-150 kelime (Porsche, beş ilan: 80). Liste tek başına içerik
      değil; şirketin kendi tanıtımı (`description`) olmayan sayfa da
      dizine girmiyor.
    */
    const sirketInce = s.ilanlar.length < 3 || !duzMetin(s.description || '');
    if (sirketInce) HARITADAN_DISLANAN.add(`/sirket/${slug}`);

    sayfaYaz(`/sirket/${slug}`, {
      dizinDisi: sirketInce,
      /* İçerik = ilan listesi: en son değişen ilanın tarihi. */
      /* İçerik = ilan listesi + şablon; ikisinin yenisi (lib/seo/sablon-tarihleri.mjs). */
      lastmod: enYeniTarih(...s.ilanlar.map((x) => x.updated_at), SABLON_DEGISIKLIKLERI.sirket),
      baslik,
      aciklama,
      /*
        KÜNYE GÖVDEYE DE BASILIYOR

        Sektör, konum ve kariyer sayfası veritabanında VARDI ama yalnızca
        yapısal veriye giriyordu; sayfanın kendisi isim + ilan listesinden
        ibaretti. Ölçüldü: 97 şirket sayfasının 97'si 900 karakterin
        altındaydı, yani tarayıcı için hepsi ince içerikti.

        Bu satırlar uydurulmuyor: hangisi boşsa o satır hiç çizilmiyor.
        Sonraki adım bağlantıları da burada, çünkü ilanı biten bir şirket
        sayfası aksi hâlde çıkmaz sokak oluyor.
      */
      govde:
        `<main><h1>${kacir(s.name)} staj ilanları</h1>` +
        `<p>${kacir(aciklama)}</p>` +
        (kunye.length ? `<ul>${kunye.map((x) => `<li>${x}</li>`).join('')}</ul>` : '') +
        `<h2>Yayındaki ilanlar (${adet})</h2>${liste}` +
        '<h2>Bu şirkette açık ilan yoksa</h2>' +
        '<p>Şirketin kendi kariyer sayfasını takip edebilir ya da doğrudan yazabilirsin. ' +
        '<a href="/rehber/staj-basvuru-epostasi">Staj başvuru e-postası nasıl yazılır</a> ve ' +
        '<a href="/rehber/staj-nasil-bulunur">staj nasıl bulunur</a> sayfalarında anlattık.</p>' +
        `<p><a href="/staj-ilanlari">Tüm staj ilanları</a></p></main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: s.name,
        ...(s.website_url
          ? { url: /^https?:\/\//i.test(s.website_url) ? s.website_url : `https://${s.website_url}` }
          : {}),
        ...(s.logo_url ? { logo: s.logo_url } : {}),
        ...(s.industry ? { industry: s.industry } : {}),
      },
    });
    sayac++;
  }

  /*
    ---- büyük işveren sayfaları (dizin kaynaklı) ----

    NEDEN AYRI BİR KAYNAK
    ---------------------
    `/staj-programlari` dizinindeki 44 kurum ile `companies` tablosundaki
    şirketler AYRIK iki küme: kariyer adresinin alan adı ile şirket
    kaydının site adresi karşılaştırıldı ve 44'ün HİÇBİRİ mevcut bir
    kayıtla eşleşmedi (0/44). Slug ve ad çakışması da yok. Yani bu
    sayfalar var olanları ezmiyor, yanlarına ekleniyor.

    Ad benzerliğiyle birleştirme YAPILMIYOR: "Turkcell" ile "Turkcell
    İletişim Hizmetleri A.Ş." aynı şirket olabilir ama bunu addan çıkarmak
    iki farklı şirketi birleştirme riskini de getiriyor.

    KALİTE KAPISI
    -------------
    Dizinde olmak sayfa açmaya yetmiyor. Ad, doğrulanmış resmî adres,
    gerçek bir açıklama ve en az bir yararlı içerik bloğu (ilgili bölümler
    ya da kariyer yolu) gerekiyor. Kapıdan geçmeyen kayıt için sayfa
    üretilmiyor — 44 sayfa üretmek için eşik düşürmek, ince içerik üretmek
    demek.
  */
  const { STAJ_PROGRAMLARI } = await icerikDerle(
    path.join(kok, 'src', 'data', 'stajProgramlari.ts'),
    'staj-programlari'
  );
  const kimlikModulu = await icerikDerle(
    path.join(kok, 'src', 'lib', 'sirket-kimligi.mjs'),
    'sirket-kimligi'
  );
  const hazirlikEylemleri = rehberEylemleri('ilan-acmayan-sirkete-nasil-yazilir');
  const dbSirketListesi = [...sirketler.values()].map((s) => ({
    id: s.id || s.slug,
    name: s.name,
    slug: s.slug,
    website_url: s.website_url,
  }));
  /* Bölüm slug'ı → görünen ad: bağlantı metni uydurulmasın. */
  const { BOLUMLER: BOLUM_LISTESI } = await icerikDerle(
    path.join(kok, 'src', 'data', 'bolumler.ts'),
    'bolumler-isveren'
  );
  const bolumAdlari = new Map(BOLUM_LISTESI.map((b) => [b.slug, b.ad]));

  const kimlikler = kimlikModulu.kanonikSirketler(STAJ_PROGRAMLARI, dbSirketListesi);
  const kimlikSayimi = {};
  for (const k of kimlikler) kimlikSayimi[k.sinif] = (kimlikSayimi[k.sinif] || 0) + 1;

  const isverenSayfalari = [];
  for (const k of kimlikler) {
    if (k.sinif !== 'PROGRAM_ONLY_VERIFIED' && k.sinif !== 'MATCHED_EXISTING_COMPANY') continue;
    /* Aynı slug iki kez yazılmasın: tabloda karşılığı varsa o sayfa kazanır. */
    if (sirketler.has(k.slug)) continue;

    const bolumBaglari = k.departments
      .map((b) => {
        const bilgi = bolumAdlari.get(b);
        return bilgi ? `<li><a href="/bolum/${b}">${kacir(bilgi)}</a></li>` : '';
      })
      .filter(Boolean)
      .join('');

    /* 2027 staj takviminde kaydı olan kurum: başlık programı söylüyor, başvuru dönemi gövdede (26 Aralık 2026). */
    const takvimKaydi = sirketTakvimKaydi(STAJ_TAKVIMI, k.slug);
    const programBasligi = takvimKaydi ? sirketProgramBasligi(k.displayName) : null;
    const aciklama = takvimKaydi ? ozetle(sirketProgramAciklamasi(takvimKaydi), 155) : ozetle(k.summary || '', 155);
    const govdeParcalari = [
      `<main><h1>${kacir(programBasligi ? programBasligi.h1 : `${k.displayName} staj ve kariyer`)}</h1>`,
      `<p>${kacir(k.summary || '')}</p>`,
      takvimKaydi ? sirketProgramHtml(takvimKaydi) : '',
      /*
        DİZİNDE OLMAK "DOĞRULANMIŞ İŞVEREN HESABI" DEMEK DEĞİL.
        Rozet dili burada bilerek kullanılmıyor; söylenen şey yalnızca
        kariyer kaynağının bizim tarafımızdan takip edildiği.
      */
      "<p>Bu kurumun StajımVar'da bir işveren hesabı yok; staj başvurularını kendi " +
        "kariyer sayfasından alıyor. Kaynağı biz takip ediyoruz.</p>",
      '<h2>Açık staj ilanları</h2>',
      "<p>Şu anda StajımVar'da doğruladığımız açık staj ilanı bulunmuyor. " +
        "Resmî kariyer sayfasını kontrol edebilirsin.</p>",
      k.careerUrl ? `<p><a href="${kacir(k.careerUrl)}" rel="nofollow noopener">Resmî kariyer sayfası</a></p>` : '',
      k.lastChecked ? `<p>Kaynak son kontrol: ${kacir(k.lastChecked)}</p>` : '',
      bolumBaglari ? `<h2>İlgili bölümler</h2><ul>${bolumBaglari}</ul>` : '',
      '<h2>Başvuruya hazırlan</h2><ul>' +
        hazirlikEylemleri
          .map((e) => `<li><a href="${e.yol}">${kacir(e.baslik)}</a></li>`)
          .join('') +
        '</ul>',
      '<p><a href="/staj-programlari">Büyük işverenlerde staj</a></p></main>',
    ];

    /*
      SİTE HARİTASINA GİRMİYOR (19 Eylül 2026)

      Bu daldaki 42 sayfa TANIM GEREĞİ ilansız: gövdesinde "Şu anda
      StajımVar'da doğruladığımız açık staj ilanı bulunmuyor" yazıyor.
      Ölçüldü: görünür metin ortanca 82 kelime ve o metnin büyük kısmı
      her sayfada aynı kalıp cümleler.

      Sayfa SİLİNMİYOR — adresi olan bir kurumu arayan kullanıcı buraya
      düşüp resmî kariyer sayfasına gidebiliyor, bu gerçek bir iş.
      Ama arama motoruna "şunu da dizine al" demek için bir sebep yok:
      dizine giren yüzeyin dörtte birini "burada bir şey yok" diyen
      sayfalar oluşturuyordu. İlan girdiğinde sayfa zaten öteki dalda
      üretiliyor ve haritaya giriyor.

      Süresi geçmiş ilanla aynı kural, aynı mekanizma.
    */
    /*
      İSTİSNA (26 Aralık 2026): 2027 staj takviminde kaydı olan kurumun
      sayfası artık "burada bir şey yok" demiyor; programın başvuru
      dönemini, kimlerin başvurabileceğini ve kaynağını taşıyor. Bu sayfalar
      dizine açık ve haritada.
    */
    if (!takvimKaydi) HARITADAN_DISLANAN.add(`/sirket/${k.slug}`);

    sayfaYaz(`/sirket/${k.slug}`, {
      dizinDisi: !takvimKaydi,
      ...(takvimKaydi ? { lastmod: takvimKaydi.kontrol } : {}),
      baslik: programBasligi ? programBasligi.baslik : `${k.displayName} Staj ve Kariyer | StajımVar`,
      aciklama,
      govde: govdeParcalari.filter(Boolean).join(''),
      /*
        İŞ İLANI ŞEMASI YOK: bu kurumların StajımVar'da açık ilanı yok.
        Açık ilanı olmayan bir sayfada iş ilanı yapısal verisi üretmek,
        arama motoruna var olmayan bir ilanı bildirmek olurdu.

        Organization yalnız ELİMİZDE OLAN alanlarla: ad ve resmî adres.
        Hukuki unvan, adres, çalışan sayısı, puan uydurulmuyor.
      */
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: k.displayName,
        ...(k.officialDomain ? { url: `https://${k.officialDomain}` } : {}),
        ...(k.sector ? { industry: k.sector } : {}),
      },
    });
    isverenSayfalari.push(k.slug);
    sayac++;
  }
  console.log(
    `  büyük işveren kimliği: ${JSON.stringify(kimlikSayimi)} → ${isverenSayfalari.length} sayfa`
  );

  /*
    ---- ana sayfa ----

    En sona bırakıldı: gövdesine gerçek ilan listesi giriyor ve ilanlar
    Supabase'ten bu noktada alınmış oluyor.

    Ana sayfa ön render'da yalnızca başlık ve bir cümleden ibaretti: 28
    kelime, sıfır bağlantı (ölçüldü). Oysa kullanıcının gördüğü şey ilan
    listesi. Tarayıcıya da aynı listeyi veriyoruz — uydurma değil, sayfada
    gerçekten duran ilanlar; her biri kendi sayfasına bağlanıyor.
  */
  const sehirAnaBag = anaSayfaSehirBaglantisi();
  const anaSayfaSehirBag = sehirAnaBag ? ` · <a href="${kacir(sehirAnaBag.yol)}">${kacir(sehirAnaBag.metin)} →</a>` : '';
  const anaSayfaBaglantilari = [
    /* İlan merkezi ve sayfalı tam liste: ilk 12 kartın ötesine giden taranabilir yol. */
    ['/staj-ilanlari', 'Tüm staj ilanları'],
    ['/staj-ilanlari/sayfa/1', 'Açık ilanların tamamı'],
    ['/staj-ilanlari/yaz-staji', 'Yaz stajı ilanları'],
    ['/rehber', 'Öğrenci rehberi'],
    ['/bolumler', 'Bölüme göre staj'],
    ['/araclar', 'Staj hesaplama araçları'],
    ['/firsatlar', 'Öğrenci fırsatları'],
    ['/isveren', 'İşverenler için'],
    ['/stajyer-nasil-alinir', 'İşveren rehberi'],
    ['/hakkimizda', 'Hakkımızda'],
    ['/iletisim', 'İletişim'],
  ];

  /*
    İLK KARTLAR GÖRÜNÜR, GERİSİ ARAMA MOTORU İÇİN.

    Eskiden ilanların TAMAMI `data-seo-prerender` içindeydi ve
    `display:none` ile gizliydi: arama motoru okuyordu, insan görmüyordu.
    İnsanın gördüğü tek şey nabız atan gri kutulardı — 436 KB JavaScript
    inip çalışana, sonra bir de Supabase çağrısı dönene kadar.

    Artık ilk kartlar GÖRÜNÜR bloğa, kalanlar gizli bloğa yazılıyor.
    Aynı ilan iki yerde birden yok: gizli listede yalnızca görünür
    kartlara girmeyenler var, yani JavaScript kapalıyken de sayfa
    kendini tekrar etmiyor ve arama motoru yine hepsini görüyor.
  */
  /*
    TOHUM HANGİ ÜLKE İÇİN

    `resolveListingCountry` (src/lib/global-preferences.mjs) sırayla
    adresteki ülkeye, kayıtlı tercihe, hesaptaki ülkelere, tarayıcı
    diline ve Cloudflare ülkesine bakıyor; hiçbiri yoksa 'TR' dönüyor.
    İlk kez gelen bir tr-TR ziyaretçi de 'TR' oluyor — yani tek bir
    tohum yazılacaksa en çok isabet eden bu.

    Başka bir ülkeyi seçmiş ziyaretçide tohum KULLANILMIYOR: okuyucu
    ülke eşleşmesini kontrol ediyor (src/lib/ilk-katalog.ts) ve
    eşleşmezse eski yoldan, ağdan yükleniyor.
  */
  const TOHUM_ULKESI = 'TR';
  const katalogTohumu = await katalogTohumuGetir(TOHUM_ULKESI);
  const tohumIlanlari = Array.isArray(katalogTohumu?.listings) ? katalogTohumu.listings : [];

  /*
    ANA SAYFA 6 KART, /staj-ilanlari 12 (14 Ekim 2026)

    İki adres artık aynı canlı listeyi çiziyor. İlk HTML'leri de aynı 12
    kartı taşıyınca ölçüldü: ana sayfanın metninin %90'ı /staj-ilanlari'da
    birebir geçiyordu (5'li kelime öbekleri) — arama motoru için ana sayfa,
    ilan sayfasının bir alt kümesiydi. "Staj ilanları" niyetinin sayfası
    /staj-ilanlari; ana sayfa ilk 6 kartı (React'in ilk 6 kartıyla aynı,
    aynı tohum) ve canlıda da gösterdiği fırsat şeridini taşıyor.
  */
  /* Uygulama bağlantı satırını aynı sayıda kartın ardına koyuyor (lib/anasayfa-baglantilari). */
  const GORUNUR_KART = ANASAYFA_ILK_KART;
  /* Kart işaretlemesi ve şehir yazımı: `gorunurIlanKartlari` (yukarıda, /staj-ilanlari ile ortak). */

  /*
    GÖRÜNÜR KARTLAR TOHUMDAN GELİYOR — `ilanlar` listesinden değil.

    İkisi aynı veritabanını okuyor ama aynı sorguyu değil: `ilanlar`
    yayındaki her ilanı ülke ayırmadan getiriyor, tohum ise katalogun
    ülkeye göre sıralanmış ilk sayfası. İstemci ilk çizimde TOHUMU
    kullanıyor; kartları başka bir listeden yazsaydık React devreye
    girdiğinde ekrandaki ilanlar değişirdi — istediğimizin tam tersi,
    görünür bir içerik sıçraması.

    Tohum alınamadıysa kartlar yine de çiziliyor (boş ekrandan iyi),
    ama o durumda istemci zaten ağdan yükleyecek.
  */
  /*
    TEK LİSTE (16 Aralık 2026): şirket sınırı kalktı; ilk kartlar katalogun
    ilk kartları, React de aynısını çiziyor (MatchedInternshipsView).
  */
  const gorunurIlanlar = (tohumIlanlari.length ? tohumIlanlari : ilanlar).slice(0, GORUNUR_KART);
  const gorunurKimlikler = new Set(gorunurIlanlar.map((i) => String(i.id)));
  const gizliIlanlar = ilanlar.filter((i) => !gorunurKimlikler.has(String(i.id)));

  const ilanKartlari = gorunurIlanKartlari(gorunurIlanlar);

  /*
    GİZLİ İLAN LİSTESİ KALDIRILDI.

    Anasayfa kalan 147 ilanı `display:none` bir blokta taşıyordu:
    "arama motoru okusun, insan görmesin". Bu sağlam bir yaklaşım değil —
    gizlenmiş bağlantı, Google'ın ana içerikten saydığı bir sinyal değil
    ve "kullanıcıya gösterilmeyen içerik" tarafında bir risk taşıyor.
    Üstelik anasayfanın HTML'ini 22 KB şişiriyordu.

    Doğru kanal site haritası. Ama önce onun gerçekten kapsadığından emin
    olmak gerekiyordu: ölçüldü, canlı sitemap.xml'de 159 ilanın yalnız
    62'si vardı ve dosya yedi gündür donmuştu. `siteHaritasiniUzlastir`
    bu açığı her dağıtımda kapatıyor; bu liste ancak ondan sonra
    kaldırılabilirdi.
  */

  /*
    FIRSAT ŞERİDİ — CANLI ANA SAYFADA DA VAR (OpportunitiesHomeSection)

    Aynı seçim: yayında, süresi geçmemiş, son başvuru tarihine göre (tarihsiz
    olanlar sonda), ilk 8. Giriş yapmamış ziyaretçinin gördüğü şerit bu.
    /staj-ilanlari bu şeridi göstermiyor; iki sayfayı ayıran içeriklerden biri.

    14 Ekim 2026: YALNIZ DİZİNE AÇIK FIRSATLAR. 8 bağlantının 8'i de noindex
    (ince) fırsat sayfasına gidiyordu. Kural uygulamayla ortak
    (src/lib/anasayfa-baglantilari.mjs); yeterli fırsat yoksa şerit kısalıyor,
    noindex sayfayla doldurulmuyor.
  */
  const bugunFirsat = istanbulBugun();
  const seritFirsatlari = seritFirsatlariSec(firsatlar, bugunFirsat);
  const firsatSeridi = seritFirsatlari.length
    ? '<section class="sv-firsatlar" aria-labelledby="firsat-seridi">' +
      '<h2 id="firsat-seridi">Güncel öğrenci fırsatları</h2>' +
      '<ul>' +
      seritFirsatlari
        .map(
          (f) =>
            `<li><a href="/firsatlar/${kacir(f.slug)}">${kacir(f.title)}</a>` +
            (f.organization_name ? ` <span>${kacir(f.organization_name)}</span>` : '') +
            '</li>',
        )
        .join('') +
      '</ul>' +
      '<p><a href="/firsatlar">Tüm fırsatlar →</a></p>' +
      '</section>'
    : '';

  /*
    BÖLÜM BAĞLANTILARI (14 Ekim 2026): ana sayfa yalnız /bolumler'e
    bağlanıyordu. Var olan bölüm sayfalarına düz bağlantılar; liste
    uygulamayla ortak (AnaSayfaBolumleri).
  */
  const bolumBaglantilari =
    '<nav class="sv-bolum-baglantilari" aria-labelledby="bolum-baglantilari">' +
    '<h2 id="bolum-baglantilari">Bölüme göre staj</h2><ul>' +
    ANASAYFA_BOLUMLERI.map(([slug, ad]) => `<li><a href="/bolum/${slug}">${kacir(ad)}</a></li>`).join('') +
    '<li><a href="/bolumler">Tüm bölümler →</a></li>' +
    '</ul></nav>';

  /*
    TANITIM (16 Aralık 2026): "StajımVar nasıl çalışır?" metni. Uygulamayla
    ortak (AnaSayfaTanitim, lib/anasayfa-baglantilari): ilk HTML'deki metin
    ekranda da aynen duruyor.
  */
  const anaSayfaTanitim =
    '<section class="sv-tanitim" aria-labelledby="anasayfa-tanitim">' +
    `<h2 id="anasayfa-tanitim">${kacir(ANASAYFA_TANITIM.baslik)}</h2>` +
    ANASAYFA_TANITIM.paragraflar.map((p) => `<p>${kacir(p)}</p>`).join('') +
    '<ul>' +
    ANASAYFA_TANITIM.baglantilar.map(([y, e]) => `<li><a href="${y}">${kacir(e)}</a></li>`).join('') +
    '</ul>' +
    `<p>${kacir(ANASAYFA_TANITIM.isveren.metin)} <a href="${ANASAYFA_TANITIM.isveren.yol}">${kacir(ANASAYFA_TANITIM.isveren.baglanti)}</a>.</p>` +
    '</section>';

  const anaSayfaNav =
    '<nav class="sv-nav"><ul>' +
    anaSayfaBaglantilari
      .map(([y, e]) => `<li><a href="${y}">${kacir(e)}</a></li>`)
      .join('') +
    '</ul></nav>';

  /*
    Ara katman /cv, /bana-uygun gibi uygulama adreslerine bu dosyayı kabuk
    olarak veriyor. İlk boyama hızlanınca (lib/seo/kritik-css) ana sayfa
    içeriği orada daha uzun görünürdü; adres "/" değilse gizli.
  */
  const anaSayfaUstu =
    "<script>if(location.pathname!=='/')document.documentElement.setAttribute('data-baska-adres','')</script>" +
    '<div class="sv-cubuk"></div>' +
    panoIlkGorselHtml(ANASAYFA_PANOSU[0]);

  sayfaYaz('/', {
    baslik: ANA_SAYFA_BASLIGI,
    aciklama: ANA_SAYFA_ACIKLAMASI,
    /*
      Panonun ilk bannerı ana sayfanın LCP öğesi (lib/lcp-gorselleri).
      Altındaki öğrenci fotoğrafı önden istenmiyor: iki yüksek öncelikli
      görsel aynı anda bant genişliği için yarışırdı.
    */
    onYukle: [{ srcset: panoGorseli(ANASAYFA_PANOSU[0].id).avifSrcset, sizes: PANO_BOYUTLARI, type: 'image/avif' }],
    /*
      GÖRÜNÜR GÖVDE: JavaScript inmeden ekranda duran içerik.

      Üstteki çubuk gerçek başlığın yerini tutuyor (aynı 64px), altında
      ilk ilan kartları ve sayfanın ana bağlantıları var. Yan sütunlar
      hâlâ yer tutucu: süzgeçler ve kenar çubuğu etkileşim gerektiriyor,
      onları burada çizmek çalışmayan bir arayüz göstermek olurdu.
    */
    gorunurGovde:
      anaSayfaUstu +
      '<div class="sv-govde">' +
      '<div class="sv-kutu sv-yan"></div>' +
      '<main class="sv-liste">' +
      /*
        ÖN RENDER İLE UYGULAMA AYNI BAŞLIĞI SÖYLÜYOR

        Ekran başlığı onaylanan tasarımla "İlk adımın burada." oldu
        (MatchedInternshipsView). Buradaki h1 eski cümlede kalsaydı
        arama motorunun gördüğü sayfa ile kullanıcının gördüğü sayfa
        ayrışırdı. 12 Aralık 2026: h1 aramanın kelimesi ("Staj İlanları"),
        uygulama da aynı sabiti çiziyor (ANA_SAYFA_H1).
      */
      `<h1>${kacir(ANA_SAYFA_H1)}</h1>` +
      '<p class="sv-giris">Şirketlerin kariyer sayfalarından derlenen ve StajımVar’da yayımlanan staj ilanlarını keşfet.</p>' +
      /* Tek sayaçtan satır; ilk kartlardan ÖNCE. Süzgeçler panelde (30 Kasım 2026). */
      (sayacSatiri(ilanSayaclari) ? `<p class="sv-sayac" data-sayac>${kacir(sayacSatiri(ilanSayaclari))}</p>` : '') +
      ilanKartlari +
      /* Şehir sayfası bağlantısı uygulamayla ortak (lib/anasayfa-baglantilari). */
      `<p class="sv-tum-ilanlar"><a href="/staj-ilanlari">Tüm staj ilanları →</a>${anaSayfaSehirBag}</p>` +
      firsatSeridi +
      bolumBaglantilari +
      anaSayfaNav +
      anaSayfaTanitim +
      '</main>' +
      '<div class="sv-kutu sv-yan"></div>' +
      '</div>',
    /*
      Gizli SEO gövdesi anasayfada artık BOŞ. Görünür kartlar hem
      kullanıcının hem tarayıcının gördüğü tek içerik; kalan ilanlar
      site haritasından taranıyor.
    */
    govde: '',
    /*
      Ülke SARMALIN İÇİNDE yazılıyor. Okuyucu (src/lib/ilk-katalog.ts)
      tohumu ancak ziyaretçinin ülkesiyle eşleştiğinde kullanıyor;
      hangi ülkenin kataloğu olduğu yazmasaydı, Almanya'yı seçmiş bir
      ziyaretçiye Türkiye listesi gösterilirdi.
    */
    tohum: katalogTohumu ? { country: TOHUM_ULKESI, page: katalogTohumu } : null,
    /*
      MARKA KİMLİĞİ (23 Eylül 2026)

      Arama sonucunda marka zayıf duruyordu: Google "stajımvar" sorgusunu
      "stajım var" diye düzeltiyor, başlık olarak da sayfanın kendi
      başlığı yerine "Staj İlanları"nı yazıyordu.

      `alternateName` markanın bitişik ve ayrık yazımlarını aynı varlığa
      bağlıyor; `description` Organization'a bir tanım veriyor; `logo`
      ölçüsüyle birlikte veriliyor (Google logo için en az 112 piksel
      istiyor, 512'lik asıl ikon zaten var).

      `SearchAction` UYDURMA DEĞİL: arama terimi gerçekten `?q=` ile
      taşınıyor ve bağlantı açıldığında uygulanmış aramayı gösteriyor
      (App.tsx → aramaTeriminiOku). Çalışmayan bir kutuyu yapısal veride
      ilan etmek, Google'a tutulmayacak bir söz vermek olurdu.

      `sameAs` markanın resmi hesaplarını aynı varlığa bağlıyor. Adresler
      hesapların sahibinden alındı ve dördü de 200 dönüyor; uydurma
      adres markayı BAŞKA birinin hesabına bağlardı.

      Bağ tek yönlü çalışmıyor: hesapların kendi bio'sunda da
      stajimvar.com durmalı. Google iki tarafı da görünce bağa daha
      çabuk güveniyor.
    */
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${SITE}/#kurum`,
          name: 'StajımVar',
          alternateName: ['Stajım Var', 'stajimvar', 'StajimVar'],
          url: SITE,
          description:
            "Türkiye'den ve yurt dışından staj ilanlarını tek listede toplayan öğrenci "
            + 'platformu. İlanların çoğu şirketlerin kendi kariyer sayfalarından derlenir, '
            + "bir kısmını işverenler doğrudan StajımVar'da yayımlar.",
          logo: {
            '@type': 'ImageObject',
            url: `${SITE}/icon-512.png`,
            width: 512,
            height: 512,
          },
          sameAs: [
            'https://www.linkedin.com/company/stajimvar/',
            'https://www.instagram.com/stajimvar/',
            'https://www.tiktok.com/@stajimvar',
            'https://www.youtube.com/@stajimvar',
            /* Telegram kanalı (27 Aralık 2026): ilan ve takvim paylaşımı. */
            'https://t.me/stajimvar',
          ],
        },
        {
          '@type': 'WebSite',
          '@id': `${SITE}/#site`,
          name: 'StajımVar',
          alternateName: ['Stajım Var', 'stajimvar'],
          url: SITE,
          inLanguage: 'tr-TR',
          publisher: { '@id': `${SITE}/#kurum` },
          potentialAction: {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${SITE}/?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
          },
        },
      ],
    },
  });
  sayac++;


  /*
    GERÇEK 404

    Bilinmeyen adresler HTTP 200 ile ana sayfayı döndürüyordu — Google'ın
    "yumuşak 404" dediği durum. Hatalı bağlantılar dizine giriyor, aynı
    içerik onlarca adreste görünüyor ve ziyaretçi de nereye düştüğünü
    anlamıyor.

    Cloudflare Pages, eşleşmeyen adreslerde çıktının kökündeki 404.html'i
    GERÇEK 404 koduyla sunuyor. Bunun çalışması için _redirects'teki
    her şeyi yakalayan `/*` kuralının kalkması gerekiyordu; yerine ön
    render EDİLMEYEN uygulama adresleri tek tek yazıldı. Ön render edilen
    215 sayfa zaten gerçek dosya, onlara kural gerekmiyor.

    Sayfanın kendisi uygulama kabuğu: React açılınca bulunamadı ekranını
    çiziyor, JS kapalıyken de aşağıdaki metin görünüyor.
  */
  sayfaYaz('/404', {
    dosya: '404.html',
    dizinDisi: true,
    baslik: 'Sayfa bulunamadı | StajımVar',
    aciklama:
      'Aradığın sayfa taşınmış ya da hiç var olmamış olabilir. Staj ilanlarına, '
      + 'öğrenci fırsatlarına ve rehbere ana sayfadan ulaşabilirsin.',
    govde:
      '<main><h1>Sayfa bulunamadı</h1>'
      + '<p>Aradığın adres taşınmış ya da hiç var olmamış olabilir.</p>'
      + '<ul>'
      + `<li><a href="${SITE}/">Staj ilanları</a></li>`
      + `<li><a href="${SITE}/firsatlar">Öğrenci fırsatları</a></li>`
      + `<li><a href="${SITE}/rehber">Öğrenci rehberi</a></li>`
      + `<li><a href="${SITE}/bolumler">Bölümler</a></li>`
      + '</ul></main>',
  });

  /*
    GEÇERLİ ADRES LİSTESİ — ARA KATMAN İÇİN
    Bkz. functions/_middleware.ts. Sayfası yazılmamış ama gerçekten var olan
    kayıtlar (yayında ilanı olmayan şirket profilleri gibi) burada.
  */
  const gecerliSirketler = await sirketSluglariniGetir();
  fs.writeFileSync(
    path.join(dist, 'gecerli-adresler.json'),
    JSON.stringify({ sirket: gecerliSirketler }),
  );
  console.log(`  geçerli adres listesi: ${gecerliSirketler.length} şirket`);

  const haritaSayilari = siteHaritalariniYaz();

  /*
    ÖZET VE AZALMA KAPISI

    Bu derlemenin saydıkları `_onrender/ozet.json`a yazılıyor; bir sonraki
    derleme canlıdaki kopyayla karşılaştırıyor. Hem oranca hem adetçe
    büyük bir düşüş "veri eksik okunmuş olabilir" demek: derleme duruyor.
    Gerçek toplu kapanışta ONRENDER_AZALMA_ONAYI=1 ile geçiriliyor.
  */
  const ozet = {
    ilan: ilanlar.length,
    firsat: firsatlar.length,
    sirket: gecerliSirketler.length,
    haritaSayfa: haritaSayilari.sayfa,
    haritaIlan: haritaSayilari.ilan,
  };
  fs.writeFileSync(path.join(dist, '_onrender', 'ozet.json'), JSON.stringify(ozet));
  const onceki = await oncekiOzetiGetir();
  if (!onceki) {
    console.log('  azalma kapısı: önceki yayının özeti okunamadı, karşılaştırma atlandı');
  } else {
    for (const alan of ['ilan', 'firsat', 'haritaSayfa']) {
      const k = azalmaKapisi({
        onceki: Number(onceki[alan]),
        simdi: ozet[alan],
        onay: process.env.ONRENDER_AZALMA_ONAYI === '1',
      });
      console.log(`  azalma kapısı (${alan}): ${k.mesaj}`);
      if (!k.gecti) {
        console.error(`ön render DURDU — eksik yayın engellendi: ${alan}: ${k.mesaj}`);
        process.exit(1);
      }
    }
  }

  console.log(
    `ön render: ${sayac} sayfa yazıldı (+404) ` +
      `(${bolumler.length} bölüm, ${rehberler.length} rehber, ${ilanlar.length} ilan)`
  );
}

/*
  SAYFASI VAR AMA HARİTADA OLMAMASI GEREKEN ADRESLER

  Süresi geçmiş ilan ve fırsatın sayfası KALIYOR (kapandığı yazıyor) ama
  arama motoruna "bunu tara" denmiyor. İnce sayfalar (`dizinDisi`) hem
  haritadan çıkıyor hem `noindex, follow` alıyor.
*/
const HARITADAN_DISLANAN = new Set();

/**
 * SİTE HARİTALARI — TEK ÜRETİCİ BU BETİK (12 Ekim 2026)
 *
 * ESKİ DURUM: harita `automation/sitemap.py` ile SERVİS ANAHTARIYLA
 * üretiliyor, üretim iş akışında `continue-on-error` ile koşuyor, sonra
 * burada "uzlaştırılıyordu". Python adımı düştüğünde depodaki bayat
 * `public/sitemap.xml` yayına giriyordu (17 Ağustos ve 5 Eylül'de donduğu
 * ölçülmüştü). İki üretici birbirinin işini düzeltmeye çalışıyordu.
 *
 * YENİ DURUM: hangi sayfanın GERÇEKTEN yazıldığını bilen tek yer bu betik;
 * harita da burada üretiliyor:
 *
 *   /sitemap.xml          dizin (index) — iki alt haritayı gösteriyor
 *   /sitemap-sayfalar.xml rehber, bölüm, fırsat, şirket ve sabit sayfalar
 *   /sitemap-ilanlar.xml  ilanlar. Kenar (functions/_middleware.ts) bu
 *                         adresi CANLI veriden üretiyor; buradaki dosya
 *                         kenar düşerse kullanılan yedek.
 *
 * Haritaya yalnız yayında, `noindex` taşımayan, kendi canonical'ı olan ve
 * 200 dönen adresler giriyor. `lastmod` yalnız içeriğin kaynağındaki gerçek
 * değişiklik tarihinden (ilan/fırsat `updated_at`, rehber/bölüm
 * `guncelleme`); derleme günü hiçbir adrese damgalanmıyor.
 */
function haritaXml(kayitlar) {
  const satirlar = kayitlar
    .sort((a, b) => a.yol.localeCompare(b.yol))
    .map(({ yol, lastmod }) =>
      `  <url><loc>${kacir(SITE + yol)}</loc>${lastmod ? `<lastmod>${kacir(lastmod)}</lastmod>` : ''}</url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${satirlar}\n</urlset>\n`;
}

function siteHaritalariniYaz() {
  const sayfalar = [];
  const ilanlar = [];
  for (const [yol, bilgi] of YAZILAN_ADRESLER) {
    if (bilgi.dizinDisi || HARITADAN_DISLANAN.has(yol) || yol === '/404') continue;
    (yol.startsWith('/ilan/') ? ilanlar : sayfalar).push({ yol, lastmod: bilgi.lastmod });
  }
  fs.writeFileSync(path.join(dist, 'sitemap-sayfalar.xml'), haritaXml(sayfalar), 'utf8');
  fs.writeFileSync(path.join(dist, 'sitemap-ilanlar.xml'), haritaXml(ilanlar), 'utf8');

  const enYeni = (liste) => liste.map((x) => x.lastmod).filter(Boolean).sort().pop() || null;
  const dizin = [
    ['/sitemap-sayfalar.xml', enYeni(sayfalar)],
    ['/sitemap-ilanlar.xml', enYeni(ilanlar)],
  ]
    .map(([y, l]) => `  <sitemap><loc>${SITE}${y}</loc>${l ? `<lastmod>${l}</lastmod>` : ''}</sitemap>`)
    .join('\n');
  fs.writeFileSync(
    path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${dizin}\n</sitemapindex>\n`,
    'utf8',
  );
  console.log(`  site haritaları: ${sayfalar.length} sayfa + ${ilanlar.length} ilan (dizin: /sitemap.xml)`);
  return { sayfa: sayfalar.length, ilan: ilanlar.length };
}

/**
 * ÖNCEKİ BAŞARILI YAYININ SAYILARI — azalma kapısı için.
 *
 * Canlıdaki `/_onrender/ozet.json` okunuyor. Erişilemezse (ilk dağıtım,
 * ağ yok) kapı atlanıyor ve bu açıkça yazılıyor; derlemeyi ağa bağımlı
 * kılmak istemiyoruz.
 */
async function oncekiOzetiGetir() {
  if (process.env.ONRENDER_ONCEKI_OZET === 'yok') return null;
  try {
    const kesici = new AbortController();
    const sayac = setTimeout(() => kesici.abort(), 8000);
    const yanit = await fetch(`${SITE}/_onrender/ozet.json`, { signal: kesici.signal });
    clearTimeout(sayac);
    if (!yanit.ok) return null;
    const veri = await yanit.json();
    return veri && typeof veri === 'object' ? veri : null;
  } catch {
    return null;
  }
}

main().catch((e) => {
  if (e instanceof VeriKaynagiHatasi) {
    /* Anahtar, adres ve yanıt gövdesi yazdırılmıyor; yalnız kaynak, tür ve durum. */
    console.error(`ön render DURDU — eksik yayın engellendi: ${e.message}`);
  } else {
    console.error('ön render başarısız:', e);
  }
  process.exit(1);
});
