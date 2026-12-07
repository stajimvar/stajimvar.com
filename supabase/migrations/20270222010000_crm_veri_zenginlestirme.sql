/*
  CRM VERİ ZENGİNLEŞTİRME (7 Aralık 2026)

  CRM şirketlerinin iletişim ve kimlik bilgilerini (resmî site, genel ve
  İK e-postası, telefon, LinkedIn, sektör, şehir, kariyer ve iletişim
  sayfası) kaynağıyla, kontrol tarihiyle ve doğrulama durumuyla tamamlama.

  YALNIZ EKLEME
    crm_companies tablosuna iki BOŞ kolon ekleniyor (kariyer_sayfasi,
    iletisim_sayfasi). Kolon eklemek satırları güncellemiyor, updated_at
    tetikleyicisi çalışmıyor. Mevcut 275 şirket satırının hiçbir değeri
    değişmiyor, satır silinmiyor ya da yeniden oluşturulmuyor.
    Bugün dolu olan değerler için crm_veri_kayitlari tablosuna "bulundu"
    durumunda, kaynağı "platform aktarımı" olan birer kayıt açılıyor.

  KURALLAR (sunucuda, arayüzden bağımsız)
    1. Bulunan bilgi şirket kaydına kendiliğinden YAZILMIYOR. Yönetici
       crm_veri_uygula ile uygular. Alan boşsa yazılır. Dolu ve farklıysa
       çakışmadır ve yalnız p_uzerine_yaz = true ile yazılır.
    2. "Doğrulandı" durumu kaynak URL'si (http/https), kontrol tarihi ve
       kontrol eden yönetici olmadan kaydedilemez (tablo kısıtı).
    3. Ad.soyad biçimindeki (kişisel iş) adres genel ya da İK e-postası
       alanına kaydedilemez, kişi kaydına yönlendirilir. ik@, hr@,
       kariyer@ gibi kurumsal adresler kabul edilir. Belirsiz adres
       engellenmez, uyarıyla döner.
    4. CSV toplu güncelleme önce ÖN İZLEME (hiçbir şey yazmaz), sonra
       yalnız yöneticinin seçtiği hücreler uygulanır. Çakışan hücre ayrıca
       "üzerine yaz" seçimi ister.
    5. Dış siteler taranmıyor, e-posta gönderilmiyor. Öneriler yalnız
       kendi ilan verimizden (başvuru adresi ve ilan şehri) ve onaysız
       hiçbir yere yazılmıyor.

  YETKİ
    crm_veri_kayitlari: yalnız yönetici OKUR (RLS + select). Yazma yalnız
    aşağıdaki yönetici uçlarından (SECURITY DEFINER, is_admin kapısı).

  GERİ ALMA
    drop table if exists public.crm_veri_kayitlari cascade
    alter table public.crm_companies drop column if exists kariyer_sayfasi, drop column if exists iletisim_sayfasi
    ve aşağıdaki crm_veri_ işlevleri ile crm_sirket_veri_izi tetikleyicisi
*/

/* ------------------------------------------------------------ kolonlar */

alter table public.crm_companies add column if not exists kariyer_sayfasi text;
alter table public.crm_companies add column if not exists iletisim_sayfasi text;

/* ---------------------------------------------------------- yardımcılar */

/* Yönetilen alanlar. Sıra ekrandaki sırayla aynı. */
create or replace function public.crm_veri_alanlari()
returns text[] language sql immutable set search_path = public, pg_temp
as $$ select array['web_sitesi', 'genel_eposta', 'ik_eposta', 'telefon', 'linkedin_url', 'sektor', 'sehir',
                   'kariyer_sayfasi', 'iletisim_sayfasi']::text[] $$;

/* İş ilanı ve başvuru siteleri: şirketin resmî sitesi sayılmaz. */
create or replace function public.crm_ilan_sitesi_mi(p_host text)
returns boolean language sql immutable set search_path = public, pg_temp
as $$
  select exists (
    select 1 from unnest(array['workable.com', 'lever.co', 'ashbyhq.com', 'greenhouse.io', 'smartrecruiters.com',
      'myworkdayjobs.com', 'myworkdaysite.com', 'personio.de', 'personio.com', 'join.com', 'breezy.hr', 'hrpanda.co',
      'gethirex.com', 'peoplise.com', 'recruspace.com', 'bamboohr.com', 'applytojob.com', 'teamtailor.com',
      'welcometothejungle.com', 'factorial.it', 'talent-soft.com', 'oraclecloud.com', 'oraclecloud.eu', 'csod.com',
      'yello.co', 'umantis.com', 'rippling.com', 'p78quickapply.com', 'onenewone.com', 'cvbenim.com', 'kariyer.net',
      'youthall.com', 'linkedin.com', 'indeed.com', 'glassdoor.com', 'secretcv.com', 'eleman.net', 'toptalent.co',
      'anbean.com', 'stationf.co', 'instagram.com', 'facebook.com', 'stajimvar.com']) a
    where lower(coalesce(p_host, '')) = a or lower(coalesce(p_host, '')) like '%.' || a)
$$;

