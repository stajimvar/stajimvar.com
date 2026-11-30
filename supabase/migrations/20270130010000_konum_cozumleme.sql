/*
  KONUM ÇÖZÜMLEME VE TEK SAYAÇ (30 Kasım 2026)

  ÖLÇÜLEN ÇELİŞKİ (canlı, 30 Kasım 2026)
    /staj-ilanlari : Türkiye 147 ilan, İstanbul 111
    /staj-raporu   : Türkiye 148 ilan, İstanbul 51
  İki sebep:
    1. `listings.il` yalnız bir toplu işle (20261024010000) yazılmıştı;
       sonradan gelen 79 Türkiye ilanında boştu. Rapor bu sütunu sayıyor,
       liste ham `city` metninden kendisi türetiyordu.
    2. Rapor son başvurusu geçmiş ilanı da sayıyordu (148), katalog
       saymıyordu (147).

  BU GÖÇ
    1. `konum_sozlugu`: il adları ve ilçe/semt sözlüğü. İÇERİK ELLE
       YAZILMADI: `node scripts/konum-sozlugu.mjs` çıktısı (kaynak
       src/lib/il-bul.mjs + src/lib/konum-coz.mjs). Test ikisinin aynı
       olduğunu denetliyor.
    2. `konum_coz(city, country_code)`: src/lib/konum-coz.mjs ile aynı
       kural. İlçe asla il değil; birden fazla il ya da hiç il yoksa
       `okunamadi`. İlan silinmiyor, gizlenmiyor.
    3. `konum_durumu` sütunu ve tetikleyici: şehir ya da ülke her
       değiştiğinde `il`, `ilce`, `konum_durumu` aynı kuralla yazılıyor.
       Bütün satırlar bir kez geri dolduruluyor.
    4. `ilan_sayaclari()`: açık ilan, Türkiye, yurt dışı, ülkesi belirsiz,
       il dağılımı, şirket, son kontrol ve raporun diğer sayıları TEK
       sorgudan. "Açık" katalogla aynı tanım: yayında ve son başvurusu
       geçmemiş. Katalog (`get_published_listings_catalog_v3`) ili aynı
       `il` sütunundan saydığı için iki sayfa artık aynı rakamı veriyor.
*/

/* ------------------------------------------------------------ sözlük */

create table if not exists public.konum_sozlugu (
  sira    integer primary key,
  anahtar text    not null,
  il      text    not null,
  ilce    text
);
comment on table public.konum_sozlugu is
  'Konum çözümleme sözlüğü. Elle düzenlenmez: scripts/konum-sozlugu.mjs çıktısı (kaynak src/lib/il-bul.mjs, src/lib/konum-coz.mjs).';

alter table public.konum_sozlugu enable row level security;
revoke all on public.konum_sozlugu from public, anon, authenticated;

