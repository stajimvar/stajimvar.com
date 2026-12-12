# StajımVar mobil uygulaması — tasarım belgesi

Tarih: 11 Aralık 2026 · Durum: **TASLAK, kullanıcı onayı bekliyor** · Kod yok

Bu belge kod yazılmadan önce depo incelenerek hazırlandı (kullanıcı talimatı:
"önce mimariyi ve gerçek veri kaynaklarını çıkarsın, sonra ekranları ve ortak
kuralları tasarlasın"). Her veri kaynağı depoda dosya adıyla gösterildi; sayılar
11 Aralık 2026'da üretimden salt okuma ile ölçüldü.

---

## 1. Amaç ve başarı ölçütü

Öğrencinin staj ilanı, burs/fırsat, rehber, topluluk ve mesajlara telefondan
hızlı ulaşması; başvurusunu uygulamadan yapıp takip etmesi; başvuru durumu,
yeni mesaj ve kendisine uygun ilan olduğunda telefonuna bildirim gelmesi.

Başarı:

- Web sitesi hiçbir şekilde bozulmaz; aynı veritabanı ve aynı erişim kuralları.
- Uygulamada görünen her sayı ve her kayıt gerçek kaynaktan gelir; örnek/sahte veri yok.
- Arama, başvuru yolu ve zorunlu bilgiler web ile **aynı kod** üzerinden çalışır.
- Hız hedefleri (bölüm 9) mağaza sürümünde ölçülerek karşılanır.

## 2. Kullanıcı kararları (değişmez girdiler)

1. Aşamalı yayın. MVP: Staj ilanları · Burslar/Fırsatlar · Rehber · Topluluk ·
   Mesajlar · Profil ve CV · Başvurularım · Bildirimler.
   Sonraki aşamalar: 1) MT programları, 2) Etkinlikler, 3) İş ilanları.
2. Fırsat kategorileri: Burslar ve KYK · Yurt dışı programları · Destekler ve
   gençlik programları · Yarışmalar.