/*
  E-posta türü: kurumsal (rol adresi) / kisisel (ad.soyad) / belirsiz.
  Kişisel: yerel kısım iki harf öbeği, aralarında nokta, alt çizgi ya da
  tire, her öbek en az 2 harf ve hiçbiri rol kelimesi değil.
*/
create or replace function public.crm_eposta_turu(p_eposta text)
returns text language plpgsql immutable set search_path = public, pg_temp
as $$
declare
  yerel text := lower(split_part(btrim(coalesce(p_eposta, '')), '@', 1));
  roller text[] := array['info', 'bilgi', 'iletisim', 'contact', 'hello', 'merhaba', 'ik', 'hr', 'insankaynaklari',
    'insan', 'kaynaklari', 'humanresources', 'human', 'resources', 'kariyer', 'career', 'careers', 'job', 'jobs',
    'staj', 'stajyer', 'intern', 'interns', 'internship', 'recruitment', 'recruiting', 'recruiter', 'talent',
    'talents', 'isealim', 'basvuru', 'basvurular', 'apply', 'people', 'peopleops', 'office', 'ofis', 'destek',
    'support', 'admin', 'sales', 'satis', 'press', 'basin', 'pr', 'marketing', 'pazarlama', 'muhasebe', 'finance',
    'teklif', 'genel', 'kurumsal', 'corporate', 'team', 'ekip', 'yonetim', 'egitim', 'akademi', 'academy', 'tr',
    'turkey', 'turkiye', 'global', 'noreply', 'no', 'reply'];
  parca text[];
begin
  if yerel = '' then return 'belirsiz'; end if;
  parca := regexp_split_to_array(yerel, '[._-]+');
  if exists (select 1 from unnest(parca) p where regexp_replace(p, '[0-9]+$', '') = any (roller)) then
    return 'kurumsal';
  end if;
  if yerel ~ '^[a-zçğıöşü]{2,}[._-][a-zçğıöşü]{2,}$' then
    return 'kisisel';
  end if;
  return 'belirsiz';
end;
$$;

/* Karşılaştırma için sade biçim: çakışma "aynı değer mi" sorusuyla ölçülüyor. */
create or replace function public.crm_veri_sade(p_alan text, p_deger text)
returns text language sql immutable set search_path = public, pg_temp
as $$
  select case
    when p_deger is null or btrim(p_deger) = '' then null
    when p_alan in ('web_sitesi', 'linkedin_url', 'kariyer_sayfasi', 'iletisim_sayfasi')
      then regexp_replace(regexp_replace(regexp_replace(lower(btrim(p_deger)), '^[a-z]+://', ''), '^www\.', ''), '/+$', '')
    when p_alan = 'telefon' then regexp_replace(p_deger, '[^0-9]', '', 'g')
    else lower(btrim(p_deger))
  end
$$;

/* Biçim denetimi: hata metni ya da null. */
create or replace function public.crm_veri_bicim(p_alan text, p_deger text)
returns text language plpgsql immutable set search_path = public, pg_temp
as $$
declare d text := btrim(coalesce(p_deger, ''));
begin
  if d = '' then return 'Değer boş'; end if;
  if p_alan in ('web_sitesi', 'kariyer_sayfasi', 'iletisim_sayfasi') then
    if d !~* '^https?://[^\s/?#]+\.[^\s/?#]{2,}' then return 'Adres http:// ya da https:// ile başlayan tam bir adres olmalı'; end if;
    if p_alan = 'web_sitesi' and public.crm_ilan_sitesi_mi(public.crm_alan_adi(d)) then
      return 'Bu bir iş ilanı ya da sosyal medya sitesi, şirketin resmî sitesi değil';
    end if;
  elsif p_alan in ('genel_eposta', 'ik_eposta') then
    if d !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return 'E-posta adresi geçerli değil'; end if;
    if public.crm_eposta_turu(d) = 'kisisel' then
      return 'Kişisel iş adresi (ad.soyad): şirket alanına değil, İletişim Kişileri bölümüne kişi olarak eklenmeli';
    end if;
  elsif p_alan = 'telefon' then
    if d !~ '^\+?[0-9 ()./-]+$' or length(regexp_replace(d, '[^0-9]', '', 'g')) not between 7 and 15 then
      return 'Telefon yalnız rakam, boşluk, +, ( ) ve - içerebilir (7-15 rakam)';
    end if;
  elsif p_alan = 'linkedin_url' then
    if d !~* '^https?://([a-z]{2,3}\.)?(www\.)?linkedin\.com/(company|school|showcase)/[^\s]+' then
      return 'LinkedIn şirket sayfası adresi olmalı (linkedin.com/company/…)';
    end if;
  elsif p_alan in ('sektor', 'sehir') then
    if char_length(d) not between 2 and 100 then return 'En az 2, en fazla 100 karakter'; end if;
  else
    return 'Bilinmeyen alan';
  end if;
  return null;
end;
$$;

/* Değeri saklanacak biçime getirir (e-posta küçük harf, boşluk temiz). */
create or replace function public.crm_veri_temiz(p_alan text, p_deger text)
returns text language sql immutable set search_path = public, pg_temp
as $$
  select case when p_deger is null or btrim(p_deger) = '' then null
              when p_alan in ('genel_eposta', 'ik_eposta') then lower(btrim(p_deger))
              else btrim(p_deger) end
