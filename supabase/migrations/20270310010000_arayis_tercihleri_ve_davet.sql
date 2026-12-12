/*
  STAJ ARIYORUM / İŞ ARIYORUM — TERCİHLER, GÜNCELLİK VE GÖRÜŞME DAVETİ
  (12 Aralık 2026, kullanıcı isteği)

  Var olan iki anahtarın (20261103010000) üstüne kuruluyor; anahtarların
  anlamı, rıza damgası ve "yalnız doğrulanmış şirket" kapısı AYNEN kalıyor.

  1. TERCİHLER — student_profiles'a sütun; yeni tablo yok.
     Staj: zorunlu/gönüllü, başlangıç, süre, çalışma şekli.
     İş: part-time/full-time, ilgilenilen pozisyonlar, başlangıç, çalışma şekli.
     Hepsi isteğe bağlı (boş kalabilir). Var olan pref_* sütunlarına
     DOKUNULMADI: onlar staj ile işi ayırmıyor ve eşleşme e-postası onları
     okuyor; anlamlarını değiştirmek çalışan özelliği bozardı.

  2. GÜNCELLİK — staj ve iş AYRI izleniyor.
     *_onay_at: öğrencinin "hâlâ arıyorum" dediği son an (anahtarı açmak da
     onay). 30. günde bildirim (zil + telefon + e-posta) soruyor; 45 gün
     onay gelmezse arayış otomatik kapanıyor ve *_otomatik_pasif_at
     damgalanıyor (öğrenci panelde nedenini görüyor).
     NEDEN *_arayan_at DEĞİL: o rızanın ilk verildiği an ve canlıda çoğu
     Eylül–Kasım'dan. Ona bağlansaydı yayın günü neredeyse herkes bir anda
     listeden düşerdi. Bu yüzden açık olanların onayı YAYIN ANINA
     yazılıyor: ilk soru yayından 30 gün sonra.
     Onay ve pasif damgalarını İSTEMCİ YAZAMIYOR: authenticated rolünün
     student_profiles'ta tablo düzeyi UPDATE yetkisi var (sütun yetkisi
     tek başına korumuyor), o yüzden tetikleyici bu dört sütunu istemciden
     gelen değişiklikte eski hâline döndürüyor. Yalnız sunucu işlevleri
     (`arayisi_onayla`, `arayis_guncelligi`) işlem içi bir bayrakla yazıyor.

  3. ŞİRKET LİSTESİ — `arayan_ogrenciler('tumu')`: her öğrenci TEK satır,
     staj/iş bayraklarıyla. Sayılar ve süzgeçler istemcide; toplam aday
     sayısında mükerrer yok. Eski 'staj' / 'is' çağrıları aynen çalışıyor.
     Tercihler yalnız ilgili arayış AÇIKKEN dönüyor (iş arayışı kapalı
     öğrencinin iş tercihi şirkete gitmiyor). Rıza metni
     (ArayisKartlari.tsx, PAYLASILAN) bu alanları sayacak şekilde
     genişletildi.

  4. GÖRÜŞME DAVETİ — yeni tablo yok; var olan mesajlaşma.
     Davet bir MESAJ: `mesaj_gonder` üzerinden gidiyor, yani istek akışı,
     3 mesaj sınırı, engel ve hız sınırı aynen geçerli; bildirim de var
     olan mesaj tetikleyicisinden. Mesaja üç sütun ekleniyor: hangi ilan,
     durum (bekliyor/kabul/red), yanıt anı. Öğrenci kabul ederse istek
     sohbeti açılıyor; her iki yanıtta da daveti gönderene bildirim gidiyor.

  GERİ ALMA: yeni işlevler düşürülür, arayan_damgasi / arayan_ogrenciler /
  aday_profili / bildirim_eposta_kuyruktan_al / eposta_tetikle_bildirim
  önceki tanımlarına döner, yeni sütunlar düşürülür.
*/


/* ------------------------------------------------------------------ */
/* 1. SÜTUNLAR                                                          */
/* ------------------------------------------------------------------ */

alter table public.student_profiles
  add column if not exists staj_turu              text,
  add column if not exists staj_baslangic         date,
  add column if not exists staj_suresi            text,
  add column if not exists staj_calisma_sekli     text[] not null default '{}',
  add column if not exists is_turu                text[] not null default '{}',
  add column if not exists is_pozisyonlari        text[] not null default '{}',
  add column if not exists is_baslangic           date,
  add column if not exists is_calisma_sekli       text[] not null default '{}',
  add column if not exists staj_onay_at           timestamptz,
  add column if not exists is_onay_at             timestamptz,
  add column if not exists staj_otomatik_pasif_at timestamptz,
  add column if not exists is_otomatik_pasif_at   timestamptz;

