/*
  Staj rehberi olan üniversiteler: ad → /universite-staj/<slug> (27 Aralık 2026).

  Kariyer merkezi kartları bu küçük tabloyu okuyor; rehberlerin tam verisi
  (data/universite-stajlari.json) o sayfanın paketine girmesin diye ayrı.
  tests/universite-staj.test.mjs iki dosyanın aynı okulları taşıdığını
  denetliyor.
*/
export const UNIVERSITE_STAJ_SLUGLARI: Readonly<Record<string, string>> = {
  'Boğaziçi Üniversitesi': 'bogazici-universitesi',
  'Marmara Üniversitesi': 'marmara-universitesi',
  'Yıldız Teknik Üniversitesi': 'yildiz-teknik-universitesi',
  'İstanbul Teknik Üniversitesi': 'istanbul-teknik-universitesi',
  'İstanbul Üniversitesi': 'istanbul-universitesi',
  'Ankara Üniversitesi': 'ankara-universitesi',
  'Gazi Üniversitesi': 'gazi-universitesi',
  'Hacettepe Üniversitesi': 'hacettepe-universitesi',
  'Orta Doğu Teknik Üniversitesi': 'orta-dogu-teknik-universitesi',
  'Dokuz Eylül Üniversitesi': 'dokuz-eylul-universitesi',
  'Ege Üniversitesi': 'ege-universitesi',
  'Çukurova Üniversitesi': 'cukurova-universitesi',
  'Akdeniz Üniversitesi': 'akdeniz-universitesi',
  'Bursa Uludağ Üniversitesi': 'bursa-uludag-universitesi',
  'Atatürk Üniversitesi': 'ataturk-universitesi',
  'Eskişehir Osmangazi Üniversitesi': 'eskisehir-osmangazi-universitesi',
  'Selçuk Üniversitesi': 'selcuk-universitesi',
  'Sakarya Üniversitesi': 'sakarya-universitesi',
  'Karadeniz Teknik Üniversitesi': 'karadeniz-teknik-universitesi',
};
