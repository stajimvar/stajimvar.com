/*
  FAZ B-1 — MESLEKİ ALAN VE AKIŞ ERİŞİM KURALLARI (kullanıcı kararları 8 Aralık 2026)

  CANLI ONAYI AYRI: bu göç kullanıcının B-1 canlı onayı olmadan main'e
  birleştirilmez.

  KARARLAR
    - Aynı mesleki alanın paylaşımları ana akışta gösterilir.
    - StajımVar resmî duyuruları herkese gösterilir (bugünkü kural aynen).
    - Şirket paylaşımları ANA AKIŞTA yalnız takipçilerine gösterilir. Şirket
      profili herkese açık kalır: okuma politikası (paylasim_gorunur)
      şirket kitlesini DARALTMIYOR, daraltma yalnız akış fonksiyonunda.
    - Resmî hesap mesleki alan sınırından muaf: mesleki alanı yok sayılır.
    - 24 ilan alanı, ilan süzgeçleri, bağlantılar, sohbetler, mesajlar korunur.

  NE DEĞİŞİYOR
    1) sosyal_gizli.mesleki_alan — resmî hesap için boş döner.
    2) sosyal_gizli.ayni_mesleki_alanda — yeni yardımcı.
    3) sosyal_gizli.paylasim_gorunur — yalnız "alan-toplulugum" kitlesinin
       dalı: eski alan topluluğu üyeliği yerine aynı mesleki alan. Bugün bu
       kitlede 0 paylaşım var. Öteki dallar (resmî, şirket, bağlantılarım,
       sahibi) birebir aynı.
    4) public.akis_paylasimlari — ana akışın sunucu kuralı. Önce okuma
       yetkisi (paylasim_gorunur), sonra akış kuralı. Yalnız kimlik ve tarih
       döner, satırların kendisi yine RLS'ten okunur.

  NE DEĞİŞMİYOR
    Hiçbir tablo, sütun ya da satır. Politikalar aynı. sectors,
    department_sectors, listings ve ilan fonksiyonları aynı.

  GERİ ALMA
    supabase/geri-al/20270227010000_b1_mesleki_alan_akis.sql — eski
    tanımları geri yükler ve yeni nesneleri kaldırır (testte doğrulanıyor).
*/

/* 1) Resmî hesap mesleki alandan muaf. */
create or replace function sosyal_gizli.mesleki_alan(kim uuid)
returns uuid
language sql stable security definer
set search_path = public, pg_temp
as $$
  select bma.alan_id
    from public.social_profiles sp
    join public.bolum_mesleki_alanlari bma on bma.department_id = sp.department_id
   where sp.profile_id = kim
     and sp.sirket_id is null
     and not coalesce(sp.resmi_mi, false)
$$;

/* 2) Çağıran ile hedef aynı mesleki alanda mı. Alanı olmayan kimseyle aynı alanda değil. */
create or replace function sosyal_gizli.ayni_mesleki_alanda(hedef uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    sosyal_gizli.mesleki_alan(auth.uid()) is not null
      and sosyal_gizli.mesleki_alan(auth.uid()) = sosyal_gizli.mesleki_alan(hedef),
    false)
$$;
revoke all on function sosyal_gizli.ayni_mesleki_alanda(uuid) from public, anon, authenticated;

/* 3) Okuma yetkisi: yalnız alan-toplulugum dalı değişti. */
create or replace function sosyal_gizli.paylasim_gorunur(hedef_post uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.posts p
    where p.id = hedef_post
      and p.archived_at is null
      and (
        p.author_id = auth.uid()
        or (
          p.durum = 'hazir'
          and (
            (
              p.kitle = 'resmi'
              and auth.uid() is not null
              and exists (
                select 1 from public.social_profiles sp
                 where sp.profile_id = p.author_id
                   and sp.resmi_mi
              )
            )
            or (
              p.kitle = 'sirket'
              and auth.uid() is not null
              and exists (
                select 1 from public.social_profiles sp
                 where sp.profile_id = p.author_id
                   and sp.sirket_id is not null
                   and sp.yayinda_mi
              )
              and not sosyal_gizli.engelli_mi(p.author_id)
            )
            or (
              sosyal_gizli.sosyal_gorunur(p.author_id)
              and (
                (p.kitle = 'baglantilarim'   and sosyal_gizli.baglanti_var(p.author_id))
                or (p.kitle = 'alan-toplulugum' and sosyal_gizli.ayni_mesleki_alanda(p.author_id))
              )
            )
          )
        )
      )
  )
$$;

/*
  4) ANA AKIŞ — okuma yetkisinin ALTKÜMESİ.
     Kendi paylaşımın, resmî duyurular, takip ettiğin şirketlerin
     paylaşımları, aynı mesleki alandaki öğrencilerin paylaşımları.
     Başka alandaki bağlantının paylaşımı akışa girmez (profilinde durur).
     Sayfalama zaman imleciyle (p_oncesi), en çok 50.
*/
create or replace function public.akis_paylasimlari(p_adet integer default 20, p_oncesi timestamptz default null)
returns table (id uuid, created_at timestamptz)
language sql stable security definer
set search_path = public, pg_temp
as $$
  select p.id, p.created_at
    from public.posts p
   where auth.uid() is not null
     and p.durum = 'hazir'
     and p.archived_at is null
     and (p_oncesi is null or p.created_at < p_oncesi)
     and sosyal_gizli.paylasim_gorunur(p.id)
     and (
       p.author_id = auth.uid()
       or p.kitle = 'resmi'
       or (p.kitle = 'sirket' and exists (
             select 1 from public.takipler t
              where t.takipci_id = auth.uid() and t.hedef_id = p.author_id))
       or (p.kitle in ('baglantilarim', 'alan-toplulugum') and sosyal_gizli.ayni_mesleki_alanda(p.author_id))
     )
   order by p.created_at desc, p.id desc
   limit least(greatest(coalesce(p_adet, 20), 1), 50)
$$;
revoke all on function public.akis_paylasimlari(integer, timestamptz) from public, anon;
grant execute on function public.akis_paylasimlari(integer, timestamptz) to authenticated;