$$;

/* Şirket kaydındaki mevcut değer. */
create or replace function public.crm_veri_mevcut(p_sirket uuid, p_alan text)
returns text language plpgsql stable security definer set search_path = public, pg_temp
as $$
declare v text;
begin
  if not p_alan = any (public.crm_veri_alanlari()) then raise exception 'Bilinmeyen alan' using errcode = '22023'; end if;
  execute format('select %I from public.crm_companies where id = $1', p_alan) into v using p_sirket;
  return nullif(btrim(v), '');
end;
$$;
revoke all on function public.crm_veri_mevcut(uuid, text) from public, anon, authenticated;

/* ------------------------------------------------------------- tablo */

create table if not exists public.crm_veri_kayitlari (
  id               uuid primary key default gen_random_uuid(),
  crm_company_id   uuid not null references public.crm_companies(id) on delete cascade,
  alan             text not null,
  deger            text,
  durum            text not null default 'eksik',
  kaynak_turu      text,
  kaynak_url       text,
  kontrol_at       timestamptz,
  kontrol_eden     uuid,
  notu             text,
  uygulandi_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint crm_veri_tek unique (crm_company_id, alan),
  constraint crm_veri_alan check (alan in ('web_sitesi', 'genel_eposta', 'ik_eposta', 'telefon', 'linkedin_url', 'sektor', 'sehir',
                                            'kariyer_sayfasi', 'iletisim_sayfasi')),
  constraint crm_veri_durum check (durum in ('eksik', 'arastiriliyor', 'bulundu', 'dogrulandi', 'hatali', 'bulunamadi')),
  constraint crm_veri_kaynak check (kaynak_turu is null or kaynak_turu in (
    'sirket_sitesi', 'linkedin', 'stajimvar_ilani', 'sirketin_kendisi', 'csv', 'platform_aktarimi', 'yonetici_girisi', 'diger')),
  constraint crm_veri_kaynak_url check (kaynak_url is null or kaynak_url ~* '^https?://[^\s]+$'),
  /* Bulunan ya da doğrulanan bilginin değeri olmalı. */
  constraint crm_veri_deger check (durum not in ('bulundu', 'dogrulandi') or nullif(btrim(deger), '') is not null),
  /* Doğrulandı: kaynak URL, kontrol tarihi ve kontrol eden zorunlu. */
  constraint crm_veri_dogrulama check (durum <> 'dogrulandi'
    or (kaynak_url is not null and kontrol_at is not null and kontrol_eden is not null)),
  constraint crm_veri_not check (notu is null or char_length(notu) <= 1000)
);
create index if not exists crm_veri_durum_i on public.crm_veri_kayitlari (durum, kontrol_at);

alter table public.crm_veri_kayitlari enable row level security;
revoke all on public.crm_veri_kayitlari from anon, authenticated;
drop policy if exists "yonetici" on public.crm_veri_kayitlari;
create policy "yonetici" on public.crm_veri_kayitlari for select to authenticated using (public.is_admin());
grant select on public.crm_veri_kayitlari to authenticated;

drop trigger if exists crm_veri_guncellendi on public.crm_veri_kayitlari;
create trigger crm_veri_guncellendi before update on public.crm_veri_kayitlari
  for each row execute function public.crm_guncellendi();

/* Başlangıç: bugün dolu olan değerler "bulundu", kaynak platform aktarımı. crm_companies'e yazılmıyor. */
insert into public.crm_veri_kayitlari (crm_company_id, alan, deger, durum, kaynak_turu, uygulandi_at, notu)
select c.id, a.alan, a.deger, 'bulundu', 'platform_aktarimi', c.created_at, 'Zenginleştirme öncesi CRM kaydındaki değer'
from public.crm_companies c
cross join lateral (values
  ('web_sitesi', c.web_sitesi), ('genel_eposta', c.genel_eposta), ('ik_eposta', c.ik_eposta), ('telefon', c.telefon),
  ('linkedin_url', c.linkedin_url), ('sektor', c.sektor), ('sehir', c.sehir),
  ('kariyer_sayfasi', c.kariyer_sayfasi), ('iletisim_sayfasi', c.iletisim_sayfasi)) a(alan, deger)
where nullif(btrim(a.deger), '') is not null
on conflict (crm_company_id, alan) do nothing;

/* ------------------------------------------------- şirket formu izleri */

/*
  Şirket formundan (doğrudan güncelleme) değişen alan zenginleştirme
  kaydına da yansıyor ki iki yer birbirinden kopmasın. Kişisel adres
  kuralı burada da geçerli: form ad.soyad adresini kaydedemiyor.
*/
create or replace function public.crm_sirket_veri_once()
returns trigger language plpgsql set search_path = public, pg_temp
as $$
begin
  if new.genel_eposta is distinct from old.genel_eposta and public.crm_eposta_turu(new.genel_eposta) = 'kisisel' then
    raise exception 'Kişisel iş adresi (ad.soyad) genel e-posta alanına kaydedilemez, kişi olarak ekleyin' using errcode = '23514';
  end if;
  if new.ik_eposta is distinct from old.ik_eposta and public.crm_eposta_turu(new.ik_eposta) = 'kisisel' then
    raise exception 'Kişisel iş adresi (ad.soyad) İK e-postası alanına kaydedilemez, kişi olarak ekleyin' using errcode = '23514';
  end if;
  return new;
