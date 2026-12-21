import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

/*
  TEK KABUK — ŞİRKET HESABI (kullanıcı kararı, 18 Eylül 2026)

  Ayrı işveren paneli kalktı. Şirket hesabı öğrenciyle AYNI kabuğu
  (Header + alt menü İlanlar · Başvuranlar · Ağım · Rehber · Profil)
  kullanıyor; İlanlar, Başvuranlar ve Profil şirketin kendi ekranlarına
  gidiyor, Ağım dürüst boş durum.

  FIRSATLAR ŞİRKETTE YOK (kullanıcı kararı, 18 Eylül 2026): salt okunur
  burs listesinin şirkete işi yoktu; o yer Başvuranlar oldu ve
  Başvuranlar İlanlar'ın içindeki bölümlü kontrolden çıkıp kendi sekmesi
  oldu. Öğrenci kabuğu DEĞİŞMEDİ.

  Bu testler kaynak üzerinden okuyor: bileşenler oturum ve Supabase
  istemcisi istiyor, jsdom kurulu değil. Ölçülen şey, kabuğun ve
  sekmelerin doğru koşula bağlı olması; tarayıcı ölçümü ayrı yapıldı
  (src/dev/SirketPanelDevFixture + Playwright).
*/

const oku = (yol) => readFileSync(yol, 'utf8');
const APP = oku('src/App.tsx');
const HEADER = oku('src/components/Header.tsx');
const FIRSATLAR = oku('src/components/OpportunitiesPage.tsx');
const REHBER = oku('src/components/RehberMerkezi.tsx');
const KIMLIK = oku('src/sirket/SirketKimlikKarti.tsx');

