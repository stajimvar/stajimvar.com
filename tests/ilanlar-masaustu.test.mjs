import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bolgeSayilari,
  oneCikanSirketler,
  yaklasanSonBasvurular,
  yeniIlanMi,
} from '../src/lib/ilanlar-yan-sutun.mjs';

/*
  /staj-ilanlari MASAÜSTÜ DÜZENİ (22 Aralık 2026 tasarımı)

  Saf kurallar (yan sütun, bölge sayıları, "Yeni" rozeti) ve bileşende
  bu düzenin yalnız masaüstünde ve yalnız /staj-ilanlari'da uygulandığı.
*/
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const oku = (yol) => readFileSync(path.join(KOK, yol), 'utf8');
const gorunum = oku('src/components/MatchedInternshipsView.tsx');
const kart = oku('src/components/InternshipCard.tsx');

const SIMDI = new Date('2026-12-22T09:00:00+03:00');

test('"Yeni" yalnız son 7 günde eklenen ilanda; tarih yoksa hayır', () => {
  assert.equal(yeniIlanMi('2026-12-21T10:00:00Z', SIMDI), true);
  assert.equal(yeniIlanMi('2026-12-15T07:00:00Z', SIMDI), true);
  assert.equal(yeniIlanMi('2026-12-14T00:00:00Z', SIMDI), false);
  assert.equal(yeniIlanMi(null, SIMDI), false);
  assert.equal(yeniIlanMi('bozuk', SIMDI), false);
});

test('öne çıkan şirketler: en çok ilan, eşitlikte ad, en fazla dört, logo kayıttan', () => {
  const ilanlar = [
    ...Array.from({ length: 3 }, () => ({ companyName: 'Bosch' })),
    ...Array.from({ length: 5 }, (_, i) => ({ companyName: 'Baykar', companyLogo: i === 2 ? '/l/baykar.png' : '' })),
    { companyName: 'Ceta' },
    { companyName: 'Arçelik' },
    { companyName: 'Arçelik' },
    { companyName: 'Avea' },
    { companyName: 'Avea' },
    { companyName: '  ' },
  ];
  const sonuc = oneCikanSirketler(ilanlar, 4);
  assert.deepEqual(
    sonuc.map((s) => [s.ad, s.adet]),
    [
      ['Baykar', 5],
      ['Bosch', 3],
      ['Arçelik', 2],
      ['Avea', 2],
    ],
  );
  assert.equal(sonuc[0].logo, '/l/baykar.png');
  assert.equal(sonuc[1].logo, undefined, 'logosu olmayan şirkete uydurma logo yok');
});

test('yaklaşan son başvurular: geçmiş elenir, en yakın üç, 7 gün kala rose', () => {
  const ilanlar = [
    { id: 1, title: 'Geçmiş', companyName: 'A', applicationDeadline: '2026-12-21' },
    { id: 2, title: 'Bugün', companyName: 'B', applicationDeadline: '2026-12-22' },
    { id: 3, title: 'Yedi gün', companyName: 'C', applicationDeadline: '2026-12-29' },
    { id: 4, title: 'Sekiz gün', companyName: 'D', applicationDeadline: '2026-12-30' },
    { id: 5, title: 'Uzak', companyName: 'E', applicationDeadline: '2027-01-05' },
    { id: 6, title: 'Tarihsiz', companyName: 'F', applicationDeadline: null },
  ];
  const sonuc = yaklasanSonBasvurular(ilanlar, SIMDI, 3);
  assert.deepEqual(sonuc.map((x) => x.ilan.id), [2, 3, 4]);
  assert.deepEqual(sonuc.map((x) => x.yakin), [true, true, false]);
  assert.deepEqual(sonuc.map((x) => [x.gun, x.ay]), [
    ['22', 'ARA'],
    ['29', 'ARA'],
    ['30', 'ARA'],
  ]);
  assert.deepEqual(yaklasanSonBasvurular([ilanlar[0], ilanlar[5]], SIMDI), [], 'veri yoksa liste boş, kart çizilmez');
});

test('bölge sayıları: ülke dağılımından; Tümü yalnız kendi görünümünde; daraltmada sayı yok', () => {
  const countryFacets = [
    { code: 'TR', count: 276 },
    { code: 'DE', count: 100 },
    { code: 'US', count: 17 },
  ];
  assert.deepEqual(bolgeSayilari({ countryFacets, catalogTotal: 276, seciliBolge: 'turkiye', daraltmaVar: false }), {
    tumu: null,
    turkiye: 276,
    yurtdisi: 117,
  });
  assert.deepEqual(bolgeSayilari({ countryFacets, catalogTotal: 400, seciliBolge: 'tumu', daraltmaVar: false }), {
    tumu: 400,
    turkiye: 276,
    yurtdisi: 117,
  });
  assert.deepEqual(bolgeSayilari({ countryFacets, catalogTotal: 276, seciliBolge: 'turkiye', daraltmaVar: true }), {
    tumu: null,
    turkiye: null,
    yurtdisi: null,
  });
  /* Seçili hap listenin "N ilan bulundu" sayısını yazıyor. */
  assert.equal(
    bolgeSayilari({ countryFacets, catalogTotal: 276, seciliBolge: 'turkiye', daraltmaVar: false, seciliSayi: 270 }).turkiye,
    270,
  );
  /* Dağılım gelmediyse sayı uydurulmuyor. */
  assert.deepEqual(bolgeSayilari({ countryFacets: [], catalogTotal: undefined, seciliBolge: 'turkiye', daraltmaVar: false }), {
    tumu: null,
    turkiye: null,
    yurtdisi: null,
  });
});

