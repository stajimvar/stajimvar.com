/*
  MODİLCE HESABININ ADI (1 Aralık 2026, kullanıcı isteği)

  Şirket sayfasının kullanıcı adı "modilcetest", görünen adı "Modilce Test"
  idi. Hesap test değil, gerçek şirket. Kullanıcı adı "modilce", görünen ad
  "Modilce" oluyor.

  Değişim sosyal_kullanici_adi_degistir ile aynı biçimde: eski ad
  username_history'ye yazılıyor (eski /profil/modilcetest bağlantıları
  yeni adrese çözülüyor), kilit yalnız bu işlem boyunca açılıyor.
  Yalnız ad hâlâ "modilcetest" ise ve "modilce" boşsa yazıyor.
*/
do $$
declare
  hedef uuid;
begin
  select profile_id into hedef
    from public.social_profiles
   where username = 'modilcetest'
     and sirket_id = 'c45398eb-0e72-4378-ab92-e6ae22b4e831';
  if hedef is null then
    return;
  end if;
  if exists (select 1 from public.social_profiles where username = 'modilce') then
    raise notice 'modilce kullanici adi dolu, degisim atlandi';
    return;
  end if;

  delete from public.username_history where eski_username = 'modilce' and profile_id = hedef;
  insert into public.username_history (eski_username, profile_id)
  values ('modilcetest', hedef)
  on conflict (eski_username) do update set birakma_ani = now();

  perform set_config('sosyal.ad_degisimi', 'acik', true);
  update public.social_profiles
     set username = 'modilce',
         gorunen_ad = 'Modilce',
         updated_at = now()
   where profile_id = hedef;
  perform set_config('sosyal.ad_degisimi', '', true);
end;
$$;
