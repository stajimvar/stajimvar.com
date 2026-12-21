import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Telefondaki web sitesi masaüstü düzenine yetişti (21 Aralık 2026). */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Topluluk: telefonda ikinci paylaşımdan sonra kulüpler ve tanışabileceğin kişiler', () => {
  const agim = oku('src/components/sosyal/AgimSayfasi.tsx');
  assert.match(agim, /const mobilOneriler = !genisEkran \? \(/);
  assert.match(agim, /\{sira === Math\.min\(1, gosterilenAkis\.length - 1\) && mobilOneriler\}/);
});

test('Profiller: geniş ekran altında "Hakkında" sekmesi sağ sütun kartlarını gösteriyor', () => {
  const sahip = oku('src/components/sosyal/SosyalProfilSayfasi.tsx');
  assert.match(sahip, /React\.useContext\(ProfilHakkindaIcerigi\)/);
  assert.match(sahip, /t\.id === 'hakkinda' \? 'xl:hidden' : ''/);
  assert.match(oku('src/components/StudentProfileView.tsx'), /<ProfilHakkindaIcerigi\.Provider value=\{yanKartlar\}>/);
  const ziyaretci = oku('src/components/sosyal/SosyalProfilGorunumu.tsx');
  assert.match(ziyaretci, /<ZiyaretciYanSutun profil=\{profil\} onNavigate=\{onNavigate\} \/>/);
});

test('Ana sayfa: telefonda da vitrin; tek sütunda sıralı', () => {
  const app = oku('src/App.tsx');
  assert.match(app, /const anaSayfaVitriniGoster = kabukRolu === 'student' && temizYol === '\/' && !stajIlanlariAdresi;/);
  const vitrin = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
  assert.match(vitrin, /grid grid-cols-1 gap-3 pt-3 lg:grid-cols-\[minmax\(0,3fr\)_minmax\(300px,1fr\)\]/);
  for (const sira of ['order-1', 'order-2', 'order-3', 'order-4', 'order-5', 'order-6', 'order-7', 'order-8', 'order-9']) assert.ok(vitrin.includes(sira), sira);
});

test('Ana sayfa telefonda: pano → arama → kategori ızgarası → profil kartı → öne çıkan ilanlar', () => {
  const vitrin = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
  const kod = vitrin.replace(/\/\*[\s\S]*?\*\//g, '');
  const sira = (desen) => {
    const m = kod.match(desen);
    assert.ok(m, String(desen));
    return m[1];
  };
  assert.equal(sira(/className="(order-\d+) min-w-0 lg:order-none">\s*<AnaSayfaPanosu/), 'order-1');
  assert.equal(sira(/className="(order-\d+) min-w-0 lg:hidden">\s*<AramaKutusu/), 'order-2');
  assert.equal(sira(/className="(order-\d+) min-w-0 lg:hidden">\s*<KategoriIzgarasi/), 'order-3');
  /* Karşılama / profil kartı: iki dalda da aynı sıra. */
  assert.equal((kod.match(/<div className="order-4 min-w-0 lg:order-none">/g) ?? []).length, 2);
  assert.equal(sira(/className="(order-\d+) flex min-w-0 flex-col md:order-none \[&>section\]:flex-1">\s*<OneCikanIlanlar/), 'order-5');
  assert.equal(sira(/className="(order-\d+) min-w-0 lg:order-none">\s*<BannerSirasi/), 'order-6');
  assert.equal(sira(/className="(order-\d+) flex min-w-0 flex-col md:order-none \[&>section\]:flex-1">\s*<KariyeriniGelistir/), 'order-7');
  assert.equal(sira(/className="(order-\d+) min-w-0 lg:order-none">\s*<Duyurular/), 'order-8');
  assert.equal(sira(/className="(order-\d+) flex min-w-0 flex-1 flex-col lg:order-none \[&>section\]:flex-1">\s*<KariyerTakvimi/), 'order-9');
  /* Sayılı kartlar yalnız geniş ekranda; ızgara ve arama yalnız dar ekranda — ikisi aynı anda yok. */
  assert.match(kod, /<div className="hidden min-w-0 lg:block">\s*<KategoriKartlari/);
});

test('Ana sayfa arama kutusu ilan listesinin gerçek aramasına gidiyor', () => {
  const vitrin = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
  assert.match(vitrin, /role="search"\s+action="\/staj-ilanlari"\s+method="get"/);
  assert.match(vitrin, /name="q"/);
  assert.match(vitrin, /placeholder="Staj, burs veya şirket ara"/);
  const app = oku('src/App.tsx');
  assert.match(app, /onAra=\{\(q\) => \{\s*setAramaTerimi\(q\);\s*navigate\(aramaAdresi\('\/staj-ilanlari', '', q\)\);/);
});

test('Ana sayfa kategori ızgarası: sayı yok, her kutucuk gerçek rota, uydurma kategori yok', () => {
  const vitrin = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
  const bas = vitrin.indexOf('const KategoriIzgarasi');
  const blok = vitrin.slice(bas, vitrin.indexOf('/* Sağ sütun', bas));
  assert.match(blok, /grid grid-cols-4/);
  for (const href of [
    "'/staj-ilanlari'",
    "'/staj-ilanlari?bolge=yurtdisi'",
    "'/firsatlar?kategori=burslar'",
    "'/firsatlar?kategori=programlar'",
    "'/firsatlar?kategori=yarismalar'",
    "'/firsatlar?kategori=kariyer-etkinlikleri'",
    "'/firsatlar'",
  ])
    assert.ok(blok.includes(`href: ${href}`), href);
  assert.doesNotMatch(blok, /İş İlanları|sayi\(/);
  assert.match(blok, /min-h-11/);
  assert.match(blok, /ODAK_HALKASI/);
});