3. Arama web ile aynı mantık; yer tutucu "Staj, burs veya şirket ara".
4. Kartlarda yalnız var olan alanlar gösterilir.
5. Ana sayfa bandı gerçek veriden üretilir ("Bu hafta eklenen N yeni staj ilanı").
6. Misafir girişi: giriş yapmadan gezilebilir.
7. Hızlı bağlantılar: Başvurularım · Rehber · Fırsatlar · CV.
8. Bildirimler gerçek olaylara bağlı, üç ayrı tür: başvuru durumu · yeni mesaj ·
   sana uygun ilan (PR #572 ile aynı eşleşme kuralı).
9. İki başvuru yolu: şirket sayfası (uygulama içi tarayıcı) ve "StajımVar ile
   başvur" (uygulama içinde; okul/bölüm/fotoğraf denetimiyle).
10. Teknoloji: Expo / React Native, aynı depoda `mobil/` klasörü, mevcut Supabase.
11. Geliştirme sırası: inceleme → ana sayfa + ilanlar → fırsatlar + rehber →
    giriş/kayıt/profil/CV → başvurularım + başvuru → topluluk + mesajlar →
    bildirim → test + mağaza.

## 3. İncelemede çıkan ve taslak ekranı değiştiren bulgular

| # | Bulgu | Kaynak | Sonuç |
|---|---|---|---|
| B1 | Başvuru yolunu **öğrenci seçmiyor, ilan belirliyor**: `applicationMethod = internal` → "StajımVar ile Başvur"; aksi hâlde resmî adres varsa "Şirket sayfasında başvur" + "Başvurduğumu işaretle"; adres yoksa yalnız "Başvurduğumu işaretle". | `src/lib/basvuru-yolu.mjs` `basvuruYolu()` | İlan detayında iki düğme yan yana DEĞİL; ilanın yolu neyse o. Taslaktaki çift düğme düzeltiliyor. |
| B2 | Yayındaki 437 ilanın 421'i dış başvurulu, 16'sı StajımVar içi. | üretim (`application_method`) | "StajımVar ile Başvur" az ilanda görünecek; bu doğru davranış. |
| B3 | Okul, bölüm, şehir zorunlu (kapatılamayan pencere). Fotoğraf başvuruda zorunlu ve **sunucu** denetliyor. | `src/lib/ogrenci-temel-bilgileri.mjs`, `App.tsx` (20270224010000) | Mobil aynı modülü kullanır; fotoğraf denetimi istemcide yalnız yönlendirme, karar sunucuda. |
| B4 | Başvuruda CV'nin **ayrı kopyası** çıkarılıyor; kopya çıkmazsa başvuru yine gider, öğrenciye söylenir. KVKK onay sürümü ve profil kopyası başvuruyla yazılıyor. | `App.tsx` `submitApplication`, `src/lib/cv.ts`, `src/lib/auth.ts` `KVKK_VERSION` | Mobil aynı sırayı izler; bu mantık paylaşılan bir modüle taşınır (bölüm 6). |
| B5 | Yeni mesaj için `notifications` satırı **yazılmıyor**; mesajlar Realtime ile geliyor. 1 saatlik metinsiz e-posta kararı var (8 Ara). | `20261107010000_mesajlasma.sql`, `src/lib/queries/mesajlasma.ts` | Mesaj bildirimi için sunucuya yeni bir kaynak gerekiyor (bölüm 8). |
| B6 | "Bölümüne uygun yeni ilan" zaten `notifications`'a `uygun_yeni_ilan` olarak düşüyor; PR #572 (11 Ara 09:21'de birleşti) aynı kuralı e-posta için kullanıyor. | `20261226010000_bildirim_genisletme.sql`, `20270305010000_eslesme_epostasi.sql` | Push bu satırdan beslenir; kural yeniden yazılmaz. |
| B7 | Rehberler veritabanında değil, TypeScript dosyalarında (~79 yazı). | `src/data/rehberler.tsx`, `src/data/rehber-yazilari/*.tsx` | Derleme sırasında JSON'a çıkarılır (bölüm 7). |
| B8 | Web'de arama daraltıldığında tüm katalog sayfa sayfa arkada yükleniyor; yavaşlığın bir kaynağı bu. Katalog 437 ilan, ham ~730 kB. | `MatchedInternshipsView.tsx`, üretim | Mobil kataloğun tamamını telefonda tutar; arama anında ve yerel. |
| B9 | iOS'ta Google/Microsoft girişi sunulursa Apple ile Giriş de sunulmalı (App Store kuralı 4.8). | `src/lib/auth.ts` (`google`, `azure`) | iOS sürümüne Apple ile Giriş eklenir. |
| B10 | Hesabı uygulama içinden silme App Store/Play zorunluluğu; sunucu tarafı hazır. | `supabase/functions/hesap-sil` | Profil → Ayarlar'a "Hesabımı sil" bağlanır. |

## 4. Kapsam

**MVP'de:** bölüm 2'deki sekiz alan, öğrenci hesabı.

**MVP'de değil:**
- İşveren paneli. İşveren hesabıyla giriş yapılırsa "Şirket paneli şimdilik web'de"
  ekranı ve stajimvar.com/sirket bağlantısı gösterilir.
- Yönetici paneli.
- Reklam.
- MT, etkinlik, iş ilanı (sonraki aşamalar).
- Instagram/TikTok paylaşım araçları.

## 5. Mimari

```
stajimvar.com/            (aynı depo)
├─ src/lib/*.mjs          ← ortak, saf kurallar (değişmeden kullanılır)
├─ supabase/              ← tek veritabanı, tek RLS
└─ mobil/                 ← YENİ, Expo uygulaması
   ├─ app/                  expo-router ekranları (dosya = rota)
   ├─ src/veri/             Supabase sorguları (web'deki sorguların kopyası değil, ortak modülü çağıran ince katman)
   ├─ src/onbellek/         kalıcı sorgu önbelleği
   └─ src/bilesenler/       kart, düğme, iskelet…
```