alter table public.student_profiles drop constraint if exists staj_turu_gecerli;
alter table public.student_profiles add constraint staj_turu_gecerli
  check (staj_turu is null or staj_turu in ('zorunlu', 'gonullu'));

alter table public.student_profiles drop constraint if exists staj_suresi_gecerli;
alter table public.student_profiles add constraint staj_suresi_gecerli
  check (staj_suresi is null or staj_suresi in ('20', '30', '40', '60', 'uzun'));

/* Çalışma şekli değerleri ilanlarla aynı (work_type): eşleşme tek sözlükle. */
alter table public.student_profiles drop constraint if exists staj_calisma_sekli_gecerli;
alter table public.student_profiles add constraint staj_calisma_sekli_gecerli
  check (staj_calisma_sekli <@ array['On-site', 'Hybrid', 'Remote']::text[]);

alter table public.student_profiles drop constraint if exists is_calisma_sekli_gecerli;
alter table public.student_profiles add constraint is_calisma_sekli_gecerli
  check (is_calisma_sekli <@ array['On-site', 'Hybrid', 'Remote']::text[]);

alter table public.student_profiles drop constraint if exists is_turu_gecerli;
alter table public.student_profiles add constraint is_turu_gecerli
  check (is_turu <@ array['part_time', 'full_time']::text[]);

/* Serbest metin: en çok 10 pozisyon, toplam 800 karakter. */
alter table public.student_profiles drop constraint if exists is_pozisyonlari_sinirli;
alter table public.student_profiles add constraint is_pozisyonlari_sinirli
  check (cardinality(is_pozisyonlari) <= 10
         and coalesce(char_length(array_to_string(is_pozisyonlari, '')), 0) <= 800);

comment on column public.student_profiles.staj_onay_at is
  'Öğrencinin staj arayışını son onayladığı an (açmak da onay). Yalnız sunucu yazar; 45 gün onay yoksa arayış kapanır.';
comment on column public.student_profiles.is_onay_at is
  'Öğrencinin iş arayışını son onayladığı an (açmak da onay). Yalnız sunucu yazar; 45 gün onay yoksa arayış kapanır.';
comment on column public.student_profiles.staj_otomatik_pasif_at is
  'Staj arayışı onaysızlık yüzünden otomatik kapandıysa o an; öğrenci yeniden açınca silinir.';
comment on column public.student_profiles.is_otomatik_pasif_at is
  'İş arayışı onaysızlık yüzünden otomatik kapandıysa o an; öğrenci yeniden açınca silinir.';

alter table public.mesajlar
  add column if not exists davet_ilan_id  uuid references public.listings(id) on delete set null,
  add column if not exists davet_durumu   text,
  add column if not exists davet_yanit_at timestamptz;

alter table public.mesajlar drop constraint if exists mesajlar_davet_durumu_gecerli;
alter table public.mesajlar add constraint mesajlar_davet_durumu_gecerli
  check (davet_durumu is null or davet_durumu in ('bekliyor', 'kabul', 'red'));

create index if not exists mesajlar_davet_ilan
  on public.mesajlar (davet_ilan_id) where davet_ilan_id is not null;


/* ------------------------------------------------------------------ */
/* 2. TETİKLEYİCİ — rıza damgası (aynen) + onay damgası                 */
/* ------------------------------------------------------------------ */

create or replace function public.arayan_damgasi()
returns trigger
language plpgsql
set search_path to 'public', 'extensions', 'pg_temp'
as $$
declare
  sunucu boolean := coalesce(current_setting('stajimvar.arayis_sunucu', true), '') = '1';
