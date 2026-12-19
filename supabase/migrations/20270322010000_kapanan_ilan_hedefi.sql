/*
  KAPANAN İLANIN YÖNLENDİRME HEDEFİ (19 Aralık 2026)

  Kapanan ilanın adresi 9 Kasım'dan beri 410 dönüyor. Search Console bunları
  "Bulunamadı (404)" altında sayıyor (19 Aralık: 118 adres, örneklerin hepsi
  kaldırılan /ilan/ sayfaları) ve eski bağlantıyla gelen ziyaretçi boş bir
  hata sayfası görüyor. Artık kenar (src/lib/seo/kenar-ilan.mjs) kapanan
  ilanı kalıcı olarak ilgili sayfaya yönlendiriyor: şirketin açık ilanı
  varsa şirket sayfası, yoksa ilin şehir sayfası, o da yoksa /staj-ilanlari.

  Kenar anonim anahtarla okuyor ve satır politikası yalnız yayındaki ilanı
  açıyor. Bu fonksiyon kapanan ilan için YALNIZ hedefi seçmeye yetecek
  alanları veriyor: şirket adresi, il, şehir metni, ülke kodu ve şirketin
  açık ilan sayısı. Başlık, açıklama, başvuru bağlantısı ya da kimlik
  dönmüyor. Bunların hepsi ilan yayındayken zaten herkese açıktı.

  Yalnız `closed` ve `archived`. Taslak (`draft`) hiç dönmüyor: taslak ile
  hiç olmamış adres aynı cevabı alıyor (410), var-yok bilgisi sızmıyor.
  Önek birden fazla kayda uyuyorsa da boş: hangi ilan olduğu belli değil.
*/

create or replace function public.kapanan_ilan_hedefi(p_kimlik text)
returns table (
  sirket_slug text,
  il text,
  city text,
  country_code text,
  sirket_acik_ilan integer
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with girdi as (
    select lower(p_kimlik) as k
    where lower(coalesce(p_kimlik, '')) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?$'
  ),
  aday as (
    select l.id, l.status, l.company_id, l.il, l.city, l.country_code
    from public.listings l, girdi g
    where case
      when length(g.k) = 36 then l.id = g.k::uuid
      else l.id between (g.k || '-0000-0000-0000-000000000000')::uuid
                    and (g.k || '-ffff-ffff-ffff-ffffffffffff')::uuid
    end
  ),
  tek as (
    select * from aday
    where (select count(*) from aday) = 1
      and status in ('closed', 'archived')
  )
  select
    c.slug,
    t.il,
    t.city,
    t.country_code,
    (
      select count(*)::integer
      from public.listings o
      where o.company_id = t.company_id
        and o.status = 'published'
        and (o.application_deadline is null
             or o.application_deadline >= (now() at time zone 'Europe/Istanbul')::date)
    )
  from tek t
  left join public.companies c on c.id = t.company_id;
$$;

comment on function public.kapanan_ilan_hedefi(text) is
  'Kapanan/arşivlenen ilanın yönlendirme hedefi için şirket adresi, il, şehir, ülke ve şirketin açık ilan sayısı. Taslak ve belirsiz önek boş döner. Kenar: src/lib/seo/kenar-ilan.mjs.';

revoke all on function public.kapanan_ilan_hedefi(text) from public;
grant execute on function public.kapanan_ilan_hedefi(text) to anon, authenticated, service_role;
