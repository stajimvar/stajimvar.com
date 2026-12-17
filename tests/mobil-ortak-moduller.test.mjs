/**
 * MOBİL UYGULAMANIN ORTAK KURALLARI TARAYICIYA BAĞLI DEĞİL (11 Aralık 2026)
 *
 * Mobil uygulama (mobil/, Expo) arama, başvuru yolu, zorunlu bilgi, fırsat
 * ve bildirim kurallarını kopyalamadan bu modüllerden alıyor. Bu modüllerden
 * birine ya da içe aktardığı bir dosyaya tarayıcı API'si (window, document,
 * localStorage…) ya da Vite'a özgü `import.meta` girerse telefonda çalışmaz.
 * Test bütün bağımlılık ağacını dolaşıyor ve sorunlu dosyanın adını veriyor.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const MOBIL_MODULLER = [
  'kayitli-arama', 'sirket-takma-adlari', 'anasayfa-arama', 'basvuru-yolu',
  'ogrenci-temel-bilgileri', 'firsat-kategori', 'opportunity-domain', 'bildirim-turu',
  'bildirim-basvurusu', 'profil-taslagi', 'burs-uygunluk',
  /* Başvuru gönderimi (mobil A2): istemci parametreyle geliyor. */
  'basvuru-gonder.ts',
  /* Rehber verisi (mobil A3). */
  'rehber-mobil-verisi',
  /* Kayıt ve şifre sözleşmesi (mobil B4-0). */
  'auth-sozlesmesi',
  /* Gerçek başvuru (mobil B4-4d): profil kopyası, açıklık kuralı, gün. */
  'basvuru-kopyasi', 'basvuru-devam', 'istanbul-bugun',
  /* Profil ilerlemesi (mobil B5c). */
  'cv-hazirlik',
];
/*
  MOBİLİN WEB'E AÇILAN KAPISI (13 Aralık 2026)

  Mobil, web modüllerini yalnız mobil/src/ortak/ortak.ts üzerinden alıyor.
  Liste elle tutulunca B6 aşamalarında eklenen modüller (slug.ts,
  bildirim-grubu, firsat-*, rehber-arama, mesaj-ekrani, sosyal-etkilesim,
  gecen-sure…) denetimin dışında kalmıştı. Kapının içe aktardığı her
  modül artık buradan okunup denetime giriyor; yeni eklenen de kendiliğinden.
*/
const ORTAK_KAPI = [
  ...readFileSync('mobil/src/ortak/ortak.ts', 'utf8').matchAll(/from\s+['"]\.\.\/\.\.\/\.\.\/src\/lib\/([^'"]+)['"]/g),
].map((m) => m[1]);
const kapiYolu = (ad) => resolve('src/lib', /\.(ts|mjs)$/.test(ad) ? ad : `${ad}.mjs`);

const TARAYICI = /\b(window|document|localStorage|sessionStorage|navigator)\.|import\.meta/;

test('mobilin kullandığı ortak modüller ve bağımlılıkları tarayıcı API kullanmıyor', () => {
  const gorulen = new Set();
  const sorunlu = [];
  const dolas = (dosya) => {
    if (gorulen.has(dosya)) return;
    gorulen.add(dosya);
    const kaynak = readFileSync(dosya, 'utf8');
    if (TARAYICI.test(kaynak)) sorunlu.push(relative(process.cwd(), dosya));
    /* Yalnız tür içe aktarımı derlemede siliniyor; çalışma anı bağımlılığı değil. */
    const calisan = kaynak.replace(/import\s+type\s[^;]*;/g, '');
    for (const m of calisan.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) dolas(resolve(dirname(dosya), m[1]));
  };
  for (const ad of [...MOBIL_MODULLER, ...ORTAK_KAPI]) dolas(kapiYolu(ad));
  assert.ok(gorulen.size >= MOBIL_MODULLER.length);
  assert.ok(ORTAK_KAPI.length >= 20, 'ortak.ts içe aktarımları okunamadı');
  assert.deepEqual(sorunlu, []);
});

/*
  HERMES: MODÜL YÜKLENİRKEN INTL.DISPLAYNAMES KURULMAZ (mobil B3a, 12 Aralık 2026)

  Hermes'te Intl.DisplayNames yok. global-preferences.mjs bunu modül
  yüklenirken kurduğu için onu içe aktaran kayitli-arama, queries/mappers
  ve basvuru-gonder mobilde açılışta çöküyordu. Mobilin kullandığı
  modüllerin ağacında doğrudan `new Intl.DisplayNames` yazılmaz; gereken
  yerde global-preferences'taki korumalı kurucu kullanılır.
*/
test('mobil modül ağacında doğrudan new Intl.DisplayNames yok (Hermes)', () => {
  const gorulen = new Set();
  const sorunlu = [];
  const dolas = (dosya) => {
    if (gorulen.has(dosya)) return;
    gorulen.add(dosya);
    const kaynak = readFileSync(dosya, 'utf8');
    const kod = kaynak.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    if (/new\s+Intl\.DisplayNames/.test(kod)) sorunlu.push(relative(process.cwd(), dosya));
    const calisan = kaynak.replace(/import\s+type\s[^;]*;/g, '');
    for (const m of calisan.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) dolas(resolve(dirname(dosya), m[1]));
  };
  for (const ad of [...MOBIL_MODULLER, 'queries/mappers.ts', ...ORTAK_KAPI]) dolas(kapiYolu(ad));
  for (const gerekli of ['kayitli-arama.mjs', 'mappers.ts', 'basvuru-gonder.ts', 'global-preferences.mjs']) {
    assert.ok([...gorulen].some((d) => d.endsWith(gerekli)), `${gerekli} denetimin kapsamında olmalı`);
  }
  assert.deepEqual(sorunlu, []);
});

test('öğrenci profili seçimi tek yerde: mappers.ts; web sorguları onu içe aktarır (mobil B4-4b)', () => {
  const esleyici = readFileSync('src/lib/queries/mappers.ts', 'utf8');
  const sorgular = readFileSync('src/lib/queries/index.ts', 'utf8');
  assert.match(esleyici, /export const STUDENT_SELECT = `/);
  for (const tablo of ['profiles (', 'student_skills', 'student_languages', 'student_projects', 'student_experiences', 'student_educations', 'student_certificates']) {
    assert.ok(esleyici.includes(tablo), `${tablo} seçimde olmalı`);
  }
  assert.doesNotMatch(sorgular, /const STUDENT_SELECT/);
  assert.match(sorgular, /\n  STUDENT_SELECT,\n[\s\S]*?\} from '\.\/mappers';/);
});
