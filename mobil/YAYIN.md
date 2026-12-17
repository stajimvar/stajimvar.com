# Google Play yayını

## Derleme profilleri (`eas.json`)

| Profil | Çıktı | İmza | Kullanım |
|---|---|---|---|
| `development` | APK (geliştirme istemcisi) | hata ayıklama anahtarı | Emülatör ve yerel geliştirme |
| `preview` | APK | EAS'teki anahtar | İç dağıtım, cihaz testi |
| `production` | **AAB** | EAS'te uzak saklanan yükleme anahtarı | Google Play |

- Sürüm kodu (`versionCode`) EAS sunucularında tutulur ve her üretim derlemesinde otomatik artar (`appVersionSource: remote`).
- Kullanıcıya görünen sürüm `app.json` içindeki `version`'dır; yayın öncesi elle güncellenir.
- Yerel `npx expo run:android --variant release` çıktısı hata ayıklama anahtarıyla imzalanır; **Play'e yüklenmez.**
- Play App Signing açık olmalı: Google uygulama imza anahtarını tutar, EAS'teki anahtar yalnız yükleme anahtarıdır.

## İlk kurulum (hesap sahibi yapar)

1. `npx eas-cli login` ve `mobil/` içinde `npx eas-cli init` (Expo projesi oluşturur, `app.json`'a `extra.eas.projectId` ve `owner` yazar; bu değişiklik commit'lenir).
2. `npx eas-cli build -p android --profile production` (ilk derlemede EAS yükleme anahtarını üretir ve saklar).
3. Play Console'da uygulamayı oluştur, AAB'yi önce **dahili test** kanalına yükle.

## Anahtar ve hesap dosyaları

`*.jks`, `*.keystore`, `credentials.json`, `google-services.json`, Play hizmet hesabı JSON'ları depoya girmez (`.gitignore`). Gerekirse EAS'e dosya ya da gizli değişken olarak yüklenir.

## İzinler

`app.json` → `android.blockedPermissions`: depolama izinleri ve `SYSTEM_ALERT_WINDOW` son manifestten çıkarılır. Dosyalar sistem dosya seçicisiyle izinsiz alınır.
