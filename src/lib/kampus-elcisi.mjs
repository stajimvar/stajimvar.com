/**
 * KAMPÜS ELÇİLERİ (28 Aralık 2026) — /kampus-elcisi
 *
 * Sayfa metni, ön render gövdesi ve davet kodu yardımcıları bu dosyada;
 * bileşen (KampusElcisi.tsx) ve scripts/onrender.mjs aynı metni çiziyor.
 * Veritabanı: migrations/20270409010000_kampus_elcileri.sql.
 *
 * Davet bağlantısı: https://stajimvar.com/?elci=KOD. Kod herhangi bir
 * sayfada yakalanıp 30 gün tarayıcıda tutuluyor; öğrenci hesabı açılınca
 * bir kez `kampus_elci_davetini_kaydet` çağrılıyor. Sayma kuralları
 * sunucuda; burada yalnız biçim kontrolü var.
 */

import { ILAN_GONDERME_EPOSTASI, UYE_GIRISI_ACIK } from './acik-site.mjs';

export const ELCI_YOLU = '/kampus-elcisi';
export const ELCI_BASLIGI = 'Kampüs elçisi ol: StajımVar kampüs elçileri programı | StajımVar';
export const ELCI_H1 = 'StajımVar kampüs elçisi ol';
export const ELCI_OZETI =
  'Okulundaki öğrencilerin staj ilanlarına ve başvuru tarihlerine zamanında ulaşmasına yardım et. Gönüllü program: katılım belgesi ve referans mektubu.' +
  (UYE_GIRISI_ACIK ? ' Sana özel davet bağlantısı ve aylık sıralama.' : '');

/* Üyelik kapalıyken (lib/acik-site) başvuru e-postayla; davet kodu ve sayacı hesaba bağlı olduğu için anlatılmıyor. */
export const ELCI_EPOSTASI = ILAN_GONDERME_EPOSTASI;
export const ELCI_BASVURU_METNI =
  'Başvuru e-postayla: adını, üniversiteni, bölümünü, sınıfını ve StajımVar’ı okulunda nasıl tanıtacağını yaz. Konu satırına “Kampüs elçisi” eklemen yeterli.';

export const ELCI_PARAMETRESI = 'elci';
export const ELCI_SAKLAMA_ANAHTARI = 'stajimvar.elciKodu';
export const ELCI_SAKLAMA_GUN = 30;
export const ELCI_KOD_DESENI = /^[A-HJ-NP-Z2-9]{6}$/;

export const SINIFLAR = [
  ['hazirlik', 'Hazırlık'],
  ['1', '1. sınıf'],
  ['2', '2. sınıf'],
  ['3', '3. sınıf'],
  ['4', '4. sınıf'],
  ['5', '5. sınıf'],
  ['6', '6. sınıf'],
  ['yuksek-lisans', 'Yüksek lisans'],
  ['doktora', 'Doktora'],
];

export const ELCI_BOLUMLERI = [
  {
    baslik: 'Elçi ne yapar?',
    maddeler: [
      'Okulundaki öğrenci kulüplerine ve bölüm gruplarına StajımVar’ı tanıtır.',
      'Staj takvimini, başvurusu yaklaşan programları ve yeni ilanları arkadaşlarıyla paylaşır.',
      'Okulunun kariyer merkeziyle tanışmamıza yardım eder.',
      'Okulundaki öğrencilerin neye ihtiyaç duyduğunu bize anlatır.',
    ],
  },
  {
    baslik: 'Elçiye ne kazandırır?',
    maddeler: [
      'Dönem sonunda katkını anlatan StajımVar katılım belgesi.',
      'En az bir dönem etkin olan elçilere referans mektubu ve LinkedIn önerisi.',
      ...(UYE_GIRISI_ACIK ? ['Sana özel davet bağlantısı ve aylık elçi sıralaması.'] : []),
      'Kariyer ve işe alım dünyasını yakından görme, özgeçmişine yazabileceğin bir deneyim.',
    ],
  },
  {
    baslik: 'Kimler başvurabilir?',
    maddeler: [
      'Türkiye’de bir üniversitede ön lisans, lisans ya da lisansüstü öğrencisi olanlar.',
      ...(UYE_GIRISI_ACIK ? ['StajımVar öğrenci hesabı olanlar (başvuru hesabınla yapılıyor).'] : []),
      'Haftada birkaç saatini ayırabilecek olanlar.',
    ],
  },
  {
    baslik: 'Nasıl işliyor?',
    maddeler: !UYE_GIRISI_ACIK ? [
      `Kendini ve planını ${ILAN_GONDERME_EPOSTASI} adresine yazarsın.`,
      'Başvuruyu okuyup e-postayla yanıtlıyoruz.',
      'Kabul edilirsen dönemi ve neler yapabileceğini birlikte planlıyoruz.',
    ] : [
      'Öğrenci hesabınla giriş yapıp bu sayfadaki formu doldurursun.',
      'Başvuruyu okuyoruz; sonucu bu sayfada görürsün.',
      'Kabul edilirsen sana özel bir davet kodu ve bağlantısı çıkar.',
      'Bağlantınla gelip yeni öğrenci hesabı açan her kişi sana bir kez sayılır; sayın her ay sıfırdan başlar.',
    ],
  },
];

