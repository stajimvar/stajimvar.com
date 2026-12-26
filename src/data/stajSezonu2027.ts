/**
 * 2027 STAJ SEZONU RAPORU — DONDURULMUŞ VERİ (26 Aralık 2026)
 *
 * data/basvuruTakvimi.ts'teki 27 programın rapor günündeki başvuru dönemi.
 * Takvim güncellendikçe (2027 tarihleri duyuruldukça) bu dosya DEĞİŞMEZ:
 * rapordaki sayılar alıntılandığı günkü gibi kalmalı. Yeni bir rapor
 * gerekirse yeni bir dosya ve yeni bir adres açılır.
 *
 * yil2027: true → 2027 dönemi duyurulmuştu; false → önceki dönemin tarihi.
 */
export type SezonDonemi = {
  slug: string;
  isveren: string;
  program: string;
  acilis?: string;
  kapanis: string;
  yil2027: boolean;
  kaynak: string;
};

export const SEZON_2027: SezonDonemi[] = [
  {
    slug: "aselsan",
    isveren: "Aselsan",
    program: "ASELSAN a Yetenek Yaz Stajı Programı",
    acilis: "2026-02-27",
    kapanis: "2026-03-31",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/tr/aselsan/aselsan-a-yetenek-yaz-staji_8/",
  },
  {
    slug: "pegasus",
    isveren: "Pegasus",
    program: "Pegasus GoYoung Genç Yetenek Programı",
    acilis: "2026-03-17",
    kapanis: "2026-04-06",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/en/pegasusairlines/goyoung-genc-yetenek-programi_17/",
  },
  {
    slug: "bsh-turkiye",
    isveren: "BSH Türkiye",
    program: "Generation BSH",
    acilis: "2026-04-07",
    kapanis: "2026-05-07",
    yil2027: false,
    kaynak: "https://www.youthall.com/en/Bshik/generation-bsh-2026_7/",
  },
  {
    slug: "tupras",
    isveren: "Tüpraş",
    program: "Tüpraş Nextremers Talent Program",
    acilis: "2026-03-04",
    kapanis: "2026-03-31",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/tr/Tupras/nextremers-talent-program-2026_15/",
  },
  {
    slug: "opet",
    isveren: "Opet",
    program: "Opet Kampüs – Uzun Dönem Staj Programı",
    acilis: "2026-11-06",
    kapanis: "2026-11-24",
    yil2027: true,
    kaynak:
      "https://www.youthall.com/en/opet/opet-kampus-uzun-donem-staj-programi_9/",
  },
  {
    slug: "aygaz",
    isveren: "Aygaz",
    program: "Aygaz KEY Yaz Staj Programı",
    kapanis: "2026-04-20",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/en/aygazdakariyer/2026-aygaz-key-internship-program_68/",
  },
  {
    slug: "cimsa",
    isveren: "Çimsa",
    program: "Global Build-On Internship Program (yaz)",
    kapanis: "2026-04-10",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/en/cimsa/global-build-on-internship-program_15/",
  },
  {
    slug: "akcansa",
    isveren: "Akçansa",
    program: "GençİZ Uzun Dönem Staj Programı (kadın öğrenciler)",
    acilis: "2026-05-19",
    kapanis: "2026-07-20",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/en/Akcansa/genciz26-uzun-donem-staj-programi_54/",
  },
  {
    slug: "borusan",
    isveren: "Borusan",
    program: "Alpha Internship Program (uzun dönem)",
    kapanis: "2026-03-26",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/tr/borusangrubu/alpha-internship-program-2026_10/",
  },
  {
    slug: "limak",
    isveren: "Limak (Limak Çimento)",
    program: "Geleceğin Kadın Mühendisleri Yaz Staj Programı",
    kapanis: "2026-04-15",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/en/limakcimento/gelecegin-kadin-muhendisleri-yaz-staj-programi_3/",
  },
  {
    slug: "garanti-bbva",
    isveren: "Garanti BBVA",
    program: "Garanti BBVA Talent Camp (Genel Müdürlük staj programı)",
    acilis: "2026-03-09",
    kapanis: "2026-03-25",
    yil2027: false,
    kaynak: "https://anbeankampus.co/garanti-bbva/talent-camp-2026/",
  },
  {
    slug: "is-bankasi",
    isveren: "İş Bankası",
    program:
      "MasterClass Staj Programı (Genel Müdürlük ve Bilgi Teknolojileri)",
    kapanis: "2026-03-23",
    yil2027: false,
    kaynak:
      "https://ik.isbank.com.tr/staj-detayi/masterclass-staj-programi-110",
  },
  {
    slug: "vodafone-turkiye",
    isveren: "Vodafone Türkiye",
    program: "Vodafone Long Term Internship Program (Uzun Dönem Staj)",
    kapanis: "2026-10-28",
    yil2027: true,
    kaynak:
      "https://anbeankampus.co/vodafone/vodafone-long-term-internship-program-2/",
  },
  {
    slug: "coca-cola-icecek",
    isveren: "Coca-Cola İçecek",
    program: "CCI Summer Fest Internship Programı (yaz stajı)",
    kapanis: "2026-03-22",
    yil2027: false,
    kaynak:
      "https://anbeankampus.co/coca-cola-icecek/coca-cola-icecek-summer-fest-2026/",
  },
  {
    slug: "eti",
    isveren: "Eti",
    program: "ETİ'DE Genç Yetenek Uzun Dönem Staj Programı",
    kapanis: "2026-05-17",
    yil2027: false,
    kaynak:
      "https://anbeankampus.co/eti-gida/etide-genc-yetenek-staj-programi-2026/",
  },
  {
    slug: "yildiz-holding",
    isveren: "Yıldız Holding",
    program: "JOB Young Talent (staj ve yetenek programı)",
    kapanis: "2026-02-22",
    yil2027: false,
    kaynak:
      "https://www.medyamerkezi.yildizholding.com.tr/en/press-releases/applications-for-job-young-talent-2026-are-now-open",
  },
  {
    slug: "migros",
    isveren: "Migros",
    program: "SMART Uzun Dönem Staj Programı (ayrıca SmarT Tech - BT)",
    acilis: "2026-06-25",
    kapanis: "2026-08-04",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/tr/migros/smart-uzun-donemli-staj-programi_41/",
  },
  {
    slug: "abdi-ibrahim",
    isveren: "Abdi İbrahim",
    program: "İlaç Gibi Gelecek Uzun Dönem Staj Programı",
    kapanis: "2026-06-02",
    yil2027: false,
    kaynak:
      "https://anbeankampus.co/abdi-ibrahim/abdi-ibrahim-ilac-gibi-gelecek-uzun-donem-staj-programi/",
  },
  {
    slug: "henkel-step-up-inclusive",
    isveren: "Henkel Türkiye",
    program: "Step Up Inclusive (engelli bireylere özel uzun dönem staj)",
    acilis: "2026-10-15",
    kapanis: "2026-12-31",
    yil2027: true,
    kaynak:
      "https://www.youthall.com/tr/Henkel/step-up-inclusive-engelli-bireylere-ozel_28/",
  },
  {
    slug: "baykar",
    isveren: "Baykar",
    program: "Baykar Yaz Dönemi Stajı",
    kapanis: "2027-01-15",
    yil2027: true,
    kaynak: "https://kariyer.baykartech.com/en/staj/",
  },
  {
    slug: "ford-otosan",
    isveren: "Ford Otosan",
    program: "Gelecek Tasarımcıları Yaz Staj Programı",
    kapanis: "2026-02-13",
    yil2027: false,
    kaynak:
      "https://anbeankampus.co/ford-otosan/ford-otosan-gelecek-tasarimcilari-yaz-staj-programi-2026/",
  },
  {
    slug: "procter-gamble-turkiye",
    isveren: "Procter & Gamble Türkiye",
    program: "P&G Summer Internship",
    acilis: "2026-11-04",
    kapanis: "2026-12-16",
    yil2027: true,
    kaynak:
      "https://www.youthall.com/en/pgcareersturkey/summer-internship-2027-brand-management_122/",
  },
  {
    slug: "koc-genc-yetenek",
    isveren: "Koç Topluluğu",
    program: "Koç Genç Yetenek Programı",
    acilis: "2026-03-26",
    kapanis: "2026-04-19",
    yil2027: false,
    kaynak: "https://coderspace.io/en/events/koc-genc-yetenek-programi/",
  },
  {
    slug: "enerjisa-spark",
    isveren: "Enerjisa Enerji",
    program: "SPARK Yaz Stajı",
    acilis: "2026-03-09",
    kapanis: "2026-04-09",
    yil2027: false,
    kaynak:
      "https://www.youthall.com/en/enerjisaenerji/spark-2026-yaz-staji_23/",
  },
  {
    slug: "anadolu-efes-project-future",
    isveren: "Anadolu Efes",
    program: "Project Future Uzun Dönem Staj & MT Programı",
    acilis: "2026-12-17",
    kapanis: "2027-01-18",
    yil2027: true,
    kaynak:
      "https://www.youthall.com/tr/AnadoluEfes/project-future-uzun-donem-staj-mt-programi_17/",
  },
  {
    slug: "siemens-turkiye",
    isveren: "Siemens Türkiye",
    program: "Siemens Türkiye Yaz Stajı",
    acilis: "2026-02-01",
    kapanis: "2026-02-28",
    yil2027: false,
    kaynak:
      "https://www.siemens.com/en-gb/company/jobs/growth-careers/internships-turkey/",
  },
  {
    slug: "ulusal-staj-programi",
    isveren: "İŞKUR (Cumhurbaşkanlığı)",
    program: "Ulusal Staj Programı",
    acilis: "2026-10-26",
    kapanis: "2027-01-11",
    yil2027: true,
    kaynak:
      "https://www.iskur.gov.tr/duyurular/2027-ulusal-staj-programi-basvurulari-uzatildi/",
  },
];
