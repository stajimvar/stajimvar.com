/**
 * KULÜP VE PROFİL PAYLAŞIMI AYRI (28 Aralık 2026, kullanıcı kararı).
 *
 * Kitle seçimi yok; kulüpte yazılan profilde, profilde yazılan kulüpte
 * çıkmıyor; kulübe katılmak kural onayından geçiyor; eski paylaşımı yalnız
 * sahibi, tek tek açabiliyor.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ilgiKulubuMu, kulupBolumleri, kulupKategorisi, yalnizSektorler } from '../src/lib/kulup-kategorileri.mjs';
import { KULUP_KURALLARI, KULUP_GORUNURLUK_NOTU, PROFIL_GORUNURLUK_NOTU } from '../src/lib/kulup-kurallari.mjs';

const oku = (p) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
    .replace(/\r\n/g, '\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
const S = 'src/components/sosyal/';
const sorgu = oku('src/lib/queries/sosyal.ts');
const islev = (ad) => {
  const bas = sorgu.search(new RegExp(`(export )?(async )?function ${ad}\\b`));
  assert.ok(bas >= 0, ad);
  return sorgu.slice(bas, sorgu.indexOf('\n}\n', bas));
};

test('hiçbir ekranda kitle seçilmiyor ve eski kitle adları yazmıyor', () => {
  for (const d of readdirSync(new URL(`../${S}`, import.meta.url))) {
    const kod = oku(S + d);
    assert.doesNotMatch(kod, /Alan grubum|Alan topluluğum|gruba katılmış herkes/, d);
    assert.doesNotMatch(kod, /<option value="(baglantilarim|alan-toplulugum)"/, d);
  }
  assert.match(oku(`${S}YaziPaylasimKutusu.tsx`), /kitle: 'profil', kulupId/);
  assert.match(PROFIL_GORUNURLUK_NOTU, /Alanındakiler ve bağlantıların/);
  assert.match(KULUP_GORUNURLUK_NOTU, /Yalnız bu kulübün üyeleri/);
});

test('yazı da fotoğraf da taslağı aynı yerden açıyor; kulüp kendi ucuna gidiyor', () => {
  const ac = islev('taslakAc');
  assert.match(ac, /girdi\.kulupId\s*\? db\.rpc\('sosyal_kulup_paylasimi_baslat', \{\s*p_istemci_anahtari: girdi\.istemciAnahtari,\s*p_kulup: girdi\.kulupId/);
  assert.equal(sorgu.match(/rpc\('sosyal_paylasim_baslat'/g).length, 1);
  for (const ad of ['paylasimOlustur', 'yaziPaylas']) assert.match(islev(ad), /await taslakAc\(\{ \.\.\.girdi/, ad);
  assert.match(oku(`${S}FotografPaylasGirisi.tsx`), /kulupId=\{kulupId\}/);
});

test('kulüp akışı yalnız kulüp paylaşımı; arşivlenen ve kaldırılan yok; imleçli', () => {
  const k = islev('kulupAkisiGetir');
  for (const parca of [".eq('kitle', 'kulup')", ".eq('kulup_id', kulupId)", ".eq('durum', 'hazir')", ".is('archived_at', null)", ".is('yonetici_kaldirdi_at', null)"]) {
    assert.ok(k.includes(parca), parca);
  }
  assert.match(k, /\.lt\('created_at', secenek\.oncesi\)/);
});

test('profil listesi ve alan sayısı kulüp paylaşımını almıyor', () => {
  assert.match(islev('paylasimlariGetir'), /\.neq\('kitle', 'kulup'\)/);
  assert.match(oku('src/lib/queries/mesleki-alan.ts'), /alanPaylasimSayilari[\s\S]*?\.neq\('kitle', 'kulup'\)/);
});

test('tanınmayan kitle başka bir kitle sanılmıyor', () => {
  assert.match(islev('paylasimSatiriCevir'), /\.includes\(satir\.kitle\) \? satir\.kitle : 'bilinmiyor'/);
});

test('katılmanın her girişi kural onayından geçiyor; kutu işaretsiz', () => {
  const pencere = oku(`${S}KulupKatilPenceresi.tsx`);
  assert.match(pencere, /React\.useState\(false\)/);
  assert.match(pencere, /if \(kabul && !islemde\) onKatil\(\)/);
  assert.match(pencere, /disabled=\{!kabul \|\| islemde\}/);
  assert.doesNotMatch(pencere, /kaydedildi/);
  assert.equal(KULUP_KURALLARI.length, 3);
  /* Katılma isteğini atan iki ekran da onu yalnız pencereden çağırıyor. */
  for (const d of ['TopluluklarSayfasi.tsx', 'SektorKulupleri.tsx']) {
    const kod = oku(S + d);
    assert.equal(kod.match(/\bkatil\(/g).length, 1, d);
    assert.match(kod, /<KulupKatilPenceresi[\s\S]*?onKatil=\{\(\) => void katil\(/, d);
  }
  assert.match(oku(`${S}TopluluklarSayfasi.tsx`), /onKatil=\{setKatilinacak\}/);
});

test('"Alanındakilere de aç" yalnız eski bağlantı paylaşımında ve sahibinde', () => {
  assert.match(islev('paylasimiAlanaAc'), /\.update\(\{ kitle: 'profil' \}\)\s*\.eq\('id', postId\)\s*\.eq\('kitle', 'baglantilarim'\)/);
  assert.match(oku(`${S}AkisKarti.tsx`), /onAlanaAc && paylasim\.kitle === 'baglantilarim' &&/);
  assert.match(oku(`${S}PaylasimGovdesi.tsx`), /sahibiMi && onAlanaAc && paylasim\.kitle === 'baglantilarim' &&/);
  /* Ziyaretçi görünümü bu eylemi hiç vermiyor. */
  assert.doesNotMatch(oku(`${S}SosyalProfilGorunumu.tsx`), /onAlanaAc/);
  assert.match(oku(`${S}AlanaAc.tsx`), /Evet, aç/);
});

test('kulüp kuralındaki şikâyetin düğmesi var ve paylaşım türüyle gidiyor', () => {
  assert.match(islev('paylasimiSikayetEt'), /hedef_tur: 'paylasim'/);
  assert.match(oku(`${S}KulupPaylasimMenusu.tsx`), /benimMi \? 'Kulüpten kaldır' : 'Şikâyet et'/);
});

test('bölüm şartı yok: her öğrenci katılabilir, resmî hesap da; şirkete düğme yok', () => {
  const oku2 = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  const sayfa = oku2('src/components/sosyal/TopluluklarSayfasi.tsx');
  assert.match(sayfa, /const katilabilirMi = !sirketHesabi && benim !== undefined && !benim\?\.sirketId;/);
  assert.match(islev('kulupUyeleriGetir'), /ogrenciKimligiGorunurMu\(p\.resmi_mi\)[\s\S]*?resmiMi: p\.resmi_mi === true/);
  assert.match(oku2('src/components/sosyal/KulupSayfasi.tsx'), /<ResmiTik resmiMi=\{u\.resmiMi\} \/>/);
  assert.match(oku2('src/components/sosyal/AkisKarti.tsx'), /kulupte \? \(ogrenciKimligiGorunurMu\(paylasim\.yazar\.resmiMi\) \? paylasim\.yazar\.bolumAdi : null\)/);
  assert.match(oku2('src/App.tsx'), /<TopluluklarSayfasi[\s\S]{0,400}?sirketHesabi=\{kabukRolu === 'company'\}/);
  for (const ad of ['TopluluklarSayfasi', 'KulupSayfasi', 'KuluplerMobil', 'SektorKulupleri']) {
    assert.doesNotMatch(oku2(`src/components/sosyal/${ad}.tsx`), /[Bb]ölümüne açık|[Bb]ölümünün (alanı|kulübü)/, ad);
  }
  assert.match(oku2('src/lib/queries/sosyal.ts'), /'topluluk-uygun-degil': 'Kulüplere yalnız öğrenci profiliyle/);
});

test('ilgi kulüpleri: ayrı bölüm ve kategori, ilan kutusu yok, meslek alanı listelerine düşmüyor', () => {
  const liste = [{ slug: 'hukuk-adalet' }, { slug: 'kulup-sinema' }];
  assert.deepEqual(kulupBolumleri(liste).map((b) => [b.baslik, b.kulupler[0].slug]), [
    ['İlgi kulüpleri', 'kulup-sinema'],
    ['Sektör kulüpleri', 'hukuk-adalet'],
  ]);
  assert.equal(kulupBolumleri([liste[0]]).length, 1, 'boş bölüm çizilmiyor');
  assert.equal(kulupKategorisi('kulup-gezi-doga'), 'ilgi');
  assert.equal(ilgiKulubuMu('hukuk-adalet'), false);
  const oku2 = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(oku2('src/components/sosyal/KulupSayfasi.tsx'), /if \(ilgi\) return;\s*fetchSektorIlanlari/);
  assert.deepEqual(yalnizSektorler(liste).map((s) => s.slug), ['hukuk-adalet']);
  assert.deepEqual(yalnizSektorler(null), []);
  for (const p of ['src/lib/queries/sosyal.ts', 'src/lib/queries/index.ts', 'src/components/YazStajiIlanlari.tsx']) {
    assert.match(oku2(p), /yalnizSektorler</, p);
  }
});

test('sectors.tur hiçbir sorguda geçmiyor: misafirin izni yok, sorgu 401 dönüyor', () => {
  const kok = new URL('../src/', import.meta.url);
  let bulunan = 0;
  for (const d of readdirSync(kok, { recursive: true }).map(String)) {
    if (!/\.(tsx?|mjs)$/.test(d)) continue;
    const kod = readFileSync(new URL(d.replaceAll('\\', '/'), kok), 'utf8');
    for (const parca of kod.split(".from('sectors')").slice(1)) {
      bulunan += 1;
      const sorgu = parca.slice(0, parca.indexOf(';')).replace(/\/\*[\s\S]*?\*\//g, '');
      assert.doesNotMatch(sorgu, /\btur\b|select\('\*'/, d);
    }
    assert.doesNotMatch(kod, /sectors(![a-z_]+)?\s*\([^)]*\btur\b/, d);
  }
  assert.ok(bulunan >= 3);
});
