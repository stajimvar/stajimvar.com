/*
  FIRSAT AÇIKLAMALARI GENİŞLETİLDİ — 42 KAYIT (26 Aralık 2026, kullanıcı onayı)

  20270402020000 ile eklenen 53 fırsatın 43'ünde açıklama + koşullar
  120 kelimenin altındaydı; site bu sayfaları noindex yapıyor
  (lib/anasayfa-baglantilari → firsatInceMi). Kullanıcı "Evet, uzat" dedi.

  Her metin 26 Aralık 2026'da kaydın resmî kaynağı (ve aynı kurumun
  başvuru sayfası) okunarak yapılı biçimde (## başlık, - madde, sonda
  resmî duyuru bağlantısı) yeniden yazıldı; kaynakta olmayan tarih ya da
  tutar eklenmedi. Toplam 160-230 kelime.

  EKLENMEYEN: tfsf-1-odaktaki-kadin-uluslararasi-fotograf-yarismasi —
  resmî site okunamadı, yeni bilgi eklenmedi; kayıt olduğu gibi kaldı.

  KORUMA: satır yalnız açıklaması bu göçün okuduğu metinle aynıysa (md5)
  güncelleniyor; araya biri metin yazdıysa dokunulmuyor.
*/

update public.opportunities set
  description = $metin$## Kısa bilgi
HAK-İŞ Konfederasyonu Gençlik Komitesi ile Ankara Yıldırım Beyazıt Üniversitesi'nin onuncu kez düzenlediği yarışmanın 2027 teması "Geleceğin Emeği, Emeğin Geleceği". Öğrenciler; yapay zekâda işçi hakları, yeni nesil sendikacılık, platform çalışması, geleceğin çalışma modelleri, sosyal koruma ya da yeşil işler başlıklarından birinde proje sunuyor. Projeler Türkçe veya İngilizce hazırlanabiliyor.

## Kimler başvurabilir
- Türkiye'deki üniversitelerde okuyan lisans ve lisansüstü öğrenciler (sitenin bir bölümünde KKTC üniversiteleri de sayılıyor)
- Yalnızca bireysel katılım; her kişi tek alt başlıkta tek proje gönderebilir
- Önceki yıllarda derece almış olanlar katılamaz

## Ödüller
- Birinciye 15 gr, ikinciye 10 gr, üçüncüye 5 gr altın; mansiyona 1 gr altın
- Dereceye girenlere HAK-İŞ'te bir aylık staj imkânı ve başarı belgesi

## Nasıl başvurulur
- Sitedeki başvuru formu (Word) eksiksiz doldurulur; eksik ya da hatalı bilgi başvuruyu geçersiz kılar
- Form, öğrenci belgesi veya diploma örneğiyle birlikte sitede belirtilen başvuru e-posta adresine gönderilir
- Projede bütçe, zaman planı ve beklenen çıktılar yer almalı
- Jüri yaratıcılık (%25), uygulanabilirlik (%25), katma değer (%20), paydaşlara etki (%15) ve kültürel katkıya (%15) göre puanlıyor

## Önemli tarihler
- Başvuru: 15 Aralık 2026 – 15 Mart 2027
- Değerlendirme: 16 Mart – 30 Nisan 2027
- Sonuçlar ve ödül töreni: Mayıs 2027

[Resmî duyuru](https://www.genclikfarkinda.net/)$metin$,
  eligibility = $metin$Türkiye'deki (sitenin bir bölümüne göre KKTC'deki de) üniversitelerde okuyan lisans ve lisansüstü öğrenciler bireysel olarak tek projeyle başvurabilir; daha önce derece alanlar katılamaz.$metin$,
  last_checked_at = now()
where slug = '10-ulusal-genclik-farkinda-proje-yarismasi-2027' and md5(description) = 'f798d2260ac5536f51551dffd98f73b3';

update public.opportunities set
  description = $metin$## Kısa bilgi
Finlandiya'daki Aalto Üniversitesi, öğrenim ücreti ödemekle yükümlü yüksek lisans adayları arasından en iyi sıralananlara Excellence Scholarship veriyor. Burs nakit ödeme değil, öğrenim ücretinden muafiyet şeklinde ve sayısı çok sınırlı. Bazı programlar hiç burs vermeyebiliyor.

## Kimler başvurabilir
- AB/AEA ve İsviçre vatandaşı olmayan, İngilizce programlarda ücret ödemesi gereken adaylar (T.C. vatandaşları dahil)
- Yüksek lisans için genel koşulları (lisans derecesi, dil yeterliği, belgelerin zamanında yüklenmesi) sağlayanlar

## Destek
- Öğrenim ücretinden muafiyet; yıllık ücret işletmede 15.000, teknoloji ve multidisipliner programlarda 17.000, sanat ve mimarlıkta 20.000 EUR
- Yaşam giderleri karşılanmaz; üniversite ayda en az 800 EUR kendi kaynağı öngörüyor

## Nasıl başvurulur
- Studyinfo üzerinden en fazla iki program tercihiyle başvurulur ve formdaki burs sorusu "evet" olarak yanıtlanır; bu yalnız başvuru döneminde mümkün
- Diploma, not dökümü, pasaport ve dil belgesi yüklenir; bazı programlar portfolyo veya GMAT/GRE ister
- AB dışı adaylar 100 EUR başvuru ücretini başvurudan sonraki yedi gün içinde öder
- Burs kararı kabul kararıyla birlikte bildirilir ve itiraz edilemez

## Önemli tarihler
- Başvuru formu: 7 Aralık 2026 – 5 Ocak 2027
- Belge yükleme: 12 Ocak 2027
- Kabul sonuçları: en erken 30 Mart 2027; teklifi kabul için son gün 21 Nisan 2027

