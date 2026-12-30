-- YENİ ÜYELİK KAPISI (20270421010000)
-- supabase_auth_admin ile bağlanılır: kimlik servisinin gerçek rolü.
-- Yerel veritabanı; ÜRETİME UYGULANMIYOR.
\set ON_ERROR_STOP on
begin;
do $$
begin
  if session_user <> 'supabase_auth_admin' then raise exception 'DUSTU  yanlış rol: %', session_user; end if;
  begin
    insert into auth.users (id, email) values (gen_random_uuid(), 'yeni-uyelik-kapisi@example.test');
  exception when sqlstate 'P0001' then
    if sqlerrm not like 'Üyelik yenileniyor%' then raise; end if;
    raise notice 'GECTI  kimlik servisi yeni hesap açamıyor';
    return;
  end;
  raise exception 'DUSTU  yeni hesap açıldı';
end $$;
rollback;
