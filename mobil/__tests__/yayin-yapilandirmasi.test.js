/**
 * Google Play yayın yapılandırması (Y1, 13 Aralık 2026).
 * Paket kimliği kalıcıdır; üretim AAB'si EAS'te uzak imzayla üretilir;
 * uygulamanın kullanmadığı izinler son manifestten çıkarılır.
 */
const { readFileSync } = require('fs');
const { join } = require('path');

const oku = (ad) => JSON.parse(readFileSync(join(__dirname, '..', ad), 'utf8'));
const app = oku('app.json').expo;
const eas = oku('eas.json');

test('paket kimliği ve sürüm', () => {
  expect(app.android.package).toBe('com.stajimvar.app');
  expect(app.version).toMatch(/^\d+\.\d+\.\d+$/);
  expect(Number.isInteger(app.android.versionCode)).toBe(true);
});

test('üretim profili: AAB, otomatik sürüm kodu, uzak imza', () => {
  expect(eas.cli.appVersionSource).toBe('remote');
  expect(eas.build.production.android.buildType).toBe('app-bundle');
  expect(eas.build.production.autoIncrement).toBe(true);
  expect(eas.build.production.credentialsSource).toBe('remote');
  /* Geliştirme ve iç dağıtım APK; üretimle karışmaz. */
  expect(eas.build.development.developmentClient).toBe(true);
  expect(eas.build.preview.android.buildType).toBe('apk');
});

test('kullanılmayan izinler engelli', () => {
  /*
    Dosyalar sistem dosya seçicisiyle (izinsiz) alınıyor; depolama izinleri
    expo-file-system'in manifestinden geliyor. SYSTEM_ALERT_WINDOW şablondan.
  */
  expect(app.android.blockedPermissions).toEqual(
    expect.arrayContaining([
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ]),
  );
});

test('imza ve hesap dosyaları depoya girmez', () => {
  const yoksay = readFileSync(join(__dirname, '..', '.gitignore'), 'utf8');
  for (const desen of ['*.jks', '*.keystore', 'credentials.json', 'google-services.json', '*service-account*.json']) {
    expect(yoksay).toContain(desen);
  }
});
