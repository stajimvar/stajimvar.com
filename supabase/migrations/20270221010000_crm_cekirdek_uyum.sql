/*
  CRM ÇEKİRDEĞİ VE HUKUKİ UYUM (7 Aralık 2026)

  Yönetim panelinde şirket ilişkileri (CRM) ve ticari iletişim / KVKK uyum
  takibi. Bu göç E-POSTA GÖNDERMİYOR ve gönderim altyapısı kurmuyor:
  toplu ticari e-posta, hukuki kontroller ve yönetici onayı tamamlanana
  kadar pasif (yönetici talimatı). Gmail bağlantısı ve kampanyalar sonraki
  aşama.

  MEVCUT SİSTEME DOKUNMUYOR
    companies, company_members, company_claims, sirket_talepleri, listings
    yalnız OKUNUYOR (platform eşleşmesi ve ilan sayıları). Bu tablolara
    tetikleyici, kolon ya da veri eklenmiyor. Mevcut 280 şirket kaydı
    aynen duruyor. CRM'e aktarım yöneticinin düğmesiyle (crm_platform_aktar)
    ve tekrarlansa da mükerrer üretmiyor. Kurucu şirketleri aktarılmıyor.

  TABLOLAR (hepsi yalnız yönetici, satır güvenliği açık)
    crm_companies        hedef şirket ve şirketin KURUMSAL adresleri
    crm_contacts         kişiler (İK yetkilisi vb.) — kişisel veri, ayrı tablo
    crm_tasks, crm_notes görev ve not
    crm_activity_logs    işlem geçmişi (yalnız tetikleyici yazar)
    crm_suppressions     merkezi engelleme listesi (adres ya da alan adı)
    crm_opt_out_requests ret bildirimleri ve 3 iş günü takibi
    crm_kvkk_requests    silme, düzeltme, itiraz, bilgi talepleri

  HUKUKİ SINIRLAR
    Alıcı sınıfı varsayılanı "doğrulanmadı". Kişi (çalışan) hiçbir zaman
    otomatik tacir sayılmıyor. Tacir/esnaf istisnası kendiliğinden
    uygulanmıyor: statü kanıtı ve İYS değerlendirmesi yönetici tarafından
    girilmeden kayıt "kontrolleri tamamlanmış" sayılmıyor. İYS ile
    entegrasyon YOK, İYS durumu elle girilen bir değerlendirme. Uygunluk
    işlevi hukuki uygunluğu garanti etmiyor, yalnız girilen kayıtların
    eksiksiz olduğunu söylüyor.
    3 iş günü hesabında hafta sonu atlanıyor, resmî tatiller hesaba
    katılmıyor (yönetici ekranda bunu görüyor).

  GERİ ALMA
    drop table if exists public.crm_kvkk_requests, public.crm_opt_out_requests,
      public.crm_suppressions, public.crm_activity_logs, public.crm_notes,
      public.crm_tasks, public.crm_contacts, public.crm_companies cascade
    ve aşağıdaki crm_ işlevleri
*/

/* --------------------------------------------------------- yardımcılar */

create or replace function public.crm_alan_adi(p_adres text)
returns text
language sql immutable
set search_path = public, pg_temp
as $$
  select nullif(
    regexp_replace(
      regexp_replace(
        regexp_replace(lower(btrim(coalesce(p_adres, ''))), '^[a-z]+://', ''),
        '^www\.', ''),
      '[/?#:].*$', ''),
    '');
$$;

create or replace function public.crm_eposta_alan_adi(p_eposta text)
returns text
language sql immutable
set search_path = public, pg_temp
as $$
  select nullif(lower(split_part(btrim(coalesce(p_eposta, '')), '@', 2)), '');
$$;

/* Hafta sonunu atlayarak iş günü ekler. Resmî tatiller dahil değil. */
create or replace function public.crm_is_gunu_ekle(p_bas timestamptz, p_gun integer)
returns timestamptz
language plpgsql immutable
set search_path = public, pg_temp
as $$
declare
  t timestamptz := p_bas;
  kalan integer := p_gun;
begin
  while kalan > 0 loop
    t := t + interval '1 day';
    if extract(isodow from (t at time zone 'Europe/Istanbul')) < 6 then
      kalan := kalan - 1;
    end if;
  end loop;
  return t;
end;
$$;

/* ------------------------------------------------------------- tablolar */

