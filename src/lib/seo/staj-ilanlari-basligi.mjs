/**
 * /staj-ilanlari BAŞLIĞI (23 Kasım 2026)
 *
 * "staj ilanları" ve "stajyer iş ilanları" aramalarının asıl sayfası bu.
 * Ana sayfanın başlığı da "Şirketlerin staj ilanları" diyordu ve Search
 * Console'da aynı aramada bazen ana sayfa (44.), bazen bu sayfa (51.)
 * çıkıyordu: iki sayfa aynı aramayı bölüyordu. Ana sayfa artık markayı
 * anlatıyor; bu kelimeler burada.
 *
 * YIL: staj dönemi yıl başında değil sonbaharda aranmaya başlıyor (Kasım
 * 2026'da öğrenciler 2027 yaz stajını arıyor). Eylülden itibaren gelecek
 * yıl yazılıyor. Derleme tarihinden hesaplanıyor; elle güncellenmesi
 * unutulan "2026" kalmıyor.
 */
export function stajIlanlariYili(tarih = new Date()) {
  return tarih.getMonth() >= 8 ? tarih.getFullYear() + 1 : tarih.getFullYear();
}

/*
  YILSIZ BAŞLIK (30 Kasım 2026): "Staj İlanları 2027" başlığı listedeki
  ilanların 2027 dönemine ait olduğunu ima ediyordu; ilanların çoğunda
  dönem kaynakta yazmıyor. Başlık yalnız doğru olanı söylüyor: güncel
  ilanlar. `stajIlanlariYili` başka yerde dönem süzgeci için kalıyor.
*/
export function stajIlanlariBasligi() {
  return 'Güncel staj ilanları — Stajyer iş ilanları | StajımVar';
}

/*
  ANA SAYFA "STAJ İLANLARI" ARAMASINI HEDEFLİYOR (12 Aralık 2026, kullanıcı kararı)

  23 Kasım'dan beri ana sayfa yalnız markayı söylüyordu; amaç "staj
  ilanları" aramasını /staj-ilanlari ile bölmemekti (o gün Search Console:
  ana sayfa 44., hub 51.). Kullanıcı ana sayfanın bu aramayı hedeflemesini
  istedi: sitenin en çok bağlantı alan sayfası ana sayfa. /staj-ilanlari
  başlığı değişmedi. İki sayfanın aynı aramada sırası Search Console'da
  izlenmeli; bölünme görülürse biri geri alınır.

  YIL YOK: "2026" Ocak'ta eskir; /staj-ilanlari'deki gerekçeyle aynı.
*/
export const ANA_SAYFA_BASLIGI = 'Staj İlanları — Güncel Stajyer İlanları | StajımVar';

/** Ana sayfanın meta açıklaması: ilanların nereden geldiğini söyleyen tek cümle + tazelik kuralı. */
export const ANA_SAYFA_ACIKLAMASI =
  "Şirketlerin resmî kariyer sayfalarından derlenen ve StajımVar'da yayımlanan güncel staj ilanları tek listede. " +
  'Son başvurusu geçen ilan listeden düşer; burslar ve staj rehberleri de burada.';

/** Ana sayfanın h1'i: ön render ve uygulama aynı kelimeyi yazıyor. */
export const ANA_SAYFA_H1 = 'Staj İlanları';