begin
  /* Rıza damgası — 20261103010000 ile aynı. */
  if new.is_arayan and not coalesce(old.is_arayan, false) then
    new.is_arayan_at := now();
  elsif not new.is_arayan then
    new.is_arayan_at := null;
  else
    new.is_arayan_at := old.is_arayan_at;
  end if;

  if new.staj_arayan and not coalesce(old.staj_arayan, false) then
    new.staj_arayan_at := now();
  elsif not new.staj_arayan then
    new.staj_arayan_at := null;
  else
    new.staj_arayan_at := old.staj_arayan_at;
  end if;

  /* Onay ve otomatik pasif damgaları: istemciden gelen değer yok sayılıyor. */
  if not sunucu then
    if tg_op = 'UPDATE' then
      new.staj_onay_at := old.staj_onay_at;
      new.is_onay_at := old.is_onay_at;
      new.staj_otomatik_pasif_at := old.staj_otomatik_pasif_at;
      new.is_otomatik_pasif_at := old.is_otomatik_pasif_at;
    else
      new.staj_onay_at := null;
      new.is_onay_at := null;
      new.staj_otomatik_pasif_at := null;
      new.is_otomatik_pasif_at := null;
    end if;
  end if;

  /* Açmak onaydır; kapatınca onay siliniyor. Staj ve iş ayrı. */
  if new.staj_arayan and not coalesce(old.staj_arayan, false) then
    new.staj_onay_at := now();
    new.staj_otomatik_pasif_at := null;
  elsif not new.staj_arayan then
    new.staj_onay_at := null;
  end if;

  if new.is_arayan and not coalesce(old.is_arayan, false) then
    new.is_onay_at := now();
    new.is_otomatik_pasif_at := null;
  elsif not new.is_arayan then
    new.is_onay_at := null;
  end if;

  return new;
end;
$$;

/* Açık olanların ilk onayı yayın anı: ilk soru yayından 30 gün sonra. */
do $$
begin
  perform set_config('stajimvar.arayis_sunucu', '1', true);
  update public.student_profiles
     set staj_onay_at = case when staj_arayan then coalesce(staj_onay_at, now()) end,
         is_onay_at   = case when is_arayan   then coalesce(is_onay_at, now())   end
   where staj_arayan or is_arayan;
  perform set_config('stajimvar.arayis_sunucu', '', true);
end;
$$;


/* ------------------------------------------------------------------ */
/* 3. "HÂLÂ ARIYORUM" — öğrencinin onayı                                */
/* ------------------------------------------------------------------ */