create table if not exists public.crm_companies (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid references public.companies(id) on delete set null,
  ad               text not null,
  sektor           text,
  web_sitesi       text,
  alan_adi         text generated always as (public.crm_alan_adi(web_sitesi)) stored,
  genel_eposta     text,
  ik_eposta        text,
  telefon          text,
  sehir            text,
  linkedin_url     text,
  buyukluk         text,
  calisan_sayisi   text,
  aciklama         text,
  kaynak           text,
  notlar           text,
  asama            text not null default 'yeni',
  /* Şirket (kurumsal adresler) için hukuki sınıf ve İYS değerlendirmesi. */
  alici_sinifi     text not null default 'dogrulanmadi',
  statu_kaniti     text,
  statu_dogrulandi_at timestamptz,
  iys_durumu       text not null default 'kontrol_yapilmadi',
  iys_notu         text,
  iys_kontrol_at   timestamptz,
  onay_kaniti      text,
  onay_at          timestamptz,
  arsiv_at         timestamptz,
  created_by       uuid default auth.uid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint crm_companies_ad check (char_length(btrim(ad)) between 2 and 200),
  constraint crm_companies_asama check (asama in (
    'yeni', 'arastiriliyor', 'iletisime_hazir', 'ilk_eposta_gonderildi', 'yanit_bekleniyor',
    'olumlu_donus', 'gorusme_planlandi', 'is_birligi_gorusmesinde', 'platforma_kayit_oldu',
    'ilan_yayinladi', 'olumsuz_donus', 'sonra_tekrar', 'iletisim_istemiyor')),
  constraint crm_companies_sinif check (alici_sinifi in ('tacir', 'esnaf', 'gercek_kisi', 'dogrulanmadi')),
  constraint crm_companies_iys check (iys_durumu in (
    'kontrol_yapilmadi', 'iys_dogrulandi', 'istisna_degerlendirildi', 'onay_gerekli', 'ret_alindi', 'gonderim_engellendi')),
  constraint crm_companies_eposta check (genel_eposta is null or genel_eposta ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  constraint crm_companies_ik_eposta check (ik_eposta is null or ik_eposta ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

create unique index if not exists crm_companies_alan_adi_tek on public.crm_companies (alan_adi) where alan_adi is not null;
create unique index if not exists crm_companies_eposta_tek on public.crm_companies (lower(genel_eposta)) where genel_eposta is not null;
create unique index if not exists crm_companies_platform_tek on public.crm_companies (company_id) where company_id is not null;
create index if not exists crm_companies_asama_i on public.crm_companies (asama) where arsiv_at is null;

create table if not exists public.crm_contacts (
  id               uuid primary key default gen_random_uuid(),
  crm_company_id   uuid not null references public.crm_companies(id) on delete cascade,
  ad               text not null,
  pozisyon         text,
  eposta           text,
  /* Şirketin ortak adresi mi, belirli bir çalışanın iş adresi mi. */
  eposta_turu      text not null default 'kisisel_is',
  telefon          text,
  linkedin_url     text,
  veri_kaynagi     text not null,
  hukuki_dayanak   text not null default 'mesru_menfaat',
  aydinlatma_durumu text not null default 'yapilmadi',
  aydinlatma_at    timestamptz,
  alici_sinifi     text not null default 'dogrulanmadi',
  statu_kaniti     text,
  iys_durumu       text not null default 'kontrol_yapilmadi',
  iys_notu         text,
  iys_kontrol_at   timestamptz,
  onay_kaniti      text,
  onay_at          timestamptz,
  itiraz_at        timestamptz,
  created_by       uuid default auth.uid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint crm_contacts_ad check (char_length(btrim(ad)) between 2 and 120),
  constraint crm_contacts_eposta check (eposta is null or eposta ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  constraint crm_contacts_tur check (eposta_turu in ('kurumsal_genel', 'kisisel_is')),
  constraint crm_contacts_kaynak check (char_length(btrim(veri_kaynagi)) between 2 and 300),
  constraint crm_contacts_dayanak check (hukuki_dayanak in ('mesru_menfaat', 'acik_riza', 'sozlesme', 'belirlenmedi')),
  constraint crm_contacts_aydinlatma check (aydinlatma_durumu in ('yapilmadi', 'yapildi', 'gerekmiyor')),
  constraint crm_contacts_sinif check (alici_sinifi in ('tacir', 'esnaf', 'gercek_kisi', 'dogrulanmadi')),
  constraint crm_contacts_iys check (iys_durumu in (
    'kontrol_yapilmadi', 'iys_dogrulandi', 'istisna_degerlendirildi', 'onay_gerekli', 'ret_alindi', 'gonderim_engellendi'))
);

create unique index if not exists crm_contacts_eposta_tek on public.crm_contacts (lower(eposta)) where eposta is not null;
create index if not exists crm_contacts_sirket_i on public.crm_contacts (crm_company_id);

create table if not exists public.crm_tasks (
  id               uuid primary key default gen_random_uuid(),
  crm_company_id   uuid references public.crm_companies(id) on delete cascade,
  baslik           text not null,
  aciklama         text,
  son_tarih        date,
  oncelik          text not null default 'orta',
  durum            text not null default 'bekliyor',
  tamamlandi_at    timestamptz,
  created_by       uuid default auth.uid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint crm_tasks_baslik check (char_length(btrim(baslik)) between 2 and 200),
  constraint crm_tasks_oncelik check (oncelik in ('dusuk', 'orta', 'yuksek')),
  constraint crm_tasks_durum check (durum in ('bekliyor', 'devam_ediyor', 'tamamlandi', 'iptal'))
);

create table if not exists public.crm_notes (
  id               uuid primary key default gen_random_uuid(),
  crm_company_id   uuid not null references public.crm_companies(id) on delete cascade,
  metin            text not null,
  created_by       uuid default auth.uid(),
  created_at       timestamptz not null default now(),
  constraint crm_notes_metin check (char_length(btrim(metin)) between 1 and 5000)
);

create table if not exists public.crm_activity_logs (
  id               bigserial primary key,
  crm_company_id   uuid references public.crm_companies(id) on delete set null,
  tur              text not null,
  ozet             text not null,
  ayrinti          jsonb not null default '{}'::jsonb,
  yapan            uuid,
  created_at       timestamptz not null default now()
);
create index if not exists crm_activity_sirket_i on public.crm_activity_logs (crm_company_id, created_at desc);

create table if not exists public.crm_suppressions (
  id               uuid primary key default gen_random_uuid(),
  eposta           text,
  alan_adi         text,
  neden            text not null,
  aciklama         text,
  created_by       uuid default auth.uid(),
  created_at       timestamptz not null default now(),
  constraint crm_suppressions_hedef check ((eposta is not null) <> (alan_adi is not null)),
  constraint crm_suppressions_neden check (neden in ('ret_bildirimi', 'kvkk_itiraz', 'hatali_adres', 'yonetici_karari'))
);
create unique index if not exists crm_suppressions_eposta_tek on public.crm_suppressions (lower(eposta)) where eposta is not null;
create unique index if not exists crm_suppressions_alan_tek on public.crm_suppressions (lower(alan_adi)) where alan_adi is not null;

create table if not exists public.crm_opt_out_requests (
  id               uuid primary key default gen_random_uuid(),
  eposta           text not null,
  kanal            text not null,
  alindi_at        timestamptz not null default now(),
  son_tarih        timestamptz not null,
  islendi_at       timestamptz,
  aciklama         text,
  created_by       uuid default auth.uid(),
  created_at       timestamptz not null default now(),
  constraint crm_optout_kanal check (kanal in ('eposta_yaniti', 'ret_baglantisi', 'telefon', 'diger'))
);

create table if not exists public.crm_kvkk_requests (
  id               uuid primary key default gen_random_uuid(),
  crm_contact_id   uuid references public.crm_contacts(id) on delete set null,
  eposta           text,
  tur              text not null,
  alindi_at        timestamptz not null default now(),
  son_tarih        timestamptz not null,
  durum            text not null default 'acik',
  sonuc            text,
  kapandi_at       timestamptz,
  created_by       uuid default auth.uid(),
  created_at       timestamptz not null default now(),
  constraint crm_kvkk_tur check (tur in ('silme', 'duzeltme', 'itiraz', 'bilgi')),
  constraint crm_kvkk_durum check (durum in ('acik', 'tamamlandi', 'reddedildi'))
);

/* ----------------------------------------------------------- güvenlik */

do $$
declare t text;
begin
  foreach t in array array['crm_companies', 'crm_contacts', 'crm_tasks', 'crm_notes', 'crm_activity_logs',
                           'crm_suppressions', 'crm_opt_out_requests', 'crm_kvkk_requests'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('drop policy if exists "yonetici" on public.%I', t);
    execute format('create policy "yonetici" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

grant select, insert, update, delete on public.crm_companies, public.crm_contacts, public.crm_tasks, public.crm_notes,
  public.crm_suppressions, public.crm_opt_out_requests, public.crm_kvkk_requests to authenticated;
/* İşlem geçmişini yalnız tetikleyiciler yazar, yönetici okur. */
grant select on public.crm_activity_logs to authenticated;

/* -------------------------------------------------------- tetikleyiciler */

create or replace function public.crm_guncellendi()
returns trigger language plpgsql set search_path = public, pg_temp
as $$ begin new.updated_at := now(); return new; end; $$;

drop trigger if exists crm_companies_guncellendi on public.crm_companies;
create trigger crm_companies_guncellendi before update on public.crm_companies for each row execute function public.crm_guncellendi();
drop trigger if exists crm_contacts_guncellendi on public.crm_contacts;
create trigger crm_contacts_guncellendi before update on public.crm_contacts for each row execute function public.crm_guncellendi();
drop trigger if exists crm_tasks_guncellendi on public.crm_tasks;
create trigger crm_tasks_guncellendi before update on public.crm_tasks for each row execute function public.crm_guncellendi();

create or replace function public.crm_kayit(p_sirket uuid, p_tur text, p_ozet text, p_ayrinti jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public, pg_temp
as $$
  insert into public.crm_activity_logs (crm_company_id, tur, ozet, ayrinti, yapan)
  values (p_sirket, p_tur, p_ozet, coalesce(p_ayrinti, '{}'::jsonb), auth.uid());
$$;
revoke all on function public.crm_kayit(uuid, text, text, jsonb) from public, anon, authenticated;

create or replace function public.crm_sirket_izi()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    perform public.crm_kayit(new.id, 'sirket_eklendi', 'Şirket CRM''e eklendi', jsonb_build_object('kaynak', new.kaynak));
  elsif tg_op = 'UPDATE' then
    if new.asama is distinct from old.asama then
      perform public.crm_kayit(new.id, 'asama_degisti', 'Aşama değişti', jsonb_build_object('eski', old.asama, 'yeni', new.asama));
    end if;
    if (new.arsiv_at is null) is distinct from (old.arsiv_at is null) then
      perform public.crm_kayit(new.id, case when new.arsiv_at is null then 'arsivden_cikti' else 'arsivlendi' end,
        case when new.arsiv_at is null then 'Arşivden çıkarıldı' else 'Arşivlendi' end);
    end if;
    if (new.alici_sinifi, new.iys_durumu, new.statu_kaniti, new.onay_kaniti)
       is distinct from (old.alici_sinifi, old.iys_durumu, old.statu_kaniti, old.onay_kaniti) then
      perform public.crm_kayit(new.id, 'uyum_degisti', 'Hukuki uyum bilgisi güncellendi',
        jsonb_build_object('sinif', new.alici_sinifi, 'iys', new.iys_durumu));
    end if;
  elsif tg_op = 'DELETE' then
    perform public.crm_kayit(null, 'sirket_silindi', 'Şirket silindi: ' || old.ad, jsonb_build_object('silinen_id', old.id));
    return old;
  end if;
  return new;
end;
$$;
drop trigger if exists crm_sirket_izi on public.crm_companies;
create trigger crm_sirket_izi after insert or update or delete on public.crm_companies for each row execute function public.crm_sirket_izi();

create or replace function public.crm_kisi_izi()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    perform public.crm_kayit(new.crm_company_id, 'kisi_eklendi', 'İletişim kişisi eklendi: ' || new.ad,
      jsonb_build_object('veri_kaynagi', new.veri_kaynagi));
  elsif tg_op = 'UPDATE' then
    if (new.alici_sinifi, new.iys_durumu, new.statu_kaniti, new.onay_kaniti, new.aydinlatma_durumu, new.itiraz_at)
       is distinct from (old.alici_sinifi, old.iys_durumu, old.statu_kaniti, old.onay_kaniti, old.aydinlatma_durumu, old.itiraz_at) then
      perform public.crm_kayit(new.crm_company_id, 'kisi_uyum_degisti', 'Kişinin uyum bilgisi güncellendi: ' || new.ad,
        jsonb_build_object('sinif', new.alici_sinifi, 'iys', new.iys_durumu, 'aydinlatma', new.aydinlatma_durumu));
    end if;
  elsif tg_op = 'DELETE' then
    /* Kişisel veri silindi, geçmişte ad tutulmuyor. */
    perform public.crm_kayit(old.crm_company_id, 'kisi_silindi', 'İletişim kişisi silindi');
    return old;
  end if;
  return new;
end;
$$;
drop trigger if exists crm_kisi_izi on public.crm_contacts;
create trigger crm_kisi_izi after insert or update or delete on public.crm_contacts for each row execute function public.crm_kisi_izi();

create or replace function public.crm_gorev_not_izi()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if tg_table_name = 'crm_notes' then
    perform public.crm_kayit(new.crm_company_id, 'not_eklendi', 'Not eklendi');
  elsif tg_op = 'INSERT' then
    perform public.crm_kayit(new.crm_company_id, 'gorev_eklendi', 'Görev eklendi: ' || new.baslik);
  elsif new.durum is distinct from old.durum then
    perform public.crm_kayit(new.crm_company_id, 'gorev_durumu', 'Görev ' || new.durum || ': ' || new.baslik);
  end if;
  return new;
end;
$$;
drop trigger if exists crm_not_izi on public.crm_notes;
create trigger crm_not_izi after insert on public.crm_notes for each row execute function public.crm_gorev_not_izi();
drop trigger if exists crm_gorev_izi on public.crm_tasks;
create trigger crm_gorev_izi after insert or update on public.crm_tasks for each row execute function public.crm_gorev_not_izi();

create or replace function public.crm_engel_izi()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  perform public.crm_kayit(null, 'engellendi', 'Engelleme listesine eklendi: ' || coalesce(new.eposta, '@' || new.alan_adi),
    jsonb_build_object('neden', new.neden));
  return new;
end;
$$;
drop trigger if exists crm_engel_izi on public.crm_suppressions;
create trigger crm_engel_izi after insert on public.crm_suppressions for each row execute function public.crm_engel_izi();

/* Ret ve KVKK taleplerinin son tarihi: ret 3 iş günü, KVKK 30 gün. */
create or replace function public.crm_son_tarih()
returns trigger language plpgsql set search_path = public, pg_temp
as $$
begin
  if tg_table_name = 'crm_opt_out_requests' then
    new.son_tarih := public.crm_is_gunu_ekle(new.alindi_at, 3);
  else
    new.son_tarih := new.alindi_at + interval '30 days';
  end if;
  return new;
end;
$$;
drop trigger if exists crm_ret_son_tarih on public.crm_opt_out_requests;
create trigger crm_ret_son_tarih before insert on public.crm_opt_out_requests for each row execute function public.crm_son_tarih();
drop trigger if exists crm_kvkk_son_tarih on public.crm_kvkk_requests;
create trigger crm_kvkk_son_tarih before insert on public.crm_kvkk_requests for each row execute function public.crm_son_tarih();

/* ------------------------------------------------------------ uygunluk */

/*
  Bir alıcının gönderim kontrol durumu. Sonuç "kontrolleri_tamam" ise
  girilen kayıtlar eksiksiz demek, hukuki uygunluk garantisi değil.
  Sıra: engel > hukuki kontrol > onay > İYS > KVKK.
*/
create or replace function public.crm_uygunluk(
  p_eposta text, p_eposta_turu text, p_sinif text, p_statu_kaniti text, p_iys text,
  p_onay_kaniti text, p_aydinlatma text, p_itiraz timestamptz)
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  nedenler text[] := '{}';
  durum text;
  kisisel boolean := p_eposta_turu = 'kisisel_is' or p_sinif = 'gercek_kisi';
begin
  if p_eposta is null then
    return jsonb_build_object('durum', 'adres_yok', 'nedenler', array['E-posta adresi yok']);
  end if;
  if exists (select 1 from public.crm_suppressions s
             where lower(s.eposta) = lower(p_eposta) or lower(s.alan_adi) = public.crm_eposta_alan_adi(p_eposta))
     or p_itiraz is not null or p_iys in ('ret_alindi', 'gonderim_engellendi') then
    return jsonb_build_object('durum', 'engelli', 'nedenler', array['Engelleme listesinde, ret ya da itiraz var']);
  end if;

  if p_sinif = 'dogrulanmadi' then nedenler := array_append(nedenler, 'Hukuki statü doğrulanmadı'); end if;
  if p_sinif in ('tacir', 'esnaf') and p_statu_kaniti is null then nedenler := array_append(nedenler, 'Tacir/esnaf statüsünün kanıtı girilmedi'); end if;
  if kisisel and p_onay_kaniti is null then nedenler := array_append(nedenler, 'Önceden onay gerekli (kişi / gerçek kişi)'); end if;
  if p_iys = 'onay_gerekli' and p_onay_kaniti is null then nedenler := array_append(nedenler, 'İYS değerlendirmesi: onay gerekli'); end if;
  if p_iys = 'kontrol_yapilmadi' then nedenler := array_append(nedenler, 'İYS kontrolü yapılmadı'); end if;
  if kisisel and coalesce(p_aydinlatma, 'yapilmadi') = 'yapilmadi' then nedenler := array_append(nedenler, 'KVKK aydınlatması yapılmadı'); end if;

  durum := case
    when cardinality(nedenler) = 0 then 'kontrolleri_tamam'
    when p_sinif = 'dogrulanmadi' or (p_sinif in ('tacir', 'esnaf') and p_statu_kaniti is null) then 'hukuki_kontrol_bekliyor'
    when (kisisel or p_iys = 'onay_gerekli') and p_onay_kaniti is null then 'onay_gerekli'
    when p_iys = 'kontrol_yapilmadi' then 'iys_bekliyor'
    else 'kvkk_eksik'
  end;
  return jsonb_build_object('durum', durum, 'nedenler', to_jsonb(nedenler));
end;
$$;
/* Yalnız iç kullanım: dışarıya açık olsaydı bir adresin engelli olup olmadığı sorgulanabilirdi. */
revoke all on function public.crm_uygunluk(text, text, text, text, text, text, text, timestamptz) from public, anon, authenticated;

/* ------------------------------------------------------ yönetici uçları */

create or replace function public.crm_yonetici_mi()
returns void language plpgsql stable security definer set search_path = public, pg_temp
as $$ begin if not public.is_admin() then raise exception 'Yetkisiz' using errcode = '42501'; end if; end; $$;
revoke all on function public.crm_yonetici_mi() from public, anon;
grant execute on function public.crm_yonetici_mi() to authenticated;

/* Şirket listesi: platform eşleşmesi, ilan sayıları, alıcı uygunluğu. */
create or replace function public.crm_sirket_listesi()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare sonuc jsonb;
begin
  perform public.crm_yonetici_mi();
  with platform as (
    select cc.id as crm_id,
      coalesce(cc.company_id, (
        select c.id from public.companies c
        where cc.alan_adi is not null and public.crm_alan_adi(c.website_url) = cc.alan_adi
        order by c.claimed_at nulls last limit 1)) as company_id,
      cc.company_id is null as tahmini
    from public.crm_companies cc
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', cc.id, 'ad', cc.ad, 'sektor', cc.sektor, 'webSitesi', cc.web_sitesi, 'alanAdi', cc.alan_adi,
      'genelEposta', cc.genel_eposta, 'ikEposta', cc.ik_eposta, 'telefon', cc.telefon, 'sehir', cc.sehir,
      'linkedinUrl', cc.linkedin_url, 'buyukluk', cc.buyukluk, 'calisanSayisi', cc.calisan_sayisi,
      'aciklama', cc.aciklama, 'kaynak', cc.kaynak, 'notlar', cc.notlar, 'asama', cc.asama,
      'aliciSinifi', cc.alici_sinifi, 'statuKaniti', cc.statu_kaniti, 'iysDurumu', cc.iys_durumu, 'iysNotu', cc.iys_notu,
      'onayKaniti', cc.onay_kaniti, 'arsiv', cc.arsiv_at is not null, 'olusturuldu', cc.created_at, 'guncellendi', cc.updated_at,
      'kisiSayisi', (select count(*) from public.crm_contacts k where k.crm_company_id = cc.id),
      'acikGorev', (select count(*) from public.crm_tasks t where t.crm_company_id = cc.id and t.durum in ('bekliyor', 'devam_ediyor')),
      'uygunluk', public.crm_uygunluk(coalesce(cc.ik_eposta, cc.genel_eposta), 'kurumsal_genel', cc.alici_sinifi, cc.statu_kaniti,
                                      cc.iys_durumu, cc.onay_kaniti, 'gerekmiyor', null),
      'platform', case when p.company_id is null then null else jsonb_build_object(
        'companyId', p.company_id, 'tahmini', p.tahmini,
        'ad', (select name from public.companies where id = p.company_id),
        'slug', (select slug from public.companies where id = p.company_id),
        'uyelik', (select min(m.created_at) from public.company_members m where m.company_id = p.company_id),
        'sahiplenildi', (select claimed_at from public.companies where id = p.company_id),
        'toplamIlan', (select count(*) from public.listings l where l.company_id = p.company_id),
        'aktifIlan', (select count(*) from public.listings l where l.company_id = p.company_id and l.status = 'published'),
        'kendiIlani', (select count(*) from public.listings l where l.company_id = p.company_id and l.origin::text = 'employer_posted'),
        'sonIlan', (select max(coalesce(l.posted_at, l.created_at)) from public.listings l where l.company_id = p.company_id)
      ) end
    ) order by cc.updated_at desc), '[]'::jsonb)
  into sonuc
  from public.crm_companies cc join platform p on p.crm_id = cc.id;
  return sonuc;
end;
$$;

create or replace function public.crm_kisi_listesi()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare sonuc jsonb;
begin
  perform public.crm_yonetici_mi();
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', k.id, 'sirketId', k.crm_company_id, 'sirket', c.ad, 'ad', k.ad, 'pozisyon', k.pozisyon, 'eposta', k.eposta,
      'epostaTuru', k.eposta_turu, 'telefon', k.telefon, 'linkedinUrl', k.linkedin_url, 'veriKaynagi', k.veri_kaynagi,
      'hukukiDayanak', k.hukuki_dayanak, 'aydinlatma', k.aydinlatma_durumu, 'aliciSinifi', k.alici_sinifi,
      'statuKaniti', k.statu_kaniti, 'iysDurumu', k.iys_durumu, 'iysNotu', k.iys_notu, 'onayKaniti', k.onay_kaniti,
      'itiraz', k.itiraz_at, 'olusturuldu', k.created_at, 'guncellendi', k.updated_at,
      'uygunluk', public.crm_uygunluk(k.eposta, k.eposta_turu, k.alici_sinifi, k.statu_kaniti, k.iys_durumu,
                                      k.onay_kaniti, k.aydinlatma_durumu, k.itiraz_at)
    ) order by c.ad, k.ad), '[]'::jsonb)
  into sonuc
  from public.crm_contacts k join public.crm_companies c on c.id = k.crm_company_id;
  return sonuc;
end;
$$;

/*
  Platformdaki şirketleri CRM'e aktarır (yönetici düğmesi). Mevcut
  `companies` kaydı DEĞİŞMİYOR. Zaten bağlı olan ya da alan adı CRM'de
  olan şirket atlanıyor, tekrarlanınca mükerrer oluşmuyor. Kurucu
  şirketleri aktarılmıyor. Aşama: üyesi varsa platforma_kayit_oldu,
  kendi ilanını açtıysa ilan_yayinladi, yoksa yeni.
*/
create or replace function public.crm_platform_aktar()
returns integer
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare n integer;
begin
  perform public.crm_yonetici_mi();
  insert into public.crm_companies (company_id, ad, sektor, web_sitesi, sehir, aciklama, kaynak, asama)
  select c.id, c.name, c.industry, c.website_url, c.location, c.description, 'StajımVar platformu',
    case
      when exists (select 1 from public.listings l where l.company_id = c.id and l.origin::text = 'employer_posted') then 'ilan_yayinladi'
      when exists (select 1 from public.company_members m where m.company_id = c.id) then 'platforma_kayit_oldu'
      else 'yeni'
    end
  from public.companies c
  where c.id <> all (array['32065e10-e4b8-4158-b136-c918c6b1ec05', 'c45398eb-0e72-4378-ab92-e6ae22b4e831',
                           'b06a206a-4b01-44d0-8f0a-4475dfeed18d', '1db9b3ef-93e6-4ab4-bb6a-e8d691e34adc']::uuid[])
    and not exists (select 1 from public.crm_companies cc where cc.company_id = c.id)
    and (public.crm_alan_adi(c.website_url) is null
         or not exists (select 1 from public.crm_companies cc where cc.alan_adi = public.crm_alan_adi(c.website_url)))
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end;
$$;

/*
  İçe aktarma ön izlemesi ve uygulaması. Satırlar: company_name, sector,
  website, email, hr_email, phone, city, linkedin_url, contact_name,
  contact_position, notes, source. p_uygula false iken hiçbir şey
  yazılmıyor, her satırın sonucu dönüyor.
*/
create or replace function public.crm_ice_aktar(p_satirlar jsonb, p_uygula boolean default false)
returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  r jsonb;
  i integer := 0;
  sonuc jsonb := '[]'::jsonb;
  durum text;
  nedenler text[];
  ad text; web text; alan text; ep text; ik text; kisi text; kaynak text;
  mevcut uuid;
  yeni_id uuid;
  gorulen_alan text[] := '{}';
  gorulen_eposta text[] := '{}';
  eklenen integer := 0;
begin
  perform public.crm_yonetici_mi();
  if jsonb_typeof(p_satirlar) <> 'array' or jsonb_array_length(p_satirlar) > 2000 then
    raise exception 'En fazla 2000 satır aktarılabilir' using errcode = '22023';
  end if;

  for r in select * from jsonb_array_elements(p_satirlar) loop
    i := i + 1;
    nedenler := '{}';
    ad := nullif(btrim(r->>'company_name'), '');
    web := nullif(btrim(r->>'website'), '');
    alan := public.crm_alan_adi(web);
    ep := nullif(lower(btrim(r->>'email')), '');
    ik := nullif(lower(btrim(r->>'hr_email')), '');
    kisi := nullif(btrim(r->>'contact_name'), '');
    kaynak := coalesce(nullif(btrim(r->>'source'), ''), 'İçe aktarma');

    if ad is null then nedenler := array_append(nedenler, 'Şirket adı yok'); end if;
    if web is null and ep is null then nedenler := array_append(nedenler, 'Web sitesi ya da e-posta gerekli'); end if;
    if ep is not null and ep !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then nedenler := array_append(nedenler, 'Şirket e-postası hatalı'); ep := null; end if;
    if ik is not null and ik !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then nedenler := array_append(nedenler, 'İK e-postası hatalı'); ik := null; end if;

    select cc.id into mevcut from public.crm_companies cc
     where (alan is not null and cc.alan_adi = alan) or (ep is not null and lower(cc.genel_eposta) = ep)
     limit 1;

    if (alan is not null and alan = any (gorulen_alan)) or (ep is not null and ep = any (gorulen_eposta)) then
      durum := 'dosyada_mukerrer';
    elsif mevcut is not null then
      durum := 'mevcut';
    elsif ad is null or (web is null and ep is null) then
      durum := 'eksik';
    else
      durum := 'yeni';
    end if;
    if alan is not null then gorulen_alan := gorulen_alan || alan; end if;
    if ep is not null then gorulen_eposta := gorulen_eposta || ep; end if;

    if p_uygula and durum = 'yeni' then
      insert into public.crm_companies (ad, sektor, web_sitesi, genel_eposta, ik_eposta, telefon, sehir, linkedin_url, notlar, kaynak)
      values (ad, nullif(btrim(r->>'sector'), ''), web, ep, ik, nullif(btrim(r->>'phone'), ''), nullif(btrim(r->>'city'), ''),
              nullif(btrim(r->>'linkedin_url'), ''), nullif(btrim(r->>'notes'), ''), kaynak)
      returning id into yeni_id;
      if kisi is not null then
        insert into public.crm_contacts (crm_company_id, ad, pozisyon, veri_kaynagi)
        values (yeni_id, kisi, nullif(btrim(r->>'contact_position'), ''), kaynak);
      end if;
      eklenen := eklenen + 1;
    end if;

    sonuc := sonuc || jsonb_build_object('satir', i, 'ad', ad, 'alanAdi', alan, 'durum', durum, 'nedenler', to_jsonb(nedenler));
  end loop;

  return jsonb_build_object('satirlar', sonuc, 'eklenen', eklenen, 'uygulandi', p_uygula);
end;
$$;

/* Ret bildirimi: kaydedilir ve adres AYNI ANDA engelleme listesine girer. */
create or replace function public.crm_ret_kaydet(p_eposta text, p_kanal text, p_alindi timestamptz default now(), p_aciklama text default null)
returns uuid
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare yeni uuid; ep text := lower(btrim(coalesce(p_eposta, '')));
begin
  perform public.crm_yonetici_mi();
  if ep !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Geçerli bir e-posta adresi girin' using errcode = '22023'; end if;
  insert into public.crm_opt_out_requests (eposta, kanal, alindi_at, islendi_at, aciklama)
  values (ep, p_kanal, coalesce(p_alindi, now()), now(), p_aciklama) returning id into yeni;
  insert into public.crm_suppressions (eposta, neden, aciklama) values (ep, 'ret_bildirimi', p_aciklama)
  on conflict do nothing;
  update public.crm_contacts set iys_durumu = 'ret_alindi' where lower(eposta) = ep;
  update public.crm_companies set iys_durumu = 'ret_alindi' where lower(genel_eposta) = ep or lower(ik_eposta) = ep;
  perform public.crm_kayit((select crm_company_id from public.crm_contacts where lower(eposta) = ep limit 1),
    'ret_alindi', 'Ret bildirimi alındı ve engellendi', jsonb_build_object('kanal', p_kanal));
  return yeni;
end;
$$;

/* CRM genel bakış ve hukuki uyum sayıları — hepsi gerçek tablolardan. */
create or replace function public.crm_genel_bakis()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare sonuc jsonb;
begin
  perform public.crm_yonetici_mi();
  with alicilar as (
    select (public.crm_uygunluk(k.eposta, k.eposta_turu, k.alici_sinifi, k.statu_kaniti, k.iys_durumu,
                                k.onay_kaniti, k.aydinlatma_durumu, k.itiraz_at))->>'durum' as durum,
           k.eposta_turu, k.aydinlatma_durumu, k.hukuki_dayanak
    from public.crm_contacts k
    union all
    select (public.crm_uygunluk(coalesce(c.ik_eposta, c.genel_eposta), 'kurumsal_genel', c.alici_sinifi, c.statu_kaniti,
                                c.iys_durumu, c.onay_kaniti, 'gerekmiyor', null))->>'durum',
           'kurumsal_genel', 'gerekmiyor', 'mesru_menfaat'
    from public.crm_companies c where c.arsiv_at is null
  ),
  aktif as (select * from public.crm_companies where arsiv_at is null)
  select jsonb_build_object(
    'toplam', (select count(*) from aktif),
    'arsiv', (select count(*) from public.crm_companies where arsiv_at is not null),
    'yeni30', (select count(*) from aktif where created_at > now() - interval '30 days'),
    'iletisimeGecilen', (select count(*) from aktif where asama in ('ilk_eposta_gonderildi', 'yanit_bekleniyor', 'olumlu_donus',
       'gorusme_planlandi', 'is_birligi_gorusmesinde', 'platforma_kayit_oldu', 'ilan_yayinladi', 'olumsuz_donus', 'sonra_tekrar')),
    'olumlu', (select count(*) from aktif where asama in ('olumlu_donus', 'gorusme_planlandi', 'is_birligi_gorusmesinde')),
    'gorusmede', (select count(*) from aktif where asama in ('gorusme_planlandi', 'is_birligi_gorusmesinde')),
    'platformaKayitli', (select count(*) from aktif where asama in ('platforma_kayit_oldu', 'ilan_yayinladi')),
    'ilanYayinlayan', (select count(*) from aktif where asama = 'ilan_yayinladi'),
    'asamalar', (select coalesce(jsonb_object_agg(asama, n), '{}'::jsonb) from (select asama, count(*) n from aktif group by 1) x),
    'sektorler', (select coalesce(jsonb_agg(jsonb_build_object('ad', s, 'adet', n) order by n desc), '[]'::jsonb)
                  from (select coalesce(nullif(btrim(sektor), ''), 'belirtilmemiş') s, count(*) n from aktif group by 1 order by 2 desc limit 10) x),
    'aylik', (select coalesce(jsonb_agg(jsonb_build_object('ay', to_char(g, 'YYYY-MM'), 'adet',
                (select count(*) from public.crm_companies c where date_trunc('month', c.created_at at time zone 'Europe/Istanbul') = g)) order by g), '[]'::jsonb)
              from generate_series(date_trunc('month', (now() at time zone 'Europe/Istanbul')) - interval '11 months',
                                   date_trunc('month', (now() at time zone 'Europe/Istanbul')), interval '1 month') g),
    'haftalikEtkilesim', (select coalesce(jsonb_agg(jsonb_build_object('hafta', to_char(g, 'YYYY-MM-DD'), 'adet',
                (select count(*) from public.crm_activity_logs a where date_trunc('week', a.created_at at time zone 'Europe/Istanbul') = g)) order by g), '[]'::jsonb)
              from generate_series(date_trunc('week', (now() at time zone 'Europe/Istanbul')) - interval '7 weeks',
                                   date_trunc('week', (now() at time zone 'Europe/Istanbul')), interval '1 week') g),
    'gorevler', jsonb_build_object(
      'acik', (select count(*) from public.crm_tasks where durum in ('bekliyor', 'devam_ediyor')),
      'geciken', (select count(*) from public.crm_tasks where durum in ('bekliyor', 'devam_ediyor')
                    and son_tarih < (now() at time zone 'Europe/Istanbul')::date)),
    'uyum', jsonb_build_object(
      'toplamAlici', (select count(*) from alicilar where durum <> 'adres_yok'),
      'kontrolleriTamam', (select count(*) from alicilar where durum = 'kontrolleri_tamam'),
      'hukukiKontrolBekleyen', (select count(*) from alicilar where durum = 'hukuki_kontrol_bekliyor'),
      'iysBekleyen', (select count(*) from alicilar where durum = 'iys_bekliyor'),
      'onayGereken', (select count(*) from alicilar where durum = 'onay_gerekli'),
      'kvkkEksik', (select count(*) from alicilar where durum = 'kvkk_eksik')
                 + (select count(*) from public.crm_contacts where hukuki_dayanak = 'belirlenmedi'),
      'engelli', (select count(*) from alicilar where durum = 'engelli'),
      'retBildiren', (select count(*) from public.crm_opt_out_requests),
      'retIslenmemis', (select count(*) from public.crm_opt_out_requests where islendi_at is null),
      'retGeciken', (select count(*) from public.crm_opt_out_requests where islendi_at is null and son_tarih < now()),
      'engelListesi', (select count(*) from public.crm_suppressions),
      'kvkkAcik', (select count(*) from public.crm_kvkk_requests where durum = 'acik'),
      'kvkkGeciken', (select count(*) from public.crm_kvkk_requests where durum = 'acik' and son_tarih < now()),
      'saklamaSuresiDolan', (select count(*) from public.crm_contacts k join public.crm_companies c on c.id = k.crm_company_id
                             where k.updated_at < now() - interval '24 months'
                               and not exists (select 1 from public.crm_activity_logs a where a.crm_company_id = c.id and a.created_at > now() - interval '24 months'))
    ),
    'epostaModulu', false
  ) into sonuc;
  return sonuc;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['crm_sirket_listesi()', 'crm_kisi_listesi()', 'crm_platform_aktar()',
                           'crm_ice_aktar(jsonb, boolean)', 'crm_ret_kaydet(text, text, timestamptz, text)', 'crm_genel_bakis()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
