/*
  OKUNMAMIŞ MESAJ E-POSTASINDA ALICININ ADI (19 Aralık 2026, kullanıcı isteği)

  Yeni öğrenci e-posta şablonu (_shared/ogrenci-sablon.mjs) "Merhaba <Ad>,"
  ile başlıyor. Bildirim kuyruğu (bildirim_eposta_kuyruktan_al) alıcının
  adını döndürmüyor o işlevin dönüş tipine dokunmamak için yalnız
  yeni_mesaj satırı için ilk adı veren küçük bir yardımcı.

  KURALLAR
    · Kime, ne zaman, hangi tercihle e-posta gittiği DEĞİŞMİYOR (kuyruk aynı).
    · Yalnız service_role çağırabilir yalnız yeni_mesaj satırı için ad döner.
    · Mesaj metni yine hiçbir yerde yok (8 Aralık kararı).
    · Geri alma: drop function public.bildirim_eposta_alici_adi(uuid)
*/

create or replace function public.bildirim_eposta_alici_adi(p_id uuid)
returns text
language sql
stable
security definer
set search_path to 'pg_catalog', 'public'
as $$
  select nullif(split_part(trim(coalesce(p.full_name, '')), ' ', 1), '')
    from public.notifications n
    join public.profiles p on p.id = n.recipient_id
   where n.id = p_id
     and n.type = 'yeni_mesaj'
$$;

revoke all on function public.bildirim_eposta_alici_adi(uuid) from public, anon, authenticated;
grant execute on function public.bildirim_eposta_alici_adi(uuid) to service_role;
