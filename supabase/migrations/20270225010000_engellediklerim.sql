/*
  ENGELLEDİKLERİM (8 Aralık 2026, kullanıcı kararı: engelleme, engeli
  kaldırma ve Engellediklerim ekranı)

  Ölçüldü: `blocks` tablosu, RLS'i ("kendi engellerini yonetir") ve
  engelde bağlantıyı kaldıran tetikleyici (`blocks_baglantiyi_kaldir`)
  canlıda duruyor. Mesajlaşma, profil ve bağlantı kuralları
  `sosyal_gizli.engelli_mi` ile engeli tanıyor. Eksik olan yalnız
  arayüzdü: hiçbir ekran `blocks`a yazmıyordu (canlıda 0 satır).

  Engelleme ve engeli kaldırma istemciden doğrudan `blocks`a yazılıyor
  (yetki ve politika zaten var, blocker_id = auth.uid()). Bu göç yalnız
  LİSTEYİ ekliyor.

  NEDEN FONKSİYON
    Engel konunca `sosyal_gorunur` false dönüyor ve engelleyen kişi
    engellediğinin sosyal satırını artık okuyamıyor. Liste yalnız
    kimlik gösterirdi ve "engeli kaldır" kime dokunduğunu söyleyemezdi.
    Fonksiyon YALNIZ çağıranın kendi engellerini ve listede gereken
    alanları (kullanıcı adı, görünen ad, fotoğraf yolu, şirket logosu)
    döndürüyor. Karşı tarafın engellediği kişiler görünmüyor: kimse
    "beni kim engelledi" diye soramıyor.

  GİZLİ PROFİL SIZMIYOR
    `blocks`a istemci herhangi bir profil kimliği yazabiliyor. Fonksiyon
    adı koşulsuz döndürseydi, yayında olmayan bir profilin adı ve
    fotoğrafı "engelle, sonra listele" yoluyla okunurdu. Ad, kullanıcı
    adı ve fotoğraf yalnız iki durumda dönüyor: profil yayında (engel
    olmasa görülebilirdi) ya da iki kişi arasında sohbet var (birbirini
    zaten gördü). Öteki satırlarda kimlik ve tarih dönüyor, ekran
    "Görünmeyen profil" yazıyor, engel yine kaldırılabiliyor.

  MEVCUT VERİ DEĞİŞMİYOR
    Tablo yok, sütun yok, satır yok. Yalnız okuyan bir fonksiyon.

  GERİ ALMA
    drop function if exists public.engellediklerim()
*/

create or replace function public.engellediklerim()
returns table (
  profil_id       uuid,
  kullanici_adi   text,
  gorunen_ad      text,
  avatar_path     text,
  logo_url        text,
  engellendi_at   timestamptz
)
language sql stable security definer
set search_path = public, pg_temp
as $$
  select b.blocked_id,
         case when g.gorebilir then sp.username end,
         case when g.gorebilir then sp.gorunen_ad end,
         case when g.gorebilir then sp.avatar_path end,
         case when g.gorebilir then c.logo_url end,
         b.created_at
    from public.blocks b
    left join public.social_profiles sp on sp.profile_id = b.blocked_id
    left join public.companies c on c.id = sp.sirket_id
    cross join lateral (
      select coalesce(sp.yayinda_mi, false)
          or exists (
               select 1 from public.sohbetler s
                where s.kisi_a = least(b.blocker_id, b.blocked_id)
                  and s.kisi_b = greatest(b.blocker_id, b.blocked_id)
             ) as gorebilir
    ) g
   where auth.uid() is not null
     and b.blocker_id = auth.uid()
   order by b.created_at desc
   limit 500
$$;

revoke all on function public.engellediklerim() from public, anon;
grant execute on function public.engellediklerim() to authenticated;