end;
$$;
drop trigger if exists crm_sirket_veri_once on public.crm_companies;
create trigger crm_sirket_veri_once before update on public.crm_companies
  for each row execute function public.crm_sirket_veri_once();

create or replace function public.crm_sirket_veri_izi()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  a text; eski text; yeni text;
begin
  foreach a in array public.crm_veri_alanlari() loop
    execute format('select ($1).%I, ($2).%I', a, a) into eski, yeni using old, new;
    eski := nullif(btrim(eski), ''); yeni := nullif(btrim(yeni), '');
    continue when eski is not distinct from yeni;
    if yeni is null then
      update public.crm_veri_kayitlari set durum = 'eksik', deger = null, uygulandi_at = null,
        kontrol_at = now(), kontrol_eden = auth.uid(),
        notu = 'Şirket formunda değer silindi (eski: ' || left(eski, 200) || ')'
      where crm_company_id = new.id and alan = a;
    else
      insert into public.crm_veri_kayitlari (crm_company_id, alan, deger, durum, kaynak_turu, kontrol_at, kontrol_eden, uygulandi_at, notu)
      values (new.id, a, yeni, 'bulundu', 'yonetici_girisi', now(), auth.uid(), now(), 'Şirket formundan girildi')
      on conflict (crm_company_id, alan) do update
        set deger = excluded.deger, uygulandi_at = now(),
            durum = case when public.crm_veri_sade(a, crm_veri_kayitlari.deger) = public.crm_veri_sade(a, excluded.deger)
                         then crm_veri_kayitlari.durum else 'bulundu' end,
            kaynak_turu = case when public.crm_veri_sade(a, crm_veri_kayitlari.deger) = public.crm_veri_sade(a, excluded.deger)
                         then crm_veri_kayitlari.kaynak_turu else 'yonetici_girisi' end,
            kaynak_url = case when public.crm_veri_sade(a, crm_veri_kayitlari.deger) = public.crm_veri_sade(a, excluded.deger)
                         then crm_veri_kayitlari.kaynak_url else null end,
            kontrol_at = case when public.crm_veri_sade(a, crm_veri_kayitlari.deger) = public.crm_veri_sade(a, excluded.deger)
                         then crm_veri_kayitlari.kontrol_at else now() end,
            kontrol_eden = case when public.crm_veri_sade(a, crm_veri_kayitlari.deger) = public.crm_veri_sade(a, excluded.deger)
                         then crm_veri_kayitlari.kontrol_eden else auth.uid() end;
    end if;
  end loop;
  return null;
end;
$$;
drop trigger if exists crm_sirket_veri_izi on public.crm_companies;
create trigger crm_sirket_veri_izi after update on public.crm_companies
  for each row execute function public.crm_sirket_veri_izi();

/* --------------------------------------------------------- yönetici uçları */

/*
  Bir alanın zenginleştirme kaydını yazar (şirket kaydına DOKUNMAZ).
  Kontrol tarihi ve kontrol eden her kayıtta yazılıyor.
  Dönüş: { uyari } — belirsiz e-posta için inceleme uyarısı.
*/
create or replace function public.crm_veri_kaydet(
  p_sirket uuid, p_alan text, p_deger text, p_durum text,
  p_kaynak_turu text default null, p_kaynak_url text default null, p_notu text default null)
returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  d text := public.crm_veri_temiz(p_alan, p_deger);
  hata text;
  uyari text;
  eski record;