create or replace function public.arayisi_onayla(p_tur text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  ben uuid := auth.uid();
  onay timestamptz;
begin
  if ben is null then
    raise exception 'oturum-yok' using errcode = '42501';
  end if;
  if p_tur not in ('staj', 'is') then
    raise exception 'gecersiz tur: %', p_tur using errcode = 'check_violation';
  end if;

  perform set_config('stajimvar.arayis_sunucu', '1', true);
  if p_tur = 'staj' then
    update student_profiles set staj_onay_at = now()
     where id = ben and staj_arayan
    returning staj_onay_at into onay;
  else
    update student_profiles set is_onay_at = now()
     where id = ben and is_arayan
    returning is_onay_at into onay;
  end if;
  perform set_config('stajimvar.arayis_sunucu', '', true);

  if onay is null then
    raise exception 'arayis-kapali' using errcode = 'P0001';
  end if;

  /* Soru yanıtlandı: zildeki satır okunmuş sayılıyor. */
  update notifications
     set read_at = now()
   where recipient_id = ben
     and type = 'arayis_onay'
     and read_at is null
     and dedupe_key like 'arayis-onay:' || p_tur || ':%';

  return jsonb_build_object('tur', p_tur, 'onay', onay);
end;
$$;

revoke all on function public.arayisi_onayla(text) from public, anon;
grant execute on function public.arayisi_onayla(text) to authenticated;


/* ------------------------------------------------------------------ */
/* 4. GÜNLÜK İŞ — 45. gün pasif, 30. gün soru                           */
/* ------------------------------------------------------------------ */

/*
  `gunluk_bildirimler`e EKLENMEDİ: o tek işlem ve bir parçası düşünce
  bütün günün bildirimleri geri alınıyor (11 Aralık pazartesi olayı).
  Aynı iş akışında (ogrenci-ilan-bildirimleri.yml, 09:00 TR) ayrı bir
  çağrı olarak koşuyor; biri düşerse öteki etkilenmiyor.

  Sıra önemli: önce süresi dolanlar kapanıyor, sonra kalanlara soru
  gidiyor — kapanan birine aynı gün "hâlâ arıyor musun?" gitmiyor.
  Soru her onay döneminde BİR KEZ (dedupe anahtarında onay anı); iş bir
  gün atlansa ertesi gün yine soruyor.
*/
create or replace function public.arayis_guncelligi()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  staj_pasif int := 0;
  is_pasif int := 0;
  staj_soru int := 0;
  is_soru int := 0;
begin
  perform set_config('stajimvar.arayis_sunucu', '1', true);

  with p as (
    update student_profiles
       set staj_arayan = false, staj_otomatik_pasif_at = now()
     where staj_arayan
       and coalesce(staj_onay_at, staj_arayan_at) <= now() - interval '45 days'
    returning 1
  )
  select count(*) into staj_pasif from p;

  with p as (
    update student_profiles
       set is_arayan = false, is_otomatik_pasif_at = now()
     where is_arayan
       and coalesce(is_onay_at, is_arayan_at) <= now() - interval '45 days'
    returning 1
  )
  select count(*) into is_pasif from p;

  perform set_config('stajimvar.arayis_sunucu', '', true);

  with aday as (
    select id, staj_onay_at as onay
      from student_profiles
     where staj_arayan and staj_onay_at <= now() - interval '30 days'
  ), y as (
    insert into notifications (recipient_id, type, title, body, target_url, dedupe_key)
    select id, 'arayis_onay', 'Hâlâ staj arıyor musun?',
           'Staj arayan öğrenciler listesinde görünüyorsun. Hâlâ arıyorsan profilindeki "Ne arıyorsun?" bölümünden onayla; '
             || to_char((onay + interval '45 days') at time zone 'Europe/Istanbul', 'DD.MM.YYYY')
             || ' tarihine kadar onaylamazsan listeden çıkarılırsın.',
           '/profil',
           'arayis-onay:staj:' || id::text || ':' || floor(extract(epoch from onay))::bigint::text
      from aday
    on conflict (dedupe_key) where dedupe_key is not null do nothing
    returning 1
  )
  select count(*) into staj_soru from y;

  with aday as (
    select id, is_onay_at as onay
      from student_profiles
     where is_arayan and is_onay_at <= now() - interval '30 days'
  ), y as (
    insert into notifications (recipient_id, type, title, body, target_url, dedupe_key)
    select id, 'arayis_onay', 'Hâlâ iş arıyor musun?',
           'İş arayan öğrenciler listesinde görünüyorsun. Hâlâ arıyorsan profilindeki "Ne arıyorsun?" bölümünden onayla; '
             || to_char((onay + interval '45 days') at time zone 'Europe/Istanbul', 'DD.MM.YYYY')
             || ' tarihine kadar onaylamazsan listeden çıkarılırsın.',
           '/profil',
           'arayis-onay:is:' || id::text || ':' || floor(extract(epoch from onay))::bigint::text
      from aday
    on conflict (dedupe_key) where dedupe_key is not null do nothing
    returning 1
  )
  select count(*) into is_soru from y;

  insert into zamanlanmis_is_kayitlari (is_adi, islenen, ayrinti)
  values ('arayis_guncelligi', staj_pasif + is_pasif + staj_soru + is_soru,
          jsonb_build_object('staj_pasif', staj_pasif, 'is_pasif', is_pasif,
                             'staj_soru', staj_soru, 'is_soru', is_soru));

  return jsonb_build_object('staj_pasif', staj_pasif, 'is_pasif', is_pasif,
                            'staj_soru', staj_soru, 'is_soru', is_soru);
end;
$$;

revoke all on function public.arayis_guncelligi() from public, anon, authenticated;
grant execute on function public.arayis_guncelligi() to service_role;


/* ------------------------------------------------------------------ */
/* 5. ŞİRKET LİSTESİ VE ADAY PROFİLİ                                    */
/* ------------------------------------------------------------------ */

create or replace function public.arayan_ogrenciler(p_tur text default 'staj')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  sonuc jsonb;
  dogrulanmis boolean;
begin
  if p_tur not in ('is', 'staj', 'tumu') then
    raise exception 'gecersiz tur: %', p_tur using errcode = 'check_violation';
  end if;

  select exists (
    select 1 from company_members cm
    where cm.user_id = auth.uid() and sirket_dogrulandi(cm.company_id)
  ) into dogrulanmis;

  if not dogrulanmis and not public.is_admin() then
    raise exception 'bu liste yalnizca dogrulanmis sirketlere acik'
      using errcode = '42501';
  end if;

  select jsonb_build_object(
    'tur', p_tur,
    'isArayan',   (select count(*) from student_profiles where is_arayan),
    'stajArayan', (select count(*) from student_profiles where staj_arayan),
    'herIkisi',   (select count(*) from student_profiles where is_arayan and staj_arayan),
    /* Her öğrenci bir kez: hem staj hem iş arayan iki kez sayılmıyor. */
    'toplam',     (select count(*) from student_profiles where is_arayan or staj_arayan),
    'ogrenciler', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id',        sp.id,
               'ad',        p.full_name,
               'eposta',    u.email,
               -- Ortak avatar kaynağı; listeye özel bir alan YOK.
               'avatarYolu', s.avatar_path,
               'kullaniciAdi', s.username,
               'okul',      sp.university,
               'fakulte',   sp.faculty,
               'bolum',     sp.department,
               'sinif',     sp.grade_level,
               'sehir',     sp.city,
               'mezuniyet', sp.graduation_year,
               'beceriler', sp.soft_skills,
               'hedefRoller', sp.target_roles,
               'cvVar',     (sp.cv_path is not null),
               'tanitim',   sp.bio,
               'linkedin',  sp.linkedin_url,
               'github',    sp.github_username,
               'portfolyo', sp.portfolio_url,
               'acildi',    case p_tur when 'is' then sp.is_arayan_at
                                       when 'staj' then sp.staj_arayan_at
                                       else greatest(sp.is_arayan_at, sp.staj_arayan_at) end,
               'stajArayan', sp.staj_arayan,
               'isArayan',   sp.is_arayan,
               'stajAcildi', sp.staj_arayan_at,
               'isAcildi',   sp.is_arayan_at,
               /* Tercihler yalnız ilgili arayış AÇIKKEN. */
               'stajTuru',         case when sp.staj_arayan then sp.staj_turu end,
               'stajBaslangic',    case when sp.staj_arayan then sp.staj_baslangic end,
               'stajSuresi',       case when sp.staj_arayan then sp.staj_suresi end,
               'stajCalismaSekli', case when sp.staj_arayan then sp.staj_calisma_sekli else '{}'::text[] end,
               'isTuru',           case when sp.is_arayan then sp.is_turu else '{}'::text[] end,
               'isPozisyonlari',   case when sp.is_arayan then sp.is_pozisyonlari else '{}'::text[] end,
               'isBaslangic',      case when sp.is_arayan then sp.is_baslangic end,
               'isCalismaSekli',   case when sp.is_arayan then sp.is_calisma_sekli else '{}'::text[] end
             ) order by case p_tur when 'is' then sp.is_arayan_at
                                   when 'staj' then sp.staj_arayan_at
                                   else greatest(sp.is_arayan_at, sp.staj_arayan_at) end desc nulls last),
             '[]'::jsonb)
      from student_profiles sp
      left join profiles p on p.id = sp.id
      left join auth.users u on u.id = sp.id
      left join social_profiles s on s.profile_id = sp.id
      where case p_tur when 'is' then sp.is_arayan
                       when 'staj' then sp.staj_arayan
                       else (sp.is_arayan or sp.staj_arayan) end
    )
  ) into sonuc;

  return sonuc;
