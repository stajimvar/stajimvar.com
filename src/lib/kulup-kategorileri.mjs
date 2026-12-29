/**
 * KULÜP KATEGORİLERİ (19 Aralık 2026, Tüm Kulüpler sayfası tasarımı)
 *
 * 24 aktif sektör (canlıda ölçüldü) süzgeç için yedi kümeye ayrılıyor.
 * Küme yalnız GEZİNME etiketi: üyelik, uygunluk ve görünürlük kuralına
 * hiçbir etkisi yok. Listede olmayan yeni bir sektör "Diğer"e düşüyor.
 */
export const KULUP_KATEGORILERI = [
  { id: 'ilgi', etiket: 'İlgi ve Hobi' },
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

/**
 * İLGİ KULÜBÜ (28 Aralık 2026): sinema, tiyatro gibi meslek alanı olmayan
 * kulüpler. Kulüp ucu türü döndürmüyor; ayrım slug önekinden okunuyor.
 */
export function ilgiKulubuMu(slug) {
  return String(slug ?? '').startsWith('kulup-');
}

/**
 * `sectors` okumasından ilgi kulüplerini eler (yönetici RLS dışından onları
 * da görüyor). Süzgeç SORGUDA DEĞİL: misafirin (anon) `sectors.tur` sütununa
 * izni yok ve sütunun adı geçince sorgunun tamamı 401 dönüyordu.
 *
 * @template {{ slug: string }} T
 * @param {T[] | null | undefined} satirlar
 * @returns {T[]}
 */
export function yalnizSektorler(satirlar) {
  return (satirlar ?? []).filter((s) => !ilgiKulubuMu(s.slug));
}

/** Kulüpler sayfasının iki bölümü; içi boş kalan bölüm hiç dönmüyor. */
export function kulupBolumleri(liste) {
  return [
    { id: 'ilgi', baslik: 'İlgi kulüpleri', kulupler: liste.filter((k) => ilgiKulubuMu(k.slug)) },
    { id: 'sektor', baslik: 'Sektör kulüpleri', kulupler: liste.filter((k) => !ilgiKulubuMu(k.slug)) },
  ].filter((b) => b.kulupler.length > 0);
}

export function kulupKategorisi(slug) {
  if (ilgiKulubuMu(slug)) return 'ilgi';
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
  // İlgi kulüpleri (640×340):
  'kulup-sinema', 'kulup-tiyatro', 'kulup-girisimcilik', 'kulup-muzik', 'kulup-fotografcilik',
  'kulup-kitap-edebiyat', 'kulup-gonulluluk', 'kulup-oyun-espor', 'kulup-gezi-doga',
]);

/* Adı görselin sağ yarısına kadar uzananlar: yazısız yer yalnız sağ üst köşe. */
const UZUN_YAZILI_GORSELLER = new Set([
  'cevre-surdurulebilirlik', 'ekonomi-isletme-yonetim', 'endustri-operasyon-yonetimi', 'finans-bankacilik-sigorta',
  'is-sagligi-guvenligi-kalite', 'kamu-siyaset-uluslararasi-iliskiler', 'kimya-malzeme-maden',
  'lojistik-havacilik-denizcilik', 'medya-iletisim-yaratici', 'mekatronik-otomasyon', 'saglik-ilac',
  'ticaret-pazarlama-eticaret',
]);

/**
 * KARE KÜÇÜK RESİM (29 Aralık 2026): kulübün adı görselin solunda yazılı;
 * ortadan kırpılınca harfler yarım kalıyordu ("ma", "şimcilik"). Kare, sağdaki
 * yazısız kısma yaklaşıyor. Ad zaten yanında metin olarak duruyor.
 *
 * @param {string} slug
 */
export function kulupKucukGorselStili(slug) {
  const uzun = UZUN_YAZILI_GORSELLER.has(slug);
  const olcek = uzun ? 2.3 : slug.startsWith('kulup-') ? 1.15 : 1.6;
  return { objectPosition: '100% 50%', transform: `scale(${olcek})`, transformOrigin: uzun ? '100% 0%' : '100% 50%' };
}