begin
  perform public.crm_yonetici_mi();
  if not p_alan = any (public.crm_veri_alanlari()) then raise exception 'Bilinmeyen alan' using errcode = '22023'; end if;
  if not exists (select 1 from public.crm_companies where id = p_sirket) then raise exception 'Şirket bulunamadı' using errcode = 'P0002'; end if;
  if p_durum = 'dogrulandi' and coalesce(btrim(p_kaynak_url), '') !~* '^https?://[^\s]+$' then
    raise exception 'Doğrulandı için kaynak URL (http/https) zorunlu' using errcode = '23514';
  end if;
  if p_durum in ('bulundu', 'dogrulandi') then
    hata := public.crm_veri_bicim(p_alan, d);
    if hata is not null then raise exception '%', hata using errcode = '23514'; end if;
  elsif d is not null and p_alan in ('genel_eposta', 'ik_eposta') and public.crm_eposta_turu(d) = 'kisisel' then
    raise exception 'Kişisel iş adresi (ad.soyad): İletişim Kişileri bölümüne kişi olarak ekleyin' using errcode = '23514';
  end if;
  if d is not null and p_alan in ('genel_eposta', 'ik_eposta') and public.crm_eposta_turu(d) = 'belirsiz' then
    uyari := 'Adres bir kişiye ait olabilir; kurumsal bir adres olduğunu kontrol edin.';
  end if;

  select * into eski from public.crm_veri_kayitlari where crm_company_id = p_sirket and alan = p_alan;
  insert into public.crm_veri_kayitlari (crm_company_id, alan, deger, durum, kaynak_turu, kaynak_url, kontrol_at, kontrol_eden, notu)
  values (p_sirket, p_alan, d, p_durum, nullif(p_kaynak_turu, ''), nullif(btrim(p_kaynak_url), ''), now(), auth.uid(), nullif(btrim(p_notu), ''))
  on conflict (crm_company_id, alan) do update
    set deger = excluded.deger, durum = excluded.durum, kaynak_turu = excluded.kaynak_turu, kaynak_url = excluded.kaynak_url,
        kontrol_at = excluded.kontrol_at, kontrol_eden = excluded.kontrol_eden, notu = excluded.notu,
        uygulandi_at = case when public.crm_veri_sade(p_alan, crm_veri_kayitlari.deger) = public.crm_veri_sade(p_alan, excluded.deger)
                            then crm_veri_kayitlari.uygulandi_at else null end;

  perform public.crm_kayit(p_sirket, 'veri_kaydi', 'Veri kaydı: ' || p_alan || ' → ' || p_durum,
    jsonb_build_object('alan', p_alan, 'durum', p_durum, 'eskiDurum', eski.durum, 'deger', d, 'kaynakUrl', p_kaynak_url));
  return jsonb_build_object('uyari', uyari);
end;
$$;

/*
  Kaydı şirket kaydına uygular. Alan boşsa yazar. Aynı değerse yalnız
  "uygulandı" işaretler. Dolu ve farklıysa çakışma: p_uzerine_yaz
  olmadan reddeder. Eski ve yeni değer işlem geçmişine yazılır.
*/
create or replace function public.crm_veri_uygula(p_sirket uuid, p_alan text, p_uzerine_yaz boolean default false)
returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  k record;
  mevcut text;
  hata text;
  sonuc text;
begin
  perform public.crm_yonetici_mi();
  if not p_alan = any (public.crm_veri_alanlari()) then raise exception 'Bilinmeyen alan' using errcode = '22023'; end if;
  select * into k from public.crm_veri_kayitlari where crm_company_id = p_sirket and alan = p_alan for update;
  if k.id is null or k.durum not in ('bulundu', 'dogrulandi') then
    raise exception 'Yalnız "bulundu" ya da "doğrulandı" durumundaki bilgi uygulanabilir' using errcode = '22023';
  end if;
  hata := public.crm_veri_bicim(p_alan, k.deger);
  if hata is not null then raise exception '%', hata using errcode = '23514'; end if;

  mevcut := public.crm_veri_mevcut(p_sirket, p_alan);
  if public.crm_veri_sade(p_alan, mevcut) is not distinct from public.crm_veri_sade(p_alan, k.deger) then
    sonuc := 'ayni';
  elsif mevcut is not null and not coalesce(p_uzerine_yaz, false) then
    raise exception 'Çakışma: şirket kaydında farklı bir değer var (%). Üzerine yazmak için ayrıca onay verin.', left(mevcut, 200)
      using errcode = '40001';
  else
    execute format('update public.crm_companies set %I = $1 where id = $2', p_alan) using k.deger, p_sirket;
    sonuc := case when mevcut is null then 'dolduruldu' else 'uzerine_yazildi' end;
    perform public.crm_kayit(p_sirket, 'veri_uygulandi',
      case when mevcut is null then 'Bilgi eklendi: ' else 'Bilgi değiştirildi: ' end || p_alan,
      jsonb_build_object('alan', p_alan, 'eski', mevcut, 'yeni', k.deger, 'kaynakUrl', k.kaynak_url, 'durum', k.durum));
  end if;
  update public.crm_veri_kayitlari set uygulandi_at = now() where id = k.id;
  return jsonb_build_object('sonuc', sonuc);
end;
$$;

/* Türkiye mi: şehir metni ya da ilan şehirlerinde bilinen bir il / ülke adı. */
create or replace function public.crm_turkiye_mi(p_metin text)
returns boolean language sql immutable set search_path = public, pg_temp
as $$
  select translate(lower(coalesce(p_metin, '')), 'çğıöşüİI', 'cgiosuii')
         ~ '(istanbul|ankara|izmir|bursa|kocaeli|gebze|antalya|adana|manisa|tekirdag|samsun|konya|eskisehir|gaziantep|kayseri|mersin|sakarya|denizli|trabzon|karaman|turkiye|turkey)'
$$;

