/*
  UYGUNSUZ AD ENGELİ (19 Aralık 2026)

  Küfürlü soyadıyla kayıt yapıldı (yönetim → Öğrenciler'de görüldü).
  Ad alanları artık sunucuda da süzülüyor:
    · profiles.full_name
    · social_profiles.gorunen_ad, social_profiles.username

  Kural istemcideki src/lib/uygunsuz-ad.mjs ile birebir aynı (orada
  ayrıntılı açıklama var). Canlıdaki bütün adlarla denendi: yalnız küfürlü
  test hesabı yakalandı.

  Tetikleyici yalnız ad DEĞİŞTİĞİNDE (ya da eklemede) çalışıyor; mevcut
  satırlara dokunulmuyor, adla ilgisiz güncellemeler engellenmiyor.
  Hata kodu 23514 + mesaj 'uygunsuz_ad': istemci bunu Türkçe cümleye
  çeviriyor.
*/

create or replace function public.uygunsuz_ad_mi(metin text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  f text;
  ham text;
  kelime text;
begin
  if metin is null then
    return false;
  end if;
  f := translate(lower(translate(metin, 'IİŞÇĞÜÖ', 'ıişçğüö')), '013457@$şçğüöâîû', 'oieastasscguoaiu');
  if f ~ '(orospu|orosbu|siktir|amcık|amcik|pezevenk|aminakoy|amınakoy|fuck|dalyarak|yavsak)' then
    return true;
  end if;
  foreach ham in array regexp_split_to_array(f, '[^a-zıöüçşğ]+') loop
    continue when ham = '';
    kelime := regexp_replace(ham, '(.)\1+', '\1', 'g');
    continue when kelime ~ '^(sike|sikand)';
    if kelime ~ '^(sik|amcık|amcik|aminak|amınak|orospu|orosbu|oruspu|yarak|dalyarak|yavsak|tasak|kahpe|kaltak|pezevenk|gavat|ibne|gotver|gotlek|surtuk|fahise|fuck|bitch|whore|fagot|porno)'
       or kelime in ('amk', 'amq', 'pust', 'pic', 'got', 'cunt', 'niga', 'niger', 'nigers') then
      return true;
    end if;
  end loop;
  return false;
end;
$$;

create or replace function public.uygunsuz_ad_kontrol()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_table_name = 'profiles' then
    if (tg_op = 'INSERT' or new.full_name is distinct from old.full_name)
       and public.uygunsuz_ad_mi(new.full_name) then
      raise exception using errcode = '23514', message = 'uygunsuz_ad', detail = 'full_name';
    end if;
  elsif tg_table_name = 'social_profiles' then
    if (tg_op = 'INSERT' or new.gorunen_ad is distinct from old.gorunen_ad)
       and public.uygunsuz_ad_mi(new.gorunen_ad) then
      raise exception using errcode = '23514', message = 'uygunsuz_ad', detail = 'gorunen_ad';
    end if;
    if (tg_op = 'INSERT' or new.username is distinct from old.username)
       and public.uygunsuz_ad_mi(new.username) then
      raise exception using errcode = '23514', message = 'uygunsuz_ad', detail = 'username';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.uygunsuz_ad_kontrol() from public, anon, authenticated;

drop trigger if exists uygunsuz_ad_kontrol on public.profiles;
create trigger uygunsuz_ad_kontrol
  before insert or update of full_name on public.profiles
  for each row execute function public.uygunsuz_ad_kontrol();

drop trigger if exists uygunsuz_ad_kontrol on public.social_profiles;
create trigger uygunsuz_ad_kontrol
  before insert or update of gorunen_ad, username on public.social_profiles
  for each row execute function public.uygunsuz_ad_kontrol();
