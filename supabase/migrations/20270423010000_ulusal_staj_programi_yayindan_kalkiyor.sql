/*
  ULUSAL STAJ PROGRAMI 2027 YAYINDAN KALKIYOR (1 Ocak 2027, kullanıcı kararı)

  İki kayıt da elle eklenmişti (kaynak yok, içe aktarma yeniden eklemez):
    · ilan    "Ulusal Staj Programı 2027" (şirket: iskur)   20270217010000
    · fırsat  ulusal-staj-programi-2027                      20270119010000

  Kapatma her zamanki biçimde: ilan `closed` (kapanma anı ve gerekçe
  yazılıyor, kapalı ilan sayfası yönlendirmesi ve dizin bildirimi olağan
  akışla çalışıyor), fırsat `archived`. Silme yok, kayıtlar duruyor.

  GERİ ALMA
    update public.listings set status = 'published', closed_at = null,
      closure_reason = null, deactivated_at = null, deactivation_reason = null
    where id = 'c2c002d0-a4da-4329-979c-177d605825d1';
    update public.opportunities set status = 'published', archived_at = null,
      updated_at = now()
    where slug = 'ulusal-staj-programi-2027';
*/
update public.listings
   set status = 'closed',
       closed_at = now(),
       closure_reason = 'yönetici kararı',
       deactivated_at = now(),
       deactivation_reason = 'yönetici kararı (1 Ocak 2027)'
 where id = 'c2c002d0-a4da-4329-979c-177d605825d1'
   and status = 'published';

update public.opportunities
   set status = 'archived',
       archived_at = now(),
       updated_at = now()
 where slug = 'ulusal-staj-programi-2027'
   and status = 'published';