/* Şirket başına doluluk, eksik alanlar, alan durumları ve araştırma önceliği. */
create or replace function public.crm_veri_listesi()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare sonuc jsonb;
begin
  perform public.crm_yonetici_mi();
  with taban as (
    select c.id, c.ad, c.arsiv_at,
      array_remove(array[
        case when nullif(btrim(c.web_sitesi), '') is null then 'web_sitesi' end,
        case when nullif(btrim(c.genel_eposta), '') is null then 'genel_eposta' end,
        case when nullif(btrim(c.ik_eposta), '') is null then 'ik_eposta' end,
        case when nullif(btrim(c.telefon), '') is null then 'telefon' end,
        case when nullif(btrim(c.linkedin_url), '') is null then 'linkedin_url' end,
        case when nullif(btrim(c.sektor), '') is null then 'sektor' end,
        case when nullif(btrim(c.sehir), '') is null then 'sehir' end,
        case when nullif(btrim(c.kariyer_sayfasi), '') is null then 'kariyer_sayfasi' end,
        case when nullif(btrim(c.iletisim_sayfasi), '') is null then 'iletisim_sayfasi' end], null) as eksik,
      nullif(btrim(c.web_sitesi), '') is not null as web,
      (select count(*) from public.listings l where l.company_id = c.company_id and l.status = 'published') as aktif,
      exists (select 1 from public.company_members m where m.company_id = c.company_id) as uye,
      (public.crm_turkiye_mi(c.sehir) or exists (select 1 from public.listings l where l.company_id = c.company_id and public.crm_turkiye_mi(l.city))) as tr,
      (select coalesce(jsonb_object_agg(v.alan, v.durum), '{}'::jsonb) from public.crm_veri_kayitlari v where v.crm_company_id = c.id) as durumlar,
      (select count(*) from public.crm_veri_kayitlari v where v.crm_company_id = c.id and v.durum = 'dogrulandi') as dogrulanan,
      (select max(v.kontrol_at) from public.crm_veri_kayitlari v where v.crm_company_id = c.id) as son_kontrol
    from public.crm_companies c
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', t.id, 'ad', t.ad, 'arsiv', t.arsiv_at is not null,
      'dolu', 9 - cardinality(t.eksik), 'doluluk', round(100.0 * (9 - cardinality(t.eksik)) / 9),
      'eksik', to_jsonb(t.eksik), 'durumlar', t.durumlar, 'dogrulanan', t.dogrulanan, 'sonKontrol', t.son_kontrol,
      'aktifIlan', t.aktif, 'uye', t.uye, 'turkiye', t.tr, 'web', t.web,
      /* Araştırma önceliği: formül ekranda da yazıyor. */
      'oncelik', (case when t.aktif > 0 then 4 else 0 end) + (case when t.aktif >= 3 then 1 else 0 end)
               + (case when t.tr then 3 else 0 end) + (case when t.web then 2 else 0 end)
               + (case when t.uye then 2 else 0 end) + (case when cardinality(t.eksik) >= 5 then 1 else 0 end)
    ) order by t.ad), '[]'::jsonb)
  into sonuc from taban t;
  return sonuc;
end;
$$;

/* Tek şirketin alanları: mevcut değer, kayıt ve kendi ilan verimizden öneriler. */
create or replace function public.crm_veri_sirket(p_sirket uuid)
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  c record;
  sonuc jsonb := '[]'::jsonb;
  a text;
  k record;
  oneriler jsonb;
begin
  perform public.crm_yonetici_mi();
  select * into c from public.crm_companies where id = p_sirket;
  if c.id is null then raise exception 'Şirket bulunamadı' using errcode = 'P0002'; end if;
  foreach a in array public.crm_veri_alanlari() loop
    select * into k from public.crm_veri_kayitlari where crm_company_id = p_sirket and alan = a;
    oneriler := '[]'::jsonb;
    if a = 'web_sitesi' and c.company_id is not null then
      select coalesce(jsonb_agg(distinct jsonb_build_object('deger', 'https://' || h, 'kaynakUrl', u)), '[]'::jsonb) into oneriler
      from (
        select public.crm_alan_adi(coalesce(l.apply_url, l.source_url)) h, min(coalesce(l.apply_url, l.source_url)) u
        from public.listings l
        where l.company_id = c.company_id and coalesce(l.apply_url, l.source_url) ~* '^https?://'
        group by 1
      ) x
      where h is not null and not public.crm_ilan_sitesi_mi(h)
        and h !~ '^(careers?|jobs?|kariyer|ik|hr|join|apply)\.' and h !~ '\.jobs$';
    elsif a = 'kariyer_sayfasi' and c.company_id is not null then
      select coalesce(jsonb_agg(jsonb_build_object('deger', 'https://' || h, 'kaynakUrl', u)), '[]'::jsonb) into oneriler
      from (
        select public.crm_alan_adi(coalesce(l.apply_url, l.source_url)) h, min(coalesce(l.apply_url, l.source_url)) u
        from public.listings l
        where l.company_id = c.company_id and coalesce(l.apply_url, l.source_url) ~* '^https?://'
        group by 1
      ) x
      where (h ~ '^(careers?|jobs?|kariyer|ik|join)\.' or h ~ '\.jobs$') and not public.crm_ilan_sitesi_mi(h);
    elsif a = 'sehir' and c.company_id is not null then
      select coalesce(jsonb_agg(jsonb_build_object('deger', s, 'kaynakUrl', null, 'adet', n) order by n desc), '[]'::jsonb) into oneriler
      from (select btrim(l.city) s, count(*) n from public.listings l
            where l.company_id = c.company_id and nullif(btrim(l.city), '') is not null group by 1 order by 2 desc limit 3) x;
    end if;
    sonuc := sonuc || jsonb_build_object(
      'alan', a,
      'mevcut', public.crm_veri_mevcut(p_sirket, a),
      'kayit', case when k.id is null then null else jsonb_build_object(
        'deger', k.deger, 'durum', k.durum, 'kaynakTuru', k.kaynak_turu, 'kaynakUrl', k.kaynak_url, 'kontrolAt', k.kontrol_at,
        'kontrolEden', (select coalesce(nullif(btrim(p.full_name), ''), 'Yönetici') from public.profiles p where p.id = k.kontrol_eden),
        'notu', k.notu, 'uygulandiAt', k.uygulandi_at) end,
      'oneriler', oneriler);
  end loop;
  return sonuc;
