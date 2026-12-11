/*
  MESAJ VE MESAJ İSTEĞİ BİLDİRİMİ (11 Aralık 2026, mobil A5, kullanıcı kararı)

  NEDEN
    Yeni mesaj için bildirim satırı yazılmıyordu. Mesajlar yalnız
    sohbet ekranında Realtime ile görünüyordu. Kullanıcı kararı: yeni mesaj
    hem web zilinde hem telefonda görünsün, metin içermesin.

  KURALLAR
    · Açık sohbet → yeni_mesaj, başlık "[Ad Soyad] sana mesaj gönderdi."
    · İstek sohbeti → YALNIZ mesaj_istegi, başlık "Yeni bir mesaj isteğin var."
    · Gövde (body) her zaman boş. Mesaj metni hiçbir sütuna yazılmıyor.
    · Kendine ve engel olan (iki yön) kişiye bildirim yok.
    · Alıcının o sohbet için okunmamış mesaj bildirimi varsa yenisi yok.
    · Sohbet okununca (sohbet_okumalari) o sohbetin mesaj bildirimleri okundu.
    · Bildirim yazılamazsa mesaj YİNE gönderiliyor (hata yalnız uyarı).

  mesaj_gonder DEĞİŞMİYOR. 20270104010000 o işlevi metin eşleştirmesiyle
  yamalıyor, ona dokunmak kırılgan. Her şey iki yeni tetikleyicide.

  Ad kaynağı sohbet listesiyle (sohbetlerim) aynı: social_profiles.gorunen_ad,
  yoksa profiles.full_name, o da yoksa "Bir kullanıcı".

  GERİ ALMA (yeni bir göç olarak)
    drop trigger if exists mesaj_bildirimi on public.mesajlar
    drop trigger if exists mesaj_bildirimi_okundu on public.sohbet_okumalari
    drop function if exists public.mesaj_bildirimi_yaz()
    drop function if exists public.mesaj_bildirimi_okundu()
    (Yazılmış satırlar zararsız. İstenirse
     delete from public.notifications where type in ('yeni_mesaj', 'mesaj_istegi'))
*/

create or replace function public.mesaj_bildirimi_yaz()
returns trigger
language plpgsql security definer
set search_path to 'public'
as $$
declare
  s public.sohbetler%rowtype;
  alici uuid;
  ad text;
begin
  select * into s from public.sohbetler where id = new.sohbet_id;
  if not found then return null; end if;

  alici := case when s.kisi_a = new.gonderen then s.kisi_b else s.kisi_a end;
  if alici is null or alici = new.gonderen then return null; end if;

  if exists (select 1 from public.blocks b
              where (b.blocker_id = alici and b.blocked_id = new.gonderen)
                 or (b.blocker_id = new.gonderen and b.blocked_id = alici)) then
    return null;
  end if;

  if exists (select 1 from public.notifications n
              where n.recipient_id = alici
                and n.type in ('yeni_mesaj', 'mesaj_istegi')
                and n.read_at is null
                and n.dedupe_key like 'mesaj:' || new.sohbet_id::text || ':%') then
    return null;
  end if;

  if s.durum = 'istek' then
    insert into public.notifications (recipient_id, type, title, body, target_url, dedupe_key)
    values (alici, 'mesaj_istegi', 'Yeni bir mesaj isteğin var.', null,
            '/mesajlar?kutu=istekler', 'mesaj:' || new.sohbet_id::text || ':' || new.id::text)
    on conflict (dedupe_key) where dedupe_key is not null do nothing;
  else
    /* Ad kilit ekranında görünüyor: kontrol karakteri yok, en çok 60 karakter. */
    select left(btrim(regexp_replace(
             coalesce(nullif(btrim(sp.gorunen_ad), ''), nullif(btrim(p.full_name), ''), 'Bir kullanıcı'),
             '[[:cntrl:]]+', ' ', 'g')), 60)
      into ad
      from public.profiles p
      left join public.social_profiles sp on sp.profile_id = p.id
     where p.id = new.gonderen;
    insert into public.notifications (recipient_id, type, title, body, target_url, dedupe_key)
    values (alici, 'yeni_mesaj', coalesce(ad, 'Bir kullanıcı') || ' sana mesaj gönderdi.', null,
            '/mesajlar', 'mesaj:' || new.sohbet_id::text || ':' || new.id::text)
    on conflict (dedupe_key) where dedupe_key is not null do nothing;
  end if;
  return null;
exception when others then
  raise warning 'mesaj_bildirimi_yaz: %', sqlerrm;
  return null;
end;
$$;

create or replace function public.mesaj_bildirimi_okundu()
returns trigger
language plpgsql security definer
set search_path to 'public'
as $$
begin
  update public.notifications
     set read_at = now()
   where recipient_id = new.profil_id
     and type in ('yeni_mesaj', 'mesaj_istegi')
     and read_at is null
     and dedupe_key like 'mesaj:' || new.sohbet_id::text || ':%';
  return null;
exception when others then
  raise warning 'mesaj_bildirimi_okundu: %', sqlerrm;
  return null;
end;
$$;

revoke all on function public.mesaj_bildirimi_yaz() from public, anon, authenticated;
revoke all on function public.mesaj_bildirimi_okundu() from public, anon, authenticated;

drop trigger if exists mesaj_bildirimi on public.mesajlar;
create trigger mesaj_bildirimi
  after insert on public.mesajlar
  for each row execute function public.mesaj_bildirimi_yaz();

drop trigger if exists mesaj_bildirimi_okundu on public.sohbet_okumalari;
create trigger mesaj_bildirimi_okundu
  after insert or update of okundu_at on public.sohbet_okumalari
  for each row execute function public.mesaj_bildirimi_okundu();