- **Çatı:** Expo (güncel kararlı SDK), expo-router, TypeScript.
- **Veri katmanı:** `@supabase/supabase-js` + TanStack Query. Sorgu sonuçları
  telefonda kalıcı önbellekte (MMKV) tutulur; uygulama açılınca önce önbellek
  gösterilir, sonra arkada tazelenir.
- **Oturum:** Supabase oturumu `expo-secure-store`'da (şifreli). Uygulamada
  yalnız herkese açık anon anahtar bulunur; service key asla.
- **Ortak kod:** `mobil/metro.config.js` depo kökünü izler; `src/lib/*.mjs`
  modülleri doğrudan içe aktarılır. Tarayıcıya özgü (`window`, `document`)
  kullanan modüller mobilde kullanılmaz; hangilerinin uyumlu olduğu
  uygulama planında tek tek listelenir ve bir test bunu korur.
- **Web'e dokunulmaz.** Web'de değişecek tek şey, ortak hâle getirilecek
  küçük parçalar (bölüm 6) ve rehber JSON çıktısı (bölüm 7); her biri ayrı PR,
  web testleri yeşil kalmak şartıyla.
- **Yayın:** EAS Build (bulutta derleme, Mac gerekmez), EAS Submit.

## 6. Veri kaynakları (ekran ekran)

| Ekran | Okuma | Yazma | Kaynak dosya |
|---|---|---|---|
| Ana sayfa · İlanlar | `get_published_listings_catalog_v3` (24/sayfa, imleç + snapshot) | — | `src/lib/queries/index.ts` |
| İlan detayı | katalog satırı + `listings` | `saved_listings` | `src/lib/opportunities.ts` |
| Fırsatlar | `opportunities` (yayında 71; `opportunity_type` ile 4 kategoriye) | `saved_opportunities`, `opportunity_application_progress` | `src/lib/opportunities.ts`, `src/lib/firsat-kategori.mjs` |
| Rehber | rehber JSON (bölüm 7) | `saved_guides` | `src/data/rehberler.tsx` |
| Başvurularım | `applications`, `application_tracking` | `basvurdumIsaretle` | `src/lib/queries/index.ts` |
| StajımVar ile başvur | — | `applications` (+ CV kopyası, profil kopyası, KVKK sürümü, ön eleme cevapları), sonra `basvuru_paylasim_izni` | `App.tsx` `submitApplication` |
| Profil / CV | `profiles`, `student_profiles`, `social_profiles`, `cvs` kovası | aynı tablolar, `cvs` kovası | `src/lib/cv.ts`, `src/lib/profil-taslagi.mjs` |
| Topluluk | `akis_paylasimlari` RPC, `posts`, `post_likes`, `post_saves` | aynı | `src/lib/queries/sosyal.ts` |
| Mesajlar | `sohbetlerim`, `sohbet_*` RPC'leri, Realtime kanalı | `mesaj_gonder` RPC (tek yazma yolu) | `src/lib/queries/mesajlasma.ts` |
| Bildirimler | `notifications` (RLS: yalnız kendi) | `read_at` güncelleme | `src/lib/bildirim.ts`, `src/lib/bildirim-turu.mjs` |
| Ana sayfa bandı | katalogdan son 7 günde yayına girenlerin sayısı | — | katalog |

**Paylaşılacak kural modülleri** (`src/lib`, saf JS): `kayitli-arama`,
`sirket-takma-adlari`, `anasayfa-arama`, `basvuru-yolu`,
`ogrenci-temel-bilgileri`, `firsat-kategori`, `opportunity-domain`,
`bildirim-turu`, `bildirim-basvurusu`, `profil-taslagi`.

**Ortak hâle getirilecek tek parça:** `submitApplication`'ın sırası (CV kopyası →
başvuru → paylaşım izni) bugün `App.tsx` içinde. Ayrı bir modüle
(`src/lib/basvuru-gonder.ts`) taşınır; web ve mobil aynı işlevi çağırır. Bu ayrı
bir web PR'ıdır; davranış değişmez, mevcut testler bunu doğrular.

## 7. Rehber içeriği

