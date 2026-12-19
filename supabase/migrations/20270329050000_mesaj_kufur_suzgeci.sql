/*
  MESAJLARDA KÜFÜR SÜZGECİ (19 Aralık 2026, kullanıcı isteği)

  Yorum ve paylaşımlardaki metin kuralı (public.uygunsuz_metin_mi)
  mesajlara da uygulanıyor. Tetikleyici `mesajlar` tablosunda; mesaj_gonder
  ve görüşme daveti dahil her yazma yolu buradan geçiyor. Mevcut mesajlara
  dokunulmuyor (sayıldı: canlıda takılan mesaj yok; içerik okunmadı).
*/

create or replace function sosyal_gizli.mesaj_metin_kontrol()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if (tg_op = 'INSERT' or NEW.metin is distinct from OLD.metin)
     and public.uygunsuz_metin_mi(NEW.metin) then
    raise exception 'mesaj-uygunsuz' using errcode = 'P0001';
  end if;
  return NEW;
end;
$$;

revoke all on function sosyal_gizli.mesaj_metin_kontrol() from public, anon, authenticated;

drop trigger if exists mesaj_metin_kontrol_tg on public.mesajlar;
create trigger mesaj_metin_kontrol_tg
  before insert or update of metin on public.mesajlar
  for each row execute function sosyal_gizli.mesaj_metin_kontrol();