test('masaüstü üst bölümü yalnız lg ve üstünde; telefonda şerit olduğu gibi', () => {
  assert.match(gorunum, /<div className="hidden space-y-3 lg:block">\s*<div role="search"/);
  assert.match(gorunum, /id="ilan-arama-genis"/);
  assert.match(gorunum, /id="ilan-siralama-genis"/);
  assert.match(gorunum, /ilan bulundu/);
  assert.match(gorunum, /<div ref=\{siralamaCubuguRef\} className="scroll-mt-24">\s*<SirketSeridi\s*sinif="lg:hidden"/);
  /* Üst bölüm şeridin (ve kaydırma hedefinin) önünde: "listeye git" listenin başına iniyor. */
  assert.ok(gorunum.indexOf('id="ilan-arama-genis"') < gorunum.indexOf('sinif="lg:hidden"'));
  /* Başlık kartı masaüstünde görselden kalktı ama h1 DOM'da. */
  assert.match(gorunum, /'pb-2 pt-3 sm:pb-0 sm:pt-0 lg:sr-only'/);
  /* Süzgeç simgesi masaüstü arama kutusunda yok: panel orada hep açık. */
  const ust = gorunum.slice(gorunum.indexOf('id="ilan-arama-genis"'), gorunum.indexOf('id="ilan-siralama-genis"'));
  assert.doesNotMatch(ust, /SlidersHorizontal/);
});

test('/staj-ilanlari süzgeç paneli: sıra, yalnız ilanı olan tür, Ücretli anahtarı; ana sayfa aynı', () => {
  /* Sıra: Çalışma Türü, Şehir, Çalışma Modeli, Alan, Şirket, Üniversite Bölümü; ana sayfada eski sıra. */
  const sira = gorunum.match(/const SIRA:[\s\S]+?\};/);
  assert.ok(sira, 'SIRA haritası yok');
  assert.match(sira[0], /anaGiris\s*\?\s*\{\}/);
  const beklenen = ['tur', 'konum', 'calisma', 'alan', 'sirket', 'bolum', 'tarih', 'donem', 'ozellik'];
  beklenen.forEach((ad, i) => assert.match(sira[0], new RegExp(`${ad}: 'lg:order-${i + 1}'`)));
  assert.match(gorunum, /sinif=\{anaGiris \? 'lg:-order-3' : SIRA\.tur\}/);
  assert.match(gorunum, /sinif=\{anaGiris \? 'lg:-order-1' : SIRA\.konum\}/);
  assert.match(gorunum, /sinif=\{anaGiris \? 'lg:-order-2' : SIRA\.alan\}/);
  assert.match(gorunum, /if \(!gorunur && !\(tur\.masaustundeHep && anaGiris\)\) return null;/);
  assert.match(gorunum, /\{!anaGiris && \(paidCount > 0 \|\| onlyPaid\) && \(\s*<div className="hidden items-center gap-3 px-5 py-3 lg:order-10 lg:flex">/);
  assert.match(gorunum, /role="switch"\s*aria-checked=\{onlyPaid\}/);
  /* Bölge seçimi orta sütunda; panelde ikinci kez çizilmiyor. */
  assert.match(gorunum, /className=\{anaGiris \? 'hidden grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1 lg:grid' : 'hidden'\}/);
});

test('sağ sütun: kartlar yalnız veri varken; şirket sayfası olmadığı için "Tümünü Gör" yok', () => {
  assert.match(gorunum, /\{!anaGiris && sagSutunSirketleri\.length > 0 && \(/);
  assert.match(gorunum, /\{!anaGiris && yaklasanBasvurular\.length > 0 && \(/);
  /* Katalog tamamen yüklenmeden "en çok ilan" denmiyor. */
  assert.match(gorunum, /anaGiris \|\| hasMoreCountriesPage \? \[\] : oneCikanSirketler\(/);
  assert.match(gorunum, /yakin \? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'/);
  const sag = gorunum.slice(gorunum.indexOf('id="one-cikan-sirketler-sag"'), gorunum.indexOf('id="yaklasan-son-basvurular"'));
  assert.doesNotMatch(sag, /Tümünü Gör/);
  /* Son başvuru satırı gerçek bağlantı: orta tuş ve yeni sekme çalışıyor. */
  assert.match(gorunum, /href=\{`\/ilan\/\$\{listingSlug\(ilan\)\}`\}/);
});

test('yatay kart: yeni öğeler yalnız lg ve üstünde, rozet ve eklenme yalnız veride varsa', () => {
  assert.match(kart, /const Y = \(sinif: string\) => \(yatay \? ` \$\{sinif\}` : ''\);/);
  assert.match(kart, /const yeni = yatay && yeniIlanMi\(listing\.postedAt\);/);
  assert.match(kart, /\{yeni && \(\s*<span className="ml-2 hidden [^"]*lg:inline-block">\s*Yeni/);
  assert.match(kart, /<ul aria-label="İlan bilgileri" className="mt-2 hidden flex-wrap items-center gap-1.5 lg:flex">/);
  assert.match(kart, /\{yatay && \(sonBasvuru \|\| eklenme\) && \(\s*<p className="mt-2 hidden flex-wrap/);
  /* Her Y(...) sınıfı lg: önekli: telefonda kart değişmiyor. */
  for (const [, sinif] of kart.matchAll(/Y\('([^']+)'\)/g)) {
    for (const parca of sinif.split(' ')) assert.match(parca, /^lg:/, `telefona sızan sınıf: ${parca}`);
  }
  assert.match(gorunum, /yatay=\{yatayKart\}/);
  assert.match(gorunum, /const yatayKart = !anaGiris && gorunum === 'satir';/);
});