- Web derlemesine bir adım eklenir: rehber verisi `public/rehber/veri.json`
  olarak yazılır (başlık, özet, konu, etiket, hızlı cevap, gövde bölümleri,
  güncellenme tarihi).
- Uygulama paketi bu dosyanın bir kopyasıyla gelir: rehberler internetsiz açılır.
- Uygulama açılışta `stajimvar.com/rehber/veri.json`'u arkada kontrol eder;
  yeni sürüm varsa önbelleği günceller.
- Rehber kartlarında "Temsili görsel" kuralı korunur.

## 8. Bildirimler (push)

**Tek kaynak `notifications` tablosu.** Web zili ve telefon bildirimi aynı
satırdan beslenir, ayrı kural yazılmaz.

Sunucuya eklenecekler (göç + Edge Function, ayrı PR):

1. `push_cihazlari` tablosu: kullanıcı, Expo push token, platform, son görülme.
   RLS: kullanıcı yalnız kendi satırını ekler/siler.
2. `notifications` INSERT tetikleyicisi → pg_net ile `push-tetik` Edge
   Function'ı. Bu, `eposta-tetik` ile aynı desen: gizli başlık, Vault doğrulaması,
   kuyruk ve `for update skip locked`.
3. `push-tetik` alıcının cihazlarına Expo Push API ile gönderir. Geçersiz
   token'ı siler. Aynı satır iki kez gönderilmez.

Türler ve kaynakları:

| Kullanıcı tercihi | `notifications.type` | Bugün var mı? |
|---|---|---|
| Başvuru durumu | `OGRENCI_BASVURU_TURLERI` (inceleniyor, değerlendirme, görüşme daveti, teklif, olumsuz…) | Var |
| Sana uygun ilan | `uygun_yeni_ilan` (günde en çok 1) | Var |
| Yeni mesaj | **yok** → `mesaj_gonder` alıcıya `yeni_mesaj` satırı yazar | Yeni |

- **Yeni mesaj bildirimi metinsizdir:** "Ad Soyad sana mesaj gönderdi". Mesaj
  metni bildirime yazılmaz (8 Aralık e-posta kararıyla aynı gizlilik). Aynı
  sohbet için okunmamışken tekrar bildirim gelmez; alıcı o sohbeti açıksa gelmez.
- **Tercihler:** Profil → Bildirim ayarları'nda üç ayrı anahtar. Hepsi
  varsayılan açık, telefonun izin penceresi ilk girişte değil ilk anlamlı anda
  (ilk başvuru ya da ilk mesaj) sorulur.
- **iOS:** APNs için Apple Developer üyeliği (99 $/yıl) gerekir; bu aşamaya
  gelene kadar ödeme yok. Bildirim, Expo Go'da değil Development Build'de denenir.

## 9. Hız hedefleri (ölçülür, mağaza sürümünde)

Orta seviye Android telefonda:

| Ölçüt | Hedef |
|---|---|
| Soğuk açılış → ana sayfa içerikli | < 2 sn |
| Önbellekli açılış → ana sayfa | < 1 sn |
| Aramada sonuç (katalog telefonda) | < 100 ms |
| Sonraki ilan sayfası (4G) | ~1 sn |
| Liste kaydırma | takılma yok |

Nasıl:
- Katalog ilk açılışta 24'lük sayfalarla arkada tamamlanır ve telefonda tutulur.
  Sonraki açılışta yalnız fark çekilir.
- Logolar disk önbelleğinde (`expo-image`).
- Listeler `FlashList`.
- Yükleme sırasında iskelet kartlar.
- Rehber paketin içinde.

## 10. Kimlik

- **Yöntemler:** e-posta/şifre, Google, Microsoft (`azure`), iOS'ta Apple ile Giriş.
- **Yönlendirme:** OAuth dönüşü `stajimvar://auth` derin bağlantısıyla.
  Supabase "Redirect URLs" listesine bu adres eklenmeli. Bu, Supabase panelinde
  bir ayar değişikliği; kullanıcı onayıyla yapılır.
