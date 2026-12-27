/**
 * ANA SAYFA TAKVİMİ — MEVSİME VE AKADEMİK TAKVİME GÖRE DEĞİŞEN VİTRİN
 * (17 Aralık 2026, kullanıcı kararı)
 *
 * Kullanıcının sözü: "mevsime, akademik takvime ve öğrencilerin
 * ihtiyaçlarına göre değişen dinamik ana sayfa fikrini koruyalım. Böylece
 * her ziyaret yeni bir şey keşfetme fırsatı sunar."
 *
 * NASIL BESLENİYOR
 * Sabit bir tablo: her dönem hangi aylarda geçerli, hero'da ne yazıyor,
 * Duyurular'a ne koyuyor. Veritabanı ya da yönetim ekranı yok; dönemler
 * yılda bir değişmiyor, metni değiştirmek bu dosyada bir satır. Ekrandaki
 * SAYILAR ve SON TARİHLER buradan gelmiyor: onlar canlı veriden
 * (ilan kataloğu, fırsatlar).
 *
 * METİNLER NEREDEN
 * Dönem cümleleri sitenin kendi rehberlerindeki takvimden alındı, yeni
 * bir iddia eklenmedi:
 *   · /rehber/yaz-staji-ne-zaman-basvurulur — "Ekim-Aralık … Ocak-Nisan
 *     büyük şirket programları, mülakatlar · Nisan-Mayıs KOBİ'ler, staj
 *     formu ve kabul yazısı · Haziran-Eylül staj"
 *   · /rehber/burslar-hangi-aylarda-acilir — "Burs başvurularının büyük
 *     kısmı eylül-kasım arasında açılıyor"
 * Belirli bir gün (seminer tarihi, son gün) BURADA YAZILMAZ: kesin tarih
 * yalnız kaydın kendisinden gelir.
 *
 * Saf modül: React yok, test edilebilir (tests/anasayfa-takvimi.test.mjs).
 */

/** Ay numarası 1-12, Europe/Istanbul'a göre. */
export function istanbulAyi(simdi = new Date()) {
  const ay = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Istanbul', month: 'numeric' }).format(simdi);
  return Number(ay);
}

export function istanbulYili(simdi = new Date()) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Istanbul', year: 'numeric' }).format(simdi));
}

/**
 * Yaz stajının yılı: Ekim ve sonrasında başvurulan staj ERTESİ yılın
 * yazında. Aralık 2026'da "2027 yaz stajı".
 */
export function yazStajiYili(simdi = new Date()) {
  const ay = istanbulAyi(simdi);
  const yil = istanbulYili(simdi);
  return ay >= 10 ? yil + 1 : yil;
}

/**
 * Dönemler. `aylar` dönemin geçerli olduğu aylar, ilk eleman dönemin
 * başladığı ay ("YENİ" rozeti yalnız o ay). Sıra önem sırası: iki dönem
 * aynı ayda geçerliyse (Ekim, Kasım) önce yazılan hero'da önce gelir.
 */