test('şirket ekranları ortak kabukta; eski kabuk ve eski portal sekmeleri yok', () => {
  /* Eski tam sayfa kabuk silindi. */
  assert.equal(existsSync('src/sirket/SirketKabugu.tsx'), false, 'SirketKabugu geri gelmiş');
  assert.doesNotMatch(APP, /SirketKabugu/);

  /* Panel öteki sayfalar gibi icerikSayfasi (Header + alt menü) içinde. */
  assert.match(APP, /icerikSayfasi\(\s*<main className=\{anaAlanSinifi\}>\s*<SirketPaneli/);
  /* Kabuk rolü gerçek oturum rolünden; Header'a bu gidiyor. */
  assert.match(APP, /const kabukRolu: 'student' \| 'company' = session\?\.role === 'company' \? 'company' : 'student';/);
  assert.match(APP, /userRole=\{kabukRolu\}/);
  /* Eski /sirket (Genel) → /sirket/ilanlar; öğrenci görünümüne geçiş düğmesi şirkette yok. */
  assert.match(APP, /if \(temizYol === '\/sirket'\) \{\s*navigate\('\/sirket\/ilanlar', \{ degistir: true \}\);/);
  assert.match(APP, /onDunyaDegistir=\{kabukRolu === 'company' \? undefined : sirketDunyasinaGec\}/);
  /* Şirket için /  ve /cv kendi karşılıklarına. */
  assert.match(APP, /if \(temizYol === '\/' \|\| temizYol === '\/sirket'( \|\| temizYol === '\/isveren\/ilan-ver')?\) \{?\s*navigate\('\/sirket\/ilanlar', \{ degistir: true \}\);/);
  assert.match(APP, /navigate\('\/sirket\/profil', \{ degistir: true \}\)/);

  /*
    Header: şirket alt menüsü DÖRT sekme (28 Eylül 2026, kullanıcı
    kararı); önce beşti ve "Takipçiler" oradaydı. Liste kaybolmadı:
    kapısı Şirketim'deki "N takipçi" sayacı ve geniş ekrandaki sekme.
    `/agim` adresi duruyor, bu yüzden aşağıdaki masaüstü listesi
    DEĞİŞMEDİ — paylaşılmış bağlantılar kırılmıyor.
  */
  const altCubuk = HEADER.slice(HEADER.indexOf('aria-label="Mobil Alt Şirket Navigasyon"'));
  const hrefler = [...altCubuk.matchAll(/href="([^"]+)"/g)].map((e) => e[1]);
  /* 10 Kasım 2026 (kullanıcı isteği): Adaylar beşinci sekme; beş sekme 320/360 px'te ölçülmüştü. */
  assert.deepEqual(hrefler, ['/sirket/ilanlar', '/sirket/basvuranlar', '/sirket/adaylar', '/rehber', '/sirket/profil']);
  /*
    Masaüstü şirket sekmeleri: İlanlar, Başvurular, Rehber (11 Ekim 2026'da
    Takipçiler kalktı; Profil sağdaki hesap bağlantısında). `/agim` adresi
    yerinde, paylaşılmış bağlantılar kırılmıyor.
  */
  const masaustu = HEADER.slice(HEADER.indexOf('id="nav-tab-sirket-ilanlar"'), HEADER.indexOf('id="nav-tab-sirket-rehber"'));
  assert.deepEqual([...masaustu.matchAll(/href="([^"]+)"/g)].map((e) => e[1]), ['/sirket/ilanlar', '/sirket/basvuranlar', '/sirket/adaylar']);
  assert.doesNotMatch(HEADER, /id="nav-tab-sirket-agim"/);
  assert.doesNotMatch(HEADER, /nav-tab-sirket-firsatlar/);
  /* Aktiflik: Başvuranlar kendi kümesinde, İlanlar kümesinden çıktı — iki sekme birden yanmasın. */
  assert.ok(HEADER.includes("const sirketIlanlarindaMi = \/^\\/sirket\\/(ilanlar|ilan)(\\/|$)\/.test(bulunulanYol);"), 'İlanlar kümesi basvuranlar içermemeli');
  /*
    6 Ekim 2026: keşfin girişi Şirketim'deki "Adayları keşfet". Keşif
    (/sirket/adaylar) ve aday profili (/sirket/aday/<id>) Şirketim'i
    yakıyor; Başvurular yalnız kendi adresinde.
  */
  assert.ok(HEADER.includes("const sirketBasvuranlarindaMi = \/^\\/sirket\\/basvuranlar(\\/|$)\/.test(bulunulanYol);"), 'Başvurular kendi kümesi');
  /* 10 Kasım 2026 (kullanıcı isteği): keşif ve aday profili kendi Adaylar sekmesini yakıyor. */
  assert.ok(HEADER.includes("const sirketProfilindeMi = \/^\\/sirket\\/profil(\\/|$)\/.test(bulunulanYol);"), 'Şirketim yalnız profil');
  assert.ok(HEADER.includes("const sirketAdaylardaMi = \/^\\/sirket\\/(adaylar|aday)(\\/|$)\/.test(bulunulanYol);"), 'keşif Adaylar kümesinde');
  /* Davranış: kümeler ayrık — hiçbir yolda iki sekme birden yanmıyor. */
  const kume = (ad) => new RegExp(HEADER.match(new RegExp('const ' + ad + ' = \\/(.+)\\/\\.test\\(bulunulanYol\\);'))[1]);
  const [ilan, basvuru, profil, aday] = ['sirketIlanlarindaMi', 'sirketBasvuranlarindaMi', 'sirketProfilindeMi', 'sirketAdaylardaMi'].map(kume);
  for (const [yol, beklenen] of [
    ['/sirket/basvuranlar', 'basvuru'],
    ['/sirket/basvuranlar?aday=x', 'basvuru'],
    ['/sirket/adaylar', 'aday'],
    ['/sirket/adaylar?tur=is', 'aday'],
    ['/sirket/aday/123', 'aday'],
    ['/sirket/profil', 'profil'],
    ['/sirket/ilanlar', 'ilan'],
  ]) {
    const yanan = [['ilan', ilan], ['basvuru', basvuru], ['profil', profil], ['aday', aday]]
      .filter(([, r]) => r.test(yol.split('?')[0]))
      .map(([a]) => a);
    assert.deepEqual(yanan, [beklenen], yol);
  }
  /* Adlar: İlanlar · Başvurular · Adaylar · Rehber · Şirketim. */
  const etiketler = [...altCubuk.matchAll(/<span className=\{altMenuYazisi\([^)]*\)\}>([^<]+)<\/span>/g)].map((e) => e[1]);
  assert.deepEqual(etiketler, ['İlanlar', 'Başvurular', 'Adaylar', 'Rehber', 'Şirketim']);
  /* Her sekme ayrı ikon: aynı simge iki kez çizilirse ikisi ayırt edilemez. */
  const ikonlar = [...altCubuk.matchAll(/<span className=\{altMenuIkonu\([^)]*\)\}>\s*<(\w+) /g)].map((e) => e[1]);
  assert.equal(new Set(ikonlar).size, 5, `alt çubukta aynı ikon iki kez: ${ikonlar}`);
  const kod = HEADER.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const iz of ['nav-company-kanban', '%80+ Uyum', 'companyDropdownOpen', 'Şirket Portalından Çıkış', 'Kanban']) {
    assert.ok(!kod.includes(iz), `${iz} hâlâ Header'da`);
  }
  /* "İŞVEREN" rozeti korunuyor; masaüstünde hesap bağlantısı /sirket/profil. */
  assert.match(HEADER, /\{sirketKabugu && \(\s*<span[^>]*font-mono[^>]*>\s*İşveren/);
  assert.match(HEADER, /data-testid="header-sirket-hesabi"/);
  /* Öğrenci alt menüsü (21 Aralık 2026): Ana Sayfa · İlanlar · Topluluk · Rehber. */
  const ogrenci = HEADER.slice(HEADER.indexOf('aria-label="Mobil Alt Navigasyon"'), HEADER.indexOf('aria-label="Mobil Alt Şirket Navigasyon"'));
  assert.deepEqual([...ogrenci.matchAll(/href="([^"]+)"/g)].map((e) => e[1]), ['/', '/staj-ilanlari', '/baglantilar', '/rehber']);
});

test('şirket sekmeleri dürüst: Fırsatlar şirkette yok, Başvuranlar tam sayfa, Ağım tek boş kart, Rehber şirket yazısı üstte', () => {
  /*
    Fırsatlar: şirket sekiz liste adresinden Başvuranlar'a alınıyor ve
    OpportunitiesPage şirkette hiç çizilmiyor — `saltOkunur` App'ten
    artık geçilmiyor (prop bileşende duruyor, dal silinmedi).
  */
  assert.match(APP, /else if \(FIRSAT_LISTE_YOLLARI\.has\(temizYol\)\) navigate\('\/sirket\/basvuranlar', \{ degistir: true \}\);/);
  assert.match(APP, /if \(FIRSAT_LISTE_YOLLARI\.has\(temizYol\)\) \{[\s\S]*?if \(kabukRolu === 'company'\) return null;/);
  assert.doesNotMatch(APP, /saltOkunur=/);
  assert.match(FIRSATLAR, /saltOkunur\?: boolean/);
  /* Öğrenci /firsatlar'a hâlâ Header'dan gidiyor (regresyon yok). */
  assert.match(APP, /onOpenOpportunities=\{\(\) => navigate\('\/firsatlar'\)\}/);

  /*
    Başvuranlar kendi sayfası: İlanlar sekmesinde bölümlü kontrol yok,
    sayfanın h1'i "Başvuranlar", karttaki "Adaylar" düğmesi ?ilan= ile
    oraya gidiyor.
  */
  const PANEL = oku('src/sirket/SirketPaneli.tsx');
  assert.doesNotMatch(PANEL, /import \{ Tabs \}/);
  assert.doesNotMatch(PANEL, /<Tabs/);
  assert.match(PANEL, /if \(gorunum === 'basvuranlar'\) \{\s*return \(\s*<Basvuranlar/);
  /*
    Başlık 27 Eylül 2026'da ekrandan kaldırılıp `sr-only` yapılmıştı;
    6 Ekim 2026 onaylı tasarımda yeniden GÖRÜNÜR: "Başvuranlar".
  */
  assert.match(PANEL, /<h1[^>]*>\s*Başvuranlar\s*<\/h1>/);
  assert.doesNotMatch(PANEL, /<h1 className="sr-only">/);
  assert.match(PANEL, /<h1[^>]*>\s*İlanlarım\s*<\/h1>/);
  assert.match(PANEL, /<AdayIzgarasi\s+basliksiz/);
  assert.match(oku('src/sirket/IlanKarti.tsx'), /onNavigate\(`\/sirket\/basvuranlar\?ilan=\$\{encodeURIComponent\(id\)\}`\)/);

  /*
    Ağım: takipçi listesi (18 Eylül 2026). Boş kart yalnız sunucu sıfır
    dediğinde; sayı yok, "yakında" yok. Liste bileşeni `SirketAgim`.
  */
  assert.match(APP, /kabukRolu === 'company' && \/\^\\\/\(agim\|baglantilar\)\(\\\/\|\$\)\/\.test\(temizYol\)/);
  assert.match(APP, /<SirketAgim userId=\{session\?\.userId \?\? null\} onNavigate=\{navigate\} \/>/);
  const agim = KIMLIK.slice(KIMLIK.indexOf('export const SirketAgimBos'));
  assert.match(agim, /Henüz takipçiniz yok/);
  assert.doesNotMatch(agim, /yakında|henüz açık değil|\b0 takipçi|tabular-nums/i);

  /*
    Profil: şirket sayfası artık SirketProfili (tests/sirket-profil-sayfasi.test.mjs).
    Eski kimlik kartı bu dosyada yok; yalnız fikstür sarmalayıcısı ve Ağım boş kartı duruyor.
  */
  assert.doesNotMatch(KIMLIK, /export const SirketKimlikKarti/);
  assert.match(KIMLIK, /export const SirketProfilSekmesi/);
  assert.match(KIMLIK, /<SirketProfili\s/);

  /*
    Rehber: şirket hesabında açılış İŞVEREN REHBERİ (26 Eylül 2026);
    "Tüm rehber" öğrenci merkezini açıyor ve orada şirketler için kart
    yine listenin başında, öğrencide sonunda.
  */
  const REHBER_KABUGU = oku('src/components/GuidePages.tsx');
  assert.match(REHBER_KABUGU, /if \(sirketHesabi && !tumRehber\) \{[\s\S]{0,300}<IsverenRehberi/);
  assert.match(REHBER, /<section aria-label="Rehberler"[^>]*>\s*\{sirketHesabi && sirketRehberKarti\}/);
  assert.match(REHBER, /\{!sirketHesabi && sirketRehberKarti\}\s*<\/section>/);
  assert.match(APP, /sirketHesabi=\{kabukRolu === 'company'\}/);
});
