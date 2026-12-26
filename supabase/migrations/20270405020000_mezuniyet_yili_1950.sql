-- Mezuniyet yılı 2020 öncesini de kabul ediyor
--
-- 2020'den önce mezun olan kişi profilini kaydedemiyordu. Alt sınır,
-- education_start_year ve student_educations ile aynı: 1950. Üst sınır (2040)
-- değişmiyor. Kural yalnız genişliyor; mevcut satır değişmiyor.

alter table public.student_profiles
  drop constraint if exists student_profiles_graduation_year_check,
  add constraint student_profiles_graduation_year_check
    check (graduation_year between 1950 and 2040);