end;
$$;

/*
  CSV toplu güncelleme. Satırlar: crm_id, sirket_adi, alan_adi ve her
  alan için <alan>, <alan>_durum, <alan>_kaynak_url, <alan>_kaynak (ya da
  satır geneli kaynak / kaynak_url). p_secim null iken ÖN İZLEME: hiçbir
  şey yazılmaz. p_secim = [{satir, alan, uzerineYaz}] iken yalnız seçilen
  hücreler, her biri yeniden denetlenerek uygulanır.
  Hücre sonucu: doldur / ayni / cakisma / kayit (yalnız durum kaydı) /
  hatali / eslesmedi.
*/
create or replace function public.crm_veri_toplu(p_satirlar jsonb, p_secim jsonb default null)
returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  r jsonb;
  i integer := 0;
  a text;
  sid uuid;
  eslesme text;
  deger text; durum text; kurl text; ktur text;
  mevcut text; hata text; sonuc text; uyari text;
  hucreler jsonb := '[]'::jsonb;
  secim jsonb;
  uygulanan integer := 0;
  atlanan integer := 0;
  n integer;
begin
  perform public.crm_yonetici_mi();
  if jsonb_typeof(p_satirlar) <> 'array' or jsonb_array_length(p_satirlar) > 2000 then
    raise exception 'En fazla 2000 satır işlenebilir' using errcode = '22023';
  end if;

  for r in select * from jsonb_array_elements(p_satirlar) loop
    i := i + 1;
    sid := null; eslesme := null;
    /* Eşleşme: CRM kimliği, sonra alan adı, sonra tek eşleşen ad. Belirsizse uygulanmaz. */
    if nullif(btrim(r->>'crm_id'), '') ~* '^[0-9a-f-]{36}$' then
      select id into sid from public.crm_companies where id = (r->>'crm_id')::uuid;
      eslesme := 'kimlik';
    end if;
    if sid is null and public.crm_alan_adi(r->>'alan_adi') is not null then
      select count(*) into n from public.crm_companies where alan_adi = public.crm_alan_adi(r->>'alan_adi');
      if n = 1 then select id into sid from public.crm_companies where alan_adi = public.crm_alan_adi(r->>'alan_adi'); eslesme := 'alan_adi'; end if;
    end if;
    if sid is null and nullif(btrim(r->>'sirket_adi'), '') is not null then
      select count(*) into n from public.crm_companies where lower(btrim(ad)) = lower(btrim(r->>'sirket_adi'));
      if n = 1 then select id into sid from public.crm_companies where lower(btrim(ad)) = lower(btrim(r->>'sirket_adi')); eslesme := 'ad'; end if;
    end if;

    foreach a in array public.crm_veri_alanlari() loop
      deger := public.crm_veri_temiz(a, r->>a);
      durum := coalesce(nullif(btrim(r->>(a || '_durum')), ''), case when deger is null then null else 'bulundu' end);
      continue when deger is null and durum is null;
      kurl := nullif(btrim(coalesce(r->>(a || '_kaynak_url'), r->>'kaynak_url')), '');
      ktur := coalesce(nullif(btrim(coalesce(r->>(a || '_kaynak'), r->>'kaynak')), ''), 'csv');
      hata := null; uyari := null; mevcut := null;

      if sid is null then
        sonuc := 'eslesmedi'; hata := 'Şirket eşleşmedi (CRM kimliği, alan adı ya da tek eşleşen ad gerekli)';
      elsif durum not in ('eksik', 'arastiriliyor', 'bulundu', 'dogrulandi', 'hatali', 'bulunamadi') then
        sonuc := 'hatali'; hata := 'Durum tanınmadı';
      elsif ktur not in ('sirket_sitesi', 'linkedin', 'stajimvar_ilani', 'sirketin_kendisi', 'csv', 'diger') then
        sonuc := 'hatali'; hata := 'Kaynak türü tanınmadı';
      elsif kurl is not null and kurl !~* '^https?://[^\s]+$' then
        sonuc := 'hatali'; hata := 'Kaynak URL http/https ile başlamalı';
      elsif durum = 'dogrulandi' and kurl is null then
        sonuc := 'hatali'; hata := 'Doğrulandı için kaynak URL zorunlu';
      elsif durum in ('bulundu', 'dogrulandi') and public.crm_veri_bicim(a, deger) is not null then
        sonuc := 'hatali'; hata := public.crm_veri_bicim(a, deger);
      elsif durum not in ('bulundu', 'dogrulandi') then
        sonuc := 'kayit';
        if deger is not null and a in ('genel_eposta', 'ik_eposta') and public.crm_eposta_turu(deger) = 'kisisel' then
          sonuc := 'hatali'; hata := 'Kişisel iş adresi (ad.soyad): kişi olarak eklenmeli';
        end if;
      else
        mevcut := public.crm_veri_mevcut(sid, a);
        if public.crm_veri_sade(a, mevcut) is not distinct from public.crm_veri_sade(a, deger) then sonuc := 'ayni';
        elsif mevcut is null then sonuc := 'doldur';
        else sonuc := 'cakisma';
        end if;
      end if;
      if deger is not null and a in ('genel_eposta', 'ik_eposta') and public.crm_eposta_turu(deger) = 'belirsiz' then
        uyari := 'Adres bir kişiye ait olabilir; kurumsal olduğunu kontrol edin';
      end if;

      if p_secim is not null then
        select s into secim from jsonb_array_elements(p_secim) s
         where (s->>'satir')::int = i and s->>'alan' = a limit 1;
        if secim is not null and sonuc in ('doldur', 'ayni', 'kayit')
           or secim is not null and sonuc = 'cakisma' and coalesce((secim->>'uzerineYaz')::boolean, false) then
          perform public.crm_veri_kaydet(sid, a, coalesce(deger, (select v.deger from public.crm_veri_kayitlari v where v.crm_company_id = sid and v.alan = a)),
                                         durum, ktur, kurl, 'CSV toplu güncelleme');
          if sonuc in ('doldur', 'cakisma', 'ayni') then
            perform public.crm_veri_uygula(sid, a, sonuc = 'cakisma');
          end if;
          uygulanan := uygulanan + 1;
        elsif secim is not null then
          atlanan := atlanan + 1;
        end if;
      end if;

      hucreler := hucreler || jsonb_build_object('satir', i, 'alan', a, 'sirketId', sid, 'eslesme', eslesme,
        'sirket', (select ad from public.crm_companies where id = sid), 'mevcut', mevcut, 'yeni', deger, 'durum', durum,
        'kaynakUrl', kurl, 'sonuc', sonuc, 'hata', hata, 'uyari', uyari);
    end loop;
  end loop;

  return jsonb_build_object('hucreler', hucreler, 'onizleme', p_secim is null, 'uygulanan', uygulanan, 'atlanan', atlanan);
