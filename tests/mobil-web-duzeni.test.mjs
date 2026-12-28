import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Telefondaki web sitesi masaüstü düzenine yetişti (21 Aralık 2026). */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Topluluk: telefonda ikinci paylaşımdan sonra tanışabileceğin kişiler; kulüpler daha aşağıda', () => {
  const agim = oku('src/components/sosyal/AgimSayfasi.tsx');
  assert.match(agim, /const mobilOneriler = !genisEkran && bolum === 'akis' \? \(\s*<OneriSeridi/);
  assert.match(agim, /\{sira === Math\.min\(1, gosterilenAkis\.length - 1\) && mobilOneriler\}/);
  /* Kulüpler şeritle yığılmıyor: beşinciden sonra ya da akış kısaysa sayfanın sonunda. */
  assert.match(agim, /const kulupSirasi = genisEkran \? 0 : 4;/);
  assert.match(agim, /\{sira === kulupSirasi && kulupSatiri\}/);
  assert.match(agim, /bolum !== 'kesfet' && !uyelerOkunuyor && !kuluplerAkista && kulupSatiri && <div className="pt-3">\{kulupSatiri\}<\/div>\}/);
});

test('Profiller: geniş ekran altında "Hakkında" sekmesi sağ sütun kartlarını gösteriyor', () => {
  const sahip = oku('src/components/sosyal/SosyalProfilSayfasi.tsx');
  assert.match(sahip, /React\.useContext\(ProfilHakkindaIcerigi\)/);
  assert.match(sahip, /t\.id === 'hakkinda' \? 'xl:hidden' : ''/);
  assert.match(oku('src/components/StudentProfileView.tsx'), /<ProfilHakkindaIcerigi\.Provider value=\{yanKartlar\}>/);
  const ziyaretci = oku('src/components/sosyal/SosyalProfilGorunumu.tsx');
  assert.match(ziyaretci, /<ZiyaretciYanSutun profil=\{profil\} onNavigate=\{onNavigate\} yetenekler=\{yetenekler\} \/>/);
});

test('Ana sayfa: telefonda da vitrin; tek sütunda sıralı', () => {
  const app = oku('src/App.tsx');
  assert.match(app, /const anaSayfaVitriniGoster = kabukRolu === 'student' && temizYol === '\/' && !stajIlanlariAdresi;/);
  const vitrin = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
  assert.match(vitrin, /grid grid-cols-1 gap-3 pt-3 lg:grid-cols-\[minmax\(0,3fr\)_minmax\(300px,1fr\)\]/);
  for (const sira of ['order-1', 'order-2', 'order-3', 'order-4', 'order-5', 'order-6', 'order-7', 'order-8', 'order-9']) assert.ok(vitrin.includes(sira), sira);
});

