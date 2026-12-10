/*
  FAZ B-2 — MESLEKİ ALAN SEÇİMİ (kullanıcı kararları 8 Aralık 2026)

  CANLI ONAYI AYRI: bu göç kullanıcının B-2 canlı onayı olmadan main'e
  birleştirilmez.

  KARARLAR
    1. Alan seçimi zorunlu değil. Ağım, Alanım ve Keşfet'te kapatılabilir kart.
    2. Bölümü katalogda olmayan öğrenci alan seçemez, bölüm talebi açar
       (mevcut talep akışı, yönetici kararı).
    3. Ortak program öğrencisi (bölümü katalogda var ama mesleki alanı yok)
       45 alandan seçer. İlk seçim beklemesiz, sonraki değişiklik 30 günde bir.
    4. Bölümsüz profiller korunur: otomatik alan atama yok.
    5. Bölümü dolu profiller değişmez. Bölüm kilidi ve yöneticinin gerekçeli
       düzeltmesi (sosyal_bolum_duzelt) aynen.

  NE DEĞİŞİYOR
    a) social_profiles.hedef_mesleki_alan_id — boş başlayan sütun. Yalnız
       ortak program öğrencisinde dolabilir. İstemci doğrudan yazamaz.
    b) social_profile_denetim kaydına "mesleki_alan" ve "bolum_secimi"
       türleri eklenir (tablo bugün boş, yeni tablo yok).
    c) kimlik_kilidi — hedef alan yalnız RPC ya da yönetici yoluyla değişir.
    d) sosyal_gizli.mesleki_alan — bölümün alanı, yoksa seçilen alan.
    e) Üç RPC
         sosyal_bolum_sec(bolum)                 bölümsüz öğrenci, bir kez
         mesleki_alan_sec(alan)                  ortak program öğrencisi
         yonetici_mesleki_alan_duzelt(...)       yönetici, gerekçe zorunlu
       Her işlem denetim kaydına düşer.

  NE DEĞİŞMİYOR
    Mevcut satırlar (82 bölümlü profilin bölümü ve alanı, 31 bölümsüz profil),
    24 ilan alanı, department_sectors, ilanlar, bağlantı ve mesaj kuralları.

  GERİ ALMA
    supabase/geri-al/20270228010000_b2_mesleki_alan_secimi.sql
*/

/* a) Boş başlayan sütun: mevcut satırların hiçbiri değişmez. */
alter table public.social_profiles
  add column if not exists hedef_mesleki_alan_id uuid references public.mesleki_alanlar(id) on delete restrict;

/* b) Denetim kaydı türleri (tablo boş). */
alter table public.social_profile_denetim drop constraint if exists social_profile_denetim_alan_check;
alter table public.social_profile_denetim add constraint social_profile_denetim_alan_check
  check (alan = any (array['department_id', 'sector_id', 'mesleki_alan', 'bolum_secimi']));

/* c) Kimlik kilidi: hedef alan yalnız RPC (sosyal.alan_secimi) ya da yöneticiyle. */
create or replace function public.kimlik_kilidi()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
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

  if new.hedef_mesleki_alan_id is distinct from old.hedef_mesleki_alan_id
     and coalesce(current_setting('sosyal.alan_secimi', true), '') <> 'acik' then
    raise exception 'Mesleki alan yalnız alan seçimiyle değişir.'
      using errcode = '42501', detail = 'alan-dogrudan-yazilamaz';
  end if;

  if new.username is distinct from old.username
     and old.username is not null
     and coalesce(current_setting('sosyal.ad_degisimi', true), '') <> 'acik' then
    raise exception 'Kullanıcı adı yalnız sosyal_kullanici_adi_degistir ile değişir.'
      using errcode = '42501', detail = 'kullanici-adi-dogrudan-yazilamaz';
  end if;

  return new;
end;
$function$;

