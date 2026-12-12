import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

import {
  countryFromLocale,
  normalizeCountryCode,
  normalizeLanguageCode,
  readCountryQuery,
  resolveListingCountry,
  writeCountryQuery,
} from '../src/lib/global-preferences.mjs';

test('ulke secimi URL sonra tarayici sonra hesap sonra Turkiye onceligini korur', () => {
  /* 17 Eylül 2026: dil ve Cloudflare ülkesi varsayılanı belirlemiyor; ilk ziyaret Türkiye. */
  const common = { browserCountry: 'DE', accountCountries: ['FR'], locale: 'en-US', cloudflareCountry: 'GB' };
  assert.equal(resolveListingCountry({ ...common, urlCountry: 'FR' }), 'FR');
  assert.equal(resolveListingCountry({ ...common, urlCountry: null }), 'DE');
  assert.equal(resolveListingCountry({ ...common, urlCountry: null, browserCountry: null }), 'FR');
  assert.equal(resolveListingCountry({ ...common, urlCountry: null, browserCountry: null, accountCountries: [] }), 'TR');
  assert.equal(resolveListingCountry({ ...common, urlCountry: null, browserCountry: null, accountCountries: [], locale: 'fr' }), 'TR');
  assert.equal(resolveListingCountry({ urlCountry: null, browserCountry: null, accountCountries: [], locale: 'fr', cloudflareCountry: null }), 'TR');
});

test('all ve remote gecerli secimlerdir ama gecersiz kodlar degildir', () => {
  assert.equal(normalizeCountryCode('fr'), 'FR');
  assert.equal(normalizeCountryCode('all', { allowSpecial: true }), 'all');
  assert.equal(normalizeCountryCode('remote', { allowSpecial: true }), 'remote');
  assert.equal(normalizeCountryCode('ZZ'), null);
  assert.equal(normalizeCountryCode('EU'), null);
});

test('locale yalniz acik bolge tasiyorsa ulkeye donusur', () => {
  assert.equal(countryFromLocale('fr-FR'), 'FR');
  assert.equal(countryFromLocale('tr_TR'), 'TR');
  assert.equal(countryFromLocale('fr'), null);
});

test('arayuz dili ulke seciminden bagimsiz ISO dil kodudur', () => {
  assert.equal(normalizeLanguageCode('TR'), 'tr');
  assert.equal(normalizeLanguageCode('fr-FR'), 'fr');
  assert.equal(normalizeLanguageCode('turkish'), null);
  assert.equal(resolveListingCountry({ urlCountry: 'FR', browserCountry: null, accountCountries: [], locale: 'tr-TR', cloudflareCountry: 'TR' }), 'FR');
});

test('country sorgusu diger parametreleri korur ve yenilemede okunur', () => {
  assert.equal(readCountryQuery('?q=yazilim&country=fr'), 'FR');
  assert.equal(readCountryQuery('?country=remote'), 'remote');
  assert.equal(readCountryQuery('?country=ZZ'), null);
  assert.equal(writeCountryQuery('/', '?q=yazilim', 'FR'), '/?q=yazilim&country=FR');
  assert.equal(writeCountryQuery('/', '?q=yazilim&country=TR', 'all'), '/?q=yazilim&country=all');
});

/*
  BAŞLANGIÇ SENARYOLARININ TAMAMI

  Aşağıdaki durumlar 7 Eylül 2026'da tek tek çalıştırıldı ve hepsi
  beklenen sonucu verdi; testler o ölçümü sabitliyor. Kapsanmayan üç
  durum eklendi: hesap tercihi basamağı, açık kullanıcı seçiminin
  korunması ve geçersiz parametrenin sıradaki basamağa düşmesi.
*/

test('ILK KEZ GELEN TURKIYE KULLANICISI Turkiye ilanlarini goruyor', () => {
  /* Tarayıcı dili bölge taşıyorsa oradan; taşımıyorsa Cloudflare'den. */
  assert.equal(
    resolveListingCountry({ urlCountry: null, browserCountry: null, accountCountries: [], locale: 'tr-TR', cloudflareCountry: null }),
    'TR'
  );
  assert.equal(
    resolveListingCountry({ urlCountry: null, browserCountry: null, accountCountries: [], locale: 'tr', cloudflareCountry: 'TR' }),
    'TR'
  );
  /* Hiçbir sinyal yoksa güvenli varsayılan yine Türkiye. */
  assert.equal(resolveListingCountry({}), 'TR');
});

test('ILK KEZ GELEN YABANCI DILLI ZIYARETCI de Turkiye ile basliyor; yurtdisi acik secim', () => {
  assert.equal(
    resolveListingCountry({ urlCountry: null, browserCountry: null, accountCountries: [], locale: 'fr-FR', cloudflareCountry: 'FR' }),
    'TR'
  );
  assert.equal(
    resolveListingCountry({ urlCountry: null, browserCountry: null, accountCountries: [], locale: 'de', cloudflareCountry: 'DE' }),
    'TR'
  );
});

