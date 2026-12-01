/*
  BAŞVURU DÖNEMİ BİTEN 7 BURS (1 Aralık 2026, kullanıcı isteği)

  Bu kayıtların son başvuru tarihi boştu, bu yüzden otomatik süre kapatması
  onları göremiyordu. Resmî sayfalar 1 Aralık 2026'da okundu:

    anadolu-vakfi-egitim-bursu      "her yıl 1 Eylül - 30 Eylül tarihleri arasında"
    ggyd-niluferler-yetisiyor-bursu "Burs başvuru alımlarımız sona ermiştir"
    sutas-bursu                     "24 Ağustos - 20 Eylül tarihleri arasında"
    tev-yuksekogretim-bursu         "Başvuru Tarihi: 14 Eylül - 8 Ekim 2026"
    vehbi-koc-vakfi-bursu           "13 Eylül-15 Ekim tarihleri arasında"
    ibb-teknoloji-atolyeleri        seçme sınavı 12-13 Eylül 2026
    bulgurcu-vakfi-bursu            "Son Başvuru Tarihi: 15.09.2026"

  Bitişi kaynakta yazmayanlara (Vitalen, Esenler, KYK, İBB, TÜBİTAK,
  KAHEV, TÜRGEV, Memur-Sen, Bir İyilik Yap, TED) dokunulmuyor.
  Silme yok: durum expired, kayıt duruyor. Yalnız hâlâ yayındaysa yazıyor.
*/
update public.opportunities
   set status = 'expired',
       updated_at = now()
 where slug in (
         'anadolu-vakfi-egitim-bursu',
         'ggyd-niluferler-yetisiyor-bursu',
         'sutas-bursu',
         'tev-yuksekogretim-bursu',
         'vehbi-koc-vakfi-bursu',
         'ibb-teknoloji-atolyeleri',
         'bulgurcu-vakfi-bursu'
       )
   and status = 'published';
