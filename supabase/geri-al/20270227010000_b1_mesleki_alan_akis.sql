-- GERİ ALMA: 20270227010000_b1_mesleki_alan_akis.sql
-- Göç klasöründe DEĞİL: CI bunu çalıştırmaz. Gerekirse yönetici elle,
-- tek işlem içinde çalıştırır. Eski tanımlar canlıdan (8 Aralık 2026) alındı.
-- Veri değişmediği için yalnız fonksiyonlar geri yükleniyor.
begin;

drop function if exists public.akis_paylasimlari(integer, timestamptz);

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
                or (p.kitle = 'alan-toplulugum' and sosyal_gizli.ayni_toplulukta(auth.uid(), p.author_id))
              )
            )
          )
        )
      )
  )
$$;

drop function if exists sosyal_gizli.ayni_mesleki_alanda(uuid);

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
$$;

commit;