[Resmî duyuru](https://www.aalto.fi/en/study-at-aalto/apply-to-masters-programmes)$metin$,
  eligibility = $metin$Finlandiya'da öğrenim ücreti ödemekle yükümlü AB/AEA/İsviçre dışı vatandaşlar (ör. T.C.) başvurabilir; yüksek lisans başvuru formundaki burs sorusunu "evet" olarak yanıtlamak yeterli.$metin$,
  last_checked_at = now()
where slug = 'aalto-university-excellence-scholarship-guz-2027' and md5(description) = 'a49f0c3dec0b7c9f4e723dfce581963f';

update public.opportunities set
  description = $metin$## Kısa bilgi
Aarhus Üniversitesi, Danimarka devletinin sağladığı burslarla Avrupa dışından gelen başarılı yüksek lisans adaylarına tam veya kısmi öğrenim ücreti muafiyeti veriyor. Bazı fakültelerde buna aylık yaşam bursu ekleniyor. Burs, kabul alınan programa bağlı ve üniversitedeki başka bir programa aktarılamıyor.

## Kimler başvurabilir
- Danimarka'da öğrenim ücreti ödemekle yükümlü AB/AEA dışı adaylar; AB/AEA/İsviçre vatandaşları başvuramaz
- Akademik olarak uygun bulunan adaylar sıralanıyor; mükemmel akademik geçmiş öncelikli

## Destek
- Arts ve Aarhus BSS fakültelerinde öğrenim ücreti muafiyeti ile aylık yaşam bursu
- Fen Bilimleri ve Teknik Bilimler fakültelerinde yalnız öğrenim ücreti muafiyeti
- Burs sayısı sınırlı, genellikle program başına bir ya da iki kişi
- Yalnız muafiyet alanlar oturum izni için yeterli maddi kaynak göstermeli

## Nasıl başvurulur
- Ayrı burs başvurusu yapılmaz, ek belge de yüklenmez; programa başvuran herkes otomatik değerlendirilir
- Teklif, başvuru sistemindeki kabul mektubuyla gelir ve çok kısa sürede kabul edilmelidir

## Önemli tarihler
- Yaz dönemi (Eylül girişi) başvuruları: 15 Ocak 2027
- Fen ve Teknik Bilimler'de burs süreci Mart'a kadar sürüyor; teklif kabul mektubundan sonra gelebilir
- Teklifleri kabul için son gün 1 Nisan; o tarihe kadar teklif almayanlar öğrenim ücreti öder

[Resmî duyuru](https://masters.au.dk/scholarships-and-grants)$metin$,
  eligibility = $metin$Danimarka'da öğrenim ücreti ödemekle yükümlü AB/AEA dışı yüksek lisans adayları başvurabilir; programa başvuran herkes otomatik değerlendirilir ve akademik başarı belirleyici.$metin$,
  last_checked_at = now()
where slug = 'aarhus-universitesi-danimarka-devlet-burslari-yaz-2027-basvuru-donemi' and md5(description) = 'bf3b9c06c631fabfc2be2b2d49435601';

update public.opportunities set
  description = $metin$## Kısa bilgi
Amsterdam Üniversitesi (UvA), Fen Fakültesi yüksek lisans programlarında Eylül 2027'de başlayacak bir öğrenciye 26.125 EUR tutarında Amsterdam Merit Scholarship veriyor. Burs öğrenim ücretinden indirim değil; öğrenci ücretin tamamını öder, burs ise aylık taksitlerle yatırılır.

## Kimler başvurabilir
- AB/AEA veya İsviçre vatandaşı olmayan, Hollanda öğrenim kredisine ve indirimli AEA ücretine hak kazanmayan adaylar
- Sınıfının ilk %10'unda yer alan (yaklaşık 4 üzerinden 3,5 ortalama) ve önceki programını en fazla 3 yıl önce bitirmiş olanlar
- UvA yüksek lisans programına ilk kez kabul alan, aynı dönem için tam kapsamlı başka bursu olmayanlar

## Destek
- 26.125 EUR, aylık taksitlerle; öğrenim ücreti de aylık taksitle ödenebilir
- İki yıllık programlarda ikinci yıl için ilk yılda en az 40 AKTS başarıyla tamamlanmalı

## Nasıl başvurulur
- Programa normal yoldan başvurulur ve formda UvA bursu kutusu işaretlenir
- En fazla 500 kelimelik motivasyon mektubu ile ders dışı etkinlikleri de içeren özgeçmiş eklenir
- Not ortalaması, mezun olunan kurumun akademik kalitesi, mektup ve özgeçmiş değerlendirilir

## Önemli tarihler
- Son başvuru: 15 Ocak 2027
- Seçim: Mart 2027; sonuçlar: Nisan 2027

[Resmî duyuru](https://www.uva.nl/en/education/fees-and-funding/masters-scholarships-and-loans/science)$metin$,
  eligibility = $metin$AB/AEA/İsviçre dışı vatandaşlar (ör. T.C.), Hollanda öğrenim kredisine hak kazanmayan, sınıfının ilk %10'unda olan, son 3 yıl içinde mezun olmuş ve UvA yüksek lisansına ilk kez kabul alan adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'amsterdam-merit-scholarship-uva-2027-2028' and md5(description) = '1348936f63fc56ea4bdf48a462adaba5';

update public.opportunities set
  description = $metin$## Kısa bilgi
Apple'ın Swift Student Challenge yarışmasında öğrenciler Swift ile geliştirdikleri uygulamaları gönderiyor. 2027'de ilk kez iOS, iPadOS, macOS, visionOS, tvOS ve watchOS dahil tüm Apple platformları için uygulama kabul ediliyor. Kazananlar yenilik, yaratıcılık, sosyal etki ya da kapsayıcılıkta öne çıkan projelerden seçiliyor.

## Kimler başvurabilir
- Akredite bir okulda kayıtlı ya da son 90 günde mezun olmuş öğrenciler, Apple Developer Academy veya bir STEM eğitim programı katılımcıları
- Son 6 ayda liseyi bitirip üniversite kabulü bekleyen ya da kabul almış olanlar
- Türkiye için en az 13 yaş; tam zamanlı geliştirici olarak çalışanlar katılamaz

## Ödüller
- Tüm kazananlara bir yıllık Apple Developer Program üyeliği ve özel hediye
- En iyi projeler (Distinguished Winners) Cupertino'da Apple deneyimine davet ediliyor

## Nasıl başvurulur
- Proje bireysel olmalı ve tüm içerik İngilizce hazırlanmalı; grup çalışması değerlendirilmez
- Xcode uygulaması ya da Swift Playground uygulaması en fazla 500 MB'lık ZIP dosyası olarak gönderilir
- Uygulama üç dakikada deneyimlenebilmeli, internetsiz çalışmalı; Xcode 27 veya Swift Playground 4.7 ile açılmalı
- Ücretsiz Apple Developer kaydı gerekiyor

## Önemli tarihler
- Çevrim içi hazırlık oturumları: 14 Ocak ve 4 Şubat 2027
- Gönderim: 8–28 Şubat 2027

[Resmî duyuru](https://developer.apple.com/swift-student-challenge/)$metin$,
  eligibility = $metin$Akredite bir okulda kayıtlı (veya son 90 günde mezun) öğrenciler ya da STEM programı katılımcıları başvurabilir; Türkiye için en az 13 yaş gerekiyor, tam zamanlı geliştiriciler katılamıyor.$metin$,
  last_checked_at = now()
where slug = 'apple-swift-student-challenge-2027' and md5(description) = '0209aa00c1d03e2167e1226018299e84';

update public.opportunities set
  description = $metin$## Kısa bilgi
Göteborg Üniversitesi'nin Axel Adler bursu, uygun her uluslararası yüksek lisans programında ve bazı lisans programlarında bir öğrencinin öğrenim ücretini program boyunca karşılıyor. Ücret vakıflar tarafından doğrudan üniversiteye ödeniyor. Sürdürülebilirlik odaklı yüksek lisans programları için ayrıca 2-12 kişiye verilen ek bir Axel Adler bursu var.

## Kimler başvurabilir
- İsveç'te öğrenim ücreti ödemekle yükümlü adaylar
- Göteborg'daki kampüs içi uluslararası bir programı birinci tercih yapan ve giriş koşullarını sağlayanlar; çevrim içi programlar kapsam dışı

## Destek
- Program süresince öğrenim ücretinden tam muafiyet; yaşam ve yol giderleri karşılanmaz
- Bursu korumak için her dönem kredilerin en az %75'i tamamlanmalı
- Başka bir öğrenim ücreti bursuyla birleştirilemez

## Nasıl başvurulur
- universityadmissions.se üzerinden program birinci tercih olarak seçilir, başvuru ücreti ödenir ve giriş belgeleri yüklenir
- Uygun adaylara burs başvuru talimatı e-postayla gelir
- Burs sisteminde her biri en fazla 3.000 karakterlik özgeçmiş ve motivasyon mektubu yazılır; dosya eklenemez
- Akademik kadro başvuruları bu metinlere ve gerekirse akademik başarıya göre sıralar

## Önemli tarihler
- Program başvurusu: 15 Ocak 2027
- Ücret ödeme ve belge yükleme: 1 Şubat 2027
- Burs talimatı e-postası: 10 Şubat 2027 civarı
- Sonuçlar: yüksek lisans 12 Nisan, lisans 15 Nisan 2027

[Resmî duyuru](https://gu.se/en/study-in-gothenburg/apply/scholarships-for-fee-paying-students/axel-adler-scholarship)$metin$,
  eligibility = $metin$İsveç'te öğrenim ücreti ödemekle yükümlü, Göteborg Üniversitesi'nin kampüs içi uluslararası programını birinci tercih yapan ve giriş koşullarını sağlayan adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'axel-adler-scholarship-2027-goteborg-universitesi' and md5(description) = '7733344e15edc8bd0ac35ade5b3e20ed';

update public.opportunities set
  description = $metin$## Kısa bilgi
Bayer Foundation, Otto Bayer, Jeff Schell ve Carl Duisberg adlarını taşıyan bilim burslarıyla öğrencilerin yurt dışında araştırma projesi, staj veya benzeri bir çalışma yapmasını destekliyor. Almanya dışında okuyan öğrenciler bu çalışmayı Almanya'daki bir araştırma kurumunda yapmak zorunda; Türkiye'deki öğrenciler için bu, Almanya'da kısa süreli araştırma fırsatı anlamına geliyor.

## Kimler başvurabilir
- İlaç keşfi: eczacılık ve veri bilimi dahil herhangi bir fen alanında, çalışması ilaç ya da reçetesiz sağlık ürünleri sektörüyle ilgili YL/doktora öğrencileri
- Tarım bilimleri: çalışması bitki bilimleri sektörüyle ilgili YL/doktora öğrencileri
- Tıp bilimleri: tüm tıp ve veteriner öğrencileri; tıp mühendisliği, uygulamalı tıp bilimleri, tıbbi veri bilimi veya halk sağlığı YL/doktora öğrencileri
- İklim ve sağlık: iklim değişikliğinin sağlık etkileri üzerine çalışan tıp, veteriner, fen, eczacılık, halk sağlığı veya epidemiyoloji öğrencileri

## Destek
- Kişi başı en fazla 10.000 EUR
- En fazla altı aylık araştırma, proje veya staj

## Nasıl başvurulur
- Program yönergesi ve SSS okunup gerekli belgeler önceden hazırlanır
- Başvuru, sayfadaki çevrim içi form üzerinden yapılır

## Önemli tarihler
- Başvuru: 10 Kasım 2026 – 18 Ocak 2027
- Karar tarihi sayfada belirtilmemiş

[Resmî duyuru](https://www.bayer-foundation.com/science/fellowships-stipends)$metin$,
  eligibility = $metin$İlaç keşfi, tarım bilimleri, tıp bilimleri veya iklim ve sağlık alanlarında çalışan YL/doktora öğrencileri ile tıp ve veteriner öğrencileri başvurabilir; Almanya dışında okuyanlar araştırmayı Almanya'daki bir kurumda yapmalı.$metin$,
  last_checked_at = now()
where slug = 'bayer-foundation-bilimsel-arastirma-burslari-2027' and md5(description) = 'f55a619b60104a4975680b64b3058820';

update public.opportunities set
  description = $metin$## Kısa bilgi
Milano'daki Bocconi Üniversitesi, 2027-28'de yüksek lisansa (MSc) başlayacak en başarılı adaylara öğrenim ücreti ve harçlarını tamamen karşılayan Graduate Merit Award veriyor. Ödüller turlara eşit dağıtılmıyor, çoğu ilk turlarda veriliyor. Rektörlüğün atadığı komite ödül sayısını ve alıcıları belirliyor; kararlar kesin.

## Kimler başvurabilir
- 2027-28 için Bocconi MSc programlarına başvuran uluslararası, İtalyan ve Bocconi mezunu adaylar
- Lisans derecesini Ekim 2027'ye kadar alacak olanlar; hâlâ okuyan ya da iki yıldan kısa süre önce mezun olanlar öncelikli

## Destek
- Bocconi öğrenim ücreti ve harçlarında %100 muafiyet; ortak diplomalarda yalnız Bocconi payı karşılanır
- İkinci yıl için 10 Eylül 2028'e kadar en az 50 kredi tamamlanırsa otomatik yenileme

## Nasıl başvurulur
- Ayrı burs başvurusu yok; Apply2B portalındaki kabul başvurusu değerlendiriliyor (başvuru ücreti 100 EUR)
- GMAT/GRE veya Bocconi çevrim içi testi, lisans not dökümü ve İngilizce özgeçmiş ile motivasyon metni zorunlu
- Ödül kabul sonucuyla bildirilir; çevrim içi kabul ve güncel özgeçmiş yükleme gerekir

## Önemli tarihler
- II. tur: 26 Ocak 2027 (sonuç 4 Mart)
- III. tur: 11 Mart 2027 (sonuç 13 Nisan)
- IV. tur: 29 Nisan 2027 (sonuç 10 Haziran)
- Şartlı kaydın kaldırılması için son gün: 30 Eylül 2027

[Resmî duyuru](https://www.unibocconi.it/en/applying-bocconi/master-science-and-ma-programs/funding/bocconi-graduate-merit-awards-ay-2027-28)$metin$,
  eligibility = $metin$Bocconi yüksek lisans (MSc) programlarına 2027-28 için başvuran adaylar ayrı başvuru yapmadan değerlendirilir; seçimde kabul dosyasındaki akademik başarı belirleyici.$metin$,
  last_checked_at = now()
where slug = 'bocconi-graduate-merit-awards-2027-2028' and md5(description) = 'dc5c858e2d9b5ccb704856a987f30d4a';

update public.opportunities set
  description = $metin$## Kısa bilgi
Bocconi Üniversitesi, 2021-22'den beri verdiği Graduate Women Award ile STEM alanındaki yüksek lisans programlarına başlayacak kadın öğrencilerin öğrenim ücretinin tamamını karşılıyor. Amaç, geleneksel olarak erkeklerin ağırlıkta olduğu bu alanlarda yetenekli kadınları desteklemek. Ödül, kabulün geldiği tur ve programa bağlı.

## Kimler başvurabilir
- 2027-28 için Bocconi'nin STEM yüksek lisans programlarına başvuran, her uyruktan kadın adaylar
- Burs komitesi akademik geçmişi ve yurt dışında iş ya da öğrenim deneyimini değerlendiriyor

## Destek
- Bocconi öğrenim ücreti ve harçlarında %100 muafiyet
- İkinci yılda (2028-29) yenileme için 10 Eylül 2028'e kadar en az 50 kredi gerekiyor

## Nasıl başvurulur
- Ayrı başvuru yok; Apply2B üzerinden yapılan MSc başvurusu (GMAT/GRE veya Bocconi testi, not dökümü, İngilizce özgeçmiş ve motivasyon metni) esas alınıyor
- Sonuç kabul kararıyla gelir; kayıt tamamlanıp kabul talimatı izlenmeli
- Program değiştirmek ya da teklifi reddedip başka turda kabul almak ödülü düşürür

## Önemli tarihler
- II. tur başvuru sonu: 26 Ocak 2027, sonuç 4 Mart 2027
- Sonraki turlar: 11 Mart ve 29 Nisan 2027
- 30 Eylül 2027'de hâlâ şartlı kayıtlı olanların ödülü iptal edilir

[Resmî duyuru](https://www.unibocconi.it/en/applying-bocconi/master-science-and-ma-programs/funding/graduate-women-award-ay-2027-28)$metin$,
  eligibility = $metin$Bocconi'nin STEM yüksek lisans programlarına 2027-28 için başvuran her uyruktan kadın adaylar değerlendirilir; akademik geçmiş ve yurt dışı deneyimi dikkate alınır.$metin$,
  last_checked_at = now()
where slug = 'bocconi-graduate-women-award-2027-2028-stem' and md5(description) = '11b26ae13a884bd4deb048675935836e';

update public.opportunities set
  description = $metin$## Kısa bilgi
Clarendon, Oxford Üniversitesi'nin en büyük lisansüstü burs programı; öğrenim ücretinin tamamını ve yaşam giderlerini karşılıyor. Tüm alanlara ve uyruklara açık, tam ve yarı zamanlı yüksek lisans ile DPhil programlarını kapsıyor. Ayrı başvuru yerine programa zamanında başvuranlar otomatik değerlendiriliyor.

## Kimler başvurabilir
- Oxford'da yeni bir yüksek lisans ya da DPhil programına başvuran her ülkeden adaylar
- Doktoraya veya ikinci yüksek lisansa geçecek mevcut Oxford yüksek lisans öğrencileri
- Ertelenmiş kabulü olanlar ve aynı dereceye devam edenler kapsam dışı

## Destek
- Öğrenim ücretinin tamamı
- Tam zamanlı öğrencilere en az UKRI doktora bursu düzeyinde yaşam gideri (2025-26 için en az 20.780 GBP/yıl)
- Yarı zamanlı öğrencilere bu tutarın altıda biri, üçte biri ya da yarısı kadar destek

## Nasıl başvurulur
- Ek belge gerekmez; programın Aralık ya da Ocak son tarihine kadar başvurmak yeterli
- Mükemmel akademik geçmiş (genellikle birinci derece onur veya dengi), referans mektupları, araştırma önerisi ve kişisel beyan belirleyici
- Bölümler aday gösterir, fakülteler Şubat-Mart'ta kısa liste yapar

## Önemli tarihler
- Ocak son tarihli programlarda başvuru genellikle 7 Ocak 2027; tarih programa göre değiştiği için program sayfası kontrol edilmeli
- İlk teklifler genellikle Nisan sonuna kadar gelir; Haziran ortasına kadar haber alamayanlara büyük olasılıkla burs çıkmamıştır

[Resmî duyuru](https://www.ox.ac.uk/admissions/graduate/fees-and-funding/funding/clarendon/applicants)$metin$,
  eligibility = $metin$Tüm uyruklardan ve alanlardan adaylar; Oxford'daki yeni bir yüksek lisans ya da DPhil programına, programın Aralık/Ocak son tarihine kadar başvuranlar otomatik değerlendirilir.$metin$,
  last_checked_at = now()
where slug = 'clarendon-scholarship-2027-28-oxford-universitesi' and md5(description) = 'ced0074121656346798b5f765ac274ce';

update public.opportunities set
  description = $metin$## Kısa bilgi
Kuzey Kıbrıs'taki Doğu Akdeniz Üniversitesi'nin (DAÜ) Lisansüstü Eğitim, Öğretim ve Araştırma Enstitüsü, 2026-2027 bahar döneminde lisansüstü programlara başlayacak adaylar için burs başvurularını çevrim içi sistemden alıyor. Süreç bölüm, fakülte, enstitü ve rektörlük onayından geçen aşamalı bir takvimle yürüyor. Burs türleri ve tutarları enstitünün burs listesinde yer alıyor, takvim belgesinde bu ayrıntılar yok.

## Kimler başvurabilir
- DAÜ'de bahar 2027 döneminde lisansüstü programa başvuran adaylar

## Nasıl başvurulur
- Başvuru, enstitünün çevrim içi başvuru sistemi üzerinden yapılır
- Bölümler önce adayları programa kabul açısından değerlendirir, ardından burs değerlendirmesi başlar
- Fakülteler burs önerdikleri adayları enstitüye bildirir; enstitü listeyi rektörlük onayına sunar
- Listede yer alan adaylar belirtilen tarihe kadar kayıt yaptırmalıdır

## Önemli tarihler
- Çevrim içi başvuru sonu: 4 Ocak 2027
- Bölümlerin kabul değerlendirmesi: 8 Ocak 2027'ye kadar
- Burs değerlendirmesinin başlaması: 13 Ocak 2027
- Fakültelerin enstitüye bildirimi: 19 Ocak 2027; enstitünün rektörlüğe sunması: 25 Ocak 2027
- Burslu aday listesinin DAÜ sitesinde ilanı: 27 Ocak 2027
- Burslu adaylar için kayıt sonu: 18 Şubat 2027

[Resmî duyuru](https://grad.emu.edu.tr/Documents/Academic-Calendar/IGSR%202026-2027%20Scholarship%20Calendar.pdf)$metin$,
  eligibility = $metin$DAÜ'de 2026-2027 bahar döneminde lisansüstü programlara başvuran adaylar burs için değerlendirilir; burs türleri ve koşulları enstitünün burs listesinde yer alıyor.$metin$,
  last_checked_at = now()
where slug = 'dau-lisansustu-burslari-2026-2027-bahar-donemi' and md5(description) = '80f409df19c855aa480c337b536740a8';

update public.opportunities set
  description = $metin$## Kısa bilgi
Danimarka Teknik Üniversitesi (DTU), güz döneminde yüksek lisansa başlayacak AB/AEA dışı öğrenciler arasından akademik olarak en başarılı olanlara öğrenim ücreti muafiyeti veriyor. Muafiyet iki yıllık öğrenim ücretinin tamamını kapsıyor, ancak sayısı çok sınırlı. Değerlendirme kabul süreciyle paralel yürütülüyor.

## Kimler başvurabilir
- Güz 2027 dönemine yüksek lisans başvurusu yapan AB/AEA dışı yeni öğrenciler; bahar girişi için muafiyet verilmiyor
- Danimarka'da lisans derecesi almış AB/AEA dışı adaylar da muafiyet için 15 Ocak'a kadar başvurmalı

## Destek
- İki yıl boyunca öğrenim ücretinin tamamı
- Sayfada yaşam gideri desteğinden söz edilmiyor

## Nasıl başvurulur
- Yüksek lisans başvurusuyla birlikte, muafiyet talep edildiğini açıkça belirten ayrı bir kişisel beyan yüklenir; bu beyan olmadan değerlendirme yapılmaz
- Beyan, lisans dönemindeki akademik başarılara odaklanmalı
- Not ortalaması, lisans üniversitesinin sıralaması, araştırma ve yayınlar, ilgili iş ya da öğretim deneyimi, yarışma ödülleri ve ders dışı etkinlikler dikkate alınır
- Muafiyet, kabul teklifi kabul edildikten sonra veriliyor

## Önemli tarihler
- Muafiyet için son başvuru: 15 Ocak 2027
- Program başlangıcı: Güz 2027

[Resmî duyuru](https://www.dtu.dk/english/education/graduate/fees-and-funding/tuition_fee_waivers)$metin$,
  eligibility = $metin$Güz 2027'ye yüksek lisans başvurusu yapan AB/AEA dışı yeni adaylar başvurabilir; başvuruyla birlikte muafiyet talebini belirten ayrı bir kişisel beyan yüklemek zorunlu.$metin$,
  last_checked_at = now()
where slug = 'dtu-ogrenim-ucreti-muafiyeti-ab-disi-yuksek-lisans-guz-2027' and md5(description) = 'aa144c4eb67c20b309cd13ba300b0f3d';

update public.opportunities set
  description = $metin$## Kısa bilgi
Avrupa Güney Gözlemevi (ESO), dokuzuncu Yaz Araştırma Programı'nda üniversite öğrencilerini Almanya Garching'deki genel merkezinde altı hafta ağırlıyor. Öğrenciler gezegenlerden galaksilere ve kozmolojiye uzanan projelerde ESO astronomlarıyla çalışıyor. Program dersler, mini çalıştay, planetaryum ve ELT enstrümanlarına ziyaret de içeriyor.

## Kimler başvurabilir
- Astronomi ve astrofiziğe ilgi duyan, henüz doktoraya kayıtlı olmayan üniversite öğrencileri
- Her ülkeden başvuru kabul ediliyor; ESO üye ülkeleri, Avustralya ve Şili öncelikli

## Destek
- Tam finanse program; Garching'e gidiş-dönüş yol masrafı karşılanıyor
- Elektrik, ısınma ve internetin dahil olduğu paylaşımlı daire
- Konaklama ve temel yaşam giderleri için ihtiyaca göre belirlenen burs; vize işlemleri öğrenciye ait

## Nasıl başvurulur
- ESO işe alım portalında her proje için ayrı ilan var; yalnız birinci tercih projeye başvurulur, ikinci tercih formda belirtilebilir
- Bir sayfalık motivasyon mektubu, özgeçmiş ve yarım sayfalık araştırma deneyimi özeti yüklenir
- Bir öğretim üyesinden referans mektubu portal üzerinden istenir; mektup da son tarihe kadar ulaşmalı
- E-postayla gönderilen ya da aynı kişiden birden fazla gelen başvurular değerlendirilmez

## Önemli tarihler
- Başvuru ve referans mektubu son tarihi: 31 Ocak 2027, 23.59 CET
- Program: 28 Haziran – 6 Ağustos 2027

[Resmî duyuru](https://www.eso.org/sci/meetings/2027/SummerResearch2027.html)$metin$,
  eligibility = $metin$Astronomi veya astrofiziğe ilgi duyan, henüz doktoraya başlamamış üniversite öğrencileri (fizik, bilgisayar, matematik vb.) başvurabilir; her ülkeden başvuru kabul ediliyor, ESO üye ülkelerine öncelik var.$metin$,
  last_checked_at = now()
where slug = 'eso-yaz-arastirma-programi-2027-almanya' and md5(description) = '1d45f6376c937448f130f54bef821e56';

update public.opportunities set
  description = $metin$## Kısa bilgi
Garanti BBVA'nın Genç Bankacılığı kapsamında düzenlediği Winter Camp, üniversitenin ilk yıllarındaki öğrencilere yönelik çevrim içi ve sertifikalı bir kariyer kampı. İki hafta süren program bankacılık, küresel bakış açısı ve geleceğin becerilerini bir araya getiriyor; özellikle yapay zekâ ve veri alanında yetkinlik kazandırmayı hedefliyor. Bankanın aynı sayfası, ilerleyen sınıflar için 3. sınıflara hibrit staj sunan Talent Camp'i ve İstanbul'da yaşayan 4. sınıflara şubede müşteri danışmanlığı deneyimi sunan Talent4Banking'i de tanıtıyor.

## Kimler başvurabilir
- Üniversite 1. ve 2. sınıf öğrencileri

## Destek
- Ücretsiz ve çevrim içi katılım
- Program sonunda sertifika

## Nasıl başvurulur
- Garanti BBVA'nın Genç Bankacılığı sayfasındaki "Detaylı Bilgi" bağlantısı, başvuru için Anbean Kampüs platformuna yönlendiriyor
- Başvuru adımları bankanın kendi sayfasında anlatılmıyor

## Önemli tarihler
- Son başvuru: 27 Aralık 2026
- Program: 25 Ocak – 5 Şubat 2027 (Anbean ilanına göre; bankanın sayfasında tarih verilmemiş)

[Resmî duyuru](https://www.garantibbva.com.tr/genc-bankaciligi)$metin$,
  eligibility = $metin$Üniversite 1. ve 2. sınıf öğrencileri başvurabilir; program çevrim içi, ücretsiz ve iki hafta sürüyor.$metin$,
  last_checked_at = now()
where slug = 'garanti-bbva-genc-winter-camp-2027' and md5(description) = '2fd01b3d2509ab3543957a8e6acb458c';

update public.opportunities set
  description = $metin$## Kısa bilgi
Cenevre'deki Geneva Graduate Institute (IHEID), Eylül 2027'de başlayacak yüksek lisans öğrencilerine mali ihtiyaç ve akademik başarıya göre tam ya da kısmi burs ve öğrenim ücreti indirimi veriyor. Kabul kararları mali durumdan bağımsız alınıyor; yardımı ayrı bir Mali Yardım Komitesi belirliyor. Kabul edilen yüksek lisans öğrencilerinin yaklaşık %10-15'i burs alıyor.

## Kimler başvurabilir
- Ana (Ocak) turda yüksek lisans programına başvuran ve mali ihtiyacını belgeleyen adaylar
- Lisans derecesi olan ya da kayıttan önce alacak olanlar; C1 düzeyinde İngilizce belgesi gerekiyor

## Destek
- Tam veya kısmi burs ve/veya öğrenim ücreti indirimi
- İhtiyaç sürerse ikinci yıl için yenilenebilir
- Kabul edilen tüm doktora öğrencilerine dört yıllık destek paketi

## Nasıl başvurulur
- Mali yardım, başvuru formundaki mali bilgiler bölümü doldurularak istenir; gelir, birikim ve aile katkısı belgelenmeli
- Not dökümü ve diploma, motivasyon mektubu, 1-2 sayfalık özgeçmiş ve 2-3 referans mektubu PDF olarak yüklenir
- Ocak turunda başvuru ücreti 100 CHF

## Önemli tarihler
- Ana tur (mali yardım için tek fırsat): 14 Ocak 2027
- Referans mektupları: 21 Ocak 2027
- Sonuçlar: 15 Mart 2027; kabulü onaylamak için son gün 15 Nisan 2027

[Resmî duyuru](https://graduateinstitute.ch/application)$metin$,
  eligibility = $metin$Eylül 2027'de başlayacak yüksek lisans programlarına Ocak turunda başvuran ve mali ihtiyacını belgeleyen adaylar mali yardım isteyebilir; doktora tekliflerinin tümü 4 yıllık destek paketi içeriyor.$metin$,
  last_checked_at = now()
where slug = 'geneva-graduate-institute-iheid-yuksek-lisans-mali-yardim-eylul-2027' and md5(description) = '5eb6d4608209706dac21f41c6f610523';

update public.opportunities set
  description = $metin$## Kısa bilgi
Google Summer of Code, açık kaynağa yeni başlayan katılımcıların mentor eşliğinde bir açık kaynak projesinde çevrim içi çalıştığı küresel bir program. 2027, programın 23. dönemi; çalışma Mayıs'tan itibaren yaklaşık üç ay sürüyor. Bugüne kadar 123 ülkeden 23 binden fazla yeni katılımcı programda yer aldı.

## Kimler başvurabilir
- Açık kaynak geliştirmeye yeni başlayanlar ve öğrenciler; program kurallarına göre 18 yaş ve üstü
- Türkiye'den katılım mümkün

## Destek
- Ödeme tutarı ülkeye göre belirleniyor; duyuruda rakam verilmemiş
- Projeler boyunca deneyimli mentorlardan rehberlik

## Nasıl başvurulur
- Önce katılımcı organizasyonlar seçiliyor; ilgilenilen organizasyonlarla erken iletişime geçmek seçilme şansını artırıyor
- Her projenin hoş geldin belgeleri ve yapay zekâ kullanım kuralları okunmalı, katkı yönergelerine uyulmalı
- Katılımcı rehberi, program kuralları ve SSS incelendikten sonra proje önerisi gönderilir

## Önemli tarihler
- Organizasyon başvuruları: 18 Ocak – 2 Şubat 2027
- Katılımcı başvuruları: 15–30 Mart 2027, 18.00 UTC
- Kodlama dönemi: Mayıs 2027'den itibaren yaklaşık 3 ay

[Resmî duyuru](https://opensource.googleblog.com/2026/12/collaborate-code-create-gsoc-2027-is-here.html)$metin$,
  eligibility = $metin$Açık kaynağa yeni başlayanlar ve öğrenciler başvurabilir (program kurallarına göre 18 yaş ve üstü); Türkiye'den katılım mümkün.$metin$,
  last_checked_at = now()
where slug = 'google-summer-of-code-2027' and md5(description) = '26211a9bf3dd795202c77718fa672f0a';

update public.opportunities set
  description = $metin$## Kısa bilgi
British Council ile İngiltere'deki üniversitelerin ortak yürüttüğü GREAT Scholarships, 2027-28 akademik yılında Türkiye'den öğrencilere bir yıllık ders ağırlıklı (taught) yüksek lisans programları için burs sunuyor. Burs öğrenim ücretine en az 10.000 GBP katkı sağlıyor ve kayıttan sonra üniversite tarafından ödeniyor. Uygun bölümler ve son başvuru tarihleri her üniversitenin kendi sayfasında.

## Kimler başvurabilir
- Türkiye pasaportu taşıyan ve Türkiye'de sürekli ikamet eden adaylar
- Katılımcı üniversitelerde yüksek lisansa giriş sağlayan lisans derecesine sahip olanlar
- Alanda iş deneyimi ya da alana ilgisini kanıtlayabilen, üniversitenin İngilizce ve akademik şartlarını karşılayanlar

## Destek
- Öğrenim ücretine en az 10.000 GBP katkı
- Katılımcı üniversiteler: Bangor, Birkbeck, Cranfield, Edinburgh Napier, King's Business School, Kingston, Royal Holloway, Hull, Kent ve St Andrews

## Nasıl başvurulur
- Study UK sitesindeki ilgili üniversite sayfasından üniversitenin kendi burs sayfasına geçilir ve oradaki talimatlarla başvurulur
- Seçilenlere üniversite doğrudan bilgi verir
- Burslular İngiltere yükseköğretiminin elçisi olarak etkinliklere katılmayı ve British Council ile iletişimi sürdürmeyi üstlenir

## Önemli tarihler
- Son başvuru tarihleri üniversiteye göre değişiyor; ortak sayfada tarih verilmemiş

[Resmî duyuru](https://study-uk.britishcouncil.org/scholarships-funding/great-scholarships/turkey)$metin$,
  eligibility = $metin$Türkiye pasaportu taşıyan ve Türkiye'de yaşayan, 10 katılımcı İngiliz üniversitesinden birinde bir yıllık taught yüksek lisans yapacak ve üniversitenin akademik ile İngilizce şartlarını karşılayan adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'great-scholarships-2027-28-turkiye' and md5(description) = 'fb2a39bf70146e59ce16060c9f3593a6';

update public.opportunities set
  description = $metin$## Kısa bilgi
Heidelberg Laureate Forum, Abel, Turing ve Fields ödüllü bilim insanlarını matematik ve bilgisayar bilimindeki genç araştırmacılarla bir hafta buluşturuyor. 2027'deki 14. forum Heidelberg Kongre Merkezi'nde yapılacak. Her disiplinde en yüksek puanı alan 100 başvuru sahibi davet ediliyor.

## Kimler başvurabilir
- Matematik, bilgisayar bilimi veya yakın alanlarda lisans ya da yüksek lisans öğrencileri (henüz yüksek lisans derecesi olmayanlar)
- Doktora öğrencileri ve son beş yılda doktorasını tamamlamış araştırmacılar; doktora sonrası her çocuk için süre bir yıl uzuyor
- Her akademik düzeyde yalnız bir kez katılınabilir; milliyet kısıtı yok

## Destek
- 11-18 Eylül arası kahvaltılı otel konaklaması, öğle ve akşam yemekleri
- Yol masrafı otomatik karşılanmıyor; önce kendi kurumundan destek isteyip ret alan katılımcılar seyahat bursuna başvurabiliyor

## Nasıl başvurulur
- Özgeçmiş, motivasyon yazısı ve bir profesör ya da danışmanın sistem üzerinden gönderdiği referans mektubu gerekiyor
- Doktora ve doktora sonrası adaylar tez özeti, not dökümü ve varsa yayın listesi de ekliyor
- Her başvuruyu ACM, DNVA ve IMU'nun atadığı en az üç hakem puanlıyor

## Önemli tarihler
- Başvuru: 11 Kasım 2026 – 11 Şubat 2027
- Sonuç bildirimi: Nisan 2027 sonu
- Seyahat bursu başvurusu: 3 Mayıs – 23 Haziran 2027
- Forum: 11–18 Eylül 2027

[Resmî duyuru](https://www.heidelberg-laureate-forum.org/faq)$metin$,
  eligibility = $metin$Matematik, bilgisayar bilimi veya yakın alanlarda lisans/yüksek lisans (YL derecesi henüz olmayan) ve doktora öğrencileri ile son 5 yılda doktora almış araştırmacılar başvurabilir; milliyet kısıtı yok.$metin$,
  last_checked_at = now()
where slug = 'heidelberg-laureate-forum-2027-genc-arastirmacilar' and md5(description) = 'd3a28308d2de1bd89143662568c266fa';

update public.opportunities set
  description = $metin$## Kısa bilgi
Helsinki Üniversitesi, yaklaşık 40 İngilizce yüksek lisans programına kabul alan ve öğrenim ücreti ödemesi gereken öğrencilere yarım ya da tam öğrenim ücreti bursu veriyor. Burslar iki yıl sürüyor; sayıları çok sınırlı ve çoğu %50 muafiyet şeklinde.

## Kimler başvurabilir
- AB/AEA ve İsviçre dışından gelen, Finlandiya'da daimi oturumu olmayan, ücret ödemekle yükümlü adaylar
- Yüksek lisans programına kabul alan, vize ve oturum iznine uygun, önceki öğreniminde mükemmel sonuç almış olanlar

## Destek
- %50 veya %100 öğrenim ücreti muafiyeti, iki yıl; yıllık ücret programa göre 13.000, 15.000 ya da 18.000 EUR
- Devam için yılda en az 55 AKTS tamamlanmalı; ilk yılın sonunda ilerleme kontrol edilir
- Yaşam giderleri için burs yok

## Nasıl başvurulur
- Burs, yüksek lisans başvurusunda kullanılan aynı form üzerinden %50 veya %100 kategorisi seçilerek istenir
- AB dışı adaylar Studyinfo'da 100 EUR'luk ulusal başvuru ücretini öder
- Seçimde önceki akademik başarı, motivasyon mektubu ve burs gerekçesi değerlendirilir
- Sonuç kabul e-postasıyla gelir; muafiyetin geçerli olması için burs sözleşmesi onaylanmalı

## Önemli tarihler
- Başvuru dönemi: 5–19 Ocak 2027
- Dönem başlangıcı: 1 Ağustos 2027
- İlk yıl ücret ödemesi: 31 Ağustos 2027'ye kadar

[Resmî duyuru](https://www.helsinki.fi/en/admissions-and-education/apply-bachelors-and-masters-programmes/tuition-fees-and-scholarship-programme)$metin$,
  eligibility = $metin$Öğrenim ücreti ödemekle yükümlü AB/AEA/İsviçre dışı vatandaşlar başvurabilir; yüksek lisans programına kabul almak ve önceki öğreniminde yüksek başarı göstermiş olmak gerekiyor.$metin$,
  last_checked_at = now()
where slug = 'helsinki-universitesi-yuksek-lisans-ogrenim-ucreti-bursu-guz-2027' and md5(description) = '4f93d94b0c01ea6d5b31157745b71899';

update public.opportunities set
  description = $metin$## Kısa bilgi
Dresden'deki Helmholtz-Zentrum Dresden-Rossendorf (HZDR), ileri dönem öğrencilere sekiz haftalık ücretli bir yaz araştırma programı sunuyor. Katılımcılar bir araştırma grubunda laboratuvar çalışması, veri analizi, bilimsel hesaplama ya da kuramsal araştırma yürütüyor. Program haftalık dersler, laboratuvar turları, ekip toplantıları ve danışmanla birebir görüşmeleri de içeriyor.

## Kimler başvurabilir
- Fen ve yaşam bilimleri, tıp, mühendislik veya ilgili alanlarda okuyan ileri dönem öğrenciler
- Dünyanın her yerinden başvuru kabul ediliyor; yazılı ve sözlü iyi İngilizce gerekiyor
- 26 Temmuz – 27 Ağustos ortak ders dönemi dahil tüm proje süresince katılabilecek olanlar

## Destek
- Aylık maaş (tutar sayfada yok)
- Konaklama desteği ve yol masrafının bir kısmının karşılanması

## Nasıl başvurulur
- Başvurular özgeçmiş, akademik kayıtlar ve bir profesör, grup lideri ya da üniversitedeki bir bilim insanından alınan referans mektubuna göre değerlendirilir
- Program sonunda katılımcılara performans geri bildirimi veriliyor

## Önemli tarihler
- Başvuru: 2 Kasım 2026 – 24 Ocak 2027, 22.00 CET
- Seçimin Mart 2027 sonuna kadar tamamlanması bekleniyor
- Program: Temmuz–Eylül 2027 arasında sekiz hafta

[Resmî duyuru](https://www.hzdr.de/db/Cms?pNid=2527)$metin$,
  eligibility = $metin$Fen ve yaşam bilimleri, tıp, mühendislik veya ilgili alanlarda okuyan, iyi İngilizce bilen ileri dönem öğrenciler dünyanın her yerinden başvurabilir; hocadan referans mektubu gerekli.$metin$,
  last_checked_at = now()
where slug = 'hzdr-yaz-ogrencisi-programi-2027' and md5(description) = '3d51c85a2108f55a6f159ad39668b19a';

update public.opportunities set
  description = $metin$## Kısa bilgi
Uluslararası Uygulamalı Sistem Analizi Enstitüsü (IIASA), Genç Bilim İnsanları Yaz Programı'nda (YSSP) doktora öğrencilerinin yaz boyunca kendi araştırma projelerini enstitü araştırmacılarının danışmanlığında yürütmesini sağlıyor. Her katılımcıya iki farklı araştırma grubundan iki danışman atanıyor. Programın 50. yılı için 16-17 Haziran 2027'de ayrıca bir yıldönümü etkinliği planlanmış.

## Kimler başvurabilir
- Dünyanın her yerinden, tercihen tezini bir iki yıl içinde bitirecek doktora öğrencileri
- Araştırması IIASA'nın sistem analizi, biyoçeşitlilik ve doğal kaynaklar, enerji-iklim-çevre veya nüfus ve adil toplumlar alanlarıyla örtüşenler
- Yeterli İngilizcesi olan, programın tamamına yerinde ve tam zamanlı katılabilecek olanlar

## Destek
- Fon durumu ülkeye göre değişiyor; başvuru sayfasında tutar yok

## Nasıl başvurulur
- Başvurudan önce yarım sayfalık proje taslağı ve özgeçmiş ilgili YSSP irtibat kişisine ya da bir IIASA araştırmacısına gönderilir
- Onlyfy sisteminde iki araştırma grubu tercihi, bölümleri en fazla 2.500 karakterlik araştırma önerisi ve özgeçmiş, motivasyon mektubu ile yayın listesini içeren tek PDF yüklenir
- İki referansın iletişim bilgileri istenir; form kaydedilemediği için tek seferde doldurulmalı

## Önemli tarihler
- Son başvuru: 10 Ocak 2027, 23.00 CET
- Program: Yaz 2027, yerinde ve tam zamanlı (tarihler sayfada yok)

[Resmî duyuru](https://iiasa.ac.at/early-career/yssp-young-scientists-summer-program/application-information)$metin$,
  eligibility = $metin$Araştırması IIASA alanlarıyla (iklim, enerji, nüfus, sürdürülebilirlik vb.) örtüşen, tercihen tezini 1-2 yıl içinde bitirecek doktora öğrencileri dünyanın her yerinden başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'iiasa-genc-bilim-insanlari-yaz-programi-yssp-2027' and md5(description) = '35f600df40ba04a77b7011b7db5fb60e';

update public.opportunities set
  description = $metin$## Kısa bilgi
Viyana yakınlarındaki Institute of Science and Technology Austria (ISTA), lisans veya yüksek lisans mezunlarını kabul eden, tam finanse bir doktora programı yürütüyor. Program biyoloji, kimya ve malzeme, bilgisayar bilimi, veri bilimi ve bilimsel hesaplama, matematik, nörobilim ve fizik alanlarını kapsıyor. Bu dönemde yalnız başvuru portalında listelenen gruplar yeni öğrenci alıyor.

## Kimler başvurabilir
- Biyoloji, kimya, nörobilim, matematik, bilgisayar bilimi, fizik, veri bilimi, astronomi, yer bilimleri veya ilgili alanlarda lisans ya da yüksek lisans derecesi olanlar
- Tüm belgeler İngilizce olmalı; sayfada dil sınavı şartı yok

## Destek
- Tam finanse doktora pozisyonu (iş sözleşmesiyle maaş); tutar başvuru sayfasında yok

## Nasıl başvurulur
- Özgeçmiş, araştırma geçmişini ve motivasyonu anlatan amaç beyanı, tüm not dökümleri ve diplomalar yüklenir
- Grup tercihleri, katkı vermek istenen bir ISTA makalesi ve en anlamlı araştırma deneyimi hakkında üç kısa soru yanıtlanır
- Üç referansın bilgisi girilir; akademik mektuplar öncelikli
- Kısa listedekilerle Şubat sonu–Mart başında çoğunlukla çevrim içi mülakat yapılır

## Önemli tarihler
- Başvuru: 8 Ocak 2027, 15.00 CET
- Referans mektupları: 12 Ocak 2027, 23.59 CET
- Kararlar Mart başında; tekliflere yanıt için son gün 15 Nisan 2027
- Program başlangıcı: 15 Eylül 2027

[Resmî duyuru](https://phd.ista.ac.at/phd-application-admission/)$metin$,
  eligibility = $metin$Biyoloji, kimya, nörobilim, matematik, bilgisayar bilimi, fizik, veri bilimi, astronomi, yer bilimleri ve ilgili alanlarda lisans veya yüksek lisans derecesi olan adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'ista-doktora-programi-2027-avusturya-tam-finanse' and md5(description) = 'e1040b29db35475350cf94b25449e08d';

update public.opportunities set
  description = $metin$## Kısa bilgi
Suudi Arabistan'daki KAUST (King Abdullah Bilim ve Teknoloji Üniversitesi), Güz 2027 dönemi için yüksek lisans, birleşik yüksek lisans-doktora ve doktora başvurularını ikinci tur kapsamında alıyor. Kabul edilen öğrencilerin tamamı KAUST Fellowship adlı tam bursla okuyor; üniversite bu desteğin yıllık değerini kişiye göre 70-80 bin USD olarak hesaplıyor.
## Kimler başvurabilir
- Lisansını bitirmiş ya da başvurduğu dönem başlamadan bitirecek, araştırma kariyeri hedefleyen adaylar
- Tüm uyruklardan başvuru kabul ediliyor; rekabet yüksek olduğu için güçlü akademik geçmiş bekleniyor
- Dışarıdan sponsor veya fon desteği alan öğrenciler burstan yararlanamayabilir
## Destek
- Öğrenim ve laboratuvar ücretlerinin tamamı (yılda 35.000 USD'ye kadar)
- Yıllık burs: yüksek lisansta 20.000 USD, doktorada nitelik ve ilerlemeye göre 25.000-30.000 USD
- Kampüste konut (bekârlara paylaşımlı, evlilere iki odalı daire) ve sağlık sigortası
- Vize, KAUST'a ilk taşınma ve mezuniyette dönüş yol masrafları
## Nasıl başvurulur
- Başvuru KAUST kabul portalından çevrim içi yapılıyor; üniversite tüm belgelerin eksiksiz yüklenmesini ve mülakat davetlerine hızlı yanıt verilmesini öneriyor
## Önemli tarihler
- Başvuru açılışı: 28 Eylül 2026
- Son başvuru: 3 Ocak 2027
- Kararlar: en geç 17 Mart 2027
- Güz dönemi başlangıcı: 29 Ağustos 2027 (tarihler başvuru yoğunluğuna göre değişebilir)

[Resmî duyuru](https://admissions.kaust.edu.sa/how-to-apply/admission-timelines)$metin$,
  eligibility = $metin$Lisansını tamamlamış ya da Güz 2027 başlamadan tamamlayacak, fen ve mühendislik alanlarında araştırma kariyeri hedefleyen her uyruktan aday KAUST'un MS, MS/PhD ve PhD programlarına başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'kaust-yuksek-lisans-ve-doktora-burslari-guz-2027' and md5(description) = 'da0f64510affea509539b863c30677ee';

update public.opportunities set
  description = $metin$## Kısa bilgi
KAUST'un Ziyaretçi Öğrenci Araştırma Programı (VSRP), STEM alanındaki lisans ve yüksek lisans öğrencilerine Suudi Arabistan'daki kampüste bir öğretim üyesinin projesinde araştırma stajı yapma imkânı veriyor. Öğrenciler 100'den fazla proje arasından seçim yapıyor ve başvurular yıl boyunca açık.
## Kimler başvurabilir
- Lisansın en az 3. sınıfındaki öğrenciler ile yüksek lisans öğrencileri; derecesini staj başlangıcından sonraki bir yıl içinde tamamlayacak olanlar da uygun
- Not ortalaması en az 3.5/4 ya da dengi
- İngilizce yeterlik: örneğin IELTS genel 6.5 (her bölüm en az 6) veya Duolingo 110; puan başvuruda zorunlu değil, değerlendirme sırasında istenebilir
- Doktora öğrencileri, mevcut KAUST öğrencileri ve mezunları başvuramıyor
## Destek
- Aylık 1.000 USD burs
- Özel oda ve banyolu konaklama, gidiş-dönüş uçak bileti
## Nasıl başvurulur
- Proje arama sayfasından bir proje seçilip o projenin sayfasındaki başvuru düğmesiyle başvuruluyor; aynı anda tek başvuru yapılabiliyor, ücret yok
- İstenenler: İngilizce transkriptler, mevcut üniversiteden bir öğretim üyesinin tavsiye mektubu (KAUST hocayla kendisi iletişime geçiyor), en az 6 ay geçerli pasaport, niyet mektubu ve özgeçmiş
## Önemli tarihler
- Son başvuru tarihi yok; kararlar sabit bir takvim olmadan, değerlendirme bitince bildiriliyor
- Staj 2-6 ay sürüyor; başlangıç ve bitiş yıl içinde esnek seçiliyor

[Resmî duyuru](https://admissions.kaust.edu.sa/study/internships)$metin$,
  eligibility = $metin$STEM alanında lisansın en az 3. sınıfındaki ya da yüksek lisanstaki, not ortalaması 3.5/4 ve üzeri olan öğrenciler başvurabilir; doktora öğrencileri ile KAUST öğrencileri ve mezunları kapsam dışında.$metin$,
  last_checked_at = now()
where slug = 'kaust-ziyaretci-ogrenci-arastirma-programi-vsrp' and md5(description) = '711bbab97448894b9ab903820ab2a1bb';

update public.opportunities set
  description = $metin$## Kısa bilgi
İsveç'in KTH Kraliyet Teknoloji Enstitüsü, öğrenim ücreti ödemekle yükümlü yüksek lisans öğrencilerine ücretin tamamını karşılayan KTH Scholarship veriyor. Burs ağırlıklı olarak akademik başarıya göre veriliyor; 2026'da programa kabul edilen 718 burs adayından 65'i (%9) bursa aday gösterildi.
## Kimler başvurabilir
- Öğrenim ücreti ödeyecek öğrenciler (AB/AEA dışı vatandaşlar, örneğin T.C. vatandaşları)
- universityadmissions.se'de bir KTH yüksek lisans programını birinci tercih yapıp başvuru ücretini ödemiş ve programın giriş şartlarını karşılayan adaylar; 2.-4. tercihler için burs yok
- Ortak Erasmus+ ve EIT programları ile Computer Simulations for Science and Engineering programı kapsam dışı
## Destek
- Bir veya iki yıllık programın öğrenim ücretinin tamamı; ikinci yıl, ilk yılın başarılı geçmesine bağlı
- Yaşam giderleri karşılanmıyor
## Nasıl başvurulur
- Önce universityadmissions.se üzerinden programa birinci tercih olarak başvuruluyor ve belgeler son tarihe kadar yükleniyor
- Burs penceresi açılınca KTH'nin burs sayfasındaki form dolduruluyor; ek belge istenmiyor, değerlendirme programa yüklenen belgeler üzerinden yapılıyor
- Notlar, lisans alınan üniversitenin sıralaması, araştırma ve yayınlar, iş deneyimi, yarışma ödülleri ve KTH diplomasıyla sürdürülebilir kalkınmaya nasıl katkı verileceğine dair motivasyon değerlendiriliyor
## Önemli tarihler
- Burs başvurusu: 1 Aralık 2026 – 15 Ocak 2027
- Belgelerin universityadmissions.se'ye yüklenmesi: 1 Şubat 2027
- Sonuçlar: 1 Nisan 2027

[Resmî duyuru](https://www.kth.se/en/studies/master/admissions/scholarships/kth-scholarship-1.72827)$metin$,
  eligibility = $metin$KTH'de öğrenim ücreti ödeyecek (AB/AEA dışı, ör. T.C. vatandaşı) ve universityadmissions.se'de bir KTH yüksek lisans programını birinci tercih yapıp başvuru ücretini ödemiş adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'kth-scholarship-2027-isvec-yuksek-lisans' and md5(description) = '771828e58eca686de3f3f48693971533';

update public.opportunities set
  description = $metin$## Kısa bilgi
İsveç'teki Linköping Üniversitesi (LiU), öğrenim ücreti ödeyen uluslararası yüksek lisans öğrencilerine LiU International Scholarship veriyor. Burs genellikle ücretin %50'sini karşılıyor; burs sayısı ve oranı her yıl üniversite tarafından belirleniyor ve sınırlı.
## Kimler başvurabilir
- AB/AEA/İsviçre dışı vatandaş olup öğrenim ücreti ödemekle yükümlü adaylar
- İlk başvuru turunda bir LiU uluslararası yüksek lisans programını dört tercih içinde birinci sıraya koyan, tüm belgeleri süresinde yükleyen ve Mart sonundaki ilk sonuç bildiriminde bu programa kabul alanlar
- Not ortalaması 4 üzerinden en az 3.5 ya da dengi (örneğin 10'luk sistemde 8.0); bu eşiğin altındaki başvurular değerlendirilmiyor
## Destek
- Öğrenim ücretinde genellikle %50 indirim; dönem başına 30 krediyi kapsıyor
- Bursu ikinci yıl korumak için ilk yılın derslerinin en az %75'i 1 Temmuz'a kadar geçilmeli
- İsveç Enstitüsü bursu alınırsa ya da oturum izni zamanında çıkmazsa LiU bursu iptal oluyor
## Nasıl başvurulur
- Uygun adaylar sonuç bildirimi geldiğinde burs başvurusuna davet ediliyor; ek belge istenmiyor
- Aday sayısı burs sayısını aşarsa başarı sıralaması yapılıyor; değerlendirmede mezun olunan kurumun sıralaması da dikkate alınıyor
## Önemli tarihler
- Program başvurusu (ilk tur): 15 Ocak 2027
- Burs başvurusu: 1-5 Nisan 2027, 23.59 CET
- Burs alanlar Nisan ortasında burs sayfasında duyuruluyor

[Resmî duyuru](https://liu.se/en/article/scholarships)$metin$,
  eligibility = $metin$AB/AEA/İsviçre dışından, LiU yüksek lisansını birinci tercih yapıp ilk turda kabul alan, öğrenim ücreti ödeyecek ve not ortalaması en az 3.5/4 dengi olan adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'liu-international-scholarship-2027-linkoping-isvec' and md5(description) = '2fb65e6a2e4a29ab8548cba24404aa0e';

update public.opportunities set
  description = $metin$## Kısa bilgi
Flaman Eğitim Bakanlığı'nın Master Mind bursu, Flandre ve Brüksel'deki yüksek lisans programlarına gelecek başarılı yabancı öğrencilere hibe ve indirimli öğrenim ücreti sağlıyor. Antwerp Üniversitesi öğrencileri için her yıl beş burs ayrılıyor.
## Kimler başvurabilir
- Antwerp Üniversitesi'nin 2027-28 için listelediği 15 yüksek lisans programından birine (ör. Bilgisayar Bilimi, Fizik, Kimya, Epidemiyoloji, İşletme Ekonomisi, Hukuk LL.M.) başvuranlar
- Önceki diplomasını Flandre dışındaki bir kurumdan almış, akademik başarısı yüksek, programın dil ve akademik şartlarını karşılayan ve aynı alanda yüksek lisans derecesi olmayan adaylar
- Rusya vatandaşları dışında tüm uyruklar
## Destek
- Tek seferlik 5.375 EUR hibe
- AB dışı öğrenciler her yıl yalnızca AEA öğrenim ücretini ödüyor (2027-28 için 1.229,70 EUR)
- Başka bir Flaman Hükümeti bursu veya Erasmus Mundus bursuyla birleştirilemiyor
## Nasıl başvurulur
- Yüksek lisans başvurusu sırasında Master Mind kutusu işaretleniyor ve bu bursa neden başvurulduğunu anlatan motivasyon mektubu yükleniyor; bu bölüm olmayan başvurular değerlendirilmiyor, tavsiye mektubu istenmiyor
- Seçimde akademik başarı, motivasyon, tutum ve olgunluk ile iş deneyimine bakılıyor; her program 1-2 aday belirliyor, merkezî kurul son kararı veriyor
## Önemli tarihler
- Son başvuru: 1 Şubat 2027
- Kısa listedekilerle Nisan başında ek değerlendirme; basılı belgeler 31 Mayıs'a kadar teslim
- Sonuçlar Mayıs'ta açıklanıyor, eğitim Eylül 2027'de başlıyor

[Resmî duyuru](https://www.uantwerpen.be/en/study/scholarships/master-mind/)$metin$,
  eligibility = $metin$Önceki diplomasını Flandre dışından almış, Antwerp Üniversitesi'nin uygun 15 yüksek lisans programından birine başvuran ve akademik başarısı yüksek adaylar başvurabilir (Rusya vatandaşları hariç).$metin$,
  last_checked_at = now()
where slug = 'master-mind-bursu-2027-2028-flaman-hukumeti-belcika' and md5(description) = 'fd04ce554685a4dab91e88663b4082ad';

update public.opportunities set
  description = $metin$## Kısa bilgi
Heidelberg'deki Max Planck Astronomi Enstitüsü (MPIA), 2027 yazında astronomi araştırma gruplarında tam zamanlı ve ücretli bir staj programı düzenliyor. Staj yüz yüze ve tamamen İngilizce yürütülüyor; en az iki kontenjan gelişmekte olan ülkelerden gelen adaylara ayrılmış.
## Kimler başvurabilir
- Dünyanın her yerinden lisans ve yüksek lisans öğrencileri
- Yüksek lisansını 2025 veya öncesinde bitirenler ve doktora öğrencileri uygun değil
- AB dışından lisans öğrencileri staj bitene kadar öğrenci kalmalı ve başlangıçta (Mayıs/Haziran 2027) en az dört dönemi tamamlamış olmalı
## Destek
- Aylık yaklaşık 1.000 EUR net maaş ve tam sosyal haklar
- Yol masrafı desteği; enstitüye ya da şehir merkezine yakın konaklama bulmada yardım
## Nasıl başvurulur
- Çevrim içi formda en fazla üç proje sıralanıyor
- Tek PDF hâlinde: en fazla üç sayfalık fotoğrafsız özgeçmiş, önceki araştırmaları ve adayın rolünü özetleyen bir sayfalık araştırma beyanı, transkriptler ve astronomi/programlama derslerini listeleyen transkript eki formu
- Bir referans mektubu portal üzerinden isteniyor; mektup veya transkripti eksik başvurular değerlendirilmiyor
- İlk aşamada astronomi birikimi, araştırma deneyimi, teknik beceri, motivasyon ve notlar; ikinci aşamada referanslar ve danışman eşleşmesi değerlendiriliyor
## Önemli tarihler
- Son başvuru: 14 Ocak 2027, 11.59 CET; geç başvurular kabul edilmiyor
- Staj: genellikle Mayıs–Eylül arasında en fazla üç ay

[Resmî duyuru](https://www.mpia.de/en/careers/internships/summer)$metin$,
  eligibility = $metin$Dünyanın her yerinden lisans ve yüksek lisans öğrencileri başvurabilir; doktora öğrencileri ve yüksek lisansını 2025 veya öncesinde bitirenler uygun değil.$metin$,
  last_checked_at = now()
where slug = 'max-planck-astronomi-enstitusu-mpia-ogrenci-yaz-staji-2027' and md5(description) = 'ec54aa1e6b184f4bdf7c6d4ddfa37b1e';

update public.opportunities set
  description = $metin$## Kısa bilgi
Batman Üniversitesi ile Necat Nasıroğlu Vakfı'nın birlikte düzenlediği yarışma, NABİMER Dijital Müzesi'nde gösterilecek "Bilimin Yansımaları" temalı dijital sanat ve video mapping eserlerini arıyor. Evren, yaşam, doğa, teknoloji, matematik, fizik, veri veya hareketten ilham alan soyut ve deneysel çalışmalar da kabul ediliyor. Kazanan eser müzede farklı yaş gruplarından ziyaretçilere sürekli gösterilecek.
## Kimler başvurabilir
- Üniversite öğrencileri
- Dijital sanatçılar, görsel-işitsel tasarımcılar, video/projeksiyon mapping ve yeni medya sanatçıları
- 3D animasyon, VFX, hareketli grafik ve üretken sanat alanında çalışanlar ile dijital görsel üretimle ilgilenen herkes
## Ödüller
- Birinci: 200.000 TL
- İkinci: 75.000 TL
- Üçüncü: 50.000 TL
## Nasıl başvurulur
- Eser müzenin dört duvarını ve zeminini kaplayacak biçimde tasarlanmalı, en az 10 dakika sürmeli ve özgün ses tasarımı içermeli
- Çözünürlük ve format standartları, istenen belgeler ve başvuru adımları Batman Üniversitesi'nin yarışma sayfasındaki şartnamede yer alıyor
## Önemli tarihler
- Başvuru açılışı: 22 Ekim 2026
- Son başvuru: 15 Ocak 2027

[Resmî duyuru](https://batman.edu.tr/haberler/necat-nasiroglu-proje-yarismasi-27-bilimin-yansimalari-dijital-sanat-ve-video/19693)$metin$,
  eligibility = $metin$Üniversite öğrencileri başta olmak üzere dijital sanat, video mapping, 3D animasyon ve hareketli grafik üreten herkes katılabilir; eser en az 10 dakika sürmeli ve özgün ses tasarımı içermeli.$metin$,
  last_checked_at = now()
where slug = 'necat-nasiroglu-proje-yarismasi-27-bilimin-yansimalari-dijital-sanat-ve-video-ma' and md5(description) = '9f396facde2b88444a61a42d71563cdc';

update public.opportunities set
  description = $metin$## Kısa bilgi
Japonya'daki Okinawa Bilim ve Teknoloji Enstitüsü (OIST), STEM alanlarındaki öğrencilere seçtikleri bir laboratuvarda 4-6 aylık araştırma stajı imkânı veriyor. Fizik, kimya, sinirbilim, deniz bilimleri ve kuantum bilimi gibi alanlarda çalışılabiliyor; bu başvuru Güz 2027 dönemi için.
## Kimler başvurabilir
- Lisansın son iki yılındaki öğrenciler veya staj başladığında son iki yılda olacaklar
- Yüksek lisans öğrencileri ile lisans veya yüksek lisans mezunları
- Kayıtlı öğrenciler kendi üniversitelerinden onay almalı; doktora öğrencileri ve doktora mezunları başvuramıyor
## Destek
- İş günü başına 2.400 JPY harçlık
- Bir gidiş-dönüş uçak bileti ve eşyalı konaklama
- Vize için gereken Uygunluk Sertifikası (CoE) ve kayıt işlemlerinde destek
## Nasıl başvurulur
- Çevrim içi sistemde hesap açılıp İngilizce PDF belgeler yükleniyor: transkript ve diploma (mezun değilse öğrenci belgesi), en fazla 250 kelimelik niyet mektubu, özgeçmiş, pasaport bilgileri ve son üç ayda çekilmiş fotoğraf
- Profesör düzeyindeki öğretim üyelerinden 1-3 İngilizce tavsiye mektubu gerekiyor; en az biri sisteme ulaşmadan başvuru gönderilemiyor
- İade edilmeyen 5.000 JPY başvuru ücreti var
## Önemli tarihler
- Son başvuru: 15 Nisan 2027, 23.59 (Japonya saati)
- Sonuçlar: Haziran 2027 ortası
- Staj dönemi: 1 Ekim 2027 – 31 Mart 2028 arasında en az 4, en fazla 6 ay

[Resmî duyuru](https://www.oist.jp/admissions/research-internship/apply-research-internship)$metin$,
  eligibility = $metin$Lisansın son iki yılındaki öğrenciler, yüksek lisans öğrencileri ve lisans ya da yüksek lisans mezunları başvurabilir; doktora öğrencileri ve doktora mezunları uygun değil.$metin$,
  last_checked_at = now()
where slug = 'oist-arastirma-staji-guz-2027-donemi-japonya' and md5(description) = '78db8f6f55c89962e3779bc6f97d552f';

update public.opportunities set
  description = $metin$## Kısa bilgi
Oslo Üniversitesi Uluslararası Yaz Okulu (ISS), 2027 yazındaki dört haftalık yüksek lisans düzeyi dersler için sınırlı sayıda burs veriyor. Burslar yalnızca ders ücretini ya da ders ücretiyle birlikte konaklama ve yemeği kapsayabiliyor.
## Kimler başvurabilir
- Yüksek lisans düzeyinde bir derse başvuran adaylar; lisans düzeyi dersler burs dışı
- AB/AEA/İsviçre vatandaşları, Norveç'te daimi oturumu olanlar ve daha önce ISS bursu almış olanlar uygun değil
- ABD ve Kanada vatandaşları genel burslara başvuramıyor
## Destek
- Temel ücret bursu: ders ve katılım ücreti
- Konaklama bursu: buna ek olarak paylaşımlı oda, yemekler ve Oslo ulaşım kartı
- Afrika, Asya, Latin Amerika ve AB/AEA dışı Avrupa ülkelerinden adaylara Oslo'ya gidiş-dönüş uçak bileti
## Nasıl başvurulur
- Søknadsweb portalında bir yüksek lisans dersine başvurulup burs seçeneği işaretleniyor; burs adayları yalnızca bir derse başvurabiliyor
- Burs formu, geçmişin derse uygunluğunu gösteren tavsiye mektubu, özgeçmiş ve akademik başarı ile İngilizce yeterlik kanıtı yükleniyor
- Seçimde akademik ve mesleki başarı, coğrafi dağılım ve maddi ihtiyaç gibi ölçütler gözetiliyor
## Önemli tarihler
- Başvuru portalı açılışı: 4 Ocak 2027
- Burs başvurusu son gün: 25 Ocak 2027 (kendi masrafını karşılayanlar için 1 Mart 2027)
- Varış 26 Haziran, dersler 28 Haziran, ayrılış 24 Temmuz 2027

[Resmî duyuru](https://uio.no/english/studies/summerschool/admission/scholarships)$metin$,
  eligibility = $metin$AB/AEA/İsviçre vatandaşı olmayan (T.C. vatandaşları dışlanan gruplar arasında değil) ve yaz okulunda yüksek lisans düzeyinde bir derse başvuran adaylar burs isteyebilir; lisans düzeyi dersler kapsam dışında.$metin$,
  last_checked_at = now()
where slug = 'oslo-universitesi-uluslararasi-yaz-okulu-iss-2027-burslari' and md5(description) = '1b1fb5f88d0b205288135b20666aa36a';

update public.opportunities set
  description = $metin$## Kısa bilgi
Hollanda'daki Radboud Üniversitesi, AB dışından gelen başarılı öğrencilerin İngilizce yüksek lisans programlarındaki öğrenim ücretini büyük ölçüde düşüren kısmi bir burs sunuyor. 2027-28 için en fazla 32 burs var; en çok kontenjan Fen (10) ve Sosyal Bilimler (8) fakültelerinde.
## Kimler başvurabilir
- AB/AEA dışı pasaport sahibi olup başka bir nedenle düşük AB ücretine hak kazanmayanlar
- Lisansını Hollanda dışında almış ya da alacak, Hollanda'da daha önce eğitim görmemiş adaylar
- 1 Eylül 2027'de başlayan İngilizce bir yüksek lisansa tam kabul alan, dil şartını ve vize koşullarını karşılayan, tam zamanlı kayıt olacak öğrenciler
- Erasmus Mundus ve ortak diploma programları kapsam dışı
## Destek
- Öğrenim ücreti yaklaşık 2.771 EUR'ya iniyor (normal ücret programa göre ~19.000 EUR)
- Vize, oturum izni, sağlık ve sorumluluk sigortası masrafları; yaşam giderleri karşılanmıyor
- İki yıllık programlarda ikinci yıl için ilk yılın tüm dersleri geçilmeli; NL Scholarship ile birleştirilebiliyor
## Nasıl başvurulur
- OSIRIS'teki yüksek lisans başvurusunda burs talebi işaretleniyor; iki referans mektubu ve özgeçmiş yükleniyor
- Fakülte komisyonları akademik başarıyı, motivasyon mektubunu, geçmiş başarıları ve referansları değerlendiriyor; bazı programlar mülakat yapıyor
## Önemli tarihler
- Başvuru: 31 Ocak 2027, 23.59 CET
- Başvurunun eksiksiz hâle gelmesi: 14 Şubat 2027
- Sonuç: Nisan 2027 ortası

[Resmî duyuru](https://www.ru.nl/en/education/scholarships/radboud-scholarship-programme)$metin$,
  eligibility = $metin$AB/AEA dışı pasaport sahibi, lisansını Hollanda dışında almış ve Eylül 2027'de başlayan İngilizce bir Radboud yüksek lisans programına tam kabul alan adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'radboud-scholarship-programme-2027-2028' and md5(description) = '97c67891912291c08fa45cab36a969c6';

update public.opportunities set
  description = $metin$## Kısa bilgi
Sermaye Piyasası Kurulu'nun (SPK) 9. Geleneksel Resim, Kompozisyon ve Afiş Yarışması'nın üniversite ayağında öğrenciler "Bilgi olmadan yatırım, sabır olmadan kazanç olmaz" temalı afiş tasarlıyor. Eserler önce öğrencinin üniversitesinde, ardından SPK'da ulusal düzeyde değerlendiriliyor; sonuçlar SPK'nın internet sitesinde açıklanacak.
## Kimler başvurabilir
- Türkiye'deki üniversitelerde kayıtlı öğrenciler; her öğrenci bir afişle katılıyor
- SPK, Borsa İstanbul, Takasbank, Merkezi Kayıt Kuruluşu ve Türkiye Sermaye Piyasaları Birliği çalışanlarının birinci derece yakınları katılamıyor
## Ödüller
- Birinci: dizüstü bilgisayar
- İkinci: tablet
- Üçüncü: kablosuz kulaklık
- Tüm katılımcılara SPK Başkanı imzalı katılımcı sertifikası
## Nasıl başvurulur
- Afiş, öğrencinin kayıtlı olduğu üniversitenin Değerlendirme Kurulu'na teslim ediliyor; öğrencinin ya da okulun eseri doğrudan SPK'ya göndermesi değerlendirmeye alınmıyor
- Her üniversitenin kurulu afiş dalında üç eser seçip kargo veya postayla SPK Kurumsal İletişim Dairesi'ne gönderiyor
- Boyut, format ve belge ayrıntıları afiş yarışması şartnamesinde
## Önemli tarihler
- Eser teslimi (üniversiteye): 11 Ocak – 26 Şubat 2027
- Üniversitelerin seçtiği eserlerin SPK'ya ulaşması: 2 Nisan 2027

[Resmî duyuru](https://spk.gov.tr/duyurular/basin-duyurulari/2026/9-geleneksel-resim-kompozisyon-ve-afis-yarismasi)$metin$,
  eligibility = $metin$Türkiye'deki üniversitelerde kayıtlı öğrenciler katılabilir; SPK ve bağlı sermaye piyasası kurumlarının personelinin birinci derece yakınları katılamaz.$metin$,
  last_checked_at = now()
where slug = 'spk-9-geleneksel-yarismalar-universite-ogrencileri-afis-yarismasi' and md5(description) = 'e5aa6bc4f5edb0b8173264c5d4cd983f';

update public.opportunities set
  description = $metin$## Kısa bilgi
Finlandiya'daki Tampere Üniversitesi, öğrenim ücreti ödeyecek başarılı uluslararası öğrencilere program süresince ücretin %50'sini karşılayan burs veriyor. Burs her yıl az sayıda ve her programda verilmiyor; 2026 girişinde tüm lisans ve yüksek lisans programlarında toplam dokuz burs verildi.
## Kimler başvurabilir
- İngilizce yüksek lisans programına başvuran AB/AEA/İsviçre dışı vatandaşlar
- Açık üniversite ve yatay geçiş başvuruları burs kapsamında değil
## Destek
- Yıllık 12.000 EUR olan yüksek lisans ücretinin %50'si, program süresince
- Burs alamayanlar için ilk yıl ücretinde 2.000 EUR erken kabul indirimi: kabul kararından sonraki 21 gün içinde yer onaylanıp indirimli ücret ödenmeli
## Nasıl başvurulur
- Burs talebi Studyinfo.fi'deki program başvuru formu içinde yapılıyor; aynı anda iki programa başvurulabiliyor
- 100 EUR başvuru ücreti süresinde ödenmezse başvuru iptal oluyor
- Seçim, eğitim belgeleri ve varsa burs mektubu üzerinden genel akademik değerlendirmeyle yapılıyor
## Önemli tarihler
- Başvuru: 14 Aralık 2026 – 7 Ocak 2027, 23.59 (UTC+2)
- Belgelerin yüklenmesi: 14 Ocak 2027
- Kabul ve burs sonuçları: 23 Mart 2027
- Burstan yararlanmak için yerin kabulü: 31 Mayıs 2027; dersler Ağustos 2027'de başlıyor

[Resmî duyuru](https://www.tuni.fi/en/study-with-us/apply-to-tampere-university/financial-matters/tuition-fees)$metin$,
  eligibility = $metin$Tampere Üniversitesi'nde İngilizce bir yüksek lisans programına Studyinfo.fi üzerinden başvuran AB/AEA/İsviçre dışı vatandaşlar burs için değerlendirilebilir; seçim akademik başarıya göre yapılıyor.$metin$,
  last_checked_at = now()
where slug = 'tampere-university-ogrenim-ucreti-bursu-guz-2027' and md5(description) = '401faf4c05bbaac8e9b23e1be859cbd6';

update public.opportunities set
  description = $metin$## Kısa bilgi
İsrail'deki Technion'un uluslararası birimi, başarılı lisans öğrencilerinin bir ay boyunca önde gelen bir laboratuvar veya araştırma grubunda proje yürüttüğü yaz araştırma programı düzenliyor. Program lisansüstü eğitime ilgi duyan öğrencilere yönelik; Technion akademik kredisi verilmiyor.
## Kimler başvurabilir
- Tanınmış bir yükseköğretim kurumunda okuyan ve en az iki yılını tamamlamış lisans öğrencileri
- Not ortalaması 80/100 (3.0/4) ve üzeri olan, yüksek lisans veya doktoraya ilgi duyanlar
- Bazı fakülteler belirli bir alan bilgisi şartı arıyor
## Destek
- Kabul edilenlere konaklamayı karşılayan burs ve sağlık sigortası
- Uçak bileti ve yemek karşılanmıyor
## Nasıl başvurulur
- Önce katılan profesörler ve laboratuvarlar incelenip tercihler belirleniyor
- Çevrim içi formla özgeçmiş, son transkript, bir sayfalık motivasyon mektubu ve tercih edilen laboratuvarlar gönderiliyor
- İki referansın iletişim bilgileri veriliyor; referanslar mektuplarını doğrudan Technion International'a yolluyor
- Seçim akademik başarı, referanslar ve motivasyon mektubuna göre yapılıyor; kabul edilenler projeyi danışmanlarıyla konuşmaya başlıyor
## Önemli tarihler
- Son başvuru: 22 Şubat 2027
- Sonuçlar: Nisan 2027 sonuna kadar
- Program: 29 Haziran – 29 Temmuz 2027

[Resmî duyuru](https://int.technion.ac.il/?p=9120)$metin$,
  eligibility = $metin$En az iki yılını tamamlamış, not ortalaması 3.0/4 (80/100) ve üzeri olan, lisansüstü eğitime ilgi duyan lisans öğrencileri başvurabilir; bazı fakülteler ek alan bilgisi istiyor.$metin$,
  last_checked_at = now()
where slug = 'technion-fen-ve-muhendislik-yaz-arastirma-programi-2027-israil' and md5(description) = '20615c9a8ab33aedeba4a55457d29470';

update public.opportunities set
  description = $metin$## Kısa bilgi
Türkiye Gençlik STK'ları Platformu (TGSP), gençlik alanında bilimsel bilgi üretimini teşvik etmek ve gençlik çalışmalarının gelişimine katkı sağlamak amacıyla tezini bu alanda yazan lisansüstü öğrencileri destekliyor. Program aylık bursun yanında akademik yayın desteği ve kongre-sempozyum başvurularında danışmanlık sunuyor.
## Kimler başvurabilir
- Türkiye'deki bir üniversitede tez aşamasında olan yüksek lisans ve doktora öğrencileri
- Tez konusu gençlik alanında olanlar; tez önerisinin danışman tarafından onaylanmış olması gerekiyor
## Destek
- Aylık burs (tutar duyuruda açıklanmadı)
- Akademik yayın desteği
- Kongre ve sempozyum başvurularında danışmanlık
- Destek süresi ikincil bir kaynağa göre yüksek lisansta 12 ay, doktorada 12-24 ay; resmî duyuruda süre belirtilmiyor
## Nasıl başvurulur
- Başvuru, TGSP'nin duyurusunda paylaşılan çevrim içi form doldurularak yapılıyor
## Önemli tarihler
- Başvuru açılışı: 30 Kasım 2026
- Son başvuru: 30 Aralık 2026
- Sonuçların ilanı: 8 Ocak 2027

[Resmî duyuru](https://tgsp.org.tr/tr/haber/genclik-arastirmalari-lisansustu-destek-programi-basvurulari-basladi)$metin$,
  eligibility = $metin$Türkiye'deki bir üniversitede tez aşamasında olan ve gençlik alanında tez yazan yüksek lisans ve doktora öğrencileri başvurabilir; tez önerisinin danışman onaylı olması gerekiyor.$metin$,
  last_checked_at = now()
where slug = 'tgsp-genclik-arastirmalari-lisansustu-destek-programi-2026-2027' and md5(description) = '707485ba3a4b180577c35a28cea956cb';

update public.opportunities set
  description = $metin$## Kısa bilgi
UNESCO'nun tüm sektör ve bürolarına staj için açtığı bu ilan, belirli bir pozisyon yerine genel bir stajyer aday havuzu oluşturuyor. Stajlar genel merkezde, saha ofislerinde ya da I. kategori enstitülerde yapılabiliyor; UNESCO stajyerlere ücret ödemiyor.
## Kimler başvurabilir
- En az 20 yaşında olanlar
- Lisansın 3. ya da son yılındaki öğrenciler, yüksek lisans veya doktora öğrencileri ya da diplomasını staj sözleşmesinden en fazla 12 ay önce almış olanlar
- İngilizce veya Fransızcayı çok iyi düzeyde bilen adaylar; diğer dil artı sayılıyor
## Destek
- Ücret ya da başka bir maddi karşılık yok; yol ve vize masrafları stajyere ait
- Aylık izin hakkı ve staja doğrudan bağlı kaza veya hastalıklar için sınırlı sigorta; stajyerin geçerli bir kapsamlı sağlık sigortası olmalı
## Nasıl başvurulur
- Başvuru ilandaki başvuru bağlantısından İngilizce veya Fransızca yapılıyor
- Havuzdaki adayları birim yöneticileri değerlendiriyor ve seçilenlerle doğrudan iletişime geçiyor; yerleştirme garantisi yok
- Staj başlamadan kimlik veya pasaport ile öğrenci belgesi, transkript ya da diploma isteniyor
## Önemli tarihler
- Son başvuru: 31 Aralık 2026 gece yarısı
- Başvurular altı ay havuzda kalıyor; bu sürede dönüş olmazsa başvuru olumsuz sayılıyor
- Staj süresi: 1-6 ay

[Resmî duyuru](https://careers.unesco.org/job/Multiple-INTERNSHIP-All-SectorsBureaus/1331682557/)$metin$,
  eligibility = $metin$En az 20 yaşında; lisansın 3. veya son yılında, yüksek lisans ya da doktora öğrencisi olan veya son 12 ay içinde mezun olmuş, İngilizce ya da Fransızcayı çok iyi bilen adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'unesco-staj-programi-tum-sektorler-burolar' and md5(description) = '99bed0dcd7954aa9a03f7faa97f2aff1';

update public.opportunities set
  description = $metin$## Kısa bilgi
Gençlik ve Spor Bakanlığı Gençlik Hizmetleri Genel Müdürlüğü'nün yürüttüğü ÜNİDES, üniversite öğrenci topluluklarının gençlerin gelişimine katkı sunan projelerine ayni destek veriyor. 8. dönemde projeler yerel (il müdürlükleri aracılığıyla) ya da ulusal ölçekte hazırlanabiliyor.
## Kimler başvurabilir
- Üniversitesi tarafından onaylanmış öğrenci kulüp ve toplulukları; başvuruyu proje koordinatörü yapıyor
- Her topluluk bu dönemde yalnızca bir proje için destek alabiliyor
## Destek
- Yerel projeler için 85.000 TL'ye, ulusal projeler için 135.000 TL'ye kadar ayni destek (KDV hariç)
## Nasıl başvurulur
- Proje, Gençlik Politika Belgesi'ndeki 11 alandan birine uymalı: afet yönetimi, aile ve değerler, bilim ve teknoloji, çevre ve iklim, eğitim ve hayat boyu öğrenme, gençlik bilgilendirmesi, sağlık ve spor, gönüllülük ve sivil toplum, istihdam ve girişimcilik, sosyal kapsayıcılık, uluslararası gençlik çalışmaları
- Başvurular Gençlik Hizmetleri Genel Müdürlüğü'nün internet sitesi üzerinden çevrim içi yapılıyor
- Değerlendirme Komisyonu projeleri gençlik politikalarına uygunluk, gençlerin sorunlarına çözüm, özgünlük, kapsayıcılık, uygulanabilirlik ve sürdürülebilirlik açısından inceliyor
## Önemli tarihler
- Başvuru: 17 Aralık 2026 – 11 Şubat 2027
- Değerlendirme: 12 Şubat – 2 Mart 2027
- Sonuçlar: 3 Mart 2027, 17.00'den sonra (planlanan)
- Ön hazırlık: 15-21 Mart 2027; proje uygulaması: 22 Mart – 30 Ağustos 2027

[Resmî duyuru](https://genclikhizmetleri.gov.tr/unides-8-donem-basvurulari-basladi/)$metin$,
  eligibility = $metin$Üniversitesi tarafından onaylanmış öğrenci kulüp ve toplulukları, kayıtlı bir öğrenci üyeleri olan proje koordinatörü aracılığıyla dönem başına bir proje için başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'unides-8-donem-universite-ogrenci-topluluklari-proje-destegi' and md5(description) = '367dc3ce7c8453877f2347c12011de7c';

update public.opportunities set
  description = $metin$## Kısa bilgi
Hollanda'daki Twente Üniversitesi (UT), AB/AEA dışından gelen üstün başarılı yüksek lisans öğrencilerine University of Twente Scholarship (UTS) adıyla kısmi burs veriyor. Burs eğitimle ilgili masraflara katkı niteliğinde; tam burs değil ve öğrenim ücreti öğrenci adına ödenmiyor.
## Kimler başvurabilir
- AB/AEA dışından, Eylül 2027'de başlayan uygun bir UT yüksek lisans programına (şartlı) kabul almış ve öğrenci numarası olan adaylar
- Mezun olduğu bölümde sınıfının ilk %5-10'unda yer alanlar
- Hollanda öğrenim kredisine hak kazanmayan, burs dışındaki masrafları karşılayabilecek ve vize koşullarını sağlayanlar
- UT mezunları, ITC fakültesi programları ve pre-master öğrencileri kapsam dışı
## Destek
- Bir yıl için 3.000 – 22.000 EUR
- İki yıllık programlarda ilk yılın üçüncü çeyreği sonunda en az 7/10 ortalama ve kredilerin en az %50'si tamamlanırsa ikinci yıl da aynı tutar
- UTS alanlar ayrıca Kipaji Bursu'na başvurabiliyor
## Nasıl başvurulur
- Önce uygun programlardan birine (ör. Computer Science, Robotics, Electrical Engineering, Business Administration, Psychology) başvurulup kabul alınıyor; kabul sonucu 8 haftayı bulabiliyor
- Kabul mektubundan sonra öğrenci numarasıyla UT sitesindeki UTS formu dolduruluyor
## Önemli tarihler
- Form açılışı: 15 Ekim 2026
- Son başvuru: 1 Nisan 2027, 16.00 CET
- Sonuçlar: Mayıs 2027'nin ilk haftası

[Resmî duyuru](https://www.utwente.nl/en/education/scholarship-finder/university-of-twente-scholarship/)$metin$,
  eligibility = $metin$AB/AEA dışından, Eylül 2027'de başlayacak uygun bir UT yüksek lisans programına (şartlı) kabul almış, sınıfının ilk %5-10'unda yer alan ve Hollanda öğrenim kredisine hak kazanmayan adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'university-of-twente-scholarship-uts-2027-2028' and md5(description) = '248573e5b4bc689899a632d32ea27a72';

update public.opportunities set
  description = $metin$## Kısa bilgi
İsveç'in Uppsala Üniversitesi, AB/AEA ve İsviçre dışından gelen yetenekli öğrencilere uluslararası yüksek lisans programlarının öğrenim ücretini tamamen karşılayan Global Scholarship veriyor. Burs İsveç Yükseköğretim Konseyi tarafından finanse ediliyor ve rekabet çok yüksek: üniversitenin yüksek lisans burslarına başvuranların yalnızca yaklaşık %2'si burs alıyor.
## Kimler başvurabilir
- AB/AEA ve İsviçre dışı ülke vatandaşları (ör. T.C. vatandaşları)
- University Admissions'ta dört tercih içinde Uppsala'daki bir yüksek lisans programını birinci sıraya koyan, başvurusunu son tarihten önce yapan ve programın giriş şartlarını karşılayan adaylar
- Akademik yeteneğini ve eğitim ortamına ilgisini gösterebilenler
- Euroculture ve Transformative Game Design dahil sayfada listelenen 11 program kapsam dışı
## Destek
- Seçilen yüksek lisans programının öğrenim ücretinin tamamı
- Yaşam giderleri karşılanmıyor
## Nasıl başvurulur
- Önce University Admissions üzerinden programa başvuruluyor; başvuru ücreti ve tüm destekleyici belgeler son tarihten önce University Admissions'a ulaşmış olmalı
- Burs yalnızca birinci tercih edilen program için geçerli
## Önemli tarihler
- Burs başvurusu: 16 Ocak – 1 Şubat 2027

[Resmî duyuru](https://www.uu.se/en/study/masters-studies/scholarships/uppsala-university-scholarships)$metin$,
  eligibility = $metin$AB/AEA ve İsviçre dışı ülke vatandaşı (ör. T.C.) olup Uppsala'daki bir yüksek lisans programını University Admissions'ta birinci tercih yapan, başvurusunu ve belgelerini süresinde tamamlayan adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'uppsala-university-global-scholarship-guz-2027' and md5(description) = 'bd9cff61e609f09af31c484a49f4092b';

update public.opportunities set
  description = $metin$## Kısa bilgi
Amsterdam Vrije Universiteit (VU), AB/AEA dışından gelen üstün başarılı yüksek lisans adaylarına öğrenim ücretinin tamamını karşılayan VU Amsterdam Fellowship Programme (VUFP) bursunu veriyor. Burs, başvuranların çok küçük bir bölümüne veriliyor.
## Kimler başvurabilir
- AB/AEA dışı pasaport sahibi, düşük ücrete hak kazanmayan ve Hollanda vatandaşı olmayanlar
- Lisans ortalaması Hollanda sisteminde 8.0 dengi olan adaylar
- Eylül 2027'de başlayan tam zamanlı İngilizce bir yüksek lisansın ilk yılına (şartlı) kabul almış, Hollanda diploması olmayan ve hazırlık programına ihtiyaç duymayanlar
## Destek
- Öğrenim ücretinin tamamı; kira, yemek, sigorta gibi yaşam giderleri karşılanmıyor
- İkinci yıl, ilk yılda AKTS kredilerinin %100'ü tamamlanırsa uzatılıyor
- VUFP başvurusu otomatik olarak NL Scholarship başvurusu sayılıyor: yılda yaklaşık 20-25 bursiyere ilk yıl için tek seferlik 5.000 EUR
## Nasıl başvurulur
- Studielink ve VU paneli üzerinden yüksek lisansa başvurup şartlı kabul alınıyor
- Güncel 2027-2028 VUFP-NLS formu ve not dökümü tek PDF olarak panelin burs bölümüne bir kez yükleniyor; yalnızca bir program için başvurulabiliyor
- Fakülteler aday gösteriyor, merkezî burs komisyonu akademik başarı, motivasyon, gelecek hedefleri ve ders dışı etkinliklere göre karar veriyor
## Önemli tarihler
- Burs başvurusu: 1 Şubat 2027, 23.59 CET
- Sonuçlar: Mart 2027 ortası

[Resmî duyuru](https://vu.nl/scholarships)$metin$,
  eligibility = $metin$AB/AEA dışı pasaport sahibi, lisans ortalaması Hollanda 8.0 dengi olan ve Eylül 2027'de başlayan İngilizce tam zamanlı bir VU yüksek lisans programına (şartlı) kabul almış adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'vu-amsterdam-fellowship-programme-vufp-2027-2028' and md5(description) = 'cdba43079e0e3d4441ba61f144a88aef';

update public.opportunities set
  description = $metin$## Kısa bilgi
Dünya Ticaret Örgütü (WTO) Sekretaryası, Cenevre'deki Etik, Risk ve Uyum Ofisi için altı aylık stajyer arıyor. Bu ofis, örgüt genelinde etik, risk yönetimi ve uyum konularında gözetim ve rehberlik sağlıyor; kontenjan sınırlı.
## Kimler başvurabilir
- WTO üyesi (Türkiye dahil) ya da katılım müzakeresi yürüten ülke vatandaşı lisansüstü öğrenciler ve yeni mezunlar
- En az 21 yaşında olan; ilgili alanda lisans derecesine ek olarak yüksek lisansın en az bir yılını tamamlamış, yüksek lisans sonrası bir programa kayıtlı ya da seçimden önceki iki yıl içinde yüksek lisans veya doktora bitirmiş adaylar
- İleri düzey İngilizce gerekiyor
## Destek
- Hafta sonları ve resmî tatiller dahil günlük 60 CHF harçlık
- İsviçre'de zorunlu sağlık sigortasını stajyer kendisi yaptırıyor; yol masrafları WTO tarafından karşılanmıyor
## Nasıl başvurulur
- Başvuru WTO'nun dış iş ilanları platformundaki (Workday) ilan üzerinden yapılıyor
- Yalnızca mülakata çağrılan adaylarla iletişime geçiliyor; seçimde liyakat, uygunluk şartları, akademik nitelikler ve uzmanlık esas alınıyor
- Uygun başvurular bir yıl boyunca aday listesinde tutuluyor
## Önemli tarihler
- Son başvuru: 31 Aralık 2026
- Staj süresi: 6 ay

[Resmî duyuru](https://www.wto.org/english/thewto_e/vacan_e/iypp_e.htm)$metin$,
  eligibility = $metin$En az 21 yaşında, WTO üyesi bir ülkenin (ör. Türkiye) vatandaşı, yüksek lisansının en az bir yılını tamamlamış ya da son iki yılda lisansüstü derecesini almış ve ileri düzey İngilizce bilen adaylar başvurabilir.$metin$,
  last_checked_at = now()
where slug = 'wto-etik-risk-ve-uyum-ofisi-staji-2027-cenevre' and md5(description) = '320a10024d7481474952c79801d8d61e';
