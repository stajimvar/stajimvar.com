/*
  OCBC BANK LOGOSU (7 Aralık 2026)

  Şirket kaydında logo olarak sitenin 16-32 piksellik sekme simgesi
  (ocbc-bank.ico) duruyordu ve ilan kartında bulanık görünüyordu. Yerine
  OCBC'nin resmî sitesindeki logonun simgesi, 128x128 PNG
  (public/isveren-logolari/ocbc-bank.png). Yalnız hâlâ .ico ise.
*/
update public.companies
   set logo_url = 'https://stajimvar.com/isveren-logolari/ocbc-bank.png'
 where slug = 'ocbc-bank'
   and logo_url like '%.ico';