/* d) Bölümün alanı, bölümün alanı yoksa (ortak program) seçilen alan. Resmî ve şirket boş. */
create or replace function sosyal_gizli.mesleki_alan(kim uuid)
returns uuid
language sql stable security definer
set search_path = public, pg_temp
as $$
  select coalesce(bma.alan_id, case when sp.department_id is not null then sp.hedef_mesleki_alan_id end)
    from public.social_profiles sp
    left join public.bolum_mesleki_alanlari bma on bma.department_id = sp.department_id
   where sp.profile_id = kim
     and sp.sirket_id is null
     and not coalesce(sp.resmi_mi, false)
$$;

/* e1) Bölümsüz öğrenci bölümünü seçer (bir kez). Alan bölümden gelir. */
create or replace function public.sosyal_bolum_sec(p_bolum_slug text)
returns text
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  ben uuid := auth.uid();
  sp public.social_profiles%rowtype;
  bolum public.departments%rowtype;
  eski_alan uuid;
  yeni_alan text;
begin
  if ben is null then
    raise exception 'Oturum gerekiyor.' using errcode = '42501', detail = 'oturum-yok';
  end if;
  select * into sp from public.social_profiles where profile_id = ben for update;
  if not found or sp.sirket_id is not null or coalesce(sp.resmi_mi, false) then
    raise exception 'Bölüm seçimi yalnız öğrenci profilinde.' using errcode = 'P0001', detail = 'ogrenci-degil';
  end if;
  if sp.department_id is not null then
    raise exception 'Bölümün zaten seçili; değişiklik için yöneticiye başvur.' using errcode = 'P0001', detail = 'bolum-kilitli';
  end if;
  select * into bolum from public.departments where slug = p_bolum_slug and aktif;
  if not found then
    raise exception 'Bölüm katalogda bulunamadı.' using errcode = 'P0001', detail = 'bolum-bulunamadi';
  end if;
  select ds.sector_id into eski_alan from public.department_sectors ds where ds.department_id = bolum.id;

  update public.social_profiles
     set department_id = bolum.id,
         sector_id = coalesce(sector_id, eski_alan),
         updated_at = now()
   where profile_id = ben;

  /* CV'deki bölüm metni boşsa katalog adıyla doldurulur: iki kaynak çelişmesin. */
  update public.student_profiles
     set department = bolum.ad
   where id = ben and nullif(btrim(department), '') is null;

  insert into public.social_profile_denetim (profile_id, alan, eski_deger, yeni_deger, yapan, gerekce)
  values (ben, 'bolum_secimi', null, bolum.slug, ben, 'Öğrencinin kendi bölüm seçimi');

  select m.slug into yeni_alan
    from public.bolum_mesleki_alanlari b join public.mesleki_alanlar m on m.id = b.alan_id
   where b.department_id = bolum.id;
  return yeni_alan;
end;
$$;

/* e2) Ortak program öğrencisi 45 alandan seçer. İlk seçim beklemesiz, sonra 30 günde bir. */
create or replace function public.mesleki_alan_sec(p_alan_slug text)
returns text
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  ben uuid := auth.uid();
  sp public.social_profiles%rowtype;
  secilen public.mesleki_alanlar%rowtype;
  eski_slug text;
  son_degisim timestamptz;
