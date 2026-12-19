/*
  UYGUNSUZ AD LİSTESİ GENİŞLEDİ (19 Aralık 2026)

  "Pala BABA Domal" adı ilk listeden geçti. Kök ve tam kelime listesi
  genişledi (domal, kancık, şerefsiz, dangalak, gerizekalı, oç, aq, mk,
  salak, aptal …). Kimlik bildiren sözcükler (gay, lezbiyen vb.) bilerek
  listede yok. Canlıdaki bütün adlarla denendi: yanlış eşleşme yok.
  İstemci kopyası: src/lib/uygunsuz-ad.mjs (aynı liste).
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
    if kelime ~ '^(sik|amcık|amcik|aminak|amınak|orospu|orosbu|oruspu|yarak|dalyarak|yavsak|tasak|kahpe|kaltak|pezevenk|gavat|ibne|gotver|gotlek|surtuk|fahise|fuck|bitch|whore|fagot|porno|domal|kancık|kancik|serefsiz|dangalak|gerizekal|amını|ananı|bacını|kerhane|sapık|yarram|pezeveng|kaltag|gotos|godos|osur)'
       or kelime in ('amk', 'amq', 'pust', 'pic', 'got', 'cunt', 'niga', 'niger', 'nigers', 'oc', 'aq', 'mk', 'sg', 'skm', 'am', 'bok', 'boktan', 'salak', 'aptal', 'ezik', 'sex', 'seks') then
      return true;
    end if;
  end loop;
  return false;
end;
$$;
