import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  guvenliDisAdres,
  kampusBurslari,
  kaynakEskiMi,
  menuUzunSuredirYok,
  ogunEtiketi,
  UNIVERSITE_EKLE_YOLU,
} from '../src/lib/kampusum.mjs';

/*
  KAMPÜSÜM PANELİ (kullanıcı tasarımı, 25 Eylül 2026)

  Profil sayfalarında bakan öğrencinin kampüs paneli: bugünün yemeği,
  üniversite duyuruları, ona uygun ve başvurusu açık burslar. Tasarım
  görselindeki "TEMSİLİ MENÜ" / "TASARIM ÖRNEĞİ" etiketleri taslaktı;
  gerçek veride örnek içerik yok.

  Kurallar saf fonksiyonlarda (lib/kampusum.mjs) doğrudan, yerleşim ve
  yetki kaynaktan sınanıyor (jsdom yok). Tarayıcıda RPC ve fırsat
  isteği taklit edilerek ölçüldü (Chromium): 1710 ve 1440'ta üç sütun
  330 / 600 / 350, 1280'de sol sütun yok (ana 600, yan 350); her
  genişlikte tek panel ve kampus + fırsat için birer istek; boş, hata,
  okulsuz ve kaynaksız durumları.

  25 Eylül 2026 (kullanıcı isteği): telefon başlığına Kampüsüm düğmesi
  gelince `lg` altında profilde panel YOK — ne `/cv`de ne
  `/profil/<ad>`de; telefonda panelin tek yeri `/kampusum`.
*/
const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8').replace(/\r\n/g, '\n');
const kod = (m) => m.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '');

const PANEL = oku('src/components/kampus/KampusumPaneli.tsx');
const DUZEN = oku('src/components/sosyal/ProfilSayfaDuzeni.tsx');
const GENIS = oku('src/components/sosyal/useGenisEkran.ts');
const SAYFA = oku('src/components/sosyal/SosyalProfilSayfasi.tsx');
const GORUNUM = oku('src/components/sosyal/SosyalProfilGorunumu.tsx');
const CV = oku('src/components/StudentProfileView.tsx');
const APP = oku('src/App.tsx');

/* ------------------------------------------------------------ saf kurallar */

test("öğün etiketi: 'gunluk' günün menüsü, asla Öğle; tanınmayan değere etiket yok", () => {
  assert.equal(ogunEtiketi('ogle'), 'Öğle');
  assert.equal(ogunEtiketi('aksam'), 'Akşam');
  assert.equal(ogunEtiketi('gunluk'), 'Günün menüsü');
  assert.notEqual(ogunEtiketi('gunluk'), 'Öğle');
  assert.equal(ogunEtiketi('kahvalti'), null);
  /* Bileşen öğün adını elle yazmıyor; tek kaynak yardımcı. */
  assert.doesNotMatch(kod(PANEL), /Öğle|Akşam/);
  assert.match(PANEL, /const etiket = ogunEtiketi\(ogun\.ogun\);/);
});

test('kaynak eskiliği: 3 günden eskiyse not, hiç okunmadıysa "eski" değil', () => {
  assert.equal(kaynakEskiMi('2026-09-25T05:00:00Z', '2026-09-25'), false);
  assert.equal(kaynakEskiMi('2026-09-22T05:00:00Z', '2026-09-25'), false, 'tam 3 gün eşikte');
  assert.equal(kaynakEskiMi('2026-09-21T05:00:00Z', '2026-09-25'), true);
  assert.equal(kaynakEskiMi(null, '2026-09-25'), false);
  assert.equal(kaynakEskiMi('bozuk', '2026-09-25'), false);
});

test('dış adres yalnız http(s)', () => {
  assert.equal(guvenliDisAdres('https://www.msgsu.edu.tr/menu.pdf'), 'https://www.msgsu.edu.tr/menu.pdf');
  assert.equal(guvenliDisAdres(' http://ornek.edu.tr/a '), 'http://ornek.edu.tr/a');
  assert.equal(guvenliDisAdres('javascript:alert(1)'), null);
  assert.equal(guvenliDisAdres('/goreli'), null);
  assert.equal(guvenliDisAdres(null), null);
});