truncate public.konum_sozlugu;
insert into public.konum_sozlugu (sira, anahtar, il, ilce) values
  (1, 'adana', 'Adana', null),
  (2, 'adiyaman', 'Adıyaman', null),
  (3, 'afyonkarahisar', 'Afyonkarahisar', null),
  (4, 'agri', 'Ağrı', null),
  (5, 'aksaray', 'Aksaray', null),
  (6, 'amasya', 'Amasya', null),
  (7, 'ankara', 'Ankara', null),
  (8, 'antalya', 'Antalya', null),
  (9, 'ardahan', 'Ardahan', null),
  (10, 'artvin', 'Artvin', null),
  (11, 'aydin', 'Aydın', null),
  (12, 'balikesir', 'Balıkesir', null),
  (13, 'bartin', 'Bartın', null),
  (14, 'batman', 'Batman', null),
  (15, 'bayburt', 'Bayburt', null),
  (16, 'bilecik', 'Bilecik', null),
  (17, 'bingol', 'Bingöl', null),
  (18, 'bitlis', 'Bitlis', null),
  (19, 'bolu', 'Bolu', null),
  (20, 'burdur', 'Burdur', null),
  (21, 'bursa', 'Bursa', null),
  (22, 'canakkale', 'Çanakkale', null),
  (23, 'cankiri', 'Çankırı', null),
  (24, 'corum', 'Çorum', null),
  (25, 'denizli', 'Denizli', null),
  (26, 'diyarbakir', 'Diyarbakır', null),
  (27, 'duzce', 'Düzce', null),
  (28, 'edirne', 'Edirne', null),
  (29, 'elazig', 'Elazığ', null),
  (30, 'erzincan', 'Erzincan', null),
  (31, 'erzurum', 'Erzurum', null),
  (32, 'eskisehir', 'Eskişehir', null),
  (33, 'gaziantep', 'Gaziantep', null),
  (34, 'giresun', 'Giresun', null),
  (35, 'gumushane', 'Gümüşhane', null),
  (36, 'hakkari', 'Hakkâri', null),
  (37, 'hatay', 'Hatay', null),
  (38, 'igdir', 'Iğdır', null),
  (39, 'isparta', 'Isparta', null),
  (40, 'istanbul', 'İstanbul', null),
  (41, 'izmir', 'İzmir', null),
  (42, 'kahramanmaras', 'Kahramanmaraş', null),
  (43, 'karabuk', 'Karabük', null),
  (44, 'karaman', 'Karaman', null),
  (45, 'kars', 'Kars', null),
  (46, 'kastamonu', 'Kastamonu', null),
  (47, 'kayseri', 'Kayseri', null),
  (48, 'kirikkale', 'Kırıkkale', null),
  (49, 'kirklareli', 'Kırklareli', null),
  (50, 'kirsehir', 'Kırşehir', null),
  (51, 'kilis', 'Kilis', null),
  (52, 'kocaeli', 'Kocaeli', null),
  (53, 'konya', 'Konya', null),
  (54, 'kutahya', 'Kütahya', null),
  (55, 'malatya', 'Malatya', null),
  (56, 'manisa', 'Manisa', null),
  (57, 'mardin', 'Mardin', null),
  (58, 'mersin', 'Mersin', null),
  (59, 'mugla', 'Muğla', null),
  (60, 'mus', 'Muş', null),
  (61, 'nevsehir', 'Nevşehir', null),
  (62, 'nigde', 'Niğde', null),
  (63, 'ordu', 'Ordu', null),
  (64, 'osmaniye', 'Osmaniye', null),
  (65, 'rize', 'Rize', null),
  (66, 'sakarya', 'Sakarya', null),
  (67, 'samsun', 'Samsun', null),
  (68, 'siirt', 'Siirt', null),
  (69, 'sinop', 'Sinop', null),
  (70, 'sivas', 'Sivas', null),
  (71, 'sanliurfa', 'Şanlıurfa', null),
  (72, 'sirnak', 'Şırnak', null),
  (73, 'tekirdag', 'Tekirdağ', null),
  (74, 'tokat', 'Tokat', null),
  (75, 'trabzon', 'Trabzon', null),
  (76, 'tunceli', 'Tunceli', null),
  (77, 'usak', 'Uşak', null),
  (78, 'van', 'Van', null),
  (79, 'yalova', 'Yalova', null),
  (80, 'yozgat', 'Yozgat', null),
  (81, 'zonguldak', 'Zonguldak', null),
  (82, 'adalar', 'İstanbul', 'Adalar'),
  (83, 'arnavutkoy', 'İstanbul', 'Arnavutköy'),
  (84, 'atasehir', 'İstanbul', 'Ataşehir'),
  (85, 'avcilar', 'İstanbul', 'Avcılar'),
  (86, 'bagcilar', 'İstanbul', 'Bağcılar'),
  (87, 'bahcelievler', 'İstanbul', 'Bahçelievler'),
  (88, 'bakirkoy', 'İstanbul', 'Bakırköy'),
  (89, 'basaksehir', 'İstanbul', 'Başakşehir'),
  (90, 'bayrampasa', 'İstanbul', 'Bayrampaşa'),
  (91, 'besiktas', 'İstanbul', 'Beşiktaş'),
  (92, 'beykoz', 'İstanbul', 'Beykoz'),
  (93, 'beylikduzu', 'İstanbul', 'Beylikdüzü'),
  (94, 'beyoglu', 'İstanbul', 'Beyoğlu'),
  (95, 'buyukcekmece', 'İstanbul', 'Büyükçekmece'),
  (96, 'catalca', 'İstanbul', 'Çatalca'),
  (97, 'cekmekoy', 'İstanbul', 'Çekmeköy'),
  (98, 'esenler', 'İstanbul', 'Esenler'),
  (99, 'esenyurt', 'İstanbul', 'Esenyurt'),
  (100, 'eyupsultan', 'İstanbul', 'Eyüpsultan'),
  (101, 'eyup', 'İstanbul', 'Eyüpsultan'),
  (102, 'fatih', 'İstanbul', 'Fatih'),
  (103, 'gaziosmanpasa', 'İstanbul', 'Gaziosmanpaşa'),
  (104, 'gungoren', 'İstanbul', 'Güngören'),
  (105, 'kadikoy', 'İstanbul', 'Kadıköy'),
  (106, 'kagithane', 'İstanbul', 'Kağıthane'),
  (107, 'kartal', 'İstanbul', 'Kartal'),
  (108, 'kucukcekmece', 'İstanbul', 'Küçükçekmece'),
  (109, 'maltepe', 'İstanbul', 'Maltepe'),
  (110, 'pendik', 'İstanbul', 'Pendik'),
  (111, 'sancaktepe', 'İstanbul', 'Sancaktepe'),
  (112, 'sariyer', 'İstanbul', 'Sarıyer'),
  (113, 'silivri', 'İstanbul', 'Silivri'),
  (114, 'sultanbeyli', 'İstanbul', 'Sultanbeyli'),
  (115, 'sultangazi', 'İstanbul', 'Sultangazi'),
  (116, 'sile', 'İstanbul', 'Şile'),
  (117, 'sisli', 'İstanbul', 'Şişli'),
  (118, 'tuzla', 'İstanbul', 'Tuzla'),
  (119, 'umraniye', 'İstanbul', 'Ümraniye'),
  (120, 'uskudar', 'İstanbul', 'Üsküdar'),
  (121, 'zeytinburnu', 'İstanbul', 'Zeytinburnu'),
  (122, 'maslak', 'İstanbul', null),
  (123, 'levent', 'İstanbul', null),
  (124, 'zincirlikuyu', 'İstanbul', null),
  (125, 'etiler', 'İstanbul', null),
  (126, 'mecidiyekoy', 'İstanbul', null),
  (127, 'kozyatagi', 'İstanbul', null),
  (128, 'altunizade', 'İstanbul', null),
  (129, 'bomonti', 'İstanbul', null),
  (130, 'karakoy', 'İstanbul', null),
  (131, 'kavacik', 'İstanbul', null),
  (132, 'gayrettepe', 'İstanbul', null),
  (133, 'kurtkoy', 'İstanbul', null),
  (134, 'atakoy', 'İstanbul', null),
  (135, 'yenibosna', 'İstanbul', null),
  (136, 'ikitelli', 'İstanbul', null),
  (137, 'gunesli', 'İstanbul', null),
  (138, 'taksim', 'İstanbul', null),
  (139, 'nisantasi', 'İstanbul', null),
  (140, 'vadistanbul', 'İstanbul', null),
  (141, 'atasehir finans merkezi', 'İstanbul', null),
  (142, 'cankaya', 'Ankara', 'Çankaya'),
  (143, 'kecioren', 'Ankara', 'Keçiören'),
  (144, 'yenimahalle', 'Ankara', 'Yenimahalle'),
  (145, 'mamak', 'Ankara', 'Mamak'),
  (146, 'etimesgut', 'Ankara', 'Etimesgut'),
  (147, 'sincan', 'Ankara', 'Sincan'),
  (148, 'altindag', 'Ankara', 'Altındağ'),
  (149, 'pursaklar', 'Ankara', 'Pursaklar'),
  (150, 'golbasi', 'Ankara', 'Gölbaşı'),
  (151, 'polatli', 'Ankara', 'Polatlı'),
  (152, 'kizilay', 'Ankara', null),
  (153, 'sogutozu', 'Ankara', null),
  (154, 'cukurambar', 'Ankara', null),
  (155, 'ostim', 'Ankara', null),
  (156, 'teknokent ankara', 'Ankara', null),
  (157, 'konak', 'İzmir', 'Konak'),
  (158, 'karsiyaka', 'İzmir', 'Karşıyaka'),
  (159, 'bornova', 'İzmir', 'Bornova'),
  (160, 'buca', 'İzmir', 'Buca'),
  (161, 'bayrakli', 'İzmir', 'Bayraklı'),
  (162, 'gaziemir', 'İzmir', 'Gaziemir'),
  (163, 'cigli', 'İzmir', 'Çiğli'),
  (164, 'balcova', 'İzmir', 'Balçova'),
  (165, 'narlidere', 'İzmir', 'Narlıdere'),
  (166, 'torbali', 'İzmir', 'Torbalı'),
  (167, 'menemen', 'İzmir', 'Menemen'),
  (168, 'urla', 'İzmir', 'Urla'),
  (169, 'cesme', 'İzmir', 'Çeşme'),
  (170, 'aliaga', 'İzmir', 'Aliağa'),
  (171, 'kemalpasa', 'İzmir', 'Kemalpaşa'),
  (172, 'karabaglar', 'İzmir', 'Karabağlar'),
  (173, 'gebze', 'Kocaeli', 'Gebze'),
  (174, 'cayirova', 'Kocaeli', 'Çayırova'),
  (175, 'darica', 'Kocaeli', 'Darıca'),
  (176, 'izmit', 'Kocaeli', 'İzmit'),
  (177, 'korfez', 'Kocaeli', 'Körfez'),
  (178, 'golcuk', 'Kocaeli', 'Gölcük'),
  (179, 'dilovasi', 'Kocaeli', 'Dilovası'),
  (180, 'kartepe', 'Kocaeli', 'Kartepe'),
  (181, 'nilufer', 'Bursa', 'Nilüfer'),
  (182, 'osmangazi', 'Bursa', 'Osmangazi'),
  (183, 'yildirim', 'Bursa', 'Yıldırım'),
  (184, 'gemlik', 'Bursa', 'Gemlik'),
  (185, 'inegol', 'Bursa', 'İnegöl'),
  (186, 'mudanya', 'Bursa', 'Mudanya'),
  (187, 'corlu', 'Tekirdağ', 'Çorlu'),
  (188, 'cerkezkoy', 'Tekirdağ', 'Çerkezköy'),
  (189, 'kapakli', 'Tekirdağ', 'Kapaklı'),
  (190, 'suleymanpasa', 'Tekirdağ', 'Süleymanpaşa'),
  (191, 'ergene', 'Tekirdağ', 'Ergene'),
  (192, 'muratli', 'Tekirdağ', 'Muratlı'),
  (193, 'manisa', 'Manisa', null),
  (194, 'turgutlu', 'Manisa', 'Turgutlu'),
  (195, 'salihli', 'Manisa', 'Salihli'),
  (196, 'akhisar', 'Manisa', 'Akhisar'),
  (197, 'sehitkamil', 'Gaziantep', 'Şehitkamil'),
  (198, 'sahinbey', 'Gaziantep', 'Şahinbey'),
  (199, 'seyhan', 'Adana', 'Seyhan'),
  (200, 'cukurova', 'Adana', 'Çukurova'),
  (201, 'tarsus', 'Mersin', 'Tarsus'),
  (202, 'yenisehir', 'Mersin', 'Yenişehir'),
  (203, 'selcuklu', 'Konya', 'Selçuklu'),
  (204, 'meram', 'Konya', 'Meram'),
  (205, 'melikgazi', 'Kayseri', 'Melikgazi'),
  (206, 'kocasinan', 'Kayseri', 'Kocasinan'),
  (207, 'odunpazari', 'Eskişehir', 'Odunpazarı'),
  (208, 'tepebasi', 'Eskişehir', 'Tepebaşı'),
  (209, 'kepez', 'Antalya', 'Kepez'),
  (210, 'muratpasa', 'Antalya', 'Muratpaşa'),
  (211, 'konyaalti', 'Antalya', 'Konyaaltı'),
  (212, 'ceyhan', 'Adana', 'Ceyhan'),
  (213, 'yunusemre', 'Manisa', 'Yunusemre'),
  (214, 'camlica', 'İstanbul', null),
  (215, 'ahlatlibel', 'Ankara', null);


