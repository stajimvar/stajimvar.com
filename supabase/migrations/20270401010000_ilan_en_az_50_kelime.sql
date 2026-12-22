/*
  İŞVEREN İLANI EN AZ 50 KELİME (22 Aralık 2026)

  Kullanıcı isteği: "bundan sonra da ilan girerken 50 harf sınırı koyarız".
  Sınır HARF değil KELİME: site 50 kelimenin altındaki ilanı `noindex`
  yapıyor ve haritaya koymuyor (src/lib/ilan-kelime-sayisi.mjs, 24 Kasım
  2026). 200 karakterlik alt sınır iki cümlelik ilana izin veriyordu;
  Yerliimalat'ın 21 Aralık'ta açtığı beş ilan 26–27 kelimeydi ve hiçbiri
  Google'a girmedi. 50 harf (~7 kelime) bunu düzeltmezdi.

  Form aynı kuralı kayıttan önce uyguluyor (src/lib/ilan-formu.mjs →
  ilanSorunlari). Bu göç formu atlayan isteği de durduruyor.

  NASIL: 20270129010000'deki desenle aynı. Var olan kural işlevi
  `ilan_kontrol_kurallari_profil` adıyla saklanıyor, yeni
  `ilan_kontrol_kurallari` onu çağırıp kelime kuralını ekliyor. Eksikse
  iş tanımı alanına "düzeltme" gerekçesi düşüyor; karakter alt sınırının
  ("en az 200 karakter") gerekçesi varsa onun yerine geçiyor, şirket aynı
  alanda iki benzer cümle görmesin.

  SAYIM SEO KURALIYLA AYNI: açıklama + sorumluluklar + aranan beceriler,
  HTML etiketleri atılmış, boşlukla ayrılan her parça bir kelime.

  KAPSAM — YALNIZ İŞVEREN İLANI, YALNIZ GÖNDERİMDE VE DÜZENLEMEDE:
    - Toplama hattının (`scraped`) ve yöneticinin (`manual`) ilanları bu
      kontrolden hiç geçmiyor; yine de `origin` koşulu açıkça yazıldı.
    - Var olan satırlara dokunulmuyor, yayındaki ilan kapanmıyor. Kural
      ilan yayına gönderildiğinde ya da yayındaki ilan düzenlendiğinde
      çalışıyor; o anda 50 kelimenin altındaysa değişiklik bekliyor, canlı
      sürüm yayında kalıyor (20261120010000'in akışı).
    - Taslak kaydı kontrol İSTEMİYOR; taslak herkese açık değil.
*/

/* Eşik — src/lib/ilan-kelime-sayisi.mjs INCE_ILAN_ESIGI ile AYNI. */
create or replace function public.ilan_kelime_en_az()
returns integer language sql immutable set search_path = public, pg_temp
as $$ select 50 $$;

create or replace function public.ilan_kelime_sayisi(p_aciklama text, p_gorevler text[], p_beceriler text[])
returns integer
language sql
immutable
set search_path = public, pg_temp
as $$
  with m as (
    select btrim(
             regexp_replace(
               regexp_replace(
                 regexp_replace(
                   concat_ws(' ', p_aciklama, array_to_string(p_gorevler, ' '), array_to_string(p_beceriler, ' ')),
                   '<[^>]+>', ' ', 'g'),
                 '&(nbsp|#160|#xa0);', ' ', 'gi'),
               '[\s\u00a0]+', ' ', 'g')) as t
  )
  select case when t = '' then 0 else coalesce(array_length(regexp_split_to_array(t, ' '), 1), 0) end
    from m
$$;

do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'ilan_kontrol_kurallari_profil'
  ) then
    alter function public.ilan_kontrol_kurallari(public.listings) rename to ilan_kontrol_kurallari_profil;
  end if;
end $$;

create or replace function public.ilan_kontrol_kurallari(l public.listings)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  sonuc       jsonb := public.ilan_kontrol_kurallari_profil(l);
  duzeltmeler jsonb := coalesce(sonuc -> 'duzeltmeler', '[]'::jsonb);
  kelime      integer;
begin
  if l.origin::text = 'employer_posted' then
    kelime := public.ilan_kelime_sayisi(l.description, l.responsibilities, l.required_skills);
    if kelime < public.ilan_kelime_en_az() then
      /* Karakter alt sınırının gerekçesi bunun içinde kalıyor; üst sınırınki kalıyor. */
      select coalesce(jsonb_agg(e), '[]'::jsonb)
        into duzeltmeler
        from jsonb_array_elements(duzeltmeler) e
       where not (e ->> 'kural' = 'zorunlu.aciklama' and e ->> 'mesaj' like 'İş tanımı en az %');

      duzeltmeler := duzeltmeler || jsonb_build_object('alan', 'description', 'kural', 'zorunlu.kelime',
        'mesaj', format('İş tanımı en az %s kelime olmalı (şu an %s). Stajyerin yapacağı görevleri, '
                        'aranan becerileri ve kullanılacak programları madde madde ekle.',
                        public.ilan_kelime_en_az(), kelime));
    end if;
  end if;

  return sonuc || jsonb_build_object(
    'duzeltmeler', duzeltmeler,
    'karar', case
      when jsonb_array_length(duzeltmeler) > 0 then 'duzeltme'
      else sonuc ->> 'karar'
    end
  );
end;
$$;

revoke all on function public.ilan_kontrol_kurallari(public.listings) from public, anon, authenticated;
revoke all on function public.ilan_kontrol_kurallari_profil(public.listings) from public, anon, authenticated;
revoke all on function public.ilan_kelime_en_az() from public, anon, authenticated;
revoke all on function public.ilan_kelime_sayisi(text, text[], text[]) from public, anon, authenticated;

/* Kural değişti: sonuç önbelleği sürümle anahtarlı (20261120010000, not). */
create or replace function public.ilan_kontrol_kural_surumu()
returns text language sql immutable set search_path = public, pg_temp
as $$ select 'ilan-kontrol-5 (2026-12-22)'::text $$;
