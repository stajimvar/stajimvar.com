-- PROFİLDE YETENEKLER VE ÖNE ÇIKAN PAYLAŞIM
--
-- social_profiles'a iki sütun ekleniyor; hiçbir satır değişmiyor, hiçbir şey
-- silinmiyor. Varsayılan BOŞ: öğrenci kendisi seçmeden yeteneği kimseye
-- görünmüyor. Okuma mevcut profil kurallarına tabi (yeni politika yok).
--
--   gorunen_yetenekler  öğrencinin CV'sinden seçtiği en çok 6 yetenek ADI.
--                       student_skills kapalı kalıyor: seviye, kategori ve
--                       seçilmeyen yetenekler başkasına açılmıyor.
--   one_cikan_post_id   profilin başında duran kendi paylaşımı. Görünürlüğü
--                       posts'un kendi kuralına bağlı; burada yalnız kimlik var.

alter table public.social_profiles
  add column if not exists gorunen_yetenekler text[] not null default '{}',
  add column if not exists one_cikan_post_id uuid references public.posts (id) on delete set null;

create index if not exists social_profiles_one_cikan_post_idx
  on public.social_profiles (one_cikan_post_id) where one_cikan_post_id is not null;

grant update (gorunen_yetenekler, one_cikan_post_id) on public.social_profiles to authenticated;

create or replace function sosyal_gizli.profil_vitrini_kontrol()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.gorunen_yetenekler is distinct from old.gorunen_yetenekler
     and cardinality(new.gorunen_yetenekler) > 0 then
    if cardinality(new.gorunen_yetenekler) > 6 then
      raise exception 'yetenek-en-cok-6' using errcode = 'P0001';
    end if;
    if (select count(distinct y) from unnest(new.gorunen_yetenekler) y) <> cardinality(new.gorunen_yetenekler) then
      raise exception 'yetenek-tekrar' using errcode = 'P0001';
    end if;
    if exists (
      select 1 from unnest(new.gorunen_yetenekler) y
       where not exists (
         select 1 from public.student_skills s where s.student_id = new.profile_id and s.name = y
       )
    ) then
      raise exception 'yetenek-cvde-yok' using errcode = 'P0001';
    end if;
    if exists (select 1 from unnest(new.gorunen_yetenekler) y where public.uygunsuz_metin_mi(y)) then
      raise exception 'yetenek-uygunsuz' using errcode = 'P0001';
    end if;
  end if;

  if new.one_cikan_post_id is distinct from old.one_cikan_post_id
     and new.one_cikan_post_id is not null
     and not exists (
       select 1 from public.posts p
        where p.id = new.one_cikan_post_id
          and p.author_id = new.profile_id
          and p.durum = 'hazir'
          and p.archived_at is null
          and p.yonetici_kaldirdi_at is null
     ) then
    raise exception 'one-cikan-kendi-paylasimin-olmali' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function sosyal_gizli.profil_vitrini_kontrol() from public, anon, authenticated;

drop trigger if exists profil_vitrini_kontrol_tg on public.social_profiles;
create trigger profil_vitrini_kontrol_tg
  before update of gorunen_yetenekler, one_cikan_post_id on public.social_profiles
  for each row execute function sosyal_gizli.profil_vitrini_kontrol();

-- CV'den silinen ya da adı değişen yetenek profilde kalmasın.
create or replace function sosyal_gizli.silinen_yetenegi_profilden_cikar()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.social_profiles
     set gorunen_yetenekler = array_remove(gorunen_yetenekler, old.name)
   where profile_id = old.student_id
     and old.name = any (gorunen_yetenekler);
  return null;
end;
$$;

revoke all on function sosyal_gizli.silinen_yetenegi_profilden_cikar() from public, anon, authenticated;

drop trigger if exists yetenek_silinince_profil_tg on public.student_skills;
create trigger yetenek_silinince_profil_tg
  after delete on public.student_skills
  for each row execute function sosyal_gizli.silinen_yetenegi_profilden_cikar();

drop trigger if exists yetenek_adi_degisince_profil_tg on public.student_skills;
create trigger yetenek_adi_degisince_profil_tg
  after update of name on public.student_skills
  for each row when (old.name is distinct from new.name)
  execute function sosyal_gizli.silinen_yetenegi_profilden_cikar();
