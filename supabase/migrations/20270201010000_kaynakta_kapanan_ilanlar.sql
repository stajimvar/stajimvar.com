/*
  KAYNAĞINDA KAPANMIŞ 4 İLAN (30 Kasım 2026)

  Bu ilanların sitesi otomatik kontrole kapalı (bot engeli): bağlantı
  kontrolü "erisilemedi" diyordu ve ilanlar Eylül'den beri hiç
  doğrulanmadan yayındaydı. Ulaşamamak kapanma DEĞİL; bu yüzden otomasyon
  onları kapatmıyor. 30 Kasım 2026'da tarayıcıyla tek tek açıldı:

    BMW Group  Praktikant Social Media Marketing MINI Deutschland
               → "Diese Stelle ist leider nicht mehr verfügbar."
    BMW Group  Praktikant Markenkommunikation und Customer Journey Management
               → "Diese Stelle ist leider nicht mehr verfügbar."
    Louis Vuitton  Stage - Talent Acquisition and Candidate Experience
               → "Job offer - page 404"
    Loro Piana Client Advisor Intern - Paris
               → "Sorry, this job posting has already expired."

  Aynı gün açık olduğu görülenler (J.P. Morgan'ın üç Paris stajı, Coupang)
  ve sayfası boş açılan Hilti ilanına dokunulmuyor.

  Kapatma otomasyonla aynı biçimde: durum `closed`, kaynak `kapali`. Silme
  yok; satır ve ilan sayfası kaydı duruyor. Yalnız hâlâ yayındaysa yazıyor.
*/
update public.listings
   set status = 'closed',
       source_status = 'kapali'
 where id in (
         'fde4b423-2269-4865-9c4b-41aa3532822c',
         '081eb55d-39a7-46d7-9c92-4bdadb9aed92',
         'da9f217b-a50e-4779-a33b-1abf54db6296',
         'd85976d3-68d3-42a2-a92f-fd503b4aec75'
       )
   and status = 'published';
