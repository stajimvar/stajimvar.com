-- Okul yalnız listeden (20270406010000). Kurgu kullanıcı; işlem geri alınıyor.
begin;
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values ('fa0000f1-0000-4000-8000-000000000001', 'okul@ornek.test', '{"full_name":"Okul Deneme"}', 'authenticated', 'authenticated');
-- Kuraldan önceki serbest kayıt (oturumsuz yazılıyor).
update public.student_profiles set university = 'Kocaeli' where id = 'fa0000f1-0000-4000-8000-000000000001';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"fa0000f1-0000-4000-8000-000000000001","role":"authenticated"}', true);

do $$
declare
  o text;
  reddedildi boolean;
begin
  -- Eski ad korunurken başka alan kaydedilebilir.
  perform public.ogrenci_profilini_kaydet('{"ogrenci":{"university":"Kocaeli","department":"Hukuk"}}');
  foreach o in array array['Ankara Üniversitesi', 'University of Bristol', 'Tabriz University'] loop
    perform public.ogrenci_profilini_kaydet(jsonb_build_object('ogrenci', jsonb_build_object('university', o)));
  end loop;
  foreach o in array array['Seks okulu', 'Uydurma Üniversitesi', 'Kocaeli'] loop
    reddedildi := false;
    begin
      perform public.ogrenci_profilini_kaydet(jsonb_build_object('ogrenci', jsonb_build_object('university', o)));
    exception when check_violation then
      reddedildi := sqlerrm = 'okul_listede_yok';
    end;
    if not reddedildi then raise exception 'Reddedilmeliydi: %', o; end if;
  end loop;

  perform public.ogrenci_profilini_kaydet('{"egitimler":[{"school":"Kabataş Erkek Lisesi","level":"lise"},{"school":"KADIKÖY LİSESİ","level":"lise"},{"school":"Anadolu Üniversitesi","level":"on_lisans"}]}');
  foreach o in array array[
    '{"egitimler":[{"school":"Seks Lisesi","level":"lise"}]}',
    '{"egitimler":[{"school":"Uydurma","level":"lise"}]}',
    '{"egitimler":[{"school":"Uydurma Üniversitesi","level":"lisans"}]}',
    '{"egitimler":[{"school":"Uydurma Lisesi"}]}'
  ] loop
    reddedildi := false;
    begin
      perform public.ogrenci_profilini_kaydet(o::jsonb);
    exception when check_violation then
      reddedildi := sqlerrm = 'okul_listede_yok';
    end;
    if not reddedildi then raise exception 'Reddedilmeliydi: %', o; end if;
  end loop;

  begin
    perform 1 from public.gecerli_okullar;
    raise exception 'Liste tablosu istemciye kapalı olmalıydı';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
rollback;