end;
$$;

/* Genel bakış: alan doluluğu, durum dağılımı, doğrulanma, son güncellemeler, kuyruk. */
create or replace function public.crm_veri_genel_bakis()
returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $$
declare
  sonuc jsonb;
  toplam integer;
begin
  perform public.crm_yonetici_mi();
  select count(*) into toplam from public.crm_companies where arsiv_at is null;
  select jsonb_build_object(
    'toplamSirket', toplam,
    'alanlar', (select jsonb_agg(jsonb_build_object('alan', a,
        'dolu', (select count(*) from public.crm_companies c where c.arsiv_at is null and public.crm_veri_mevcut(c.id, a) is not null),
        'dogrulandi', (select count(*) from public.crm_veri_kayitlari v join public.crm_companies c on c.id = v.crm_company_id
                       where c.arsiv_at is null and v.alan = a and v.durum = 'dogrulandi')) order by o)
                from unnest(public.crm_veri_alanlari()) with ordinality u(a, o)),
    'durumlar', (select coalesce(jsonb_object_agg(durum, n), '{}'::jsonb) from (
        select v.durum, count(*) n from public.crm_veri_kayitlari v join public.crm_companies c on c.id = v.crm_company_id
        where c.arsiv_at is null group by 1) x),
    'eksikHucre', toplam * 9 - (select count(*) from public.crm_veri_kayitlari v join public.crm_companies c on c.id = v.crm_company_id
                                where c.arsiv_at is null and v.durum in ('bulundu', 'dogrulandi')),
    'son7', (select count(*) from public.crm_veri_kayitlari where kontrol_at > now() - interval '7 days'),
    'son30', (select count(*) from public.crm_veri_kayitlari where kontrol_at > now() - interval '30 days'),
    'takili', (select count(*) from public.crm_veri_kayitlari where durum = 'arastiriliyor' and coalesce(kontrol_at, created_at) < now() - interval '7 days'),
    'kuyruk', (select coalesce(jsonb_agg(x order by (x->>'oncelik')::int desc, x->>'ad'), '[]'::jsonb) from (
        select s as x from jsonb_array_elements(public.crm_veri_listesi()) s
        where not (s->>'arsiv')::boolean and (s->>'dolu')::int < 9
        order by (s->>'oncelik')::int desc, s->>'ad' limit 5) q)
  ) into sonuc;
  return sonuc;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['crm_veri_kaydet(uuid, text, text, text, text, text, text)', 'crm_veri_uygula(uuid, text, boolean)',
                           'crm_veri_listesi()', 'crm_veri_sirket(uuid)', 'crm_veri_toplu(jsonb, jsonb)', 'crm_veri_genel_bakis()'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
