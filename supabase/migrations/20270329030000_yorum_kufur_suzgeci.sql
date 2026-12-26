/*
  YORUMLARDA KÜFÜR SÜZGECİ (19 Aralık 2026, kullanıcı isteği)

  Ad süzgeci (uygunsuz_ad_mi) uzun metinde fazla katıydı: rakam
  benzetmesi ve harf tekrarını teke indirme "8am", "5g", "book", "seeks",
  "şikâyet", "sıkça" gibi masum sözcükleri yakalıyordu. Metin için ayrı
  bir kural: kısa ve belirsiz sözcükler yalnız tam yazımıyla, "sik"
  yalnız açık küfür biçimleriyle, uzun kökler benzetme ve tekrar
  inceltmesiyle. İlan, fırsat, paylaşım ve şirket deneyimi metinlerinde
  denendi: yalnız bir ilandaki gerçek küfür yakalandı.
  İstemci kopyası: src/lib/uygunsuz-ad.mjs · uygunsuzMetinMi (aynı liste).
*/

create or replace function public.uygunsuz_metin_mi(metin text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  kucuk text;
  f text;
  ham text;
  kelime text;
begin
  if metin is null then
    return false;
  end if;
  kucuk := lower(translate(metin, 'IİŞÇĞÜÖ', 'ıişçğüö'));
  if exists (
    select 1 from regexp_split_to_table(kucuk, '[^a-zçğıöşüâîû0-9]+') t
     where t in ('amk', 'amq', 'aq', 'skm', 'göt', 'götü', 'götün', 'götünü', 'gotu', 'gotun', 'piç', 'oç', 'puşt', 'pust', 'sik', 'salak', 'aptal', 'enayi', 'ahmak', 'embesil', 'moron', 'gerizekalı', 'yavşak', 'amcık', 'shit', 'cunt', 'keko', 'pezo', 'kıç', 'kıçı', 'tits', 'horny', 'milf', 'sexy', 'seksi', 'seks')
  ) then
    return true;
  end if;
  f := translate(kucuk, '013457@$şçğüöâîû', 'oieastasscguoaiu');
  if f ~ '(orospu|orosbu|siktir|amcık|amcik|pezevenk|aminakoy|amınakoy|fuck|dalyarak|yavsak|domal|pussy|bitch|whore|kerhane|gotveren|serefsiz|pezeveng)' then
    return true;
  end if;
  foreach ham in array regexp_split_to_array(f, '[^a-zıöüçşğ]+') loop
    continue when ham = '';
    kelime := regexp_replace(ham, '(.)\1+', '\1', 'g');
    continue when kelime ~ '^(saksofon|kaltakq)';
    if kelime ~ '^(amcık|amcik|aminak|amınak|amına|orospu|orosbu|oruspu|yarak|dalyarak|yavsak|tasak|kahpe|kaltak|pezevenk|gavat|ibne|gotver|gotlek|surtuk|fahise|fuck|bitch|whore|fagot|porno|porn|domal|kancık|kancik|serefsiz|dangalak|gerizekal|amını|ananı|bacını|kerhane|sapık|yarram|pezeveng|kaltag|gotos|godos|osur|sakso|vajina|vagina|klitoris|dildo|orgazm|mastur|mastır|azgın|azgin|deyus|kevase|yarag|sokarı|sokari|avrad|sulalen|hasik|lavuk|lavug|namussuz|ahlaksız|ahlaksiz|beyinsiz|idiot|idiyot|pussy|slut|ashole|bastard|retard|penis|otuzbir|siktir|sikerim|sikeyim|sikeyi|siktig|sikik|sikim|sikiyim|siker|sikmek)' then
      return true;
    end if;
  end loop;
  return false;
end;
$$;

/* Yorum kapısı: tek seviye yanıt + engel (20270328010000) + küfür süzgeci. */
create or replace function sosyal_gizli.yorum_kontrol()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  ust public.post_comments;
begin
  if NEW.parent_id is not null then
    select * into ust from public.post_comments where id = NEW.parent_id;
    if not found or ust.post_id <> NEW.post_id then
      raise exception 'yanit-gecersiz' using errcode = 'P0001';
    end if;
    if ust.parent_id is not null then
      raise exception 'yanit-tek-seviye' using errcode = 'P0001';
    end if;
    if sosyal_gizli.engelli_mi(ust.author_id) then
      raise exception 'yanit-gecersiz' using errcode = 'P0001';
    end if;
  end if;
  NEW.metin := btrim(NEW.metin);
  if public.uygunsuz_metin_mi(NEW.metin) then
    raise exception 'yorum-uygunsuz' using errcode = 'P0001';
  end if;
  return NEW;
end;
$$;
