-- STAJIMVAR HESABI HER KULÜBE GİREBİLİR
--
-- Kullanıcı kararı (28 Aralık 2026): resmî StajımVar hesabı sitenin kendisi;
-- her kulübe girip paylaşabilmeli. 20270413010000'daki katılma fonksiyonundan
-- yalnız resmî hesap engeli kalktı. Şirket sayfaları hâlâ katılamaz.
-- Kurucu Üye rozeti resmî hesaba yine verilmiyor (kurucu_rozeti_ver değişmedi).

create or replace function public.sosyal_topluluga_katil(p_sector_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ben uuid := auth.uid();
begin
  if ben is null then
    raise exception 'Oturum gerekiyor.'
      using errcode = '42501', detail = 'oturum-yok';
  end if;

  if not exists (select 1 from public.sectors s where s.id = p_sector_id and s.aktif) then
    raise exception 'Kulüp bulunamadı.'
      using errcode = 'P0001', detail = 'topluluk-yok';
  end if;

  if not exists (
    select 1 from public.social_profiles sp
     where sp.profile_id = ben and sp.sirket_id is null
  ) then
    raise exception 'Kulüplere yalnız öğrenci profiliyle katılabilirsin.'
      using errcode = '42501', detail = 'topluluk-uygun-degil';
  end if;

  insert into public.community_members (sector_id, profile_id)
  values (p_sector_id, ben)
  on conflict (sector_id, profile_id) do nothing;
end;
$$;

-- Resmî hesap bugün açık olan kulüplerin hepsine üye. Sonradan açılan kulübe
-- kendisi katılabilir. Resmî hesap yoksa hiçbir satır eklenmiyor.
insert into public.community_members (sector_id, profile_id)
select s.id, sp.profile_id
  from public.sectors s
  cross join public.social_profiles sp
 where s.aktif and sp.resmi_mi and sp.sirket_id is null
on conflict (sector_id, profile_id) do nothing;
