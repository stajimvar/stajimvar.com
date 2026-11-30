/*
  AÇIK DÖNEM (30 Kasım 2026)

  Ana sayfanın dönem seçeneklerinde "Yaz 2026 (3)" ve "Yıl boyu (4)"
  duruyordu. İkisi de doğru değildi:
    - 'All Year' kaynaktan gelmiyor: sütunun varsayılanı ve şirket formu
      dönem sormadan onu yazıyor (src/lib/ilan-formu.mjs). Dönem sayılmıyor.
    - "Yaz 2026" 30 Kasım'da açık bir dönem değil. Dönemi bitmiş ilan
      yalnız son başvurusu gelecekteyse dönem seçeneğinde sayılıyor.
  Kural src/lib/staj-turu.mjs `acikDonem` ile aynı; bitiş günleri
  `donemBitisi` ile aynı. `ilan_sayaclari()`nin geri kalanı
  20270130010000'deki tanımın AYNISI.
*/

create or replace function public.donem_bitisi(p_term text)
returns date language sql immutable set search_path = public, pg_temp
as $$
  select case
    when p_term ~ '^Summer [0-9]{4}$' then make_date(right(p_term, 4)::int, 9, 30)
    when p_term ~ '^(Fall|Long-term) [0-9]{4}$' then make_date(right(p_term, 4)::int, 12, 31)
  end
$$;
revoke all on function public.donem_bitisi(text) from public, anon, authenticated;

create or replace function public.ilan_sayaclari()
returns jsonb language sql stable security definer set search_path = public, pg_temp
as $$
  with acik as (
    select l.*
      from public.listings l
     where l.status = 'published'
       and (l.application_deadline is null
            or l.application_deadline >= (now() at time zone 'Europe/Istanbul')::date)
  ),
  tr as (select * from acik where country_code = 'TR')
  select jsonb_build_object(
    'acik',             (select count(*) from acik),
    'turkiye',          (select count(*) from tr),
    'yurtdisi',         (select count(*) from acik where country_code is not null and country_code <> 'TR'),
    'ulkesiz',          (select count(*) from acik where country_code is null),
    'iller',            coalesce((select jsonb_agg(jsonb_build_object('il', il, 'adet', adet) order by adet desc, il)
                                    from (select il, count(*) adet from tr where il is not null group by il) x), '[]'::jsonb),
    'konumOkunamayan',  (select count(*) from tr where konum_durumu = 'okunamadi'),
    'konumBos',         (select count(*) from tr where konum_durumu = 'bos'),
    'sirket',           (select count(distinct company_id) from acik),
    'sirketTurkiye',    (select count(distinct company_id) from tr),
    'kontrolEdilen',    (select count(source_verified_at) from acik),
    'kontrolEdilenTurkiye', (select count(source_verified_at) from tr),
    'sonKontrol',       (select max(source_verified_at) from acik),
    'sonKontrolTurkiye', (select max(source_verified_at) from tr),
    'uzaktan',          (select count(*) from acik where work_type = 'Remote'),
    'hibrit',           (select count(*) from acik where work_type = 'Hybrid'),
    'ucretliBelirten',  (select count(*) from acik where is_paid is true),
    'son30Gun',         (select count(*) from acik where created_at >= now() - interval '30 days'),
    'ulkeler',          coalesce((select jsonb_agg(jsonb_build_object('kod', country_code, 'adet', adet) order by adet desc, country_code)
                                    from (select country_code, count(*) adet from acik
                                           where country_code is not null and country_code <> 'TR'
                                           group by country_code) x), '[]'::jsonb),
    'sirketler',        coalesce((select jsonb_agg(jsonb_build_object('ad', ad, 'adet', adet) order by adet desc, ad)
                                    from (select c.name ad, count(*) adet from acik a
                                            join public.companies c on c.id = a.company_id
                                           group by c.name order by count(*) desc, c.name limit 10) x), '[]'::jsonb),
    'alanlar',          coalesce((select jsonb_agg(jsonb_build_object('ad', ad, 'adet', adet) order by adet desc, ad)
                                    from (select s.ad, count(*) adet from acik a
                                           cross join lateral unnest(a.alan_idleri) as x(alan_id)
                                           join public.sectors s on s.id = x.alan_id and s.aktif
                                          group by s.ad order by count(*) desc, s.ad limit 8) y), '[]'::jsonb),
    /*
      Dönem: yalnız kaynakta açıkça bilinen VE hâlâ açık olan (lib/staj-turu
      acikDonem). 'All Year' hiçbir ilanda kaynaktan gelmiyor (varsayılan;
      şirket formu da onu kendiliğinden yazıyor): sayılmıyor. Dönemi bitmiş
      ilan ("Summer 2026" → 30 Eylül 2026) yalnız son başvurusu gelecekteyse
      sayılıyor. Etiket JS'te (donemEtiketi).
    */
    'donemler',         coalesce((select jsonb_agg(jsonb_build_object('term', term, 'adet', adet) order by adet desc, term)
                                    from (select term::text term, count(*) adet from tr
                                           where term::text <> 'All Year'
                                             and (public.donem_bitisi(term::text) is null
                                                  or public.donem_bitisi(term::text) >= (now() at time zone 'Europe/Istanbul')::date
                                                  or application_deadline >= (now() at time zone 'Europe/Istanbul')::date)
                                           group by term::text) x), '[]'::jsonb),
    'hesaplandi',       now()
  )
$$;

revoke all on function public.ilan_sayaclari() from public;
grant execute on function public.ilan_sayaclari() to anon, authenticated, service_role;

revoke all on function public.ilan_sayaclari() from public;
grant execute on function public.ilan_sayaclari() to anon, authenticated, service_role;
comment on function public.ilan_sayaclari() is
  'Tek sayaç: açık ilan (yayında + son başvurusu geçmemiş), Türkiye/yurt dışı/ülkesi belirsiz, il dağılımı, şirket, son kontrol ve rapor sayıları. Dönem yalnız kaynakta açık ve hâlâ açıksa. Herkese açık; yalnız toplam döner.';