/* --------------------------------------------------------- çözümleme */

/* src/lib/il-bul.mjs `katla` ile aynı: Türkçe harfleri katla, küçült, kırp. */
create or replace function public.konum_katla(p text)
returns text language sql immutable set search_path = public, pg_temp
as $$
  select btrim(lower(translate(coalesce(p, ''), 'ıİIğĞüÜşŞöÖçÇâîû', 'iiigguussooccaiu')))
$$;

/* src/lib/konum-coz.mjs `konumCoz` ile aynı kural. */
create or replace function public.konum_coz(
  p_city text, p_ulke text,
  out il text, out ilce text, out durum text)
language plpgsql stable set search_path = public, pg_temp
as $$
declare
  ulke   text := upper(btrim(coalesce(p_ulke, '')));
  temiz  text := public.konum_katla(p_city);
  iller  text[];
begin
  if ulke !~ '^[A-Z]{2}$' then ulke := null; end if;
  if ulke is not null and ulke <> 'TR' then
    durum := 'yurtdisi';
    return;
  end if;
  if temiz = '' then
    durum := case when ulke is null then 'ulkesiz' else 'bos' end;
    return;
  end if;

  select array_agg(distinct s.il) into iller
    from public.konum_sozlugu s
   where temiz ~ ('(^|[^a-z0-9])' || s.anahtar || '([^a-z0-9]|$)');

  if coalesce(cardinality(iller), 0) = 1 then
    il := iller[1];
    select s.ilce into ilce
      from public.konum_sozlugu s
     where s.il = iller[1] and s.ilce is not null
       and temiz ~ ('(^|[^a-z0-9])' || s.anahtar || '([^a-z0-9]|$)')
     order by strpos(temiz, s.anahtar), s.sira
     limit 1;
  end if;

  durum := case when ulke is null then 'ulkesiz' when il is not null then 'il' else 'okunamadi' end;
