/*
  UYGUNSUZ AD LİSTESİ ÇOK GENİŞLEDİ (19 Aralık 2026, kullanıcı isteği)

  "sakso zartingen" önceki listeden geçti. Cinsel ifadeler, hakaretler,
  aileye küfür kalıpları ve İngilizce küfürler eklendi; "saksofon" masum
  istisna. Kimlik bildiren sözcükler (gay, lezbiyen vb.) bilerek yok.
  Canlıdaki bütün kişi ve şirket adlarıyla denendi: yalnız test hesabı
  yakalandı. İstemci kopyası: src/lib/uygunsuz-ad.mjs (aynı liste).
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
  if f ~ '(orospu|orosbu|siktir|amcık|amcik|pezevenk|aminakoy|amınakoy|fuck|dalyarak|yavsak|penis|vajina|domal|porno|pussy|bitch|whore|kerhane|gotveren|serefsiz|pezeveng)' then
    return true;
  end if;
  foreach ham in array regexp_split_to_array(f, '[^a-zıöüçşğ]+') loop
    continue when ham = '';
    kelime := regexp_replace(ham, '(.)\1+', '\1', 'g');
    continue when kelime ~ '^(sike|sikand|saksofon)';
    if kelime ~ '^(sik|amcık|amcik|aminak|amınak|orospu|orosbu|oruspu|yarak|dalyarak|yavsak|tasak|kahpe|kaltak|pezevenk|gavat|ibne|gotver|gotlek|surtuk|fahise|fuck|bitch|whore|fagot|porno|domal|kancık|kancik|serefsiz|dangalak|gerizekal|amını|ananı|bacını|kerhane|sapık|yarram|pezeveng|kaltag|gotos|godos|osur|sakso|porn|vajina|vagina|klitoris|dildo|orgazm|mastur|mastır|azgın|azgin|deyus|kevase|yarag|sokarı|sokari|amına|avrad|sulalen|hasik|lavuk|lavug|namussuz|ahlaksız|ahlaksiz|zekal|beyinsiz|idiot|idiyot|pussy|slut|ashole|bastard|retard|penis|terorist|otuzbir)'
       or kelime in ('amk', 'amq', 'pust', 'pic', 'got', 'cunt', 'niga', 'niger', 'nigers', 'oc', 'aq', 'mk', 'sg', 'skm', 'am', 'bok', 'boktan', 'salak', 'aptal', 'ezik', 'sex', 'seks', 'anal', 'meme', 'memeler', 'popo', 'pezo', 'kıc', 'keko', 'zenci', 'embesil', 'moron', 'ahmak', 'enayi', 'hıyar', 'shit', 'shity', 'tits', 'bobs', 'horny', 'milf', 'sexy', 'seksi', 'nazi', 'hitler', 'kasar', 'gotu', 'gotun') then
      return true;
    end if;
  end loop;
  return false;
end;
$$;