end;
$$;

revoke all on function public.arayan_ogrenciler(text) from public, anon;
grant execute on function public.arayan_ogrenciler(text) to authenticated;

create or replace function public.aday_profili(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  sonuc jsonb;
  dogrulanmis boolean;
begin
  select exists (
    select 1 from company_members cm
    where cm.user_id = auth.uid() and sirket_dogrulandi(cm.company_id)
  ) into dogrulanmis;

  if not dogrulanmis and not public.is_admin() then
    raise exception 'aday profili yalnizca dogrulanmis sirketlere acik'
      using errcode = '42501';
  end if;

  select jsonb_build_object(
    'id',         sp.id,
    'ad',         p.full_name,
    'eposta',     u.email,
    'avatarYolu', s.avatar_path,
    'kullaniciAdi', s.username,
    'okul',       sp.university,
    'fakulte',    sp.faculty,
    'bolum',      sp.department,
    'sinif',      sp.grade_level,
    'sehir',      sp.city,
    'mezuniyet',  sp.graduation_year,
    'tanitim',    sp.bio,
    'hedefRoller', sp.target_roles,
    'beceriler',  sp.soft_skills,
    'linkedin',   sp.linkedin_url,
    'github',     sp.github_username,
    'portfolyo',  sp.portfolio_url,
    'cvVar',      (sp.cv_path is not null),
    'isArayan',   sp.is_arayan,
    'stajArayan', sp.staj_arayan,
    'isAcildi',   sp.is_arayan_at,
    'stajAcildi', sp.staj_arayan_at,
    'stajTuru',         case when sp.staj_arayan then sp.staj_turu end,
    'stajBaslangic',    case when sp.staj_arayan then sp.staj_baslangic end,
    'stajSuresi',       case when sp.staj_arayan then sp.staj_suresi end,
    'stajCalismaSekli', case when sp.staj_arayan then sp.staj_calisma_sekli else '{}'::text[] end,
    'isTuru',           case when sp.is_arayan then sp.is_turu else '{}'::text[] end,
    'isPozisyonlari',   case when sp.is_arayan then sp.is_pozisyonlari else '{}'::text[] end,
    'isBaslangic',      case when sp.is_arayan then sp.is_baslangic end,
    'isCalismaSekli',   case when sp.is_arayan then sp.is_calisma_sekli else '{}'::text[] end,

    -- Beceriler iki kaynakta: serbest metin dizisi (soft_skills) ve
    -- kayıtlı beceri satırları. İkisi de öğrencinin kendi girdiği veri;
    -- ayrı listelerde gösteriliyor ki "doğrulanmış" gibi okunmasın.
    'yetkinlikler', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'ad', k.name, 'seviye', k.level::text, 'yil', k.years_of_exp
             ) order by k.name), '[]'::jsonb)
      from student_skills k where k.student_id = sp.id
    ),

    'projeler', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'baslik', pr.title,
               'aciklama', pr.description,
               'teknoloji', pr.tech_stack,
               'github', pr.github_url,
               'adres', pr.live_url
             ) order by pr.sort_order, pr.created_at), '[]'::jsonb)
      from student_projects pr where pr.student_id = sp.id
    )
  ) into sonuc
  from student_profiles sp
  left join profiles p on p.id = sp.id
  left join auth.users u on u.id = sp.id
  left join social_profiles s on s.profile_id = sp.id
  where sp.id = p_id
    -- Arayışı kapalı öğrencinin profili açılmıyor.
    and (sp.is_arayan or sp.staj_arayan);

  return sonuc;
