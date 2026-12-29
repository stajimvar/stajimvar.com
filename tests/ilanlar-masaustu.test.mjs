import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  bolgeSayilari,
  oneCikanSirketler,
  sonBasvuruUyuyorMu,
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

test('son başvuru süzgeci: geçmiş hiçbir güne girmez; tarihsiz ve bozuk ayrı seçenekte', () => {
  const uyan = (secim) =>
    ['2026-12-21', '2026-12-22', '2026-12-29', '2026-12-30', '2027-01-21', '2027-01-22', null, 'bozuk'].filter((t) =>
      sonBasvuruUyuyorMu(t, secim, SIMDI),
    );
  assert.equal(uyan('all').length, 8);
  assert.deepEqual(uyan('7'), ['2026-12-22', '2026-12-29']);
  assert.deepEqual(uyan('30'), ['2026-12-22', '2026-12-29', '2026-12-30', '2027-01-21']);
  assert.deepEqual(uyan('yok'), [null, 'bozuk']);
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
  assert.match(gorunum, /<div className="hidden lg:!mb-0 lg:block">\s*<p className="sr-only">\{sonucSayisi === null \? \(okumaHatasi \? 'İlan sayısı bilinmiyor' : 'İlan sayısı yükleniyor…'\) : `\$\{sonucSayisi\.toLocaleString\('tr-TR'\)\} ilan listeleniyor`\}<\/p>\s*<div className="flex flex-wrap items-center gap-1">\s*<ul aria-label="Bölge"/);
  assert.match(gorunum, /id="ilan-arama-genis"/);
  assert.match(gorunum, /id="ilan-siralama-genis"/);
  assert.equal(gorunum.split('ilan listeleniyor').length, 2, 'sayaç yalnız ekran okuyucuda');
  assert.match(gorunum, /<div ref=\{siralamaCubuguRef\} className="scroll-mt-24">\s*<SirketSeridi\s*(?:\/\*[^*]*\*\/\s*)?sinif="lg:hidden /);
  /* Üst bölüm şeridin (ve kaydırma hedefinin) önünde: "listeye git" listenin başına iniyor. */
  assert.ok(gorunum.indexOf('id="ilan-arama-genis"') < gorunum.indexOf('sinif="lg:hidden '));
  /* Başlık kartı masaüstünde görselden kalktı ama h1 DOM'da. */
  assert.match(gorunum, /'relative -mx-4 px-4 pb-2 pt-4 sm:mx-0 sm:px-0 sm:pb-0 sm:pt-0 lg:sr-only'/);
  /* Tek arama kutusu, sol panelde; orta üst bölümde ikincisi yok. */
  assert.equal(gorunum.split('id="ilan-arama-genis"').length, 2);
  const ustBolum = gorunum.slice(gorunum.indexOf('MASAÜSTÜ ÜST BÖLÜMÜ'), gorunum.indexOf('sinif="lg:hidden '));
  assert.doesNotMatch(ustBolum, /type="search"/);
  assert.ok(gorunum.indexOf('id="ilan-arama-genis"') < gorunum.indexOf('baslik="Bölüm"'), 'arama süzgeç panelinde');
  /* Sıra: haplar, sıralama; eklenme tarihi burada değil, panelde. */
  const yerler = ['aria-label="Bölge"', 'id="ilan-siralama-genis"'].map((x) => ustBolum.indexOf(x));
  assert.ok(yerler[0] > 0 && yerler[0] < yerler[1], `sıra: ${yerler}`);
  assert.doesNotMatch(ustBolum, /setDateRange/);
});

test('/staj-ilanlari süzgeç paneli: sıra, yalnız ilanı olan tür, Ücretli anahtarı; ana sayfa aynı', () => {
  /* Sıra: Çalışma Türü, Şehir, Çalışma Modeli, Üniversite Bölümü; ötekiler "Daha fazla filtre"nin arkasında. Ana sayfada eski sıra. */
  const sira = gorunum.match(/const SIRA:[\s\S]+?\};/);
  assert.ok(sira, 'SIRA haritası yok');
  assert.match(sira[0], /anaGiris\s*\?\s*\{\}/);
  const beklenen = ['tur', 'konum', 'calisma', 'bolum'];
  beklenen.forEach((ad, i) => assert.match(sira[0], new RegExp(`${ad}: 'lg:order-${i + 1}'`)));
  for (const [ad, n] of [['alan', 6], ['sirket', 7], ['donem', 9], ['ozellik', 10]]) {
    assert.match(sira[0], new RegExp(`${ad}: dahaFazlaFiltre \\? 'lg:order-${n}' : 'lg:hidden'`));
  }
  /* Eklenme tarihi panelde, bütün seçenekleriyle; Son Başvuru Tarihi ayrı ve hemen altında. */
  assert.match(sira[0], /tarih: dahaFazlaFiltre \? 'lg:order-8' : 'lg:hidden'/);
  const tarih = gorunum.slice(gorunum.indexOf('<FiltreBlogu baslik="Tarih"'), gorunum.indexOf('<FiltreBlogu baslik="Son Başvuru Tarihi"'));
  assert.match(tarih, /masaustuBaslik=\{anaGiris \? undefined : 'Eklenme Tarihi'\}/);
  for (const id of ['all', '1', '3', '7', '30']) assert.ok(tarih.includes(`{ id: '${id}', etiket:`), id);
  assert.match(tarih, /adet=\{genisEkran \? zamanSayilari\?\.eklenme\[a\.id\] : undefined\}/);
  assert.match(gorunum, /masaustuBaslik=\{anaGiris \? 'Alan \/ Departman' : 'Sektör'\}/);
  assert.match(gorunum, /\{!anaGiris && \(\s*<FiltreBlogu baslik="Son Başvuru Tarihi"[^>]*\/>\} varsayilanAcik=\{false\} sinif=\{dahaFazlaFiltre \? 'hidden lg:order-8 lg:block' : 'hidden'\}>/);
  assert.match(gorunum, /sinif=\{anaGiris \? 'lg:-order-3' : SIRA\.tur\}/);
  assert.match(gorunum, /sinif=\{anaGiris \? 'lg:-order-1' : SIRA\.konum\}/);
  assert.match(gorunum, /sinif=\{anaGiris \? 'lg:-order-2' : SIRA\.alan\}/);
  assert.match(gorunum, /if \(!gorunur && !\(tur\.masaustundeHep && anaGiris\)\) return null;/);
  assert.match(gorunum, /\{!anaGiris && dahaFazlaFiltre && \(paidCount > 0 \|\| onlyPaid\) && \(\s*<div className="hidden items-center gap-3 px-5 py-3 lg:order-11 lg:flex">/);
  assert.match(gorunum, /role="switch"\s*aria-checked=\{onlyPaid\}/);
  /* Bölge seçimi orta sütunda; panelde ikinci kez çizilmiyor. */
  assert.match(gorunum, /className=\{anaGiris \? 'hidden grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1 lg:grid' : 'hidden'\}/);
});

test('son başvuru süzgeci sayılıyor, temizleniyor; rozet panelin bütün süzgeçlerini kapsıyor', () => {
  assert.match(gorunum.match(/const acikSuzgecSayisi =[\s\S]+?;\n/)[0], /sonBasvuruSecimi !== 'all'/);
  assert.match(gorunum.match(/const suzgecleriTemizle = \(\) => \{[\s\S]+?\n {2}\};/)[0], /setSonBasvuruSecimi\('all'\)/);
  const panel = gorunum.match(/const panelSuzgecSayisi =[\s\S]+?;\n/)[0];
  for (const parca of ['ilanTipleri.length', 'acikBolumler.length', 'searchQuery.trim()']) assert.ok(panel.includes(parca), parca);
  const temizle = gorunum.match(/const paneliTemizle = \(\) => \{[\s\S]+?\n {2}\};/)[0];
  assert.match(temizle, /suzgecleriTemizle\(\)/);
  assert.match(temizle, /setSearchQuery\(''\)/);
  assert.match(temizle, /bolumSec\(''\)/);
  /* Kayıtlı arama son başvuruyu bilmiyor: seçiliyken "kaydet" yok (alan ile aynı kural). */
  assert.match(gorunum, /onToast && \(anaGiris \|\| !genisEkran\) && seciliAlanlar\.length === 0 && sonBasvuruSecimi === 'all' && !uygunAcik && \(/);
});

test('"Sana Uygun" hapı: yalnız girişli öğrenciye, Yurt Dışı ile sıralama arasında, yerinde süzüyor', () => {
  assert.match(gorunum, /const uygunHapiVar = Boolean\(giris && student\?\.id && !kendiSirketId\);/);
  const ust = gorunum.slice(gorunum.indexOf('MASAÜSTÜ ÜST BÖLÜMÜ'), gorunum.indexOf('sinif="lg:hidden '));
  const yerler = ['aria-label="Bölge"', 'aria-label="Sana Uygun İlanlar"', 'id="ilan-siralama-genis"'].map((x) => ust.indexOf(x));
  assert.ok(yerler[0] > 0 && yerler[0] < yerler[1] && yerler[1] < yerler[2], `sıra: ${yerler}`);
  assert.match(ust, /\{uygunHapiVar && \(/);
  assert.match(ust, /aria-pressed=\{uygunAcik\}/);
  assert.match(ust, /setUygunSecili\(\(o\) => !o\)/, 'tekrar basınca kapanıyor');
  /* Sağ sütundaki kart kalktı: aynı şey iki yerde yok. */
  assert.equal(gorunum.split('aria-label="Sana Uygun İlanlar"').length, 2);
  /* Sayılıyor, temizleniyor, boş sonuç ekranında adıyla kaldırılıyor; kayıtlı arama onu bilmiyor. */
  assert.match(gorunum.match(/const acikSuzgecSayisi =[\s\S]+?;\n/)[0], /uygunAcik \? 1 : 0/);
  assert.match(gorunum.match(/const suzgecleriTemizle = \(\) => \{[\s\S]+?\n {2}\};/)[0], /setUygunSecili\(false\)/);
  assert.match(gorunum, /ekle\(uygunAcik, UYGUN_ETIKETI, 'uygun'/);
  /* Profil yetersizken "ilan yok" değil, neden yazılı. */
  assert.match(gorunum, /\{uygunAcik && !uygunluk \? \(/);
  assert.match(gorunum, /bölümün ya da şehrin gerekli/);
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

test('tek görünüm liste: ızgara ve geçiş düğmesi yok, eski seçim yok sayılıyor', () => {
  assert.doesNotMatch(gorunum, /etiket: '(Izgara|Liste) görünümü'|aria-label="Görünüm"|izgaraGorunumu|IZGARA_LISTESI|gorunumSec/);
  assert.doesNotMatch(gorunum, /getItem\('stajimvar:ilan-gorunumu'\)|setItem\('stajimvar:ilan-gorunumu'/);
  assert.match(gorunum, /removeItem\('stajimvar:ilan-gorunumu'\)/);
  /* Görünen sayı yalnız seçili hap onu yazmıyorken (süzgeç ya da şirket seçili). */
  assert.match(gorunum, /\{\(bolgeSayi\[seciliBolge as IlanBolgesi\] \?\? null\) === null && sonucSayisi !== null && !\(uygunAcik && !uygunluk\) && \(/);
  /* "Sana Uygun" ve sıralama tek grup; sayı ile kaydet alttaki satırda, boşsa satır yok. */
  assert.match(gorunum, /<div className="flex min-w-0 grow flex-wrap items-center justify-end gap-1">\s*\{uygunHapiVar && \(/);
  assert.match(gorunum, /<div className="flex w-full flex-wrap items-center justify-end gap-1 empty:hidden">/);
  /* Tek satıra sığsın: haplarda simge yok, sıralama 44x44 simge; seçili sıralama adında ve renginde. */
  const satir = gorunum.slice(gorunum.indexOf('MASAÜSTÜ ÜST BÖLÜMÜ'), gorunum.indexOf('Kaydırma hedefi şeridi'));
  assert.doesNotMatch(satir, /TurkiyeBayragi|<Globe|<Target/);
  assert.match(satir, /inline-flex h-11 w-11 shrink-0/);
  assert.equal(satir.split('`Sırala: ${SIRALAMA_SECENEKLERI.find((x) => x.deger === sortBy)?.kisa}`').length, 3);
  assert.match(satir, /sortBy === VARSAYILAN_SIRALAMA \? '[^']+' : 'border-blue-600 bg-blue-50 text-blue-700'/);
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
  assert.match(gorunum, /yatay=\{!anaGiris\}/);
});

test('telefonda "Senin İçin" hapı masaüstüyle aynı durumu kullanıyor; bölge hapı görünümden çıkarıyor', () => {
  assert.match(gorunum, /uygun=\{uygunHapiVar \? \{ acik: uygunAcik, onDegis: \(\) => setUygunSecili\(\(o\) => !o\) \} : undefined\}/);
  assert.match(gorunum, /onBolge=\{\(b\) => \{\s*setUygunSecili\(false\);\s*bolgeSec\(b\);/);
  assert.match(gorunum, /uygunAcik && uygunluk \? 'Profiline uygun ilanlar\.' : giris\.kisa/);
  const serit = readFileSync(new URL('../src/components/SirketSeridi.tsx', import.meta.url), 'utf8');
  assert.match(serit, /\{uygun && \(\s*<li>/, 'girişsiz ziyaretçide çizilmiyor');
  assert.match(serit, /secili=\{uygun\.acik\}/);
  assert.match(serit, /aktif && onCevir && !uygun\?\.acik/);
  /* Kısa görünen ad, erişilebilir tam ad. */
  assert.match(serit, /uygun && b\.id === 'tumu'\s*\? 'Tümü'/);
  assert.match(serit, /tamAd: 'Tüm ilanlar'/);
  /* Aynı süzgeç telefonda ikinci kez (etkin filtre çipi) çizilmiyor. */
  assert.match(gorunum, /f\.etiket === UYGUN_ETIKETI \? 'max-lg:hidden'/);
});
