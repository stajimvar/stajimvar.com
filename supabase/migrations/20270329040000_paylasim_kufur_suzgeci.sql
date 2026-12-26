/*
  PAYLAŞIMLARDA KÜFÜR SÜZGECİ (19 Aralık 2026, kullanıcı isteği)

  Yorumlardaki metin kuralı (public.uygunsuz_metin_mi, 20270329030000)
  paylaşım metnine de uygulanıyor: yazı paylaşımı ve fotoğraflı
  paylaşımın açıklaması. Tetikleyici eklemede ve açıklama DEĞİŞTİĞİNDE
  çalışıyor; mevcut satırlara dokunmuyor (canlıda takılan paylaşım yok).
*/

create or replace function sosyal_gizli.paylasim_metin_kontrol()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if (tg_op = 'INSERT' or NEW.aciklama is distinct from OLD.aciklama)
     and public.uygunsuz_metin_mi(NEW.aciklama) then
    raise exception 'paylasim-uygunsuz' using errcode = 'P0001';
  end if;
  return NEW;
end;
$$;

revoke all on function sosyal_gizli.paylasim_metin_kontrol() from public, anon, authenticated;

drop trigger if exists paylasim_metin_kontrol_tg on public.posts;
create trigger paylasim_metin_kontrol_tg
  before insert or update of aciklama on public.posts
  for each row execute function sosyal_gizli.paylasim_metin_kontrol();
