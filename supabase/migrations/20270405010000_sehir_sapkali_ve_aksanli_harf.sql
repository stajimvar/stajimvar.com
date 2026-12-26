-- Şehir kuralı şapkalı ve aksanlı harfleri de kabul ediyor
--
-- 20260926130000'daki kısıt yalnız Türkçe alfabeyi tanıyordu. İl listemizdeki
-- "Hakkâri" (81 ilden biri) ve yurt dışında yaşayan öğrencinin "Málaga" ya da
-- "Łódź" yazması reddediliyordu. Kural yalnız GENİŞLİYOR: eskiden geçen her
-- değer yine geçiyor, satır değişmiyor. Virgül, parantez, rakam ve küçük
-- harfle başlayan yazım yine giremiyor.

alter table public.student_profiles
  drop constraint if exists student_profiles_city_bicimi,
  add constraint student_profiles_city_bicimi
    check (
      city is null
      or city ~ '^[A-ZÇĞİÖŞÜÂÎÛÀÁÃÄÅÆÈÉÊËÌÍÏÑÒÓÔÕØÙÚÝĄĆČĎĘĚŁŃŇŐŘŚŠŤŮŰŹŻŽ][a-zçğıiöşüâîûàáãäåæèéêëìíïñòóôõøùúýÿßąćčďęěłńňőřśšťůűźżž]+(?:[ -][A-ZÇĞİÖŞÜÂÎÛÀÁÃÄÅÆÈÉÊËÌÍÏÑÒÓÔÕØÙÚÝĄĆČĎĘĚŁŃŇŐŘŚŠŤŮŰŹŻŽ]?[a-zçğıiöşüâîûàáãäåæèéêëìíïñòóôõøùúýÿßąćčďęěłńňőřśšťůűźżž]+)*$'
    );
