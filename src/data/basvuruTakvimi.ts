/**
 * 2027 STAJ TAKVİMİ — büyük işverenlerin staj programı başvuru dönemleri.
 *
 * NEDEN VAR (26 Aralık 2026)
 * --------------------------
 * "yaz stajı 2027" aramasında öne çıkan siteler şirket şirket başvuru
 * tarihlerini listeleyenler. stajProgramlari.ts bilerek tarih yazmıyordu,
 * çünkü eskimiş bir tarih öğrenciyi yanlış yönlendirir. Bu dosya o kaygıyı
 * koruyarak tarih yazıyor:
 *
 *   - Her tarih, okunduğu resmî sayfaya ya da şirketin başvuru aldığı
 *     program sayfasına bağlı (`kaynak`). Haber sitesinden tarih alınmadı.
 *   - 2027 dönemi ile önceki dönem AYRI alanlarda. Önceki dönem ekranda her
 *     zaman "geçen yıl" diye etiketleniyor; 2027 tarihi gibi gösterilmiyor.
 *   - `kontrol`: kaydın kaynakta en son okunduğu gün.
 *   - Tahmin yok. Tarihi doğrulanamayan program listeye girmiyor
 *     (araştırma notları: .task-notes, 26 Aralık 2026).
 *
 * `donem2027`: 2027'de yapılacak staj için başvuru penceresi. Başvuru 2026
 * sonunda alınmış olabilir (ör. P&G, Opet). `oncekiDonem`: bilinen bir
 * önceki başvuru penceresi.
 *
 * GÜNCELLEME: Başvurular Ocak-Nisan 2027'de açıldıkça `donem2027` doldurulmalı
 * ve `kontrol` yenilenmeli. Durum (açık / kapandı) tarihten hesaplanıyor,
 * elle yazılmıyor: lib/basvuru-takvimi.mjs.
 */

export interface TakvimPenceresi {
  /** YYYY-MM-DD. Kaynak yalnız son günü veriyorsa boş. */
  acilis?: string;
  /** YYYY-MM-DD son başvuru günü. */
  kapanis?: string;
  /** Tarihin okunduğu sayfa. */
  kaynak: string;
}

export interface TakvimKaydi {
  slug: string;
  /** stajProgramlari.ts'teki kayıt; varsa şirket sayfasına bağlanıyor. */
  sirketSlug?: string;
  isveren: string;
  program: string;
  programUrl: string;
  /** Son ilana göre kimler başvurabiliyor. */
  kimler?: string;
  /** Staj ne zaman ve nasıl yapılıyor. */
  stajDonemi?: string;
  donem2027?: TakvimPenceresi;
  oncekiDonem?: TakvimPenceresi;
  /** Kaynakta son okunduğu gün. */
  kontrol: string;
}