end;
$$;

revoke all on function public.konum_katla(text) from public, anon, authenticated;
revoke all on function public.konum_coz(text, text) from public, anon, authenticated;

/* ----------------------------------------------------- sütun ve tetik */

alter table public.listings add column if not exists konum_durumu text;
alter table public.listings drop constraint if exists listings_konum_durumu_gecerli;
alter table public.listings add constraint listings_konum_durumu_gecerli check (
  konum_durumu is null or konum_durumu in ('il', 'okunamadi', 'bos', 'yurtdisi', 'ulkesiz')
);
comment on column public.listings.konum_durumu is
  'il | okunamadi | bos | yurtdisi | ulkesiz. Tetikleyiciyle yazılır (konum_coz). okunamadi = Türkiye ilanı ama metinden tek il çıkmadı (çoklu şehir, bina adı, okunamayan metin); ilan yayında kalır, şehir sayısına girmez.';

grant select (konum_durumu) on public.listings to anon, authenticated;

create or replace function public.listings_konum_doldur()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  k record;
begin
  select * into k from public.konum_coz(new.city, new.country_code);
  new.il := k.il;
  new.ilce := k.ilce;
  new.konum_durumu := k.durum;
  return new;
end;
$$;
revoke all on function public.listings_konum_doldur() from public, anon, authenticated;

