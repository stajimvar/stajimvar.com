/**
 * "BAŞVURMADAN ÖNCE" MADDELERİ (web src/lib/seo/ilan-sayfasi.mjs · basvurmadanOnce)
 *
 * Web işlevi HTML üretiyor ve dosyası Hermes'te olmayan Intl.DisplayNames'e
 * bağlı; burada aynı cümleler parça parça. Metin ve adresler web çıktısıyla
 * __tests__/ilan-ayrintisi.test.ts'te karşılaştırılıyor: web'de cümle
 * değişirse test düşer.
 */
export type Parca = { metin: string; kalin?: true; href?: string };

export function basvurmadanOnce(ilan: { ulke?: string | null; ucretli: boolean | null; ucretMetni?: string | null; sonBasvuru: string | null }): Parca[][] {
  const ulke = String(ilan.ulke ?? '').toUpperCase();
  const turkiye = ulke === 'TR';
  const m: Parca[][] = [];
  if (ilan.ucretli === true) {
    const tutar = ilan.ucretMetni?.trim();
    m.push([{ metin: 'İlanda stajın ' }, { metin: 'ücretli', kalin: true }, { metin: ` olduğu yazıyor${tutar ? ` (${tutar})` : ''}.` }]);
  } else if (turkiye) {
    m.push([
      { metin: 'İlanda ücret bilgisi yok. Okulunun zorunlu tuttuğu stajda işletmenin ödemesi gereken en düşük tutarı ' },
      { metin: 'staj ücreti hesaplama', href: '/araclar/staj-ucreti-hesaplama' },
      { metin: ' aracında görebilirsin.' },
    ]);
  }
  if (turkiye) {
    m.push([
      { metin: 'Zorunlu stajın için başvuruyorsan, kabul aldıktan sonra okulunun staj birimine bildir: staj sigortası okul üzerinden yapılıyor. Adımlar ' },
      { metin: 'zorunlu staj rehberinde', href: '/rehber/zorunlu-staj-rehberi' },
      { metin: '.' },
    ]);
    m.push([
      { metin: 'Okulun belirli bir iş günü istiyorsa stajının hangi gün biteceğini tatilleri düşerek ' },
      { metin: 'staj günü hesaplama', href: '/araclar/staj-gunu-hesaplama' },
      { metin: ' aracında bulabilirsin.' },
    ]);
  } else if (ulke) {
    m.push([
      { metin: 'Bu staj yurt dışında. Vize ya da çalışma izni, konaklama ve Erasmus+ staj hareketliliği hibesi gibi konular ' },
      { metin: 'yurt dışında staj rehberinde', href: '/rehber/yurtdisinda-staj' },
      { metin: '.' },
    ]);
  }
  if (ilan.sonBasvuru) {
    m.push([{ metin: 'Son başvuru: ' }, { metin: ilan.sonBasvuru, kalin: true }, { metin: '. Başvurunu son güne bırakma; bazı şirketler ilanı erken kapatıyor.' }]);
  }
  m.push([
    { metin: 'Deneyimin yoksa CV’nde okul projelerini ve gönüllü işlerini öne çıkar: ' },
    { metin: 'staj CV’si rehberi', href: '/rehber/staj-cv-nasil-yazilir' },
    { metin: '. Görüşmeye çağrılırsan ' },
    { metin: 'staj mülakatı rehberine', href: '/rehber/staj-mulakati' },
    { metin: ' göz at.' },
  ]);
  return m;
}