begin
  if ben is null then
    raise exception 'Oturum gerekiyor.' using errcode = '42501', detail = 'oturum-yok';
  end if;
  select * into sp from public.social_profiles where profile_id = ben for update;
  if not found or sp.sirket_id is not null or coalesce(sp.resmi_mi, false) then
    raise exception 'Alan seçimi yalnız öğrenci profilinde.' using errcode = 'P0001', detail = 'ogrenci-degil';
  end if;
  if sp.department_id is null then
    raise exception 'Önce bölümünü seç.' using errcode = 'P0001', detail = 'once-bolum';
  end if;
  if exists (select 1 from public.bolum_mesleki_alanlari b where b.department_id = sp.department_id) then
    raise exception 'Mesleki alanın bölümünden belirleniyor.' using errcode = 'P0001', detail = 'alan-bolumden';
  end if;
  select * into secilen from public.mesleki_alanlar where slug = p_alan_slug and aktif;
  if not found then
    raise exception 'Mesleki alan bulunamadı.' using errcode = 'P0001', detail = 'alan-bulunamadi';
  end if;
  if sp.hedef_mesleki_alan_id = secilen.id then
    return secilen.slug;
  end if;
  if sp.hedef_mesleki_alan_id is not null then
    select max(created_at) into son_degisim
      from public.social_profile_denetim
     where profile_id = ben and alan = 'mesleki_alan';
    if son_degisim is not null and son_degisim > now() - interval '30 days' then
      raise exception 'Mesleki alanını 30 günde bir değiştirebilirsin.'
        using errcode = 'P0001', detail = 'bekleme:' || to_char(son_degisim + interval '30 days', 'YYYY-MM-DD');
    end if;
    select slug into eski_slug from public.mesleki_alanlar where id = sp.hedef_mesleki_alan_id;
  end if;

  perform set_config('sosyal.alan_secimi', 'acik', true);
  update public.social_profiles set hedef_mesleki_alan_id = secilen.id, updated_at = now() where profile_id = ben;
  perform set_config('sosyal.alan_secimi', '', true);

  insert into public.social_profile_denetim (profile_id, alan, eski_deger, yeni_deger, yapan, gerekce)
  values (ben, 'mesleki_alan', eski_slug, secilen.slug, ben, 'Öğrencinin kendi alan seçimi (ortak program)');
  return secilen.slug;
end;
$$;

/* e3) Yönetici ortak program öğrencisinin alanını düzeltir. Gerekçe zorunlu, iz düşer. */
create or replace function public.yonetici_mesleki_alan_duzelt(p_profile_id uuid, p_alan_slug text, p_gerekce text)
returns text
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  sp public.social_profiles%rowtype;
  secilen public.mesleki_alanlar%rowtype;
  eski_slug text;
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için yönetici olmak gerekiyor.' using errcode = '42501', detail = 'yonetici-degil';
  end if;
  if p_gerekce is null or length(btrim(p_gerekce)) < 5 then
    raise exception 'Düzeltme gerekçesi zorunlu.' using errcode = '23514', detail = 'gerekce-zorunlu';
  end if;
  select * into sp from public.social_profiles where profile_id = p_profile_id for update;
  if not found or sp.sirket_id is not null or coalesce(sp.resmi_mi, false) then
    raise exception 'Profil bulunamadı ya da öğrenci değil.' using errcode = 'P0001', detail = 'ogrenci-degil';
  end if;
  if sp.department_id is null then
    raise exception 'Öğrencinin bölümü yok; önce bölüm düzeltilmeli.' using errcode = 'P0001', detail = 'once-bolum';
  end if;
  if exists (select 1 from public.bolum_mesleki_alanlari b where b.department_id = sp.department_id) then
    raise exception 'Alan bölümden geliyor; bölümü sosyal_bolum_duzelt ile düzelt.' using errcode = 'P0001', detail = 'alan-bolumden';
  end if;
  select * into secilen from public.mesleki_alanlar where slug = p_alan_slug and aktif;
  if not found then
    raise exception 'Mesleki alan bulunamadı.' using errcode = 'P0001', detail = 'alan-bulunamadi';
  end if;
  select slug into eski_slug from public.mesleki_alanlar where id = sp.hedef_mesleki_alan_id;

  update public.social_profiles set hedef_mesleki_alan_id = secilen.id, updated_at = now() where profile_id = p_profile_id;

  insert into public.social_profile_denetim (profile_id, alan, eski_deger, yeni_deger, yapan, gerekce)
  values (p_profile_id, 'mesleki_alan', eski_slug, secilen.slug, auth.uid(), btrim(p_gerekce));
  return secilen.slug;
end;
$$;

revoke all on function public.sosyal_bolum_sec(text) from public, anon;
revoke all on function public.mesleki_alan_sec(text) from public, anon;
revoke all on function public.yonetici_mesleki_alan_duzelt(uuid, text, text) from public, anon;
grant execute on function public.sosyal_bolum_sec(text) to authenticated;
grant execute on function public.mesleki_alan_sec(text) to authenticated;
grant execute on function public.yonetici_mesleki_alan_duzelt(uuid, text, text) to authenticated;
