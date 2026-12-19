/**
 * SEKTÖR KULÜBÜ KATEGORİLERİ (19 Aralık 2026, Tüm Kulüpler sayfası tasarımı)
 *
 * 24 aktif sektör (canlıda ölçüldü) süzgeç için yedi kümeye ayrılıyor.
 * Küme yalnız GEZİNME etiketi: üyelik, uygunluk ve görünürlük kuralına
 * hiçbir etkisi yok. Listede olmayan yeni bir sektör "Diğer"e düşüyor.
 */
export const KULUP_KATEGORILERI = [
  { id: 'teknoloji', etiket: 'Teknoloji' },
  { id: 'is-dunyasi', etiket: 'İş Dünyası' },
  { id: 'muhendislik', etiket: 'Mühendislik' },
  { id: 'tasarim', etiket: 'Tasarım' },
  { id: 'saglik', etiket: 'Sağlık' },
  { id: 'sosyal', etiket: 'Sosyal Bilimler' },
  { id: 'diger', etiket: 'Diğer' },
];

const KUME = {
  'bilisim-yazilim': 'teknoloji',
  'elektrik-elektronik-enerji': 'teknoloji',
  'mekatronik-otomasyon': 'teknoloji',
  'finans-bankacilik-sigorta': 'is-dunyasi',
  'ticaret-pazarlama-eticaret': 'is-dunyasi',
  'ekonomi-isletme-yonetim': 'is-dunyasi',
  'lojistik-havacilik-denizcilik': 'is-dunyasi',
  'turizm-konaklama': 'is-dunyasi',
  'makine-imalat': 'muhendislik',
  'otomotiv-mobilite': 'muhendislik',
  'insaat-mimarlik-yapi': 'muhendislik',
  'kimya-malzeme-maden': 'muhendislik',
  'endustri-operasyon-yonetimi': 'muhendislik',
  'is-sagligi-guvenligi-kalite': 'muhendislik',
  'tekstil-moda-hazir-giyim': 'tasarim',
  'medya-iletisim-yaratici': 'tasarim',
  'saglik-ilac': 'saglik',
  'psikoloji-sosyal-bilimler': 'sosyal',
  'egitim-cocuk-gelisimi': 'sosyal',
  'hukuk-adalet': 'sosyal',
  'kamu-siyaset-uluslararasi-iliskiler': 'sosyal',
  'gida-tarim-hayvancilik': 'diger',
  'cevre-surdurulebilirlik': 'diger',
  'spor-ve-rekreasyon': 'diger',
};

export function kulupKategorisi(slug) {
  return KUME[slug] ?? 'diger';
}

/** Türkçe duyarlı, büyük/küçük harf ve aksan farkını yok sayan arama. */
export function kulupAramaEslesir(ad, sorgu) {
  const sade = (s) =>
    String(s ?? '')
      .toLocaleLowerCase('tr-TR')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/ı/g, 'i');
  const q = sade(sorgu).trim();
  return q === '' || sade(ad).includes(q);
}

/**
 * KULÜP KART GÖRSELLERİ (19 Aralık 2026): site sahibinin gönderdiği 5×5
 * ızgaradan kesilen karolar (public/kulup-gorselleri/kart-<slug>.{avif,webp},
 * 320×170). Ad ve ikon görselin içinde. Karşılığı olmayan karolar (Tasarım ve
 * Sanat, Pazarlama ve İletişim, Mühendislik, Girişimcilik, İş Dünyası)
 * kullanılmadı. 24 kulübün hepsinin görseli var; listede olmayan yeni bir
 * kulüp aynı tarzda HTML kart çiziyor.
 */
export const KULUP_GORSELI_OLANLAR = new Set([
  'bilisim-yazilim', 'finans-bankacilik-sigorta', 'tekstil-moda-hazir-giyim',
  'hukuk-adalet', 'saglik-ilac', 'insaat-mimarlik-yapi',
  'gida-tarim-hayvancilik', 'kimya-malzeme-maden', 'lojistik-havacilik-denizcilik', 'ticaret-pazarlama-eticaret',
  'medya-iletisim-yaratici', 'turizm-konaklama', 'cevre-surdurulebilirlik', 'endustri-operasyon-yonetimi', 'mekatronik-otomasyon',
  'ekonomi-isletme-yonetim', 'is-sagligi-guvenligi-kalite', 'kamu-siyaset-uluslararasi-iliskiler', 'psikoloji-sosyal-bilimler', 'egitim-cocuk-gelisimi',
  // Aynı gün ayrı gönderilen dört görsel (640×340):
  'otomotiv-mobilite', 'spor-ve-rekreasyon', 'makine-imalat', 'elektrik-elektronik-enerji',
]);
