/*
  SON BAŞVURU TARİHİ GEÇMİŞ 4 İLAN (6 Aralık 2026)

  İlan Kalite Kontrolü ekranı (20270213010000) yayında olup son başvuru
  günü geçmiş 4 ilan gösterdi. Yönetici kapatılmalarını onayladı. Dördü
  de elle eklenmiş ilan, kurucu şirketlerin ilanı yok.

    Aygaz        KEY+ Uzun Dönem Staj Programı                 son gün 6 Eylül 2026
    J.P. Morgan  Global Private Bank Advisor Internship Paris  son gün 2 Kasım 2026
    J.P. Morgan  Sales Summer Internship Paris                 son gün 2 Kasım 2026
    J.P. Morgan  Global Markets Summer Internship Paris        son gün 30 Kasım 2026

  Kapatma bağlantı kontrolüyle aynı biçimde: durum `closed`, kapanma anı
  ve gerekçe yazılıyor. Silme yok. Yalnız hâlâ yayındaysa ve son gün
  gerçekten geçmişse yazıyor, yani ilan bu arada uzatılıp yeniden
  açıldıysa dokunulmuyor.

  GERİ ALMA
    update public.listings set status = 'published', closed_at = null,
      closure_reason = null, deactivated_at = null, deactivation_reason = null
    where id in (aşağıdaki dört kimlik)
*/
update public.listings
   set status = 'closed',
       closed_at = now(),
       closure_reason = 'son başvuru tarihi geçti',
       deactivated_at = now(),
       deactivation_reason = 'son başvuru tarihi geçti — yönetici onayı (6 Aralık 2026)'
 where id in (
         'b1b9b508-6699-4fe4-980d-9c159b2a79ff',  -- Aygaz: KEY+ Uzun Dönem Staj Programı
         'bf46a932-de4a-4d2f-bba7-b3a364168120',  -- J.P. Morgan: 2027 Global Private Bank - Advisor Summer Internship Program - Paris
         'f04b6f76-d46d-4fd7-bae6-34ecdeb59fd3',  -- J.P. Morgan: 2027 – Sales – Summer Internship - Paris
         'd81d46fd-7a60-4446-9bd2-15b730731fb3'   -- J.P. Morgan: 2027 – Global Markets – Summer Internship - Paris
       )
   and status = 'published'
   and application_deadline < (now() at time zone 'Europe/Istanbul')::date;
