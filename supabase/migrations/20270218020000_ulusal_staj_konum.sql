/*
  ULUSAL STAJ PROGRAMI 2027 — KONUM DÜZELTMESİ (6 Aralık 2026)

  20270217010000 şehir alanına "Türkiye geneli" yazdı. Konum çözümleyici
  bunu okuyamadı ve sayfa başlığı "Ulusal Staj Programı 2027 (geneli)"
  oldu. Program tek bir şehre bağlı değil, şehir boş bırakılıyor. Ülke
  (TR) duruyor. Yalnız bu ilan ve yalnız alan hâlâ o değerdeyse.
*/

select set_config('request.jwt.claims', '{"role":"service_role"}', true);

update public.listings
   set city = null
 where id = 'c2c002d0-a4da-4329-979c-177d605825d1'
   and city = 'Türkiye geneli';