export const STAJ_TAKVIMI: TakvimKaydi[] = [
  {
    slug: "aselsan",
    sirketSlug: "aselsan",
    isveren: "Aselsan",
    program: "ASELSAN a Yetenek Yaz Stajı Programı",
    programUrl: "https://www.youthall.com/tr/talent-programs/aselsan-a-yetenek-yaz-staji-programi",
    kimler: "İlgili mühendislik bölümlerinde lisans 3. veya 4. sınıf; ön lisans elektronik/makine 2. sınıf; GNO en az 2.50/4.00; daha önce ASELSAN'da staj yapmamış olmak",
    stajDonemi: "Haziran, Temmuz veya Ağustos başlangıçlı; 20, 25 ya da 30 iş günü",
    oncekiDonem: { acilis: "2026-02-27", kapanis: "2026-03-31", kaynak: "https://www.youthall.com/tr/aselsan/aselsan-a-yetenek-yaz-staji_8/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "pegasus",
    sirketSlug: "pegasus",
    isveren: "Pegasus",
    program: "Pegasus GoYoung Genç Yetenek Programı",
    programUrl: "https://www.youthall.com/tr/talent-programs/pegasus-airlines-goyoung-genc-yetenek-programi",
    kimler: "3. sınıf olup 2026-2027'de 4. sınıfa geçecek uçak, uzay, havacılık, elektrik(-elektronik), elektronik-haberleşme, endüstri veya bilgisayar mühendisliği öğrencileri; ileri İngilizce",
    stajDonemi: "1 yıl; yazın tam zamanlı, dönem içinde haftada en az 2 gün",
    oncekiDonem: { acilis: "2026-03-17", kapanis: "2026-04-06", kaynak: "https://www.youthall.com/en/pegasusairlines/goyoung-genc-yetenek-programi_17/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "bsh-turkiye",
    sirketSlug: "bsh-turkiye",
    isveren: "BSH Türkiye",
    program: "Generation BSH",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/bsh-generation-bsh",
    kimler: "2., 3. veya 4. sınıf; mezuniyeti Ocak 2027 veya sonrası; haftada en az 3 gün; İngilizce",
    stajDonemi: "Proje bazlı, dönem içinde haftada en az 3 gün (süre belirtilmemiş); İstanbul ve Tekirdağ",
    oncekiDonem: { acilis: "2026-04-07", kapanis: "2026-05-07", kaynak: "https://www.youthall.com/en/Bshik/generation-bsh-2026_7/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "tupras",
    sirketSlug: "tupras",
    isveren: "Tüpraş",
    program: "Tüpraş Nextremers Talent Program",
    programUrl: "https://www.youthall.com/tr/talent-programs/tupras-nextremers",
    kimler: "Lisans/yüksek lisans 3. veya 4. sınıf ya da yeni mezun (0-2 yıl); öğrenciler haftada en az 3 gün, mezunlar 5 gün; güçlü İngilizce",
    stajDonemi: "11 ay, Eylül-Temmuz (Eylül 2026–Temmuz 2027)",
    oncekiDonem: { acilis: "2026-03-04", kapanis: "2026-03-31", kaynak: "https://www.youthall.com/tr/Tupras/nextremers-talent-program-2026_15/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "opet",
    sirketSlug: "opet",
    isveren: "Opet",
    program: "Opet Kampüs – Uzun Dönem Staj Programı",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/opet-opet-kampus-uzun-donem-staj-programi",
    kimler: "3./4. sınıf lisans veya yüksek lisans; haftada en az 3 gün; iyi İngilizce, MS Office",
    stajDonemi: "Ocak–Kasım (11 ay; 2026 dönemi Ocak–Aralık 12 ay)",
    donem2027: { acilis: "2026-11-06", kapanis: "2026-11-24", kaynak: "https://www.youthall.com/en/opet/opet-kampus-uzun-donem-staj-programi_9/" },
    oncekiDonem: { acilis: "2025-10-23", kapanis: "2025-11-22", kaynak: "https://www.youthall.com/tr/opet/kampus-uzun-donem-staj-programi_8/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "aygaz",
    sirketSlug: "aygaz",
    isveren: "Aygaz",
    program: "Aygaz KEY Yaz Staj Programı",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/aygaz-aygaz-key-yaz-staj-programi",
    kimler: "Lisans 3. ve 4. sınıf; okulun sigortası; yazın haftada 5 tam gün; İngilizce ve dijital yetkinlik",
    stajDonemi: "Yaz dönemi (tam tarih yok)",
    oncekiDonem: { kapanis: "2026-04-20", kaynak: "https://www.youthall.com/en/aygazdakariyer/2026-aygaz-key-internship-program_68/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "cimsa",
    sirketSlug: "cimsa",
    isveren: "Çimsa",
    program: "Global Build-On Internship Program (yaz)",
    programUrl: "https://www.youthall.com/tr/talent-programs/cimsa-global-build-on-internship-program",
    kimler: "Lisans 2./3./4. sınıf ve yüksek lisans; Mühendislik, İşletme, İktisat vb.; iyi İngilizce",
    stajDonemi: "Haziran–Temmuz veya Temmuz–Ağustos",
    oncekiDonem: { kapanis: "2026-04-10", kaynak: "https://www.youthall.com/en/cimsa/global-build-on-internship-program_15/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "akcansa",
    sirketSlug: "akcansa",
    isveren: "Akçansa",
    program: "GençİZ Uzun Dönem Staj Programı (kadın öğrenciler)",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/akcansa-genciz-uzun-donem-staj-programi",
    kimler: "Kadın öğrenciler; lisans 3./4. sınıf veya yüksek lisans; iyi İngilizce",
    stajDonemi: "Uzun dönem (süre yazmıyor); hibrit, ücretli",
    oncekiDonem: { acilis: "2026-05-19", kapanis: "2026-07-20", kaynak: "https://www.youthall.com/en/Akcansa/genciz26-uzun-donem-staj-programi_54/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "borusan",
    sirketSlug: "borusan",
    isveren: "Borusan",
    program: "Alpha Internship Program (uzun dönem)",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/borusan-grubu-alpha-internship-program-2026",
    kimler: "2026–2027 öğretim yılında lisans 3./4. sınıf veya YL 1. sınıf; haftada 2-3 gün; çok iyi İngilizce",
    stajDonemi: "Uzun dönem, haftada 2-3 gün (süre yazmıyor)",
    oncekiDonem: { kapanis: "2026-03-26", kaynak: "https://www.youthall.com/tr/borusangrubu/alpha-internship-program-2026_10/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "limak",
    sirketSlug: "limak",
    isveren: "Limak (Limak Çimento)",
    program: "Geleceğin Kadın Mühendisleri Yaz Staj Programı",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/limak-cimento-gelecegin-kadin-muhendisleri-yaz-staj-programi",
    kimler: "Kadın öğrenciler; listedeki mühendislik bölümlerinde 2./3./4. sınıf; SGK okul tarafından; haftada 5 gün sahada",
    stajDonemi: "Haziran–Ağustos",
    oncekiDonem: { kapanis: "2026-04-15", kaynak: "https://www.youthall.com/en/limakcimento/gelecegin-kadin-muhendisleri-yaz-staj-programi_3/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "garanti-bbva",
    sirketSlug: "garanti-bbva",
    isveren: "Garanti BBVA",
    program: "Garanti BBVA Talent Camp (Genel Müdürlük staj programı)",
    programUrl: "https://www.garantibbva.com.tr/yetenek-ve-kultur/universite-ogrencileri",
    kimler: "4 yıllık lisans 3. sınıf öğrencileri (2026 döngüsünde mezuniyet en geç Temmuz 2027), İngilizce; Madrid seçeneği için en az B1.3 İspanyolca",
    stajDonemi: "3-6 ay, İstanbul Genel Müdürlük, hibrit; başlangıç Temmuz (Madrid seçeneği Mayıs)",
    oncekiDonem: { acilis: "2026-03-09", kapanis: "2026-03-25", kaynak: "https://anbeankampus.co/garanti-bbva/talent-camp-2026/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "is-bankasi",
    sirketSlug: "is-bankasi",
    isveren: "İş Bankası",
    program: "MasterClass Staj Programı (Genel Müdürlük ve Bilgi Teknolojileri)",
    programUrl: "https://ik.isbank.com.tr/staj-detayi/masterclass-staj-programi-110",
    kimler: "T.C. vatandaşı lisans 3. veya 4. sınıf öğrencileri; BT stajı için Mühendislik, Matematik, YBS veya İstatistik; iyi İngilizce; sigortası okulca karşılanan; daha önce İş Bankası staj/gelişim programına katılmamış",
    stajDonemi: "Yaz, online; 20 veya 30 iş günü (2026: 29 Haziran – 27 Temmuz / 10 Ağustos)",
    oncekiDonem: { kapanis: "2026-03-23", kaynak: "https://ik.isbank.com.tr/staj-detayi/masterclass-staj-programi-110" },
    kontrol: '2026-12-26',
  },
  {
    slug: "vodafone-turkiye",
    sirketSlug: "vodafone-turkiye",
    isveren: "Vodafone Türkiye",
    program: "Vodafone Long Term Internship Program (Uzun Dönem Staj)",
    programUrl: "https://anbeankampus.co/vodafone/vodafone-long-term-internship-program-2/",
    kimler: "Lisans 2., 3., 4. sınıf veya yüksek lisans öğrencileri; haftada en az 3 tam gün (1'i ofiste), iyi İngilizce",
    stajDonemi: "6/12/18 ay; son dönem Ocak 2027'de başlıyor (6 ay: Ocak–Haziran 2027). Maslak, Network rolleri Ankara",
    oncekiDonem: { kapanis: "2026-10-28", kaynak: "https://anbeankampus.co/vodafone/vodafone-long-term-internship-program-2/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "coca-cola-icecek",
    sirketSlug: "coca-cola-icecek",
    isveren: "Coca-Cola İçecek",
    program: "CCI Summer Fest Internship Programı (yaz stajı)",
    programUrl: "https://anbeankampus.co/coca-cola-icecek/coca-cola-icecek-summer-fest-2026/",
    kimler: "Lisans 2. veya 3. sınıf, 2027 ya da 2028 mezuniyeti hedefleyen, İngilizce iletişim kurabilen öğrenciler (2026 döngüsü)",
    stajDonemi: "Yaz, yaklaşık 4 hafta (2026: 3 Ağustos – 28 Ağustos)",
    oncekiDonem: { kapanis: "2026-03-22", kaynak: "https://anbeankampus.co/coca-cola-icecek/coca-cola-icecek-summer-fest-2026/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "eti",
    sirketSlug: "eti",
    isveren: "Eti",
    program: "ETİ'DE Genç Yetenek Uzun Dönem Staj Programı",
    programUrl: "https://anbeankampus.co/eti-gida/etide-genc-yetenek-staj-programi-2026/",
    kimler: "Eylül 2026 itibarıyla 3. veya 4. sınıf öğrencileri, iyi İngilizce (2026 döngüsü)",
    stajDonemi: "2026 döngüsü: 20 Temmuz 2026 – Mayıs 2027 (11 ay). 2025 döngüsü yazın 3 aydı (7 Temmuz–26 Eylül)",
    oncekiDonem: { kapanis: "2026-05-17", kaynak: "https://anbeankampus.co/eti-gida/etide-genc-yetenek-staj-programi-2026/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "yildiz-holding",
    sirketSlug: "yildiz-holding",
    isveren: "Yıldız Holding",
    program: "JOB Young Talent (staj ve yetenek programı)",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/yildiz-holding-job-young-talent",
    kimler: "Lisans 3. ve 4. sınıf öğrencileri ile yüksek lisans öğrencileri (youthall: yeni mezunlar da, 0-2 yıl deneyim)",
    oncekiDonem: { kapanis: "2026-02-22", kaynak: "https://www.medyamerkezi.yildizholding.com.tr/en/press-releases/applications-for-job-young-talent-2026-are-now-open" },
    kontrol: '2026-12-26',
  },
  {
    slug: "migros",
    sirketSlug: "migros",
    isveren: "Migros",
    program: "SMART Uzun Dönem Staj Programı (ayrıca SmarT Tech - BT)",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/migros-smart-uzun-donem-staj-programi",
    kimler: "Mühendislik, mimarlık, İİBF, hukuk, iletişim 3. veya 4. sınıf öğrencileri (SmarT Tech: mühendislik/istatistik 3-4. sınıf)",
    stajDonemi: "8 ay, haftada 3 gün (İstanbul)",
    oncekiDonem: { acilis: "2026-06-25", kapanis: "2026-08-04", kaynak: "https://www.youthall.com/tr/migros/smart-uzun-donemli-staj-programi_41/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "abdi-ibrahim",
    sirketSlug: "abdi-ibrahim",
    isveren: "Abdi İbrahim",
    program: "İlaç Gibi Gelecek Uzun Dönem Staj Programı",
    programUrl: "https://anbeankampus.co/abdi-ibrahim/abdi-ibrahim-ilac-gibi-gelecek-uzun-donem-staj-programi/",
    kimler: "Son sınıf lisans veya yüksek lisans öğrencileri; akıcı İngilizce; İstanbul'da, haftada en az 2 gün ofiste",
    stajDonemi: "Güz+bahar dönemi, Ekim'de başlar (2026 dönemi Ekim 2026; önceki ilanda Ekim-Ocak ve Ocak-Haziran)",
    oncekiDonem: { kapanis: "2026-06-02", kaynak: "https://anbeankampus.co/abdi-ibrahim/abdi-ibrahim-ilac-gibi-gelecek-uzun-donem-staj-programi/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "henkel-step-up-inclusive",
    isveren: "Henkel Türkiye",
    program: "Step Up Inclusive (engelli bireylere özel uzun dönem staj)",
    programUrl: "https://www.youthall.com/tr/Henkel/step-up-inclusive-engelli-bireylere-ozel_28/",
    kimler: "En az %40 engel oranı raporu olan lisans/yüksek lisans öğrencileri; haftada en az 2 gün",
    stajDonemi: "Uzun dönem (önceki ilanda 1 yıl taahhüt)",
    donem2027: { acilis: "2026-10-15", kapanis: "2026-12-31", kaynak: "https://www.youthall.com/tr/Henkel/step-up-inclusive-engelli-bireylere-ozel_28/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "baykar",
    isveren: "Baykar",
    program: "Baykar Yaz Dönemi Stajı",
    programUrl: "https://kariyer.baykartech.com/en/staj/",
    kimler: "Üniversite öğrencileri (ilanlara göre bölüm değişiyor; mühendislik ağırlıklı); staj boyunca İstanbul'da bulunabilen",
    stajDonemi: "2027: 1. dönem 21.06-07.08.2027, 2. dönem 09.08-18.09.2027",
    donem2027: { kapanis: "2027-01-15", kaynak: "https://kariyer.baykartech.com/en/staj/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "ford-otosan",
    isveren: "Ford Otosan",
    program: "Gelecek Tasarımcıları Yaz Staj Programı",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/ford-otosan-yaz-donemi-staj-programi",
    kimler: "Zorunlu yaz stajı olan 3. veya 4. sınıf öğrencileri (SGK okulca), İngilizce en az B2; 3.00 GNO tercih",
    stajDonemi: "En fazla 20 iş günü; 2026'da 23-26 Haziran başlangıç (İstanbul, Kocaeli, Eskişehir)",
    oncekiDonem: { kapanis: "2026-02-13", kaynak: "https://anbeankampus.co/ford-otosan/ford-otosan-gelecek-tasarimcilari-yaz-staj-programi-2026/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "procter-gamble-turkiye",
    isveren: "Procter & Gamble Türkiye",
    program: "P&G Summer Internship",
    programUrl: "https://www.youthall.com/en/pgcareersturkey/summer-internship-2027-brand-management_122/",
    kimler: "2027 dönemi: 2028'de lisans/yüksek lisans mezunu olacaklar; akıcı İngilizce",
    stajDonemi: "Temmuz-Eylül, 10 hafta, ofiste (İstanbul; üretim Gebze)",
    donem2027: { acilis: "2026-11-04", kapanis: "2026-12-16", kaynak: "https://www.youthall.com/en/pgcareersturkey/summer-internship-2027-brand-management_122/" },
    oncekiDonem: { acilis: "2025-11-03", kapanis: "2025-12-15", kaynak: "https://www.youthall.com/en/pgcareersturkey/summer-internship-2026-brand-management_103/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "koc-genc-yetenek",
    isveren: "Koç Topluluğu",
    program: "Koç Genç Yetenek Programı",
    programUrl: "https://www.kocgencyetenek.com/",
    kimler: "2. sınıf ve üzeri lisans ile lisansüstü öğrencileri",
    stajDonemi: "Deneyim programı ve staj Temmuz ve sonrası",
    oncekiDonem: { acilis: "2026-03-26", kapanis: "2026-04-19", kaynak: "https://coderspace.io/en/events/koc-genc-yetenek-programi/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "enerjisa-spark",
    isveren: "Enerjisa Enerji",
    program: "SPARK Yaz Stajı",
    programUrl: "https://www.youthall.com/tr/yetenek-programlari/enerjisa-enerji-spark",
    kimler: "Elektrik-elektronik, elektrik, endüstri mühendisliği veya İİBF 3. ya da 4. sınıf; listelenen illerde ikamet",
    stajDonemi: "20 iş günü, hibrit, haftada 5 gün (2026: 20 Temmuz-14 Ağustos)",
    oncekiDonem: { acilis: "2026-03-09", kapanis: "2026-04-09", kaynak: "https://www.youthall.com/en/enerjisaenerji/spark-2026-yaz-staji_23/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "anadolu-efes-project-future",
    isveren: "Anadolu Efes",
    program: "Project Future Uzun Dönem Staj & MT Programı",
    programUrl: "https://www.youthall.com/tr/AnadoluEfes/project-future-uzun-donem-staj-mt-programi_17/",
    kimler: "Staj: 3. veya 4. sınıf, haftada en az 3 gün. MT: yeni mezun veya yüksek lisans. Sales Edition: en geç Eylül 2027 mezun olacak 4. sınıflar",
    stajDonemi: "Staj 5,5 ay (haftada 3 gün); MT 11 ay; önceki döngü Mart'ta başladı",
    donem2027: { acilis: "2026-12-17", kapanis: "2027-01-18", kaynak: "https://www.youthall.com/tr/AnadoluEfes/project-future-uzun-donem-staj-mt-programi_17/" },
    oncekiDonem: { acilis: "2025-11-03", kapanis: "2025-12-01", kaynak: "https://www.youthall.com/en/AnadoluEfes/project-future-long-term-internship-mt-program_14/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "siemens-turkiye",
    isveren: "Siemens Türkiye",
    program: "Siemens Türkiye Yaz Stajı",
    programUrl: "https://www.siemens.com/en-gb/company/jobs/growth-careers/internships-turkey/",
    kimler: "Zorunlu stajı olan ve 2026 yazında 3. veya 4. sınıfta olan lisans öğrencileri; MYO 1-2. sınıf; teknik lise öğrencileri. Daha önce Siemens'te staj yapanlar başvuramaz",
    stajDonemi: "Yaz (tarih yok); uzaktan, ofis veya hibrit",
    oncekiDonem: { acilis: "2026-02-01", kapanis: "2026-02-28", kaynak: "https://www.siemens.com/en-gb/company/jobs/growth-careers/internships-turkey/" },
    kontrol: '2026-12-26',
  },
  {
    slug: "ulusal-staj-programi",
    isveren: "İŞKUR (Cumhurbaşkanlığı)",
    program: "Ulusal Staj Programı",
    programUrl: "https://www.iskur.gov.tr/duyurular/2027-ulusal-staj-programi-basvurulari-uzatildi/",
    kimler: "1.1.2027 itibarıyla 35 yaşından gün almamış; GNO en az 2,00/4 (ön lisans 1. sınıf ve lisansüstü hariç); ön lisans 1-2. sınıf, lisans 2-4. sınıf (tıp, diş hekimliği, öğretmenlik hariç)",
    stajDonemi: "Kamu ve özel sektörde; staj dönemi duyuruda belirtilmemiş",
    donem2027: { acilis: "2026-10-26", kapanis: "2027-01-11", kaynak: "https://www.iskur.gov.tr/duyurular/2027-ulusal-staj-programi-basvurulari-uzatildi/" },
    oncekiDonem: { acilis: "2026-01-06", kapanis: "2026-03-16", kaynak: "https://ticaret.gov.tr/duyurular/ulusal-staj-programi-2026-basvurulari-basladi" },
    kontrol: '2026-12-26',
  },
];