const DOGRU = '2026-09-01T00:00:00Z';
const burs = (id, ek = {}) => ({
  id,
  slug: `s-${id}`,
  title: `Burs ${id}`,
  organizationName: 'Kurum',
  opportunityType: 'scholarship',
  status: 'published',
  applicationDeadline: '2026-10-10',
  educationLevels: [],
  eligibleDepartments: [],
  cities: [],
  departmentsVerifiedAt: DOGRU,
  educationLevelsVerifiedAt: DOGRU,
  citiesVerifiedAt: DOGRU,
  ...ek,
});
const OGRENCI = { gradeLevel: '3. Sınıf', department: 'Mimarlık', city: 'İstanbul' };
const SIMDI = new Date('2026-09-25T09:00:00Z');

test('burs süzgeci: son tarihsiz, geçmiş, henüz açılmamış, taslak ve burs olmayan yok', () => {
  const liste = [
    burs('tarihsiz', { applicationDeadline: undefined }),
    burs('gecmis', { applicationDeadline: '2026-09-24' }),
    burs('yakinda', { applicationStartAt: '2026-10-01', applicationDeadline: '2026-10-20' }),
    burs('taslak', { status: 'draft' }),
    burs('yarisma', { opportunityType: 'competition' }),
    burs('bugun', { applicationDeadline: '2026-09-25' }),
    burs('kyk', { opportunityType: 'kyk', applicationDeadline: '2026-10-01' }),
  ];
  assert.deepEqual(
    kampusBurslari(liste, OGRENCI, SIMDI).map((b) => b.id),
    ['bugun', 'kyk'],
  );
});

test('burs süzgeci: uygunluk "Sana Uygun" ile aynı — doğrulanmamış ve şartı tutmayan yok, sınıfsız profilde hiç yok', () => {
  const liste = [
    burs('dogrulanmamis', { departmentsVerifiedAt: undefined }),
    burs('baska-bolum', { eligibleDepartments: ['Hukuk'] }),
    burs('bolume-uygun', { eligibleDepartments: ['Mimarlık'] }),
  ];
  assert.deepEqual(kampusBurslari(liste, OGRENCI, SIMDI).map((b) => b.id), ['bolume-uygun']);
  assert.deepEqual(kampusBurslari(liste, { department: 'Mimarlık' }, SIMDI), []);
  assert.deepEqual(kampusBurslari(liste, null, SIMDI), []);
  /* Yeni kural yazılmadı: mevcut iki fonksiyon. */
  const lib = oku('src/lib/kampusum.mjs');
  assert.match(lib, /if \(!profilYeterliMi\(ogrenci\)\) return \[\];/);
  assert.match(lib, /return uyum\.durum === 'uygun_olabilir' && uyum\.kesin;/);
});

test('burs süzgeci: en yakın son tarih önce, en çok 3', () => {
  const liste = ['2026-12-01', '2026-10-01', '2026-11-01', '2026-09-30'].map((t, i) =>
    burs(String(i), { applicationDeadline: t }),
  );
  assert.deepEqual(
    kampusBurslari(liste, OGRENCI, SIMDI).map((b) => b.applicationDeadline),
    ['2026-09-30', '2026-10-01', '2026-11-01'],
  );
});

/* ------------------------------------------------------------ bileşen */

test('örnek içerik ve taslak etiketi yok', () => {
  /*
    27 Eylül 2026: yan sütundaki bölüm görselleri TEMSİLİ fotoğraf ve bunu
    söylemek zorunlu ("Temsili görsel" etiketi, alt metinler). O iki yer
    dışarıda tutuluyor; menü, duyuru ve okul adı yine yalnız veriden.
  */
  const gorselsiz = kod(PANEL)
    .replace(/const KAMPUS_GORSELLERI = \{[\s\S]*?\} as const;/, '')
    .replace(/Temsili görsel/g, '');
  assert.doesNotMatch(gorselsiz, /TEMS[İI]L|TASARIM ÖRNE|örnek|ornek|placeholder|lorem/i);
  /* Etiket tek yerde yazılı: her kart fotoğrafının altında okunur not (12 px). */
  assert.equal((kod(PANEL).match(/Temsili görsel/g) ?? []).length, 1);
  assert.match(PANEL, /<figcaption className="mt-1\.5 text-center text-xs leading-4 text-gray-500">Temsili görsel<\/figcaption>/);
  /* Duyuru fotoğrafı yalnız kart başlığında, bir kez. */
  assert.equal((PANEL.match(/<KartBasligi gorsel="duyurular">/g) ?? []).length, 1);
});

