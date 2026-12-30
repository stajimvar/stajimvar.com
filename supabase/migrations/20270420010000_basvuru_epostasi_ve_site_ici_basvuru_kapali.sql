/*
  ÜYELİKSİZ MODEL: İLANDA BAŞVURU E-POSTASI, SİTE İÇİ BAŞVURU KAPALI
  (30 Aralık 2026, kullanıcı kararı)

  1. ilan_basvuru_epostalari
     Şirketin gönderdiği ilanda adayın yazacağı KURUMSAL adres. Herkese açık
     gösterilmek için veriliyor; yalnız yayındaki ilanınki okunuyor. Yazma
     yalnız yönetici. Ayrı tablo: listings kolon yetkileri ve katalog
     sözleşmesi değişmiyor.

  2. site_ici_basvuru_acik()
     Arayüzdeki SITE_ICI_BASVURU_ACIK ayarının sunucu karşılığı. Öğrencinin
     kendi eklediği internal / email_application başvurusu reddediliyor;
     açık kalmış eski sekme ya da eski uygulama da gönderemiyor. Var olan
     başvurular ve durumları etkilenmiyor.

  GERİ ALMA
    Başvuruyu yeniden açmak için işlevi `select true` ile değiştirmek yeterli.
    drop trigger if exists site_ici_basvuru_kapisi on public.applications;
    drop function if exists public.site_ici_basvuru_kapisi();
    drop function if exists public.site_ici_basvuru_acik();
    drop table if exists public.ilan_basvuru_epostalari;
*/

create table if not exists public.ilan_basvuru_epostalari (
  listing_id uuid primary key references public.listings(id) on delete cascade,
  eposta text not null check (
    length(eposta) <= 254 and eposta = lower(btrim(eposta))
    and eposta ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  ),
  guncellendi_at timestamptz not null default now()
);
comment on table public.ilan_basvuru_epostalari is
  'Şirketin ilanda herkese açık gösterilmesini istediği başvuru e-postası.';

alter table public.ilan_basvuru_epostalari enable row level security;
revoke all on public.ilan_basvuru_epostalari from public, anon, authenticated;
grant select on public.ilan_basvuru_epostalari to anon, authenticated;
grant insert, update, delete on public.ilan_basvuru_epostalari to authenticated;

create policy "yayindaki ilanin epostasi okunur" on public.ilan_basvuru_epostalari
  for select to anon, authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.status = 'published'));
create policy "yonetici epostayi yonetir" on public.ilan_basvuru_epostalari
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.site_ici_basvuru_acik()
returns boolean language sql stable set search_path = public, pg_temp
as $$ select false $$;
revoke all on function public.site_ici_basvuru_acik() from public, anon, authenticated;

create or replace function public.site_ici_basvuru_kapisi()
returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if new.application_method::text in ('internal', 'email_application')
     and auth.uid() is not null and auth.uid() = new.student_id
     and not public.site_ici_basvuru_acik() then
    raise exception 'StajımVar üzerinden başvuru alınmıyor.'
      using errcode = 'P0001', hint = 'site_ici_basvuru_kapisi';
  end if;
  return new;
end;
$$;
revoke all on function public.site_ici_basvuru_kapisi() from public, anon, authenticated;

drop trigger if exists site_ici_basvuru_kapisi on public.applications;
create trigger site_ici_basvuru_kapisi before insert on public.applications
  for each row execute function public.site_ici_basvuru_kapisi();
