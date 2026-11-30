/*
  İLAN İÇİN ŞİRKET PROFİLİ ZORUNLU (30 Kasım 2026)

  Şirket hesabıyla açılan ilan, şirket profilinde logo, sektör, konum ve
  "şirket hakkında" dolu değilse yayına çıkamıyor. Arayüz yeni ilan
  formunu zaten açmıyor (src/lib/ilan-icin-profil.mjs, aynı dört alan);
  bu kural formu atlayan isteği de durduruyor.

  NASIL: 20261213010000'deki desenle aynı. Var olan kural işlevi
  `ilan_kontrol_kurallari_ulke` adıyla saklanıyor, yeni
  `ilan_kontrol_kurallari` onu çağırıp şirket alanlarını ekliyor. Eksik
  alan "düzeltme" gerekçesi oluyor; `alan` formdaki bir alana denk
  gelmediği için şirkete genel satır olarak, ne yapacağıyla birlikte
  gösteriliyor.

  YALNIZ İŞVEREN İLANI: otomasyonun ve yöneticinin eklediği ilanlar bu
  kurallardan geçmiyor; yine de `origin` koşulu açıkça yazıldı.

  Var olan yayındaki ilanlar kendiliğinden kapanmıyor. Kural, ilan
  yayına gönderildiğinde ya da yayındaki ilan düzenlendiğinde çalışıyor;
  o anda profil eksikse değişiklik bekliyor, canlı sürüm yayında kalıyor.
*/

do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'ilan_kontrol_kurallari_ulke'
  ) then
    alter function public.ilan_kontrol_kurallari(public.listings) rename to ilan_kontrol_kurallari_ulke;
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
  sonuc       jsonb := public.ilan_kontrol_kurallari_ulke(l);
  duzeltmeler jsonb := coalesce(sonuc -> 'duzeltmeler', '[]'::jsonb);
  s           record;
begin
  if l.origin::text = 'employer_posted' then
    select logo_url, industry, location, description
      into s
      from public.companies
     where id = l.company_id;

    if btrim(coalesce(s.logo_url, '')) = '' then
      duzeltmeler := duzeltmeler || jsonb_build_object('alan', 'sirket_profili', 'kural', 'sirket.logo',
        'mesaj', 'Şirket profiline logonu ekle (Şirketim → Profili düzenle).');
    end if;
    if btrim(coalesce(s.industry, '')) = '' then
      duzeltmeler := duzeltmeler || jsonb_build_object('alan', 'sirket_profili', 'kural', 'sirket.sektor',
        'mesaj', 'Şirket profiline sektörü yaz (Şirketim → Profili düzenle).');
    end if;
    if btrim(coalesce(s.location, '')) = '' then
      duzeltmeler := duzeltmeler || jsonb_build_object('alan', 'sirket_profili', 'kural', 'sirket.konum',
        'mesaj', 'Şirket profiline konumu yaz (Şirketim → Profili düzenle).');
    end if;
    if btrim(coalesce(s.description, '')) = '' then
      duzeltmeler := duzeltmeler || jsonb_build_object('alan', 'sirket_profili', 'kural', 'sirket.hakkinda',
        'mesaj', 'Şirket profilinde "Şirket hakkında" bölümünü doldur (Şirketim → Profili düzenle).');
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
revoke all on function public.ilan_kontrol_kurallari_ulke(public.listings) from public, anon, authenticated;

/* Kural değişti: sonuç önbelleği sürümle anahtarlı (20261120010000, not). */
create or replace function public.ilan_kontrol_kural_surumu()
returns text language sql immutable set search_path = public, pg_temp
as $$ select 'ilan-kontrol-4 (2026-11-30)'::text $$;