test('Ana sayfa telefonda: pano → arama → kategori ızgarası → öne çıkan ilanlar → profil kartı', () => {
  const vitrin = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
  const kod = vitrin.replace(/\/\*[\s\S]*?\*\//g, '');
  const sira = (desen) => {
    const m = kod.match(desen);
    assert.ok(m, String(desen));
    return m[1];
  };
  assert.equal(sira(/className="(order-\d+) min-w-0 lg:order-none">\s*<AnaSayfaPanosu/), 'order-1');
  assert.equal(sira(/className="(order-\d+) min-w-0 lg:hidden">\s*<AramaKutusu/), 'order-2');
  assert.equal(sira(/className="(order-\d+) -mt-1 min-w-0 lg:hidden">\s*<KategoriIzgarasi/), 'order-3');
  assert.equal(sira(/className="(order-\d+) -mt-1 flex min-w-0 flex-col md:order-none md:mt-0 \[&>section\]:flex-1">\s*<OneCikanIlanlar/), 'order-4');
  assert.match(kod, /className="contents md:order-4 md:-mt-1 md:grid/);
  /* Karşılama / profil kartı: iki dalda da aynı sıra, öne çıkan ilanların altında. */
  assert.equal((kod.match(/<div className="order-5 min-w-0 lg:order-none">/g) ?? []).length, 2);
  assert.doesNotMatch(kod, /<div className="order-4 min-w-0 lg:order-none">/);
  assert.equal(sira(/className="(order-\d+) min-w-0 max-sm:contents lg:order-none">\s*<BannerSirasi/), 'order-6');
  assert.equal(sira(/className="(order-\d+) flex min-w-0 flex-col md:order-none \[&>section\]:flex-1">\s*<KariyeriniGelistir/), 'order-7');
  assert.equal(sira(/className="(order-\d+) min-w-0 max-sm:contents lg:order-none">\s*<Duyurular/), 'order-8');
  assert.equal(sira(/className=\{`(order-\d+) flex min-w-0 flex-1 flex-col lg:order-none \[&>section\]:flex-1 [^`]*`\}>\s*<KariyerTakvimi/), 'order-9');
  /* `sm` altı (28 Aralık 2026): "Takip ettiklerin" kategorilerin (3), banner'lar ilanların, rehberin ve takvimin altında. */
  assert.match(kod, /BANNER_TELEFON_SIRASI = \['max-sm:order-6', 'max-sm:order-8', 'max-sm:order-10'\]/);
  assert.match(kod, /shadow-sm max-sm:order-3 /);
  assert.equal((kod.match(/<BannerSirasi /g) ?? []).length, 1, 'aynı görsel iki kez çiziliyor');
  /* Sayılı kartlar yalnız geniş ekranda; ızgara ve arama yalnız dar ekranda — ikisi aynı anda yok. */
  assert.match(kod, /<div className="hidden min-w-0 lg:block">\s*<KategoriKartlari/);
});

test('Ana sayfa arama kutusu ilan listesinin gerçek aramasına gidiyor', () => {
  const vitrin = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
  assert.match(vitrin, /role="search"\s+action="\/staj-ilanlari"\s+method="get"/);
  assert.match(vitrin, /name="q"/);
  assert.match(vitrin, /placeholder="Staj, burs veya şirket ara"/);
  /* Süzgeç düğmesi: gerçek <a>, ilan listesine gider, 44 px hedef. */
  const bas = vitrin.indexOf('const AramaKutusu');
  const blok = vitrin.slice(bas, vitrin.indexOf('const KategoriIzgarasi', bas));
  assert.match(blok, /<a\s+href="\/staj-ilanlari\?suzgec=1"\s+onClick=\{tik\('\/staj-ilanlari\?suzgec=1'\)\}\s+aria-label="Süzgeçler"/);
  /* Liste ?suzgec=1 ile paneli açık başlatıyor, kapanınca parametreyi siliyor. */
  const liste = oku('src/components/MatchedInternshipsView.tsx');
  assert.match(liste, /useState<boolean>\(\s*\(\) => typeof window !== 'undefined' && new URLSearchParams\(window\.location\.search\)\.get\('suzgec'\) === '1',/);
  assert.match(liste, /searchParams\.delete\('suzgec'\);\s*window\.history\.replaceState\(/);
  assert.match(blok, /grid h-11 w-11/);
  assert.match(blok, /block min-h-11 w-full rounded-full[^`]*text-sm /);
  assert.match(blok, /<SlidersHorizontal className="h-5 w-5" aria-hidden \/>/);
  assert.match(blok, /absolute right-14 top-1\/2 h-6 w-px/);
  const app = oku('src/App.tsx');
  assert.match(app, /onAra=\{\(q\) => \{\s*setAramaTerimi\(q\);\s*navigate\(aramaAdresi\('\/staj-ilanlari', '', q\)\);/);
});

test('Ana sayfa kategori ızgarası: sayı yok, her kutucuk gerçek rota, uydurma kategori yok', () => {
  const vitrin = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
  const bas = vitrin.indexOf('const KategoriIzgarasi');
  const blok = vitrin.slice(bas, vitrin.indexOf('/* Sağ sütun', bas));
  assert.match(blok, /grid grid-cols-\[minmax\(0,1fr\)_minmax\(0,1fr\)_minmax\(0,1\.15fr\)\]/);
  /* Sıra: Staj İlanları, Yurt Dışı, Burslar / Programlar, Yarışmalar, Tüm Fırsatlar. */
  const etiketler = [...blok.matchAll(/etiket: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(etiketler, ['Staj İlanları', 'Yurt Dışı', 'Burslar', 'Programlar', 'Yarışmalar', 'Tüm Fırsatlar']);
  assert.doesNotMatch(blok, /kategori=kariyer-etkinlikleri'|'Etkinlikler'/);
  /* Tek satır kutucuk: 44 px dokunma hedefi, ikon ve etiket yan yana, etiket kesilmez. */
  assert.match(blok, /flex min-h-11 items-center justify-center gap-0\.5 rounded-full border text-center/);
  assert.match(blok, /whitespace-nowrap text-\[13px\] font-semibold/);
  assert.doesNotMatch(blok, /truncate|flex-col items-center/);
  /* Altı hap tek açık mavi kapta; Staj İlanları dolu mavi. */
  assert.match(blok, /<nav [^>]*rounded-3xl border border-blue-100 bg-blue-50/);
  assert.match(blok, /etiket: 'Staj İlanları'[^}]*bg-blue-600 text-white/);
  assert.match(blok, /\.filter\(\(k\) => k\.var\)/);
  for (const href of [
    "'/staj-ilanlari'",
    "'/staj-ilanlari?bolge=yurtdisi'",
    "'/firsatlar?kategori=burslar'",
    "'/firsatlar?kategori=programlar'",
    "'/firsatlar?kategori=yarismalar'",
    "'/firsatlar'",
  ])
    assert.ok(blok.includes(`href: ${href}`), href);
  assert.doesNotMatch(blok, /İş İlanları|sayi\(/);
  assert.match(blok, /ODAK_HALKASI/);
});
