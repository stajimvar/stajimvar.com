-- GERİ ALMA: 20270228010000_b2_mesleki_alan_secimi.sql
-- Göç klasöründe DEĞİL: CI çalıştırmaz. Yönetici elle, tek işlem içinde çalıştırır.
-- Eski tanımlar canlıdan alındı (8 Aralık 2026): kimlik_kilidi md5 10613b9f…, mesleki_alan B-1 hâli.
-- Öğrenci seçimleri (hedef_mesleki_alan_id) doluysa önce yedeklenmeli:
--   select profile_id, hedef_mesleki_alan_id from public.social_profiles where hedef_mesleki_alan_id is not null
-- Yedek alındıktan sonra: set local geri_al.onay = 'evet' (aynı işlem içinde).
begin;

do $$
begin
  if exists (select 1 from public.social_profiles where hedef_mesleki_alan_id is not null)
     and coalesce(current_setting('geri_al.onay', true), '') <> 'evet' then
    raise exception 'hedef_mesleki_alan_id dolu satir var: once yedekle, sonra geri_al.onay = evet';
  end if;
end
$$;

drop function if exists public.yonetici_mesleki_alan_duzelt(uuid, text, text);
drop function if exists public.mesleki_alan_sec(text);
drop function if exists public.sosyal_bolum_sec(text);

create or replace function sosyal_gizli.mesleki_alan(kim uuid)
returns uuid
language sql stable security definer
set search_path = public, pg_temp
as $$
  select bma.alan_id
    from public.social_profiles sp
    join public.bolum_mesleki_alanlari bma on bma.department_id = sp.department_id
   where sp.profile_id = kim
     and sp.sirket_id is null
     and not coalesce(sp.resmi_mi, false)
$$;

CREATE OR REPLACE FUNCTION public.kimlik_kilidi()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if public.is_admin() then
    return new;
  end if;

  if new.sector_id is distinct from old.sector_id and old.sector_id is not null then
    raise exception 'Sektör seçildikten sonra değiştirilemez.'
      using errcode = '42501';
  end if;

  if new.department_id is distinct from old.department_id and old.department_id is not null then
    raise exception 'Bölüm seçildikten sonra değiştirilemez.'
      using errcode = '42501';
  end if;

  if new.username is distinct from old.username
     and old.username is not null
     and coalesce(current_setting('sosyal.ad_degisimi', true), '') <> 'acik' then
    raise exception 'Kullanıcı adı yalnız sosyal_kullanici_adi_degistir ile değişir.'
      using errcode = '42501', detail = 'kullanici-adi-dogrudan-yazilamaz';
  end if;

  return new;
end;
$function$
;

alter table public.social_profiles drop column if exists hedef_mesleki_alan_id;

-- Denetim türleri: yeni türde kayıt yoksa eski kısıt geri gelir; varsa kayıtlar korunur, kısıt geniş kalır.
do $$
begin
  if not exists (select 1 from public.social_profile_denetim where alan in ('mesleki_alan', 'bolum_secimi')) then
    alter table public.social_profile_denetim drop constraint if exists social_profile_denetim_alan_check;
    alter table public.social_profile_denetim add constraint social_profile_denetim_alan_check
      check (alan = any (array['department_id', 'sector_id']));
  end if;
end
$$;

commit;