/**
 * KULÜP KISA AÇIKLAMALARI (24 Aralık 2026, mobil kulüpler sayfası):
 * kartta kulüp adının altındaki tek satır. Veritabanında açıklama alanı
 * yok; metin yalnız alanın KONUSUNU söylüyor, kulübün bir özelliğini
 * (etkinlik, proje, sayı) vaat etmiyor. Listede olmayan yeni kulüp
 * adından türetilen genel cümleyi alıyor.
 */
export const KULUP_ACIKLAMALARI = {
  'bilisim-yazilim': 'Yazılım geliştirme, veri, yapay zekâ ve siber güvenlik.',
  'elektrik-elektronik-enerji': 'Elektrik, elektronik, gömülü sistemler ve enerji.',
  'mekatronik-otomasyon': 'Mekatronik, robotik, kontrol ve endüstriyel otomasyon.',
  'finans-bankacilik-sigorta': 'Bankacılık, finans, yatırım, muhasebe ve sigorta.',
  'ticaret-pazarlama-eticaret': 'Satış, pazarlama, marka yönetimi ve e-ticaret.',
  'ekonomi-isletme-yonetim': 'İşletme, ekonomi, insan kaynakları ve yönetim.',
  'lojistik-havacilik-denizcilik': 'Lojistik, tedarik zinciri, havacılık ve denizcilik.',
  'turizm-konaklama': 'Turizm, otelcilik, konaklama ve misafir deneyimi.',
  'makine-imalat': 'Makine tasarımı, üretim ve imalat süreçleri.',
  'otomotiv-mobilite': 'Otomotiv, elektrikli araçlar ve ulaşım teknolojileri.',
  'insaat-mimarlik-yapi': 'İnşaat, mimarlık, iç mimarlık ve yapı sektörü.',
  'kimya-malzeme-maden': 'Kimya, malzeme bilimi, metalurji ve madencilik.',
  'endustri-operasyon-yonetimi': 'Endüstri mühendisliği, üretim planlama ve operasyon.',
  'is-sagligi-guvenligi-kalite': 'İş sağlığı ve güvenliği, kalite ve standartlar.',
  'tekstil-moda-hazir-giyim': 'Tekstil, moda tasarımı ve hazır giyim üretimi.',
  'medya-iletisim-yaratici': 'Medya, iletişim, görsel tasarım ve yaratıcı içerik.',
  'saglik-ilac': 'Sağlık hizmetleri, eczacılık ve ilaç sektörü.',
  'psikoloji-sosyal-bilimler': 'Psikoloji, sosyoloji ve sosyal bilimler.',
  'egitim-cocuk-gelisimi': 'Öğretmenlik, eğitim bilimleri ve çocuk gelişimi.',
  'hukuk-adalet': 'Hukuk, avukatlık ve adalet sistemi.',
  'kamu-siyaset-uluslararasi-iliskiler': 'Kamu yönetimi, siyaset bilimi ve uluslararası ilişkiler.',
  'gida-tarim-hayvancilik': 'Gıda mühendisliği, tarım ve hayvancılık.',
  'cevre-surdurulebilirlik': 'Çevre, iklim ve sürdürülebilirlik.',
  'spor-ve-rekreasyon': 'Spor bilimleri, antrenörlük ve rekreasyon.',
  'kulup-sinema': 'Filmler, yönetmenler ve sinema kültürü.',
  'kulup-tiyatro': 'Oyunlar, oyunculuk ve sahne sanatları.',
  'kulup-girisimcilik': 'İş fikirleri, girişim kurma ve büyütme.',
  'kulup-muzik': 'Müzik türleri, enstrümanlar ve şarkılar.',
  'kulup-fotografcilik': 'Fotoğraf çekimi, ışık, kadraj ve ekipman.',
  'kulup-kitap-edebiyat': 'Kitaplar, yazarlar, şiir ve öykü.',
  'kulup-gonulluluk': 'Gönüllülük, sosyal sorumluluk ve dayanışma.',
  'kulup-oyun-espor': 'Bilgisayar oyunları, konsol ve e-spor.',
  'kulup-gezi-doga': 'Gezi rotaları, kamp, yürüyüş ve doğa.',
};

export function kulupAciklamasi(slug, ad) {
  return KULUP_ACIKLAMALARI[slug] ?? `${ad} alanına ilgi duyan öğrenciler.`;
}
