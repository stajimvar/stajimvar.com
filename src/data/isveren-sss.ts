/*
  İŞVEREN SIKÇA SORULANLAR — TEK KAYNAK

  Aynı liste iki yerde kullanılıyor: /isveren sayfasında görünen metin ve
  ön render'ın ürettiği FAQPage yapısal verisi. İkisini ayrı yazmak,
  arama motoruna sayfada olmayan bir cevap göstermek olurdu.

  KURAL: buradaki her cevap ürünün BUGÜN yaptığı şeyi anlatır. Yapılmayan
  bir şeyi "yakında" diye yazmıyoruz, teknik iç terim kullanmıyoruz.
*/

export interface SssMaddesi {
  soru: string;
  cevap: string;
}

export const ISVEREN_SSS: SssMaddesi[] = [
  {
    soru: 'İlan vermek ücretli mi?',
    cevap: 'Hayır. İlan paketi, kontenjan ya da abonelik yok; kredi kartı istenmiyor.',
  },
  {
    soru: 'İlanımı nasıl gönderiyorum?',
    cevap:
      'İlan metnini, kullanılacak görseli ve başvuruların geleceği kurumsal e-posta adresini ' +
      'iletisim@stajimvar.com adresine yazın. Hesap açmanız gerekmiyor; ilanı kontrol edip biz yayınlıyoruz.',
  },
  {
    soru: 'Öğrenciler nereden başvuruyor?',
    cevap:
      'Doğrudan size. StajımVar başvuru ya da özgeçmiş almıyor. Kariyer sayfanızdan derlediğimiz ' +
      'ilanlarda öğrenciyi sizin resmî başvuru sayfanıza yönlendiriyoruz.',
  },
  {
    soru: 'İlanımı kaldırabilir ya da değiştirebilir miyim?',
    cevap:
      'Evet, iletisim@stajimvar.com adresine yazmanız yeterli. Kariyer sayfanızdan derlenen bir ' +
      'ilanın kaldırılmasını da aynı adresten isteyebilirsiniz.',
  },
];