drop trigger if exists listings_konum_doldur on public.listings;
create trigger listings_konum_doldur
  before insert or update of city, country_code on public.listings
  for each row execute function public.listings_konum_doldur();

/*
  Normalize alan: `updated_at` / `content_updated_at` bunun değişmesiyle
  oynamasın (20261025010000 deseni). Liste 20261109010000'dekiyle aynı,
  yalnız `konum_durumu` eklendi.
*/
create or replace function public.listings_normalize_alanlari()
returns text[] language sql immutable set search_path to 'public'
as $$
  select array['il','ilce','uzaktan','ilan_tipi','kaynak_durumu','apply_url_ok','alan_idleri','konum_durumu']::text[];
$$;

/* Geri doldurma: yalnız farklı olan satırlar yazılıyor. */
update public.listings l
   set il = k.il, ilce = k.ilce, konum_durumu = k.durum
  from public.listings x
  cross join lateral public.konum_coz(x.city, x.country_code) k
 where l.id = x.id
   and (l.il is distinct from k.il or l.ilce is distinct from k.ilce
        or l.konum_durumu is distinct from k.durum);

/* ------------------------------------------------------------ sayaç */

/*
  TEK SAYAÇ. /staj-raporu, /staj-ilanlari'nın özet satırı, ana sayfanın
  sayaç satırı ve ön render bunu okuyor. Kapsam "açık ilan":
  yayında ve son başvurusu geçmemiş (katalog sözleşmesiyle aynı).
  Coğrafya ülke koduyla: TR = Türkiye, başka kod = yurt dışı, kod yok =
  ülkesi belirsiz (Türkiye'ye katılmıyor). İl dağılımı yalnız Türkiye
  ilanlarından ve `il` sütunundan — katalogun şehir sayısıyla aynı yer.
*/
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
      Dönem: yalnız kaynakta açıkça bilinen (lib/staj-turu kaynaktakiDonem).
      'All Year' sütunun varsayılanı; yalnız şirketin kendi formunda seçtiği
      ilanda sayılıyor. Etiket JS'te (donemEtiketi).
    */
    'donemler',         coalesce((select jsonb_agg(jsonb_build_object('term', term, 'adet', adet) order by adet desc, term)
                                    from (select term::text term, count(*) adet from tr
                                           where term::text <> 'All Year' or origin::text = 'employer_posted'
                                           group by term::text) x), '[]'::jsonb),
    'hesaplandi',       now()
  )
$$;

revoke all on function public.ilan_sayaclari() from public;
grant execute on function public.ilan_sayaclari() to anon, authenticated, service_role;
comment on function public.ilan_sayaclari() is
  'Tek sayaç: açık ilan (yayında + son başvurusu geçmemiş), Türkiye/yurt dışı/ülkesi belirsiz, il dağılımı, şirket, son kontrol ve rapor sayıları. Herkese açık; yalnız toplam döner.';
