/**
 * STAJ REHBERLERİNİN AŞAMASI (29 Aralık 2026, kullanıcı onaylı düzen)
 *
 * Staj konusunda 28 yazı tek listede duruyordu; stajını yapan öğrenci
 * "yer nasıl bulunur" yazılarını geçerek ilerliyordu. Her yazı TEK
 * aşamada ve sıra OKUMA SIRASI: önce okunması gereken üstte.
 *
 * Aşama yazının kendi kaydında değil burada: sıra ancak yan yana dururken
 * kurulabiliyor. Yeni yazının buraya eklenmesini test
 * (tests/rehber-staj-asamalari.test.mjs) şart koşuyor.
 */
export const STAJ_ASAMALARI = /** @type {const} */ ([
  {
    id: 'yer',
    ad: 'Yer arıyorum',
    sluglar: [
      'staj-nasil-bulunur',
      'ilan-acmayan-sirkete-nasil-yazilir',
      'yaz-staji-ne-zaman-basvurulur',
      'staj-yeri-bulamazsam',
      'ulusal-staj-programi',
      'staj-programi-secim-asamalari',
      'sahte-staj-ilanlari',
      'staj-teklifi-kabul-ve-ret',
      'kis-staji',
    ],
  },
  {
    id: 'evrak',
    ad: 'Evrak işleri',
    sluglar: [
      'zorunlu-staj-rehberi',
      'staj-basvurusu-gerekli-belgeler',
      'staj-kabul-yazisi',
      'staj-sigortasi-kim-yapar',
      'staj-ucreti-nasil-hesaplanir',
      'gonullu-staj-rehberi',
      'uzaktan-staj-kabul-edilir-mi',
      'bolum-bolum-staj-rehberi',
      'isletmede-mesleki-egitim',
      'staj-sigortasi-emeklilige-sayilir-mi',
    ],
  },
  {
    id: 'stajda',
    ad: 'Stajdayım',
    sluglar: [
      'stajin-ilk-haftasi',
      'staj-defteri-nasil-doldurulur',
      'stajda-izin-ve-devamsizlik',
      'stajyerin-gorev-ve-sorumluluklari',
      'stajda-is-yeri-iletisimi',
      'stajda-yapay-zeka-kullanimi',
      'kotu-gecen-stajda-ne-yapilir',
    ],
  },
  {
    id: 'bitti',
    ad: 'Bitirdim',
    sluglar: ['staj-sunumu', 'staj-kabul-edilmezse'],
  },
]);

export const VARSAYILAN_ASAMA = 'yer';
export const ASAMA_ANAHTARI = 'stajimvar:staj-asamasi';

/**
 * Aşamalar, yazıların kendisiyle ve okuma sırasında.
 *
 * Listeye eklenmesi unutulan yazı kaybolmuyor: ilk aşamanın sonuna
 * düşüyor. Test zaten düşüyor ama canlıda yazıya yol kalması şart.
 *
 * @template {{ slug: string }} R
 * @param {R[]} rehberler Staj konusundaki yazılar
 */
export function asamalaraAyir(rehberler) {
  const kayit = new Map(rehberler.map((r) => [r.slug, r]));
  const sonuc = STAJ_ASAMALARI.map((a) => ({
    id: a.id,
    ad: a.ad,
    rehberler: a.sluglar.flatMap((s) => {
      const r = kayit.get(s);
      kayit.delete(s);
      return r ? [r] : [];
    }),
  }));
  sonuc[0].rehberler.push(...kayit.values());
  return sonuc;
}

/**
 * Cihazdaki son seçim; tanınmayan değer ya da kapalı depo varsayılana iner.
 * @param {() => Pick<Storage, 'getItem'> | null} depoAl erişimin kendisi de fırlatabiliyor
 */
export function kayitliAsama(depoAl) {
  try {
    const deger = depoAl()?.getItem(ASAMA_ANAHTARI);
    return STAJ_ASAMALARI.find((a) => a.id === deger)?.id ?? VARSAYILAN_ASAMA;
  } catch {
    return VARSAYILAN_ASAMA;
  }
}

/** @param {() => Pick<Storage, 'setItem'> | null} depoAl @param {string} id */
export function asamayiSakla(depoAl, id) {
  try {
    depoAl()?.setItem(ASAMA_ANAHTARI, id);
  } catch {
    /* Sessiz: seçim bu ekranda yine çalışıyor. */
  }
}