end;
$$;

revoke all on function public.aday_profili(uuid) from public, anon;
grant execute on function public.aday_profili(uuid) to authenticated;


/* ------------------------------------------------------------------ */
/* 6. GÖRÜŞME DAVETİ                                                    */
/* ------------------------------------------------------------------ */

/*
  Doğrulanmış şirket üyesi, kendi şirketinin YAYINDAKİ ilanını seçip
  arayışı açık bir öğrenciye davet gönderiyor. Mesajın kendisi
  `mesaj_gonder`den geçiyor; izin, istek, engel ve hız kuralları orada.
  Aynı ilan için bekleyen davet varsa ikincisi gitmiyor (şirketin başka
  bir üyesi de gönderemiyor).
*/
create or replace function public.gorusme_daveti_gonder(p_ogrenci uuid, p_ilan uuid, p_not text default null)
returns public.mesajlar
language plpgsql
security definer
set search_path = public
as $$
declare
  ben uuid := auth.uid();
  ilan record;
  notu text := nullif(btrim(coalesce(p_not, '')), '');
  metin text;
  m public.mesajlar%rowtype;
begin
  if ben is null then
    raise exception 'oturum-yok' using errcode = '42501';
  end if;

  select l.id, l.title, l.company_id, l.status::text as durum
    into ilan
    from listings l
   where l.id = p_ilan;
  if not found or ilan.durum <> 'published' then
    raise exception 'davet-ilan-yok' using errcode = 'P0001';
  end if;

  /* Üye + doğrulanmış şirket: aday listesiyle aynı kapı. */
  if not public.sirket_adaylarini_gorebilir(ilan.company_id) then
    raise exception 'davet-yetki-yok' using errcode = '42501';
  end if;

  if not exists (select 1 from student_profiles sp
                  where sp.id = p_ogrenci and (sp.is_arayan or sp.staj_arayan)) then
    raise exception 'profil-gorunmuyor' using errcode = 'P0001';
  end if;

  if notu is not null and char_length(notu) > 1000 then
    raise exception 'mesaj-cok-uzun' using errcode = 'P0001';
  end if;

  if exists (
    select 1
      from mesajlar x
      join sohbetler s on s.id = x.sohbet_id
     where x.davet_ilan_id = p_ilan
       and x.davet_durumu = 'bekliyor'
       and p_ogrenci in (s.kisi_a, s.kisi_b)
  ) then
    raise exception 'davet-zaten-var' using errcode = 'P0001';
  end if;

  metin := 'Görüşme daveti: '
        || left(btrim(regexp_replace(coalesce(nullif(btrim(ilan.title), ''), 'İlan'), '[[:cntrl:]]+', ' ', 'g')), 200)
        || case when notu is not null then E'\n\n' || notu else '' end;

  select * into m from public.mesaj_gonder(p_ogrenci, metin);

  update mesajlar
     set davet_ilan_id = p_ilan, davet_durumu = 'bekliyor'
   where id = m.id
  returning * into m;

  return m;
