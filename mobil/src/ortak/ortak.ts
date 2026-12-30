/**
 * ORTAK KURALLARIN TEK KAPISI (mobil B1)
 *
 * Mobil, web'in iş kurallarını kopyalamadan buradan alıyor. Kaynak
 * dosyalar depodaki ../src/lib altında; tarayıcıya bağlı olmadıkları web
 * CI'ında sınanıyor (tests/mobil-ortak-moduller.test.mjs). Yeni bir ortak
 * kural gerektiğinde yalnız bu dosyaya bir satır eklenir.
 */
export { basvuruYolu } from '../../../src/lib/basvuru-yolu.mjs';
export { DIS_BASVURU_UYELIK_ISTER, UYE_GIRISI_ACIK, UYELIK_YENILENIYOR, YENI_UYELIK_ACIK } from '../../../src/lib/acik-site.mjs';
/* Başvurularım (mobil B4-5): web'in başvuru dönüştürücüsü, durum adları ve geri çekme kuralı. */
export { toApplicationRecord } from '../../../src/lib/queries/mappers.ts';
export { DURUM_ADI, gorusmeOgrenciCumlesi, ogrenciDurumCumlesi, ogrenciGeriCekebilir } from '../../../src/lib/basvuru-durumu.mjs';
/* Arama (mobil B3b): web'in arama kuralları tek kaynak. */
export { aramaEslesiyorMu, filtreleriDogrula, ilaniNormalize } from '../../../src/lib/kayitli-arama.mjs';
/*
  Mobil ilan araması (14 Aralık 2026): web'in şirket takma adı kuralı
  (aranabilirAdlar, sorguyuSadelestir) ilan başına bir kez katlanmış
  metne uygulanıyor (birlesik-arama.ts · ilanEslesiyor). Saf; yerel
  ayara dokunmuyor.
*/
export { aranabilirAdlar, sorguyuSadelestir } from '../../../src/lib/sirket-takma-adlari.mjs';
export {
  firsatDurumu,
  firsatRozetleri,
  MOBIL_FIRSAT_KATEGORILERI,
  MOBIL_KATEGORI_ETIKETLERI,
  mobilFirsatKategorisi,
  mobilKategoriTurleri,
} from '../../../src/lib/firsat-kategori.mjs';
/*
  Fırsatlar ve Burslar (mobil B6-2): web'in tür etiketi, başvuru düğmesi,
  tutar, son başvuru cümlesi, liste sırası ve açıklama ayrıştırıcısı.
  Intl yalnız DateTimeFormat (Europe/Istanbul) ve NumberFormat('tr-TR');
  DisplayNames'e dokunmuyorlar (hermes-uyumu testi). opportunityCta'daki
  new URL, Expo'nun kurduğu URL polyfill'iyle çalışıyor (basvuruYolu gibi).
*/
export { opportunityCta, opportunityTypeLabel } from '../../../src/lib/opportunity-domain.mjs';
export { deadlineLabel, firsatSirala, opportunityAmount } from '../../../src/lib/firsat-degerlendirme.mjs';
export { aciklamaBloklari } from '../../../src/lib/firsat-aciklama.mjs';
/*
  İlan kataloğu (mobil B2c): web'le aynı RPC ve aynı yanıt doğrulaması.
  Web'in satır dönüştürücüsü de buradan: global-preferences.mjs PR #587'den
  beri Hermes'te güvenli (DisplayNames ilk kullanımda, yoksa ISO listesi).
*/
export { requestPublishedListingsCatalog } from '../../../src/lib/global-listings-api.mjs';
export { toInternshipListing } from '../../../src/lib/queries/mappers.ts';
/* Logo yedeği (mobil B2c): logosu olmayan kurumda web'le aynı baş harf ve renk sırası. */
export { basHarfler, paletSirasi } from '../../../src/lib/logo-yedegi.mjs';
/* İlan ayrıntısı (mobil B3c): web'in ilan sütun listesi ve misafir üyelik notu. */
export { LISTING_COLUMNS } from '../../../src/lib/queries/mappers.ts';
export { UYELIK_NOTLARI } from '../../../src/lib/uyelik-notu.mjs';
/* Hesap (mobil B4-1): web'le aynı kayıt meta verisi, KVKK sürümü, şifre kuralı, hata çevirisi. */
export {
  KVKK_VERSION,
  ogrenciKayitMetaVerisi,
  SIFRE_EN_AZ,
  sifreSorunu,
  translateError,
} from '../../../src/lib/auth-sozlesmesi.mjs';
export { kayitSonucu, mevcutHesapMetni } from '../../../src/lib/kayit-mevcut-hesap.mjs';
export { ESLESME_RIZA_METNI } from '../../../src/lib/eslesme-riza.mjs';
/* Profil (mobil B4-2): web'in profil kayıt yükü, temel bilgi kuralı ve CV kuralları. */
export { profilKayitYuku } from '../../../src/lib/queries/mappers.ts';
/* Tam öğrenci profili (mobil B4-4b): web'in seçimi ve dönüştürücüsü. */
export { STUDENT_SELECT, toStudentProfile, type StudentRowBundle } from '../../../src/lib/queries/mappers.ts';
export type { StudentProfile } from '../../../src/types.ts';
export { SEHIR_BICIMI, sehirDuzelt, sehirSorunu, temelBilgiHatalari, temelBilgilerEksik } from '../../../src/lib/ogrenci-temel-bilgileri.mjs';
export { CV_IMZA_OMRU, CV_TURU, cvDosyaAdi, cvProfilYolu, cvSorunu, cvYoluOgrenciyemi } from '../../../src/lib/cv-kurallari.mjs';
/*
  Gerçek başvuru (mobil B4-4d): web'in gönderim yolu (CV kopyası → kayıt →
  paylaşım izni), profil kopyası, sonuç cümlesi ve açıklık kuralı.
*/
export { basvuruGonder } from '../../../src/lib/basvuru-gonder.ts';
export { basvuruKopyasi } from '../../../src/lib/basvuru-kopyasi.mjs';
export { basvuruSonucMesaji } from '../../../src/lib/basvuru-yolu.mjs';
export { basvuruyaAcikMi } from '../../../src/lib/basvuru-devam.mjs';
export { istanbulBugun } from '../../../src/lib/istanbul-bugun.mjs';
/* Profil ilerlemesi (mobil B5c): web'in tamamlanma adımları ve yüzdesi; ana sayfadaki satır aynı sayıyı gösterir. */
export { profilDolulugu } from '../../../src/lib/cv-hazirlik.mjs';
/*
  Bildirimler (mobil B6-1): ilan adresinden kimlik öneki (web'in bildirim
  hedefi /ilan/<slug>) ve web'in zaman grupları. İkisi de saf; slug.ts'in
  tek bağımlılığı seo/metin.mjs tarayıcı API'si kullanmıyor.
*/
export { idPrefixFromSlug } from '../../../src/lib/slug.ts';
export { BILDIRIM_GRUPLARI, bildirimleriGrupla } from '../../../src/lib/bildirim-grubu.mjs';
/*
  Rehber (mobil B6-3): işveren rehberlerini gizleyen öğrenci süzgeci ve
  web rehber aramasının Türkçe katlaması ile en az harf sınırı. İkisi de
  saf; rehber-arama.mjs hiçbir şey içe aktarmıyor.
*/
export { ogrenciRehberleri } from '../../../src/lib/rehber-mobil-verisi.mjs';
export { EN_AZ_HARF, sadelestir } from '../../../src/lib/rehber-arama.mjs';
/*
  Mesajlar (mobil B6-4): web'in mesaj ekranı kuralları. Saf; yalnız
  tarih.mjs'e dayanıyor (Intl.DateTimeFormat tr-TR, DisplayNames yok).
  mesajKutusu/kutuYolu alınmadı: biri URLSearchParams (RN'de eksik), öteki
  web adresi üretiyor; mobilde kutu expo-router parametresinden okunuyor.
*/
export {
  ayniGunMu,
  gorulduMu,
  gunAyraci,
  istekHakki,
  kalanKarakter,
  saatMetni,
  sonMesajOnizlemesi,
} from '../../../src/lib/mesaj-ekrani.mjs';
/*
  Topluluk (mobil B6-5): beğeni/kaydet geçişinin saf kuralı (kilit → yaz →
  istek → hata ise geri al). React ve tarayıcıya dokunmuyor; web'in
  PaylasimGovdesi'yle aynı fonksiyon.
*/
export { begeniyiTersle, etkilesimGecisi } from '../../../src/lib/sosyal-etkilesim.mjs';
/* Paylaşım zamanı ("2 dk önce", "dün"); bir haftadan eskisi toLocale'e gitmeden yayinEtiketi'yle yazılıyor. */
export { gecenSure } from '../../../src/lib/gecen-sure.mjs';
/*
  Gündem (ana sayfa v2): Kampüsüm panelinin dış bağlantı süzgeci. Duyuru
  adresleri zamanlanmış işin resmî sitelerden okuduğu metin; mobil de web
  panelinin çizdiği ölçüde (yalnız http/https) açıyor. kampusum.mjs saf:
  içe aktardıkları zaten bu kapıdan gelen fırsat modülleri ve burs-kesif.
*/
export { guvenliDisAdres } from '../../../src/lib/kampusum.mjs';
/*
  Profil v3 (mobil): "Ne arıyorsun?" kartı web'in ArayisKartlari'yla aynı
  güncellik eşiklerini (30. gün soru, 45. gün kapanma) ve aynı tercih
  özetini kullanıyor; katılma satırı web'in katilmaMetni'yle aynı ek
  kuralı. Üçü de saf; Intl'e dokunmuyorlar (ay adları sabit tablo).
*/
export { guncellik, isOzeti, stajOzeti } from '../../../src/lib/arayis-tercihleri.mjs';
/*
  Tercih ekranları (mobil, 14 Aralık 2026): web'in tercih formuyla aynı
  sözlük — değerler veritabanı kısıtlarıyla birebir (staj_turu_gecerli,
  staj_suresi_gecerli, *_calisma_sekli_gecerli, is_turu_gecerli,
  is_pozisyonlari_sinirli). Kopyalansaydı web'de yeni bir süre eklenince
  mobil ya eksik liste gösterir ya da kısıtın reddedeceği değeri yazardı.
*/
export {
  CALISMA_SEKILLERI,
  IS_POZISYON_SINIRI,
  IS_TURLERI,
  STAJ_SURELERI,
  STAJ_TURLERI,
} from '../../../src/lib/arayis-tercihleri.mjs';
export { AY_ADLARI } from '../../../src/lib/deneyim.mjs';
export { yilBulunmaEki } from '../../../src/lib/tarih.mjs';
/*
  Başkasının profili (mobil, 14 Aralık 2026): adres girdisi web'le aynı
  normalleştirmeden geçer (username küçük harfle saklanıyor) ve resmî
  hesapta öğrenci kimliği (okul, bölüm, sınıf) web'deki aynı kuralla
  gizlenir. İkisi de saf, içe aktarımı yok.
*/
export { kullaniciAdiNormalize } from '../../../src/lib/sosyal-kullanici-adi.mjs';
export { ogrenciKimligiGorunurMu } from '../../../src/lib/sosyal-profil-kimligi.mjs';
/*
  Telefon görünümü (25 Aralık 2026): ana sayfa ve İlanlar web'le aynı
  kurallardan çiziliyor — kart etiketleri, "Başvuruldu", başvuru sayısı eşiği,
  uyum eşiği, banner ve duyuru takvimi, şirket üçlüsü, "Senin İçin" ve
  sıralama. Hepsi saf; Intl yalnız DateTimeFormat. ulke-adi.ts ve
  karar-seridi.mjs bilerek yok: ikisi de Intl.DisplayNames kuruyor, Hermes'te yok.
*/
export {
  basvurulduMu,
  gosterilecekBasvuru,
  gosterilecekUyum,
  ilanEtiketleri,
  sonBasvuruDurumu,
} from '../../../src/lib/ilan-kart-etiketleri.mjs';
export { ANASAYFA_PANO_ARALIGI, ANASAYFA_PANOSU } from '../../../src/lib/anasayfa-panosu.mjs';
export { anaSayfaBannerlari } from '../../../src/lib/anasayfa-bannerlari.mjs';
export { anaSayfaDuyurulari } from '../../../src/lib/anasayfa-takvimi.mjs';
export { kariyerTakvimi } from '../../../src/lib/kariyer-takvimi.mjs';
export { firsatKategorisi } from '../../../src/lib/firsat-kategori.mjs';
export { adSatirlari, sirketUclusu, UCLU } from '../../../src/lib/sirket-uclusu.mjs';
export { seninIcinSec, uygunlukOlcer } from '../../../src/lib/senin-icin.mjs';
export {
  ilanKarsilastirici,
  SIRALAMA_SECENEKLERI,
  tamKatalogGerekir,
  VARSAYILAN_SIRALAMA,
  type SiralamaDegeri,
} from '../../../src/lib/ilan-siralama.mjs';
export { COGRAFYA, ilanCografyasi } from '../../../src/lib/ilan-cografyasi.mjs';
export { ilanKonumEtiketi } from '../../../src/lib/sehir.ts';
export { kisaTarihMetni, tarihMetni } from '../../../src/lib/tarih.mjs';
export { calculateInternshipMatch } from '../../../src/utils/matchingEngine.ts';
export type { InternshipListing } from '../../../src/types.ts';
/*
  Topluluk ve kulüpler telefon görünümü (25 Aralık 2026): paylaşım metni
  süzgeci (sunucudaki uygunsuz_metin_mi ile aynı kural), kişi önerilerinin
  küçük gruplarla sorulması, kulüp kategorileri ve kısa açıklamaları. Saf.
*/
export { UYGUNSUZ_METIN_MESAJI, uygunsuzMetinMi } from '../../../src/lib/uygunsuz-ad.mjs';
/* Paylaşım fotoğrafı (26 Aralık 2026): ret cümlesi web'in süzgeciyle aynı yerden. */
export { UYGUNSUZ_GORSEL_MESAJI } from '../../../src/lib/gorsel-karari.mjs';
export { gruplaSec } from '../../../src/lib/oneri-secimi.mjs';
export {
  KULUP_GORSELI_OLANLAR,
  KULUP_KATEGORILERI,
  kulupAciklamasi,
  kulupAramaEslesir,
  kulupBolumleri,
  kulupKategorisi,
  ilgiKulubuMu,
} from '../../../src/lib/kulup-kategorileri.mjs';
/* Kural onayı ve görünürlük cümleleri (28 Aralık 2026): web'le tek kaynak. */
export { FOTOGRAF_SIRKET_NOTU, KULUP_GORUNURLUK_NOTU, KULUP_KURALLARI, PROFIL_GORUNURLUK_NOTU, YAZI_GORUNURLUK_NOTU } from '../../../src/lib/kulup-kurallari.mjs';
/*
  İlan ayrıntısı (25 Aralık 2026, web ListingPage telefon düzeni): ücret,
  staj türü, sigorta ve dönem satırları, takvim etkinliği, dış bağlantının
  yazısı, StajımVar özeti, bölüm ve şehir bağlantıları. karar-seridi.mjs ve
  seo/ilan-sayfasi.mjs yok (Intl.DisplayNames): src/veri/karar-seridi.ts.
*/
export { konumCoz } from '../../../src/lib/konum-coz.mjs';
export { calismaEtiketi } from '../../../src/lib/sehir.ts';
export { acikDonem, bugunIstanbul, DONEM_YOK, kaynaktakiDonem, sigortaMetni, stajTuruSatirlari, ucretMetniHesapla } from '../../../src/lib/staj-turu.mjs';
export { googleTakvimAdresi, sonBasvuruEtkinligi } from '../../../src/lib/takvim-etkinligi.mjs';
export { ilanHedefi } from '../../../src/lib/ilan-hedefi.mjs';
export { bilgiKutusu, EDITOR_OZETI_NOTU, editorOzeti } from '../../../src/lib/ilan-editor-ozeti.mjs';
export { basvuruKapanisNedeni, ETIKET_ILAN_KAPALI, ETIKET_SURE_DOLDU } from '../../../src/lib/basvuru-devam.mjs';
export { ilanBolumBaglantilari } from '../../../src/lib/ilan-bolum-baglantisi.mjs';
export { ilanSehirBaglantisi } from '../../../src/lib/seo/sehir-sayfalari.mjs';
export { sonKontrolMetni } from '../../../src/lib/zaman.ts';
export { listingSlug, slugify } from '../../../src/lib/slug.ts';
/*
  İlanlar süzgeç paneli (25 Aralık 2026): seçenek ve eleme kuralları web
  MatchedInternshipsView ile aynı modüllerden.
*/
export { alanaUyuyorMu, alanSecenekleri } from '../../../src/lib/ilan-alan-suzgeci.mjs';
export { ilanIli } from '../../../src/lib/ilan-ili.mjs';
export { IL_YOK_CUMLESI, ilSecenekleri } from '../../../src/lib/anasayfa-arama.mjs';
export { BOLUM_YOK, bolumeGoreAyir } from '../../../src/lib/ilan-bolumu.mjs';
export { bolumeGoreSirala, bolumunAlani } from '../../../src/lib/bolum-eslestirme.mjs';
export { BOLUM_ADLARI } from '../../../src/data/bolum-adlari.mjs';
/*
  Okul, bölüm ve şehir önerileri (26 Aralık 2026): web'in listeleri, okulun
  kendi programları önce (YÖK Atlas) ve okulda olmayan bölüm uyarısı.
*/
export { TR_CITIES, TR_DEPARTMENTS, TR_UNIVERSITIES } from '../../../src/data/turkeyData.ts';
export { katla } from '../../../src/lib/il-bul.mjs';
export { okulaGoreBolumler, okulBolumUyarisi } from '../../../src/lib/okul-bolumleri.mjs';
/* Okul yalnız gerçek okul listesinden (26 Aralık 2026): web'le aynı kural ve aynı liste. */
export { OKUL_ILETISIM, okulDuzelt, okulOnerileri, okulSorunu } from '../../../src/lib/gercek-okul.mjs';
export { default as DUNYA_UNIVERSITELERI } from '../../../src/data/dunya-universiteleri.json';
export { default as OKUL_BOLUMLERI } from '../../../src/data/universite-bolumleri.json';
/* Yaz stajı ekranı: hangi ilan ve hangi yıl (web /staj-ilanlari/yaz-staji ile tek kural). */
export { baslikYillari, yazStajiIlaniMi, yazStajiYili, yilYazanSayisi } from '../../../src/lib/seo/yaz-staji.mjs';
/*
  Fırsatlar telefon görünümü (25 Aralık 2026): web OpportunitiesPage ve
  OpportunityDetailPage'in kategori, öne çıkan, arama, durum ve tarih kuralları.
*/
export { FIRSAT_KATEGORILERI, KATEGORI_ETIKETLERI, yurtDisiFirsatMi } from '../../../src/lib/firsat-kategori.mjs';
export { oneCikanFirsatlar } from '../../../src/lib/one-cikan-firsatlar.mjs';
export { firsatAramaEslesiyor } from '../../../src/lib/firsat-aramasi.mjs';
export { daysUntilDeadline, OPPORTUNITY_STATUS_LABELS, opportunityStatus } from '../../../src/lib/opportunity-domain.mjs';
export { TUP_RENKLERI, tupDolulugu, tupDurumu, tupErisilebilirAd, tupMetni } from '../../../src/lib/zaman-tupu.mjs';
export { turkiyeGeneliMi } from '../../../src/lib/burs-kesif.mjs';
export { aciklamaYapili } from '../../../src/lib/firsat-aciklama.mjs';
/* Rehber telefon görünümü (25 Aralık 2026): pano, kapak adresi ve "Buradan devam et". */
export { gosterilecekBannerlar, PANO_ARALIGI } from '../../../src/lib/rehber-bannerlari.mjs';
export { rehberBannerGorseli, rehberKapagi } from '../../../src/lib/lcp-gorselleri.mjs';
export { firsatEylemleri, rehberEylemleri } from '../../../src/lib/rehber-eylemleri.mjs';