test('ACIK KULLANICI SECIMI EZILMIYOR', () => {
  /*
    Bu en kolay bozulan davranış: kullanıcı Fransa'yı seçtikten sonra
    tarayıcı dili, hesap tercihi ve Cloudflare hepsi Türkiye diyor.
    Seçim yine de kazanmalı.
  */
  assert.equal(
    resolveListingCountry({ urlCountry: null, browserCountry: 'FR', accountCountries: ['TR'], locale: 'tr-TR', cloudflareCountry: 'TR' }),
    'FR'
  );
  /* Kaydedilen seçim 'remote' ya da 'all' da olabilir. */
  assert.equal(
    resolveListingCountry({ urlCountry: null, browserCountry: 'remote', accountCountries: ['TR'], locale: 'tr-TR', cloudflareCountry: 'TR' }),
    'remote'
  );
  assert.equal(
    resolveListingCountry({ urlCountry: null, browserCountry: 'all', accountCountries: ['TR'], locale: 'tr-TR', cloudflareCountry: 'TR' }),
    'all'
  );
});

test('HESAP TERCIHI tarayici dilinin onunde geliyor', () => {
  assert.equal(
    resolveListingCountry({ urlCountry: null, browserCountry: null, accountCountries: ['DE', 'NL'], locale: 'tr-TR', cloudflareCountry: 'TR' }),
    'DE'
  );
  /* Hesapta geçersiz kod varsa atlanıyor, ilk GEÇERLİ tercih alınıyor. */
  assert.equal(
    resolveListingCountry({ urlCountry: null, browserCountry: null, accountCountries: ['ZZ', 'NL'], locale: 'tr-TR', cloudflareCountry: 'TR' }),
    'NL'
  );
});

test('GECERSIZ ULKE PARAMETRESI sessizce siradaki basamaga dusuyor', () => {
  /*
    Hata sayfası değil, düşüş: adres çubuğuna yanlış bir kod yazan
    kullanıcı boş ekran değil kendi ülkesinin ilanlarını görüyor.
    Sunucu tarafı (RPC) geçersiz kodu zaten reddediyor, yani bu düşüş
    olmasa istek hata döndürürdü.
  */
  for (const bozuk of ['XX', 'ZZ', 'turkiye', 'EU', 'T', 'TRR', '', '  ', '99']) {
    assert.equal(
      resolveListingCountry({ urlCountry: bozuk, browserCountry: null, accountCountries: [], locale: 'tr-TR', cloudflareCountry: null }),
      'TR',
      `geçersiz "${bozuk}" düşmedi`
    );
    assert.equal(readCountryQuery(`?country=${encodeURIComponent(bozuk)}`), null, bozuk);
  }
  /* Her basamak geçersizse güvenli varsayılana kadar düşüyor. */
  assert.equal(
    resolveListingCountry({ urlCountry: 'ZZ', browserCountry: '??', accountCountries: ['xx'], locale: 'qq', cloudflareCountry: '99' }),
    'TR'
  );
});

test('all ve remote buyuk kucuk harf farketmeksizin okunuyor', () => {
  for (const [girdi, beklenen] of [['all', 'all'], ['ALL', 'all'], ['remote', 'remote'], ['Remote', 'remote']]) {
    assert.equal(readCountryQuery(`?country=${girdi}`), beklenen, girdi);
  }
});

test('gecersiz secim adres cubugunda birakilmiyor', () => {
  /* Yazılamayan bir değer parametreyi siliyor; çözümleme yeniden çalışıyor. */
  assert.equal(writeCountryQuery('/ilanlar', '?country=TR', 'XX'), '/ilanlar');
  assert.equal(writeCountryQuery('/ilanlar', '?q=staj', 'remote'), '/ilanlar?q=staj&country=remote');
});

/*
  HERMES YEDEĞİ İLE DISPLAYNAMES EŞİTLİĞİ (mobil B3a, 12 Aralık 2026)

  Hermes'te Intl.DisplayNames yok; global-preferences o ortamda sabit ISO
  listesine (iso-kodlari.mjs) düşüyor. Yedek yol, DisplayNames'in
  SİLİNDİĞİ ayrı bir Node sürecinde çalıştırılıyor (Hermes benzetimi) ve
  676 iki harfli ülke kodunun ve 676 iki harfli dil kodunun TAMAMINDA bu
  süreçteki DisplayNames sonucuyla karşılaştırılıyor. Fark varsa kodlar
  adıyla yazılıyor: ICU güncellenmiş demektir, iso-kodlari.mjs güncellenir.
*/
const HARFLER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const IKILI = [...HARFLER].flatMap((a) => [...HARFLER].map((b) => a + b));
const MODUL = pathToFileURL(new URL('../src/lib/global-preferences.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')).href;