end;
$$;

revoke all on function public.gorusme_daveti_gonder(uuid, uuid, text) from public, anon;
grant execute on function public.gorusme_daveti_gonder(uuid, uuid, text) to authenticated;

/*
  Öğrenci daveti kabul ya da reddediyor. Yalnız davetin ALICISI ve
  yalnız bekleyen davet. Kabul, istek aşamasındaki sohbeti açıyor
  (öğrenci yanıt yazmadan da konuşma başlayabilsin). Her iki yanıtta
  daveti gönderene bildirim; öğrenci adına otomatik mesaj yazılmıyor.
*/
create or replace function public.gorusme_davetine_yanit(p_mesaj uuid, p_kabul boolean)
returns public.mesajlar
language plpgsql
security definer
set search_path = public
as $$
declare
  ben uuid := auth.uid();
  m public.mesajlar%rowtype;
  s public.sohbetler%rowtype;
  baslik text;
  kullanici_adi text;
begin
  if ben is null then
    raise exception 'oturum-yok' using errcode = '42501';
  end if;
  if p_kabul is null then
    raise exception 'davet-yok' using errcode = 'P0001';
  end if;

  select * into m from mesajlar where id = p_mesaj for update;
  if not found or m.davet_durumu is distinct from 'bekliyor' then
    raise exception 'davet-yok' using errcode = 'P0001';
  end if;

  select * into s from sohbetler where id = m.sohbet_id;
  if not found or m.gonderen = ben or ben not in (s.kisi_a, s.kisi_b) then
    raise exception 'davet-yok' using errcode = 'P0001';
  end if;

  update mesajlar
     set davet_durumu = case when p_kabul then 'kabul' else 'red' end,
         davet_yanit_at = now()
   where id = m.id
  returning * into m;

  if p_kabul and s.durum = 'istek' then
    update sohbetler set durum = 'acik', kabul_at = now() where id = s.id;
  end if;

  select l.title into baslik from listings l where l.id = m.davet_ilan_id;
  select sp.username into kullanici_adi from social_profiles sp where sp.profile_id = ben;

  insert into notifications (recipient_id, type, title, body, target_url, dedupe_key)
  values (m.gonderen, 'gorusme_daveti_yanit',
          case when p_kabul then 'Görüşme davetin kabul edildi' else 'Görüşme davetin reddedildi' end,
          coalesce(nullif(btrim(baslik), ''), 'İlan') || ' için gönderdiğin görüşme davetine yanıt geldi.',
          case when kullanici_adi is not null then '/mesajlar/' || kullanici_adi else '/mesajlar' end,
          'gorusme-daveti-yanit:' || m.id::text)
  on conflict (dedupe_key) where dedupe_key is not null do nothing;

  return m;
end;
$$;

revoke all on function public.gorusme_davetine_yanit(uuid, boolean) from public, anon;
grant execute on function public.gorusme_davetine_yanit(uuid, boolean) to authenticated;


/* ------------------------------------------------------------------ */
/* 7. E-POSTA — "hâlâ arıyor musun?" sorusu da e-postayla               */
/* ------------------------------------------------------------------ */

