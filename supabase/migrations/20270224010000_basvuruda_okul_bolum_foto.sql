/*
  BAŞVURUDA OKUL, BÖLÜM VE PROFİL FOTOĞRAFI ZORUNLU (8 Aralık 2026, kullanıcı kararı)

  Ölçüldü: 109 öğrencinin 31'inde okul ve bölüm boş. Bunlardan 3'ü
  bölümsüz başvuru yaptı (şirket adayın bölümünü göremiyor) ve bölümsüz
  öğrenci alan topluluğuna da düşmüyor. Giriş penceresi (17 Kasım) okul
  ve bölümü istiyor ama eski oturumla ya da pencereden önce başvurmak
  mümkündü. 15 Kasım'da "fotoğraf zorunlu değil" kararı verilmişti, bu
  karar kullanıcı tarafından değiştirildi: fotoğraf da zorunlu.

  KURAL YALNIZ GERÇEK BAŞVURUDA
    Şirkete veri aktarılan başvuru: KVKK onayı damgalı
    (contact_share_consent_at dolu) ve yöntemi internal ya da
    email_application. "Başvurduğumu işaretle" takip kaydı (dış ilan,
    şirkete hiçbir şey gitmiyor) etkilenmiyor.
    Yalnız öğrencinin kendi eklediği satır (auth.uid() = student_id):
    sunucu tarafı işlemler ve test verileri etkilenmiyor.

  FOTOĞRAF
    social_profiles.avatar_path ya da profiles.avatar_url dolu.

  MEVCUT VERİ DEĞİŞMİYOR
    Yalnız yeni eklemeyi denetleyen bir tetikleyici. Eski başvurular yerinde.

  GERİ ALMA
    drop trigger if exists basvuru_profil_sarti on public.applications
    drop function if exists public.basvuru_profil_sarti()
*/

create or replace function public.basvuru_profil_sarti()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  okul text;
  bolum text;
  foto boolean;
  eksik text[] := '{}';
begin
  if new.contact_share_consent_at is null
     or new.application_method::text not in ('internal', 'email_application')
     or auth.uid() is null or auth.uid() <> new.student_id then
    return new;
  end if;

  select nullif(btrim(st.university), ''), nullif(btrim(st.department), '')
    into okul, bolum
    from public.student_profiles st where st.id = new.student_id;
  select exists (select 1 from public.social_profiles sp where sp.profile_id = new.student_id and nullif(btrim(sp.avatar_path), '') is not null)
      or exists (select 1 from public.profiles p where p.id = new.student_id and nullif(btrim(p.avatar_url), '') is not null)
    into foto;

  if okul is null then eksik := array_append(eksik, 'okul'); end if;
  if bolum is null then eksik := array_append(eksik, 'bölüm'); end if;
  if not foto then eksik := array_append(eksik, 'profil fotoğrafı'); end if;

  if cardinality(eksik) > 0 then
    raise exception 'Başvuru için profilinde % gerekli.', array_to_string(eksik, ', ')
      using errcode = 'P0001', hint = 'basvuru_profil_sarti';
  end if;
  return new;
end;
$$;
revoke all on function public.basvuru_profil_sarti() from public, anon, authenticated;

drop trigger if exists basvuru_profil_sarti on public.applications;
create trigger basvuru_profil_sarti before insert on public.applications
  for each row execute function public.basvuru_profil_sarti();