function yedekYolSonuclari() {
  const kod = `
    delete Intl.DisplayNames;
    const m = await import(${JSON.stringify(MODUL)});
    const kodlar = ${JSON.stringify(IKILI)};
    console.log(JSON.stringify({
      displayNames: typeof Intl.DisplayNames,
      ulke: kodlar.map((k) => m.normalizeCountryCode(k)),
      dil: kodlar.map((k) => m.normalizeLanguageCode(k.toLowerCase())),
    }));`;
  const sonuc = spawnSync(process.execPath, ['--input-type=module', '-e', kod], { encoding: 'utf8' });
  assert.equal(sonuc.status, 0, sonuc.stderr);
  return JSON.parse(sonuc.stdout);
}

function farklar(beklenen, gelen) {
  return IKILI.filter((_, i) => beklenen[i] !== gelen[i]);
}

test('DisplayNames yokken modül yükleniyor ve 676 ülke kodunda DisplayNames ile aynı sonucu veriyor', () => {
  const yedek = yedekYolSonuclari();
  assert.equal(yedek.displayNames, 'undefined');
  const beklenen = IKILI.map((k) => normalizeCountryCode(k));
  assert.deepEqual(farklar(beklenen, yedek.ulke), [], 'yedek ile DisplayNames farklı ülke kodları');
  assert.equal(yedek.ulke.filter(Boolean).length, beklenen.filter(Boolean).length);
  assert.ok(beklenen.filter(Boolean).length > 240, 'DisplayNames beklenenden az kod tanıyor');
});

test('DisplayNames yokken 676 iki harfli dil kodunda DisplayNames ile aynı sonuç', () => {
  const yedek = yedekYolSonuclari();
  const beklenen = IKILI.map((k) => normalizeLanguageCode(k.toLowerCase()));
  assert.deepEqual(farklar(beklenen, yedek.dil), [], 'yedek ile DisplayNames farklı dil kodları');
  assert.ok(beklenen.filter(Boolean).length > 150, 'DisplayNames beklenenden az dil tanıyor');
});

/*
  İLK KULLANIMDA KURULUM, ÖNBELLEK VE "DISPLAYNAMES VARKEN LİSTE YOK"

  Sahte bir DisplayNames ayrı süreçte kuruluyor: yalnız 'QQ' bölgesini
  ve 'qq' dilini tanıyor, her kurulumu sayıyor. Beklenen:
  · modül yüklenince hiç kurulmamış (sayaç 0);
  · çok sayıda çağrıdan sonra bölge için 1, dil için 1 kez kurulmuş;
  · sonuçlar sahte DisplayNames'ten geliyor ('QQ' geçerli, 'TR' değil),
    yani DisplayNames varken sabit liste hiç kullanılmıyor (web davranışı);
  · kurucu hata fırlatırsa sabit listeye düşülüyor.
*/
function sahteOrtamda(kurucuGovdesi) {
  const kod = `
    const sayac = { region: 0, language: 0 };
    Intl.DisplayNames = class { constructor(_d, { type }) { ${kurucuGovdesi} } };
    const m = await import(${JSON.stringify(MODUL)});
    const yuklenince = { ...sayac };
    const sonuc = {
      ulke: ['QQ', 'TR', 'qq', 'DE'].map((k) => m.normalizeCountryCode(k)),
      dil: ['qq', 'tr', 'de-DE'].map((k) => m.normalizeLanguageCode(k)),
    };
    for (let i = 0; i < 50; i += 1) { m.normalizeCountryCode('QQ'); m.normalizeLanguageCode('qq'); }
    console.log(JSON.stringify({ yuklenince, sonra: sayac, sonuc }));`;
  const cikti = spawnSync(process.execPath, ['--input-type=module', '-e', kod], { encoding: 'utf8' });
  assert.equal(cikti.status, 0, cikti.stderr);
  return JSON.parse(cikti.stdout);
}

test('DisplayNames varken ilk kullanımda bir kez kuruluyor, önbellekleniyor ve sonuç ondan geliyor', () => {
  const r = sahteOrtamda(`
    sayac[type] += 1;
    this.of = (k) => (type === 'region' ? (k === 'QQ' ? 'Q Land' : k) : (k === 'qq' ? 'Q dili' : k));`);
  assert.deepEqual(r.yuklenince, { region: 0, language: 0 }, 'modül yüklenirken kurulmamalı');
  assert.deepEqual(r.sonra, { region: 1, language: 1 }, 'her tür için tek kurulum');
  assert.deepEqual(r.sonuc.ulke, ['QQ', null, 'QQ', null], 'sonuç sabit listeden değil DisplayNames üzerinden gelmeli');
  assert.deepEqual(r.sonuc.dil, ['qq', null, null]);
});

test('DisplayNames kurucusu hata fırlatırsa sabit ISO listesine düşülüyor ve yeniden denenmiyor', () => {
  const r = sahteOrtamda(`sayac[type] += 1; throw new RangeError('desteklenmiyor');`);
  assert.deepEqual(r.yuklenince, { region: 0, language: 0 });
  assert.deepEqual(r.sonra, { region: 1, language: 1 }, 'başarısız kurulum önbelleklenmeli');
  assert.deepEqual(r.sonuc.ulke, [null, 'TR', null, 'DE']);
  assert.deepEqual(r.sonuc.dil, [null, 'tr', 'de']);
});