/*
  Gövdeler canlıdaki tanımla AYNI (20270308010000 sonrası); tek fark iki
  tür listesine 'arayis_onay' eklenmesi. Bu bir hesap durumu e-postası
  (profilin şirketlere görünürlüğü), pazarlama değil; tercih anahtarı yok.
*/
create or replace function public.bildirim_eposta_kuyruktan_al(p_adet integer default 20, p_kilit_dakika integer default 10)
returns table(id uuid, alici text, tur text, baslik text, govde text, hedef text, created_at timestamp with time zone)
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $$
begin
  /* Tercihi kapalı alıcının bekleyenleri kuyruktan düşüyor (zil bildirimi duruyor). */
  update public.notifications n
     set eposta_gonderildi_at = now(), eposta_son_hata = 'tercih-kapali'
   where n.eposta_gonderildi_at is null
     and n.type in ('yeni_basvuru', 'takip_ilan', 'haftalik_ozet', 'yeni_mesaj')
     and exists (select 1 from public.bildirim_tercihleri t
                  where t.user_id = n.recipient_id
                    and ((n.type = 'yeni_basvuru' and not t.yeni_basvuru_eposta)
                      or (n.type = 'takip_ilan' and not t.takip_ilan_eposta)
                      or (n.type = 'haftalik_ozet' and not t.haftalik_ozet_eposta)
                      or (n.type = 'yeni_mesaj' and not t.mesaj_eposta)));

  /* Mesaj okunduysa (sohbet açıldı, A5 okundu yaptı) e-posta gitmiyor. */
  update public.notifications n
     set eposta_gonderildi_at = now(), eposta_son_hata = 'okundu'
   where n.eposta_gonderildi_at is null
     and n.type = 'yeni_mesaj'
     and n.read_at is not null;

  /* "Hâlâ arıyor musun?" e-posta gitmeden yanıtlandıysa gitmiyor. */
  update public.notifications n
     set eposta_gonderildi_at = now(), eposta_son_hata = 'okundu'
   where n.eposta_gonderildi_at is null
     and n.type = 'arayis_onay'
     and n.read_at is not null;

  /*
    Bir saat içinde engel konduysa ya da sohbet silindiyse e-posta gitmiyor.
    Sohbet kimliği tekilleştirme anahtarında (A5, mesaj:<sohbet>:<mesaj>).
  */
  update public.notifications n
     set eposta_gonderildi_at = now(), eposta_son_hata = 'engel-ya-da-sohbet-yok'
   where n.eposta_gonderildi_at is null
     and n.type = 'yeni_mesaj'
     and not exists (
       select 1 from public.sohbetler s
        where s.id::text = split_part(n.dedupe_key, ':', 2)
          and not exists (select 1 from public.blocks b
                           where (b.blocker_id = s.kisi_a and b.blocked_id = s.kisi_b)
                              or (b.blocker_id = s.kisi_b and b.blocked_id = s.kisi_a)));

  return query
  with alinan as (
    select n.id
      from public.notifications n
     where n.eposta_gonderildi_at is null
       and n.type = any (array['yeni_basvuru', 'takip_ilan', 'sirket_onaylandi', 'sahiplenme_onaylandi', 'haftalik_ozet', 'yeni_mesaj', 'arayis_onay'])
       and (n.type <> 'yeni_mesaj' or n.read_at is null)
       and n.eposta_denemeleri < 8
       and n.eposta_sonraki_at <= now()
       and exists (select 1 from auth.users u
                    where u.id = n.recipient_id and u.email_confirmed_at is not null)
     order by n.created_at
     limit greatest(1, least(p_adet, 100))
       for update skip locked
  ), kilit as (
    update public.notifications g
       set eposta_sonraki_at = now() + make_interval(mins => greatest(1, p_kilit_dakika))
     where g.id in (select a.id from alinan a)
    returning g.*
  )
  select k.id, u.email::text, k.type, k.title, k.body, k.target_url, k.created_at
    from kilit k
    join auth.users u on u.id = k.recipient_id and u.email_confirmed_at is not null;
end;
$$;

revoke all on function public.bildirim_eposta_kuyruktan_al(integer, integer) from public, anon, authenticated;
grant execute on function public.bildirim_eposta_kuyruktan_al(integer, integer) to service_role;

create or replace function public.eposta_tetikle_bildirim()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if exists (select 1 from yeni_satirlar y
              where y.type in ('yeni_basvuru', 'takip_ilan', 'sirket_onaylandi', 'sahiplenme_onaylandi', 'haftalik_ozet', 'arayis_onay')) then
    perform public.eposta_tetik_cagir();
  end if;
  return null;
end;
$$;

revoke all on function public.eposta_tetikle_bildirim() from public, anon, authenticated;
grant execute on function public.eposta_tetikle_bildirim() to service_role;
