/*
  YENİ ÜYELİK SUNUCUDA KAPALI (30 Aralık 2026, kullanıcı kararı)

  Arayüzdeki YENI_UYELIK_ACIK ayarının sunucu karşılığı. Kimlik servisi
  (supabase_auth_admin) üzerinden yeni hesap açılamıyor: e-posta, Google,
  eski sekme, eski uygulama ve panelden davet dahil. Var olan hesaplar
  değişmiyor; yalnız INSERT dinleniyor, giriş ve güncelleme etkilenmiyor.

  session_user: işlev security definer olduğu için current_user çağıranı
  göstermez. Göç ve SQL testleri postgres ile bağlandığından etkilenmiyor.

  GERİ ALMA
    Üyeliği yeniden açmak için yeni_uyelik_acik() işlevini `select true` yap.
    drop trigger if exists yeni_uyelik_kapisi on auth.users;
    drop function if exists public.yeni_uyelik_kapisi();
    drop function if exists public.yeni_uyelik_acik();
*/

create or replace function public.yeni_uyelik_acik()
returns boolean language sql stable set search_path = public, pg_temp
as $$ select false $$;
revoke all on function public.yeni_uyelik_acik() from public, anon, authenticated;

create or replace function public.yeni_uyelik_kapisi()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if session_user = 'supabase_auth_admin' and not public.yeni_uyelik_acik() then
    raise exception 'Üyelik yenileniyor, yeni hesap açılmıyor.'
      using errcode = 'P0001', hint = 'yeni_uyelik_kapisi';
  end if;
  return new;
end;
$$;
revoke all on function public.yeni_uyelik_kapisi() from public, anon, authenticated;

drop trigger if exists yeni_uyelik_kapisi on auth.users;
create trigger yeni_uyelik_kapisi before insert on auth.users
  for each row execute function public.yeni_uyelik_kapisi();