export const ELCI_SSS = [
  ['Ücretli mi?', 'Hayır. Elçilik gönüllü bir program; ücret ödenmiyor, katılım da ücretsiz.'],
  ['Kaç elçi seçiliyor?', 'İlk dönem 20 üniversiteyi hedefliyoruz; çoğu okuldan bir elçi seçiyoruz.'],
  ...(UYE_GIRISI_ACIK ? [[
    'Davetler nasıl sayılıyor?',
    'Bağlantınla siteye gelen ve yeni bir öğrenci hesabı açan kişi bir kez sayılır. Zaten hesabı olanlar ve senin kendi hesabın sayılmaz.',
  ]] : []),
  ['Başvurum reddedilirse?', 'Bir sonraki dönem yeniden başvurabilirsin.'],
];

/** Kodu büyük harfe çevirip doğrular; geçersizse null. */
export function elciKoduTemizle(kod) {
  const k = String(kod ?? '').trim().toUpperCase();
  return ELCI_KOD_DESENI.test(k) ? k : null;
}

/** Davet bağlantısı. */
export const elciBaglantisi = (kod, site = 'https://stajimvar.com') => `${site}/?${ELCI_PARAMETRESI}=${kod}`;

/** Adresteki ?elci= kodunu yakalayıp saklar; yakaladığı kodu döndürür. */
export function elciKoduYakala(arama, depo, simdi = Date.now()) {
  try {
    const kod = elciKoduTemizle(new URLSearchParams(arama || '').get(ELCI_PARAMETRESI));
    if (!kod || !depo) return null;
    depo.setItem(ELCI_SAKLAMA_ANAHTARI, JSON.stringify({ kod, zaman: simdi }));
    return kod;
  } catch {
    return null;
  }
}

/** Saklanan ve süresi dolmamış kod; yoksa null (süresi dolanı siler). */
export function bekleyenElciKodu(depo, simdi = Date.now()) {
  try {
    const ham = depo?.getItem(ELCI_SAKLAMA_ANAHTARI);
    if (!ham) return null;
    const { kod, zaman } = JSON.parse(ham);
    const gecerli = elciKoduTemizle(kod);
    if (!gecerli || !(simdi - Number(zaman) <= ELCI_SAKLAMA_GUN * 86400000)) {
      depo.removeItem(ELCI_SAKLAMA_ANAHTARI);
      return null;
    }
    return gecerli;
  } catch {
    return null;
  }
}

export const elciKodunuUnut = (depo) => {
  try {
    depo?.removeItem(ELCI_SAKLAMA_ANAHTARI);
  } catch {
    /* depo yoksa yapılacak bir şey yok */
  }
};

/** Sunucu yanıtından sonra kod silinsin mi? (ağ hatasında tutulur) */
export const elciKoduBitti = (sonuc) =>
  ['kaydedildi', 'zaten', 'gecersiz', 'kendi', 'eski-hesap', 'ogrenci-degil'].includes(sonuc);

const kacir = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Ön render gövdesi; bileşenin çizdiği metnin aynısı (form yalnız istemcide). */
export function elciHtml() {
  const bolumler = ELCI_BOLUMLERI.map(
    (b) => `<h2>${kacir(b.baslik)}</h2><ul>${b.maddeler.map((m) => `<li>${kacir(m)}</li>`).join('')}</ul>`
  ).join('');
  const sss = ELCI_SSS.map(([s, c]) => `<h3>${kacir(s)}</h3><p>${kacir(c)}</p>`).join('');
  return `<p>${kacir(ELCI_OZETI)}</p>${bolumler}<h2>Başvuru</h2><p>${UYE_GIRISI_ACIK ? 'Başvuru formu öğrenci hesabınla giriş yapınca bu sayfada açılıyor.' : `${kacir(ELCI_BASVURU_METNI)} <a href="mailto:${ELCI_EPOSTASI}">${ELCI_EPOSTASI}</a>`}</p><h2>Sık sorulanlar</h2>${sss}`;
}
