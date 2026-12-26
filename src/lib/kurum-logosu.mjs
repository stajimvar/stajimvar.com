/**
 * KURUM ADI → LOGO (23 Aralık 2026)
 *
 * Fırsat kaydında `organization_logo_url` boşsa kart baş harflere düşüyordu;
 * oysa logosu elimizde olan kurumlar var. Kayıttaki adres her zaman
 * öncelikli (lib/opportunities `map`), bu liste yalnız boşluğu dolduruyor.
 *
 * TAM AD EŞLEŞMESİ: kısmi eşleşme yok. "İTÜ" geçen her kurum İTÜ değil;
 * yanlış logo, logosuz karttan kötü.
 */
const LOGOLAR = {
  'TEKNOFEST': '/kurum-logolari/teknofest.png',
  'Türk Eğitim Vakfı': '/kurum-logolari/tev.png',
  'Dream Games': '/kurum-logolari/dream-games.png',
  'İTÜ ve Vodafone Business': '/kurum-logolari/itu.png',
  "L'Oréal Türkiye": '/isveren-logolari/loreal.png',
  'LC Waikiki': '/kurum-logolari/lc-waikiki.png',
  'Microsoft': '/kurum-logolari/microsoft.png',
  'Turkcell': '/kurum-logolari/turkcell.png',
  'Türkiye Cumhuriyet Merkez Bankası': '/kurum-logolari/tcmb.png',
  'Amgen Scholars': '/kurum-logolari/amgen-scholars.png',
  'Avrupa Birliği Başkanlığı': '/kurum-logolari/ab-baskanligi.png',
  'Ege Hazır Giyim ve Konfeksiyon İhracatçıları Birliği': '/kurum-logolari/ege-hazir-giyim-ihracatcilari-birligi.png',
  'Bocconi Üniversitesi (İtalya)': '/kurum-logolari/bocconi.png',
  'Aarhus Üniversitesi': '/kurum-logolari/aarhus.png',
  'Amsterdam Üniversitesi (UvA)': '/kurum-logolari/uva-amsterdam.png',
  'Apple': '/kurum-logolari/apple.png',
  'European Southern Observatory (ESO)': '/kurum-logolari/eso.png',
  'Technion – Israel Institute of Technology (Technion International)': '/kurum-logolari/technion.png',
  'Türk Eğitim Vakfı (TEV UK) ve Imperial College London': '/kurum-logolari/tev.png',
  'Türk Eğitim Vakfı (TEV)': '/kurum-logolari/tev.png',
  'Türk Eğitim Vakfı (TEV) ve DAAD': '/kurum-logolari/tev.png',
  'Türkiye Fotoğraf Sanatı Federasyonu (TFSF)': '/kurum-logolari/tfsf.png',
  "Türkiye Gençlik STK'ları Platformu (TGSP)": '/kurum-logolari/tgsp.png',
  'UNESCO': '/kurum-logolari/unesco.png',
  'University of Oslo International Summer School': '/kurum-logolari/oslo-universitesi.png',
  'University of Oxford': '/kurum-logolari/oxford.png',
  'University of Twente (Hollanda)': '/kurum-logolari/twente.png',
  'Uppsala Üniversitesi': '/kurum-logolari/uppsala.png',
  'Vienna BioCenter (IMP, IMBA, GMI, Max Perutz Labs)': '/kurum-logolari/vienna-biocenter.png',
  'Vrije Universiteit Amsterdam': '/kurum-logolari/vu-amsterdam.png',
  'Batman Üniversitesi ve Necat Nasıroğlu Vakfı': '/kurum-logolari/batman-universitesi.png',
  'Bayer Foundation': '/kurum-logolari/bayer-foundation.png',
  'British Council ve İngiltere üniversiteleri': '/kurum-logolari/british-council.png',
  'Danimarka Teknik Üniversitesi (DTU)': '/kurum-logolari/dtu.png',
  'Doğu Akdeniz Üniversitesi (DAÜ), Lisansüstü Eğitim, Öğretim ve Araştırma Enstitüsü': '/kurum-logolari/dogu-akdeniz-universitesi.png',
  'Dünya Ticaret Örgütü (WTO) Sekretaryası': '/kurum-logolari/wto.png',
  'Esas Sosyal (Hayırlı Sabancı desteği, Berlitz iş birliği)': '/kurum-logolari/esas-sosyal.png',
  'Aalto Üniversitesi (Finlandiya)': '/kurum-logolari/aalto.png',
  'Flaman Hükümeti / University of Antwerp': '/kurum-logolari/antwerp.png',
  'Garanti BBVA': '/isveren-logolari/garanti-bbva.png',
  'Geneva Graduate Institute (IHEID), İsviçre': '/kurum-logolari/iheid.png',
  'Google (Open Source Programs Office)': '/kurum-logolari/google-acik-kaynak.png',
  'Göteborg Üniversitesi': '/kurum-logolari/goteborg.png',
  'HAK-İŞ Konfederasyonu Gençlik Komitesi ve Ankara Yıldırım Beyazıt Üniversitesi': '/kurum-logolari/hak-is.png',
  'Heidelberg Laureate Forum Foundation (HLFF)': '/kurum-logolari/hlff.png',
  'Helmholtz-Zentrum Dresden-Rossendorf (HZDR)': '/kurum-logolari/hzdr.png',
  'Helsinki Üniversitesi': '/kurum-logolari/helsinki.png',
  'Institute of Science and Technology Austria (ISTA)': '/kurum-logolari/ista.png',
  'King Abdullah University of Science and Technology (KAUST)': '/kurum-logolari/kaust.png',
  'King Abdullah University of Science and Technology (KAUST), Suudi Arabistan': '/kurum-logolari/kaust.png',
  'KTH Royal Institute of Technology': '/kurum-logolari/kth.png',
  'Linköping Üniversitesi': '/kurum-logolari/linkoping.png',
  'Max-Planck-Institut für Astronomie (MPIA), Heidelberg': '/kurum-logolari/mpia.png',
  'Mersin Yenişehir Belediyesi': '/kurum-logolari/yenisehir-belediyesi.png',
  'Okinawa Institute of Science and Technology (OIST)': '/kurum-logolari/oist.png',
  'Paul Scherrer Institut (PSI)': '/kurum-logolari/psi.png',
  'Radboud Üniversitesi (Hollanda)': '/kurum-logolari/radboud.png',
  'Sermaye Piyasası Kurulu (SPK)': '/kurum-logolari/spk.png',
  'St. Gallen Symposium': '/kurum-logolari/st-gallen-symposium.png',
  'Su Vakfı': '/kurum-logolari/su-vakfi.png',
  'T.C. Gençlik ve Spor Bakanlığı – Gençlik Hizmetleri Genel Müdürlüğü': '/kurum-logolari/kyk.png',
  'T.C. Millî Eğitim Bakanlığı AB ve Dış İlişkiler Genel Müdürlüğü / Macaristan Hükümeti': '/kurum-logolari/meb.png',
  'Tampere Üniversitesi (Finlandiya)': '/kurum-logolari/tampere.png',
};

/** @param {string | null | undefined} ad */
const sadelestir = (ad) => (ad ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');

const HARITA = new Map(Object.entries(LOGOLAR).map(([ad, yol]) => [sadelestir(ad), yol]));

export const KURUM_LOGO_YOLLARI = Object.values(LOGOLAR);

/**
 * @param {string | null | undefined} ad
 * @returns {string | undefined} listede olmayan kurumda `undefined`
 */
export const kurumLogosu = (ad) => HARITA.get(sadelestir(ad));
