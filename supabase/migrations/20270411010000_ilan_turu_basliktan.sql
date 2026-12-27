-- İLAN TÜRÜ BAŞLIKTAN
--
-- Yayındaki 423 ilanın 350'sinde ilan_tipi boştu (28 Aralık 2026 ölçümü):
-- "Staj" süzgecini seçen öğrenci, başlığında "Stajyeri" yazan ilanları
-- görmüyordu. Tür yalnız BAŞLIKTA açıkça yazıyorsa dolduruluyor; kurallar ve
-- sıraları scripts/ilan-katalog-dryrun.mjs (TUR_KURALLARI) ile aynı.
--   · Staj ve erken kariyer izi birlikteyse boş kalıyor (karar K2).
--   · Başlıkta iz yoksa boş kalıyor; metinden ya da şirketten tahmin yok.
--   · Dolu tür hiçbir zaman değişmiyor. Silme yok.

create or replace function public.ilan_turu_basliktan(p_baslik text)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when x.staj and x.erken then null
    when p_baslik ~* '(\(mt\)|management\s+trainee|y[öo]netici\s+aday)' then 'mt'
    when p_baslik ~* '(erken\s+kariyer|early\s+career|young\s+professional|gen[çc]\s+yetenek|yeni\s+mezun\s+program|graduate\s+program)' then 'erken_kariyer'
    when p_baslik ~* '(\mtrainees?\M|yeti[şs]tirme\s+program)' then 'trainee'
    when p_baslik ~* '(uzun\s+d[öo]nem|long[-\s]?term)' then 'uzun_donem'
    when x.staj then 'staj'
  end
  from (select
    p_baslik ~* '(staj|\mintern(s|ship|ships)?\M|\mpraktik(um|ant))' as staj,
    p_baslik ~* '(\(mt\)|management\s+trainee|y[öo]netici\s+aday|erken\s+kariyer|early\s+career|young\s+professional|gen[çc]\s+yetenek|yeni\s+mezun\s+program|graduate\s+program|\mtrainees?\M)' as erken
  ) x
$$;

create or replace function public.ilan_turu_doldur()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.ilan_tipi is null then
    new.ilan_tipi := public.ilan_turu_basliktan(new.title);
  end if;
  return new;
end;
$$;

revoke all on function public.ilan_turu_doldur() from public, anon, authenticated;

drop trigger if exists listings_tur_doldur on public.listings;
create trigger listings_tur_doldur
  before insert or update of title on public.listings
  for each row execute function public.ilan_turu_doldur();

update public.listings l
   set ilan_tipi = public.ilan_turu_basliktan(l.title)
 where l.ilan_tipi is null
   and public.ilan_turu_basliktan(l.title) is not null;