- **Şifre sıfırlama:** e-postadaki bağlantı web'deki `/sifre-yenile`'ye gider
  (bugünkü akış). Uygulama ayrı bir sıfırlama ekranı kurmaz.
- **Kayıt:** `signUpStudent` ile aynı alanlar ve aynı KVKK onay sürümü.
- **Hesap silme:** `hesap-sil` Edge Function, "SİL" onayıyla.

## 11. Hata ve kenar durumları

- **İnternet yok:** önbellekteki veri gösterilir, üstte "Çevrimdışısın"
  şeridi. Yazma eylemleri (başvuru, mesaj, kaydetme) düğmede hata verir;
  sessizce kuyruğa alınmaz.
- **Sunucu hatası:** web'deki Türkçe hata metinleri kullanılır.
- **Çift başvuru:** sunucunun "Bu ilana zaten başvurdunuz" yanıtında liste
  yeniden okunur (web ile aynı).
- **Oturum süresi doldu:** sessiz yenileme; olmazsa giriş ekranı, sonra
  kaldığı yere dönüş.
- **Misafir dış başvuru:** web'deki 9 Kasım kuralı aynen geçerli; misafir dış
  başvuruya basınca kayıt ekranına gider, nedeni yazılır.

## 12. Test

- **Birim:** ortak `.mjs` modülleri zaten web testlerinde. Mobil katmana Jest
  ve `@testing-library/react-native`.
- **Uyum testi:** mobilin içe aktardığı her `src/lib` modülünün tarayıcı API'si
  kullanmadığını denetleyen test (`tests/` altında, web CI'ında koşar).
- **Uçtan uca:** Maestro ile Android emülatöründe (Pixel_8 AVD kurulu)
  akışlar: misafir gezinme, arama, giriş, başvuru, mesaj.
  Yerel Docker Supabase ve `*@test.local` hesaplarıyla; canlıda şifre girilmez.
- **CI:** `pr-dogrulama.yml`'a `mobil/` değiştiğinde tip denetimi ve Jest
  koşan bir adım. Web işleri etkilenmez.

## 13. Mağaza

- **Android:** Google Play Console, bir kerelik 25 $. Kapalı test → açık test → yayın.
- **iOS:** Apple Developer, 99 $/yıl. TestFlight → yayın. Derleme EAS'ta (Mac gerekmez).
- **Gerekenler:**
  - gizlilik politikası adresi (mevcut KVKK/Gizlilik sayfaları)
  - uygulama içi hesap silme
  - veri güvenliği formu
  - ekran görüntüleri (gerçek veriyle)

## 14. Sunucu ve web değişiklikleri (her biri ayrı PR)

1. `src/lib/basvuru-gonder.ts`: başvuru sırası `App.tsx`'ten taşınır, davranış aynı.
2. Rehber JSON çıktısı (`public/rehber/veri.json`).
3. `push_cihazlari` + `push-tetik` + `notifications` tetikleyicisi.
4. `mesaj_gonder` → `yeni_mesaj` bildirim satırı. Web zilinde de görünür; bunun
   istenip istenmediği açık soru 2'de.
5. Supabase Redirect URL'e `stajimvar://auth` (panel ayarı).

## 15. Açık sorular (kullanıcı kararı)

1. **Ad ve simge:** Uygulama adı "StajımVar" mı, mağaza alt başlığı ne olacak?
   Simge sitedeki logodan mı üretilsin?
2. **Mesaj bildirimi web zilinde de görünsün mü?** Görünmezse yalnız push gider;
   görünürse zilde de "Ad Soyad sana mesaj gönderdi" satırı olur.
3. **İlk mağaza:** Önce yalnız Android (Apple ücreti bildirim aşamasına kadar
   ertelenir) mi, ikisi birlikte mi?
4. **İşveren hesabı uygulamada:** MVP'de yalnız "panel web'de" ekranı yeterli mi?

## 16. Sonraki adım

Kullanıcı bu belgeyi onaylarsa uygulama planı (writing-plans) yazılır. Plan,
geliştirme sırasının her adımını ayrı ve test edilebilir parçalara böler.
Plan da onaylanmadan kod yazılmaz.