test('menü yalnız `menu` doluyken; kaynak null ise bölüm hiç yok', () => {
  assert.match(PANEL, /\{menu && menu\.ogunler\.length > 0 \? \(/);
  assert.match(PANEL, /\{veri && veri\.universite && veri\.menuKaynagi && \(\s*<YemekBolumu/);
  assert.match(PANEL, /\{veri && veri\.universite && veri\.duyuruKaynagi && \(\s*<DuyuruBolumu/);
  /* Okulun kaynağı yoksa tek satır; yemek ve duyuru bölümü yok. */
  /* Katalogda olup iki kaynağı da tanımsız okul da "kaynak yok" (panel boş kalmıyor). */
  assert.match(PANEL, /\{veri && veri\.ogrenciOkulu && \(!veri\.universite \|\| \(!veri\.menuKaynagi && !veri\.duyuruKaynagi\)\) && \(/);
  /* Hiç okunmamış kaynak "yok" demiyor. */
  assert.match(PANEL, /kaynak\.sonBasariAni\s*\? 'Bugün için yayımlanmış menü yok\.'\s*: 'Menü kaynağı henüz okunamadı\.'/);
  assert.match(PANEL, /kaynak\.sonBasariAni \? 'Son 30 günde duyuru yok\.' : 'Duyuru kaynağı henüz okunamadı\.'/);
});

test('okulsuz öğrenciye "Üniversiteni ekle": gerçek adres, /cv içinde doğrudan düzenleme', () => {
  assert.equal(UNIVERSITE_EKLE_YOLU, '/cv#universite');
  assert.match(PANEL, /\{veri && !baskasi && !veri\.ogrenciOkulu && \(/);
  assert.match(PANEL, /href=\{UNIVERSITE_EKLE_YOLU\}/);
  assert.match(PANEL, /if \(onUniversiteEkle\) onUniversiteEkle\(\);\s*else onNavigate\(UNIVERSITE_EKLE_YOLU\);/);
  /*
    /cv tarafı: işaret okununca düzenleme ekranı Eğitim bölümüyle açılıyor,
    odak okul alanına (6 Ekim 2026: alan ProfilDuzenleme'de).
  */
  assert.match(CV, /window\.location\.hash !== '#universite'/);
  assert.match(CV, /const universiteEkle = \(\) => bolumeGit\('egitim', 'universite'\);/);
  const DUZENLEME = oku('src/components/ProfilDuzenleme.tsx');
  assert.match(DUZENLEME, /if \(odakAlani\) document\.getElementById\(odakAlani\)\?\.focus\(\);/);
  /*
    11 Ekim 2026: okul alanı eğitim listesinin ana kartında; kimliği
    değişmedi ve eksik ana okulun kartı açık başlıyor — odak alana düşüyor.
  */
  const LISTE = oku('src/components/profil/KayitListeleri.tsx');
  assert.match(LISTE, /okul: 'universite'/);
  assert.match(LISTE, /<AutocompleteField\s+id=\{kimlik\(e, 'okul'\)\}/);
  assert.match(LISTE, /acikBaslat=\{\(e\) => e\.ana && \(!e\.okul\.trim\(\)/);
  assert.match(DUZENLEME, /\(ALT_BOLUMLER as string\[\]\)\.includes\(ilkYer\)/);
});

test('panel BAKAN öğrencinin verisiyle: okul prop olarak girmiyor, bakılan profilin okulu kullanılmıyor', () => {
  /* Bileşen okul ya da profil almıyor; okul RPC'de oturumdan. */
  assert.match(PANEL, /\}> = \(\{ ogrenci, onNavigate, onUniversiteEkle, yerlesim, kullaniciAdi \}\) => \{/);
  assert.match(PANEL, /\(kullaniciAdi \? kampusProfiliGetir\(kullaniciAdi\) : kampusumuGetir\(\)\)/);
  /* Ziyaretçi sayfası: bakan öğrenci kapısı ve bakanın kendi profili. */
  /*
    8 Aralık 2026 (kullanıcı kararı): başkasının profilinde bakanın kendi
    kampüsü (okulu, yemekhanesi) çizilmiyor — başlıktaki okulla aynı sayfada
    iki farklı üniversite okunuyordu. Kampüsüm /cv'de ve kendi adresinde.
  */
  assert.doesNotMatch(SAYFA, /<KampusumPaneli|bakanKampusu|bakanOgrenci/);
  assert.doesNotMatch(APP, /bakanOgrenci=\{student\}/);
  /* /cv: bakan sahibin kendisi. */
  assert.match(CV, /<KampusumPaneli\s+ogrenci=\{student\}/);
});

test('görünmeyen yerleşimde DOM\'a girmiyor: sol sütun kancayla, ana sütundaki kopya yalnız \'akis\'te', () => {
  assert.match(GENIS, /export const SOL_SUTUN_SORGUSU = '\(min-width: 1440px\)';/);
  assert.match(DUZEN, /export function useSolSutunAcik\(\): boolean \{\s*return useGenisEkran\(SOL_SUTUN_SORGUSU\);/);
  assert.match(DUZEN, /const sol = solAcik && solSutun \? solSutun : null;/);
  assert.match(DUZEN, /\{sol && <SolSutun>\{sol\}<\/SolSutun>\}/);
  assert.match(SAYFA, /kampusPaneli=\{undefined\}/);
  /* Düzenleme ayrı bir erken dönüş (ProfilDuzenleme); ana görünümde koşul yalnız yerleşim. */
  assert.match(CV, /\{kampusYerlesimi === 'akis' && kampusPaneli\('akis'\) && \(/);
  assert.match(CV, /if \(duzenleme\) \{\s*return \(/);
  /* CSS ile gizleme yok: gizli kopya kendi isteğini atardı. */
  for (const kaynak of [DUZEN, SAYFA, CV, PANEL]) {
    assert.doesNotMatch(kod(kaynak), /hidden min-\[1440px\]:block|hidden 2xl:block|min-\[1440px\]:hidden/);
  }
});

test('lg altında profilde panel yok: Kampüsüm düğmesinin olduğu genişlik, aynı sorgu, ilk karede', () => {
  /*
    Kullanıcı isteği (25 Eylül 2026): telefonda Kampüsüm başlıktaki
    düğmeden açılıyor; profilde tekrarı gereksiz. Düğme `lg:hidden`,
    panelin profilden kalktığı eşik de `lg` — iki ayrı sayı olsaydı ya
    iki giriş birden ya da hiç giriş kalmayan bir aralık doğardı.
  */
  /*
    Son rötuş (25 Eylül 2026): üst çubuktaki düğme kalktı; lg altında
    Kampüs'ün kapısı profildeki okul satırı (`OkulKampusBaglantisi`), lg
    ve üstünde panel profilde. Okul satırı her genişlikte var: aralıkta
    girişsiz kalan bir genişlik yok.
  */
  assert.match(oku('src/components/ProfilBasligi.tsx'), /<OkulKampusBaglantisi okul=\{okul\} yol="\/kampusum"/);
  assert.match(GENIS, /export const LG_SORGUSU = '\(min-width: 1024px\)';/);

  /* Üç durum tek kancada: sol sütun, ana sütun, hiç. */
  const kanca = DUZEN.slice(DUZEN.indexOf('export function useKampusYerlesimi'));
  assert.match(
    kanca,
    /^export function useKampusYerlesimi\(\): 'sutun' \| 'akis' \| null \{\s*const solAcik = useSolSutunAcik\(\);\s*const lg = useGenisEkran\(LG_SORGUSU\);\s*if \(solAcik\) return 'sutun';\s*return lg \? 'akis' : null;\s*\}/,
  );
  /*
    İlk değer SENKRON (`useState(() => simdiGenisMi(...))`). Varsayılan bir
    değerle başlayıp effect'te düzeltseydi telefonda panel bir kare
    bağlanır ve effect'i `kampusum()` isteğini yine de atardı.
  */
  assert.match(GENIS, /React\.useState\(\(\) => simdiGenisMi\(medyaSorgusu\)\)/);

  /* İki profil sayfası da kararı bu kancadan okuyor; eski ikili koşul yok. */
  /* 8 Aralık 2026: ziyaretçi profilinde panel yok; karar yalnız /cv'de. */
  assert.doesNotMatch(SAYFA, /useKampusYerlesimi/);
  for (const [ad, kaynak] of Object.entries({ CV })) {
    assert.match(kaynak, /const kampusYerlesimi = useKampusYerlesimi\(\);/, ad);
    assert.doesNotMatch(kod(kaynak), /solSutunAcik/, ad);
  }
  /* Ana sütundaki kopya yalnız 'akis' dalında; başka bir yerde çağrılmıyor. */
  assert.equal((kod(CV).match(/kampusPaneli\('akis'\)/g) ?? []).length, 2);
  assert.equal((kod(SAYFA).match(/bakanKampusu/g) ?? []).length, 0);
  /* Telefon kalıbının sınıfları (`order-1 -mx-4`) bu kopyada yok: dal telefonda hiç çizilmiyor. */
  assert.match(CV, /kampusPaneli\('akis'\) && \(\s*<div className="min-w-0">\{kampusPaneli\('akis'\)\}<\/div>/);

  /* Telefonda panelin tek yeri /kampusum; orada yerleşim sabit 'akis'. */
  const KAMPUS_SAYFASI = oku('src/components/kampus/KampusumSayfasi.tsx');
  assert.match(KAMPUS_SAYFASI, /<KampusumPaneli ogrenci=\{ogrenci\} onNavigate=\{onNavigate\} yerlesim="sayfa" kullaniciAdi=\{kullaniciAdi\} \/>/);

  /* Gerekçe iki sayfada ve kapta yazılı. */
  for (const kaynak of [DUZEN, CV]) {
    assert.match(kaynak, /kullanıcı isteği,\s*(\*\s*)?25 Eylül\s*(\*\s*)?2026/);
  }
});

test('yerleşim: sol 330 yapışkan, orta 600 ve sağ 350 değişmedi; 1024–1439 arasında profil kartının altında', () => {
  assert.match(DUZEN, /export const PROFIL_SOL_SUTUNU = 'w-\[330px\] min-w-0 sticky';/);
  assert.match(DUZEN, /export const PROFIL_ANA_SUTUNU = 'w-full min-w-0 lg:max-w-\[600px\]';/);
  assert.match(DUZEN, /export const PROFIL_YAN_SUTUNU = 'w-\[350px\] shrink-0 sticky top-4 space-y-4';/);
  /* Ziyaretçi görünümü: başlıktan (sayaçlar, eylemler) sonra, Paylaşımlar'dan önce. */
  const baslikSonu = GORUNUM.indexOf('</header>');
  const panelYeri = GORUNUM.indexOf('{kampusPaneli}');
  const paylasimlar = GORUNUM.indexOf('id="ziyaretci-paylasimlar"');
  assert.ok(baslikSonu > 0 && panelYeri > baslikSonu && paylasimlar > panelYeri);
  /* /cv (19 Aralık 2026): profil ile paylaşımların arasına bir şey girmiyor; panel portfolyodan SONRA. */
  const cvPanel = CV.indexOf("kampusPaneli('akis') && (");
  assert.ok(cvPanel > CV.indexOf('{sosyalPortfolyo && ('));
  /* Şirket sayfası ve düzenleme kipi değişmedi. */
  assert.match(SAYFA, /<ProfilSayfaDuzeni yanSutun=\{bakaninYanSutunu\}>\s*<React\.Suspense/);
  /* Düzenleme kipi kabın DIŞINDA kendi tek sütununda (ProfilDuzenleme, 6 Ekim 2026). */
  assert.match(CV, /<ProfilSayfaDuzeni\s+solSutun=/);
  assert.doesNotMatch(CV, /devreDisi=\{duzenleme\}/);
});

test('erişilebilirlik: section + başlıklar, listeler ul, dış bağlantı yeni sekme duyurusu, tarih <time>', () => {
  /*
    BÖLÜM ADI İKİ YOLDAN (27 Eylül 2026): bağımsız sayfada görünür
    başlıktan (`aria-labelledby`), profil panelinde doğrudan
    `aria-label` ile. Panelde görünür başlık kaldırıldı (kullanıcı
    isteği) ama bölüm adsız KALMADI — kural bu, hangi öznitelikle
    verildiği değil.
  */
  assert.match(PANEL, /'aria-labelledby': `\$\{kimlik\}-baslik`/);
  assert.match(PANEL, /'aria-label': baskasi \? 'Kampüs' : 'Kampüsüm'/);
  assert.match(PANEL, /<h2\s+id=\{`\$\{kimlik\}-baslik`\}/);
  /* Yemek ve burs birer; duyuru başlığı panel (kartlı) ve sayfa dalında ikişer yazılı, biri çiziliyor. */
  assert.equal((PANEL.match(/<h3 id=\{kimlik\}/g) ?? []).length, 4);
  assert.match(PANEL, /<h3 id=\{`\$\{kimlik\}-okul`\}/);
  assert.match(PANEL, /<a href=\{href\} target="_blank" rel="noopener noreferrer" className=\{className\}>/);
  assert.match(PANEL, /<span className="sr-only"> \(yeni sekmede açılır\)<\/span>/);
  assert.match(PANEL, /<time dateTime=\{bugun\}>/);
  assert.match(PANEL, /<time dateTime=\{d\.tarih\}/);
  assert.match(PANEL, /<time dateTime=\{burs\.applicationDeadline\}>/);
  /* Elle tarih biçimi yok. */
  assert.doesNotMatch(kod(PANEL), /toLocaleDateString/);
  /* Hata ve yeniden dene; iki istek ayrı. */
  assert.match(PANEL, /Kampüs bilgileri alınamadı\./);
  assert.match(PANEL, /Burslar alınamadı\./);
  assert.equal((PANEL.match(/Yeniden dene/g) ?? []).length, 2);
  assert.match(PANEL, /Şu an sana uygun, başvurusu açık burs yok\./);
});

test('yaz dönemi: 7 günden uzun süre menü yoksa bölüm tek satır ve resmî bağlantı', () => {
  /* Eşik bugün dahil değil: tam 7 gün önceki menü hâlâ "kısa ara". */
  assert.equal(menuUzunSuredirYok('2026-09-19', '2026-09-26'), false, 'tam 7 gün eşikte');
  assert.equal(menuUzunSuredirYok('2026-09-18', '2026-09-26'), true);
  assert.equal(menuUzunSuredirYok('2026-06-12', '2026-09-26'), true);
  assert.equal(menuUzunSuredirYok(null, '2026-09-26'), true, 'hiç menü yok');
  assert.equal(menuUzunSuredirYok('bozuk', '2026-09-26'), false);
  assert.equal(menuUzunSuredirYok('2026-09-01', 'bozuk'), false);

  /* Kural yalnız kaynak OKUNUYORSA ve sunucu son menü tarihini verdiyse. */
  assert.match(PANEL, /const uzunSuredirYok =\s*!menu &&\s*Boolean\(kaynak\.sonBasariAni\) &&\s*veri\.sonMenuTarihi !== undefined &&\s*menuUzunSuredirYok\(veri\.sonMenuTarihi, bugun\);/);
  assert.match(PANEL, /\{bugunMetni && !uzunSuredirYok && \(/);
  assert.match(PANEL, /uzunSuredirYok\s*\? 'Yemekhane sayfasında son 7 günde menü bulunamadı\.'\s*: kaynak\.sonBasariAni\s*\? 'Bugün için yayımlanmış menü yok\.'\s*: 'Menü kaynağı henüz okunamadı\.'/);
  /* "Yayımlamadı" iddiası yok: bildiğimiz yalnız bulunamadığı. */
  assert.doesNotMatch(PANEL, /menü yayımlamadı/);

  const sorgu = readFileSync(path.join(KOK, 'src/lib/queries/kampus.ts'), 'utf8');
  assert.match(sorgu, /sonMenuTarihi: 'son_menu_tarihi' in k \? \(k\.son_menu_tarihi \?\? null\) : undefined,/);
  const goc = readFileSync(path.join(KOK, 'supabase/migrations/20261111010000_kampus_son_menu.sql'), 'utf8');
  assert.match(goc, /'son_menu_tarihi', \(select max\(m\.tarih\)/);
  assert.match(goc, /m\.tarih <= bugun\.g/);
  assert.match(goc, /revoke all on function sosyal_gizli\.kampus_paneli\(text\) from public, anon, authenticated;/);
});

test('arayış anahtarları profil kartının içinde; ayrı bölüm profil ile paylaşımlar arasında değil (19 Aralık 2026)', () => {
  assert.match(CV, /arayisAlani=\{\s*<ArayisKartlari\s+kompakt/);
  assert.doesNotMatch(CV, /<div className="order-0 min-w-0 lg:order-none">\s*<ArayisKartlari/);
  const KART = readFileSync(new URL('../src/components/ProfilBasligi.tsx', import.meta.url), 'utf8');
  assert.match(KART, /\{arayisAlani && <div className="mt-3">\{arayisAlani\}<\/div>\}/);
  const ARAYIS = readFileSync(new URL('../src/components/ArayisKartlari.tsx', import.meta.url), 'utf8');
  /* Rızanın özü kompakt görünümde de her zaman yazıyor. */
  assert.match(ARAYIS, /yalnız StajımVar’ın doğruladığı şirketler seni ilgili listede görür/);
});