export const ANASAYFA_DONEMLERI = [
  {
    id: 'yaz-staji-basvurulari',
    aylar: [10, 11, 12, 1, 2, 3],
    rozet: 'Yaz stajı başvuru dönemi',
    baslik: (yil) => `${yil} yaz stajı için başvuru zamanı`,
    metin:
      'Yaz stajının başvurusu kışın yapılıyor: büyük şirketlerin ve kamunun programları Ekim ile Nisan arasında başvuru alıyor.',
    dugme: { etiket: 'Yaz Stajı İlanları', href: '/staj-ilanlari/yaz-staji' },
    ikinci: { etiket: 'Takvimi Oku', href: '/rehber/yaz-staji-ne-zaman-basvurulur' },
    duyurular: (yil, ay) => [
      {
        baslik: `${yil} yaz stajı başvuru dönemi`,
        alt: 'Büyük şirket programlarının çoğu Ocak-Nisan arasında başvuru alıyor.',
        href: '/rehber/yaz-staji-ne-zaman-basvurulur',
        tur: 'takvim',
      },
      ay >= 10
        ? {
            baslik: "CV'ni Ocak'a kadar hazırla",
            alt: 'Tek sayfalık staj CV\'si nasıl yazılır?',
            href: '/rehber/staj-cv-nasil-yazilir',
            tur: 'rehber',
          }
        : {
            baslik: 'Mülakat dönemi başladı',
            alt: 'Staj mülakatına nasıl hazırlanılır?',
            href: '/rehber/staj-mulakati',
            tur: 'rehber',
          },
    ],
  },
  {
    id: 'burs-donemi',
    aylar: [9, 10, 11],
    rozet: 'Burs dönemi',
    baslik: () => 'Burs başvuruları açılıyor',
    metin:
      'Burs başvurularının büyük kısmı Eylül ile Kasım arasında açılıyor. Açık burs ve destekleri tek yerde gör.',
    dugme: { etiket: 'Burslara Bak', href: '/firsatlar?kategori=burslar' },
    ikinci: { etiket: 'Burs Takvimi', href: '/rehber/burslar-hangi-aylarda-acilir' },
    duyurular: () => [
      {
        baslik: 'Burs başvuru dönemi',
        alt: 'Burslar hangi aylarda açılır?',
        href: '/rehber/burslar-hangi-aylarda-acilir',
        tur: 'takvim',
      },
    ],
  },
  {
    id: 'staj-formu-donemi',
    aylar: [4, 5],
    rozet: 'Staj formu dönemi',
    baslik: () => 'Staj yerini kesinleştirme zamanı',
    metin:
      'Küçük ve orta ölçekli işletmeler çoğunlukla Nisan-Mayıs\'ta karar veriyor; okulun staj formu ve kabul yazısı da bu dönemde isteniyor.',
    dugme: { etiket: 'Staj İlanları', href: '/staj-ilanlari' },
    ikinci: { etiket: 'Kabul Yazısı', href: '/rehber/staj-kabul-yazisi' },
    duyurular: () => [
      {
        baslik: 'Staj formu ve kabul yazısı dönemi',
        alt: 'Staj kabul yazısı nasıl alınır?',
        href: '/rehber/staj-kabul-yazisi',
        tur: 'takvim',
      },
      {
        baslik: 'İlan açmayan şirkete yaz',
        alt: 'Kısa ve doğru bir başvuru e-postası.',
        href: '/rehber/ilan-acmayan-sirkete-nasil-yazilir',
        tur: 'rehber',
      },
    ],
  },
  {
    id: 'staj-donemi',
    aylar: [6, 7, 8],
    rozet: 'Staj dönemi',
    baslik: () => 'Staj dönemi başladı',
    metin:
      'İlk hafta, staj defteri ve işyerinde iletişim için rehberler hazır. Mezun oluyorsan yeni mezun programlarına da göz at.',
    dugme: { etiket: 'İlk Hafta Rehberi', href: '/rehber/stajin-ilk-haftasi' },
    ikinci: { etiket: 'Yeni Mezun Programları', href: '/rehber/yeni-mezun-programlari' },
    duyurular: () => [
      {
        baslik: 'Staj dönemi',
        alt: 'Staj defteri nasıl doldurulur?',
        href: '/rehber/staj-defteri-nasil-doldurulur',
        tur: 'takvim',
      },
      {
        baslik: 'Stajdan işe geçiş',
        alt: 'Staj sonunda teklif almak için neler yapılır?',
        href: '/rehber/stajdan-sonra-is-teklifi',
        tur: 'rehber',
      },
    ],
  },
];

/** Bugün geçerli dönemler, tablo sırasıyla. */
export function gecerliDonemler(simdi = new Date()) {
  const ay = istanbulAyi(simdi);
  return ANASAYFA_DONEMLERI.filter((d) => d.aylar.includes(ay));
}

/** Hero kaydırıcısının dönem slaytları (marka slaytından sonra gelir). */
export function donemSlaytlari(simdi = new Date(), enFazla = 2) {
  const yil = yazStajiYili(simdi);
  const ay = istanbulAyi(simdi);
  return gecerliDonemler(simdi)
    .slice(0, enFazla)
    .map((d) => ({
      id: d.id,
      rozet: d.rozet,
      baslik: d.baslik(yil),
      metin: d.metin,
      dugme: d.dugme,
      ikinci: d.ikinci,
      yeni: d.aylar[0] === ay,
    }));
}

/**
 * Duyurular kutusu. En çok `enFazla` satır:
 *   1. canlı veriden en yakın son başvuru (verilirse) — kesin tarih
 *      yalnız buradan gelir;
 *   2. geçerli dönemlerin takvim ve rehber satırları.
 *
 * `takvim` verilirse orada zaten duran kayıt burada ikinci kez yazılmıyor
 * (adresle eşleniyor); iki kutu sağ sütunda alt alta.
 *
 * @param {{ simdi?: Date, sonTarih?: { baslik: string, tarih: string, href: string } | null, takvim?: Array<{ href: string }>, enFazla?: number }} secenek
 */
export function anaSayfaDuyurulari({ simdi = new Date(), sonTarih = null, takvim = [], enFazla = 3 } = {}) {
  const yil = yazStajiYili(simdi);
  const ay = istanbulAyi(simdi);
  const donemler = gecerliDonemler(simdi);
  const satirlar = [];
  for (const d of donemler) {
    for (const s of d.duyurular(yil, ay)) {
      satirlar.push({ ...s, yeni: s.tur === 'takvim' && d.aylar[0] === ay });
    }
  }
  /* Önce her dönemin takvim satırı, sonra rehberler. */
  satirlar.sort((a, b) => (a.tur === b.tur ? 0 : a.tur === 'takvim' ? -1 : 1));
  if (sonTarih && !takvim.some((t) => t.href === sonTarih.href)) {
    satirlar.splice(Math.min(1, satirlar.length), 0, {
      baslik: sonTarih.baslik,
      alt: `Son başvuru: ${sonTarih.tarih}`,
      href: sonTarih.href,
      tur: 'son-tarih',
      yeni: false,
    });
  }
  const gorulen = new Set();
  return satirlar
    .filter((s) => (gorulen.has(s.href) ? false : (gorulen.add(s.href), true)))
    .slice(0, enFazla);
}
