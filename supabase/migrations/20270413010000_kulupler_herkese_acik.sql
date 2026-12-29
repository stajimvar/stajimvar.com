-- KULÜPLER HERKESE AÇIK
--
-- Kullanıcı kararı (28 Aralık 2026): öğrenci bölümü ne olursa olsun istediği
-- kulübe, birden çoğuna da, katılabilir. Kulüp paylaşımı yalnız üyeye
-- görünmeye devam ediyor (paylasim_gorunur değişmedi). Üyelik profil
-- paylaşımını, bağlantıyı ya da mesajı açmıyor; onlar mesleki alana bağlı.
--
-- Kurucu Üye rozeti yalnız kendi alanının kulübünde veriliyor: bütün
-- kulüplere katılıp hepsinden rozet toplanamasın. Verilmiş rozetler ve
-- mevcut üyelikler değişmiyor.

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
     where sp.profile_id = ben and sp.sirket_id is null and not coalesce(sp.resmi_mi, false)
  ) then
    raise exception 'Kulüplere yalnız öğrenci profiliyle katılabilirsin.'
      using errcode = '42501', detail = 'topluluk-uygun-degil';
  end if;

  insert into public.community_members (sector_id, profile_id)
  values (p_sector_id, ben)
  on conflict (sector_id, profile_id) do nothing;
end;
$$;

create or replace function sosyal_gizli.kurucu_rozeti_ver()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  verilen integer;
begin
  -- Şirket sayfası ve resmî hesap kontenjan dışı.
  if exists (
    select 1 from public.social_profiles s
     where s.profile_id = new.profile_id
       and (s.sirket_id is not null or coalesce(s.resmi_mi, false))
  ) then
    return new;
  end if;

  -- Başka alanın kulübüne katılan üye oluyor ama kurucu rozeti almıyor.
  if sosyal_gizli.uygun_alan(new.profile_id) is distinct from new.sector_id then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext('kurucu-uye:' || new.sector_id::text));

  if exists (
    select 1 from public.kurucu_uyeler k
     where k.sector_id = new.sector_id and k.profile_id = new.profile_id
  ) then
    return new;  -- ayrılıp dönen kurucu: rozet zaten var
  end if;

  select count(*) into verilen from public.kurucu_uyeler k where k.sector_id = new.sector_id;
  if verilen < 50 then
    insert into public.kurucu_uyeler (sector_id, profile_id, sira)
    values (new.sector_id, new.profile_id, verilen + 1)
    on conflict do nothing;
  end if;
  return new;
end;
$$;
