/*
  ŞİRKET DENEYİMLERİNDE KÜFÜR SÜZGECİ + PANELDE UYGUNSUZ AD DÜZELTME
  (20 Aralık 2026, kullanıcı isteği)

  1) Şirket deneyimi (başlık, metin, pozisyon, süreç) yorumlardaki metin
     kuralından geçiyor (public.uygunsuz_metin_mi). Eklemede ve metin
     değiştiğinde; mevcut satırlara dokunulmuyor.
  2) Ad süzgeci yalnız kayıtta ve ad DEĞİŞİRKEN çalışıyor; süzgeçten önce
     açılmış küfürlü adlar duruyordu. Yönetim → Öğrenciler bu hesapları
     işaretliyor, listenin başına alıyor ve yönetici "Adı düzelt" ile yeni
     ad verebiliyor (yonetim_ad_duzelt). Küfürlü kullanıcı adı nötr
     `kullanici<8 hane>` biçimine dönüyor.
*/

create or replace function sosyal_gizli.deneyim_metin_kontrol()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if (tg_op = 'INSERT'
      or NEW.baslik is distinct from OLD.baslik
      or NEW.metin is distinct from OLD.metin
      or NEW.pozisyon is distinct from OLD.pozisyon
      or NEW.surec is distinct from OLD.surec)
     and (public.uygunsuz_metin_mi(NEW.baslik)
          or public.uygunsuz_metin_mi(NEW.metin)
          or public.uygunsuz_metin_mi(NEW.pozisyon)
          or public.uygunsuz_metin_mi(NEW.surec)) then
    raise exception 'deneyim-uygunsuz' using errcode = 'P0001';
  end if;
  return NEW;
end;
$$;

revoke all on function sosyal_gizli.deneyim_metin_kontrol() from public, anon, authenticated;

drop trigger if exists deneyim_metin_kontrol_tg on public.sirket_deneyimleri;
create trigger deneyim_metin_kontrol_tg
  before insert or update of baslik, metin, pozisyon, surec on public.sirket_deneyimleri
  for each row execute function sosyal_gizli.deneyim_metin_kontrol();

/* Yönetici: uygunsuz adı düzelt. */
create or replace function public.yonetim_ad_duzelt(p_kisi uuid, p_ad text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  ad text := btrim(coalesce(p_ad, ''));
begin
  if not public.is_admin() then
    raise exception 'yonetim_ad_duzelt yalnizca yonetici tarafindan cagrilabilir' using errcode = '42501';
  end if;
  if char_length(ad) < 2 or char_length(ad) > 80 then
    raise exception 'ad-uzunlugu' using errcode = 'P0001';
  end if;
  if public.uygunsuz_ad_mi(ad) then
    raise exception 'uygunsuz_ad' using errcode = '23514';
  end if;

  update public.profiles set full_name = ad where id = p_kisi;
  if not found then
    raise exception 'kisi-yok' using errcode = 'P0001';
  end if;

  update public.social_profiles
     set gorunen_ad = ad,
         /* kimlik_kilidi yöneticide açık; küfürlü kullanıcı adı nötr biçime dönüyor. */
         username = case when public.uygunsuz_ad_mi(username)
                         then 'kullanici' || left(replace(p_kisi::text, '-', ''), 8)
                         else username end,
         updated_at = now()
   where profile_id = p_kisi;
end;
$$;

revoke all on function public.yonetim_ad_duzelt(uuid, text) from public, anon;
grant execute on function public.yonetim_ad_duzelt(uuid, text) to authenticated;

create or replace function public.yonetim_ogrenciler(
  p_arama text default null,
  p_limit int  default 50,
  p_ofset int  default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  sonuc jsonb;
  ara text := nullif(btrim(coalesce(p_arama, '')), '');
  sinir int := least(greatest(coalesce(p_limit, 50), 1), 200);
begin
  if not public.is_admin() then
    raise exception 'yonetim_ogrenciler yalnizca yonetici tarafindan cagrilabilir'
      using errcode = '42501';
  end if;

  with temel as (
    select sp.id,
           p.full_name,
           u.email,
           sp.university, sp.faculty, sp.department, sp.grade_level,
           sp.city, sp.is_open_to_offers, sp.updated_at,
           (select count(*) from applications a where a.student_id = sp.id) as basvuru,
           (select max(o.olustu_at) from site_olaylari o where o.kullanici_id = sp.id) as son_gorulme,
           /* Ad süzgecinden ÖNCE açılmış ya da süzgeçten kaçmış küfürlü adlar (20270329060000). */
           (public.uygunsuz_ad_mi(p.full_name)
             or exists (select 1 from social_profiles so
                         where so.profile_id = sp.id
                           and (public.uygunsuz_ad_mi(so.gorunen_ad) or public.uygunsuz_ad_mi(so.username)))) as uygunsuz_ad
    from student_profiles sp
    /* Yalnız öğrenci rolü (20270120010000): şirket ve yönetici hesabı listede yok. */
    join profiles p on p.id = sp.id and p.role = 'student' and public.eposta_onayli(sp.id)
    left join auth.users u on u.id = sp.id
  ),
  suzulmus as (
    select * from temel
    where ara is null
       or full_name  ilike '%' || ara || '%'
       or email      ilike '%' || ara || '%'
       or university ilike '%' || ara || '%'
       or department ilike '%' || ara || '%'
  )
  select jsonb_build_object(
    'toplam', (select count(*) from suzulmus),
    'uygunsuzAd', (select count(*) from temel where uygunsuz_ad),
    /* E-postasını onaylamamış (siteyi kullanamayan) öğrenci hesapları; listede yok. */
    'onaysiz', (select count(*) from student_profiles sp
                  join profiles p on p.id = sp.id and p.role = 'student'
                 where not public.eposta_onayli(sp.id)),
    'satirlar', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id',          s.id,
               'ad',          s.full_name,
               'eposta',      s.email,
               'okul',        s.university,
               'fakulte',     s.faculty,
               'bolum',       s.department,
               'sinif',       s.grade_level,
               'sehir',       s.city,
               'teklifeAcik', s.is_open_to_offers,
               'basvuru',     s.basvuru,
               'sonGorulme',  s.son_gorulme,
               'guncellendi', s.updated_at,
               'uygunsuzAd',  s.uygunsuz_ad
             ) order by s.uygunsuz_ad desc, s.updated_at desc nulls last), '[]'::jsonb)
      from (select * from suzulmus order by uygunsuz_ad desc, updated_at desc nulls last
            limit sinir offset greatest(coalesce(p_ofset, 0), 0)) s
    )
  ) into sonuc;

  return sonuc;
end;
$$;

revoke all on function public.yonetim_ogrenciler(text, int, int) from public, anon;
grant execute on function public.yonetim_ogrenciler(text, int, int) to authenticated;
