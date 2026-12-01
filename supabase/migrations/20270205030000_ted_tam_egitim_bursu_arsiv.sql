/*
  TED TAM EĞİTİM BURSU YAYINDAN KALKIYOR (1 Aralık 2026, kullanıcı kararı)

  Resmî sayfa (ted.org.tr/tam-egitim-bursu) bursun 4.-9. sınıf öğrencileri
  için olduğunu yazıyor ve burslu çocuklar TED okullarında okuyor. Site
  üniversite öğrencilerine yönelik, bu yüzden kayıt arşive alınıyor.
  Silme yok, kayıt duruyor.
*/
update public.opportunities
   set status = 'archived',
       archived_at = now(),
       updated_at = now()
 where slug = 'ted-egitim-bursu'
   and status = 'published';
