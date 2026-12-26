/*
  İLAN ÖZETLERİ — STAJIMVAR'IN KENDİ METNİ (21 Aralık 2026)

  AdSense siteyi 21 Aralık 2026'da yine reddetti. İlan sayfalarının ana
  metni şirketin kaynağından olduğu gibi geliyor; reklam bu yüzden bugüne
  kadar yalnız rehberlerde çıkıyordu (src/lib/reklam-kapisi.mjs).

  Kullanıcı kararı ("Böyle hazırla"): her ilana StajımVar'ın kendi yazdığı
  bir özet ve bilgi kutusu eklenecek, şirket metni kısaltılıp kaynağa
  bağlanacak; reklam yalnız özeti olan ilanda çıkacak. Gelirin ana
  kaynağı ilanlar olduğu için amaç ilanları kapatmak değil, özet
  eklendikçe reklama açmak.

  Bu tablo özetin kendisi. İlanın satırına sütun olarak eklenmedi:
    · içe aktarma hattı ilan satırını her saat yeniden yazıyor; özet
      onun alanı değil, ayrı sahibi var (editör),
    · özet ilan metnine bağlı: kaynak metin değişince özet artık o ilanı
      anlatmıyor olabilir. `kaynak_imzasi` özetin yazıldığı metnin
      md5'i; metin değişince tetikleyici özeti GEÇERSİZ işaretliyor,
      sayfa ve reklam kapısı onu görmüyor (yeniden yazılana kadar).

  Alanlar yalnız ilan metninde AÇIKÇA yazanı taşıyor; yazmıyorsa NULL
  ("ilanda yazmıyor"). Ücret, zorunlu staj uygunluğu ve son başvuru
  tahmin edilmiyor.

  Yazma yalnız servis rolü ve göç ile; ziyaretçi okuyor (yayındaki
  ilanın geçerli özeti).
*/

create table public.ilan_ozetleri (
  listing_id     uuid primary key references public.listings(id) on delete cascade,
  ozet           text not null check (char_length(btrim(ozet)) between 200 and 2500),
  /* Bölüm sayfası sluglar (src/data/bolum-adlari.mjs); bilinmeyen slug çizilmiyor. */
  bolumler       text[] not null default '{}'
                 check (cardinality(bolumler) <= 6),
  ucret          text check (ucret in ('ucretli', 'ucretsiz')),
  zorunlu_staj   text check (zorunlu_staj in ('uygun', 'uygun_degil')),
  son_basvuru    date,
  /* Rehber slug'ı (/rehber/<slug>). */
  rehber         text check (rehber ~ '^[a-z0-9-]{3,80}$'),
  kaynak_imzasi  text not null check (kaynak_imzasi ~ '^[0-9a-f]{32}$'),
  yazildi_at     timestamptz not null default now(),
  gecersiz_at    timestamptz
);

comment on table public.ilan_ozetleri is
  'StajımVar editörünün ilan metninden yazdığı özet ve bilgi kutusu. Kaynak metin değişince geçersiz olur (kaynak_imzasi).';

create index ilan_ozetleri_gecerli_idx on public.ilan_ozetleri (listing_id) where gecersiz_at is null;

/* İlan metninin imzası: özetin hangi metinden yazıldığını gösteriyor. */
create or replace function public.ilan_ozet_imzasi(baslik text, aciklama text)
returns text
language sql immutable
set search_path = ''
as $$
  select md5(coalesce(baslik, '') || E'\n' || coalesce(aciklama, ''));
$$;

/*
  Yazılan özetin imzası ilanın ŞU ANKİ metniyle uyuşmuyorsa özet daha
  yazılırken geçersiz: editör eski bir metni okumuş demek.
*/
create or replace function public.ilan_ozeti_imza_kontrol()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  guncel text;
begin
  select public.ilan_ozet_imzasi(l.title, l.description) into guncel
  from public.listings l where l.id = NEW.listing_id;
  NEW.ozet := btrim(NEW.ozet);
  if guncel is distinct from NEW.kaynak_imzasi then
    NEW.gecersiz_at := coalesce(NEW.gecersiz_at, now());
  else
    NEW.gecersiz_at := null;
  end if;
  return NEW;
end;
$$;

create trigger ilan_ozeti_imza_kontrol_tg
  before insert or update on public.ilan_ozetleri
  for each row execute function public.ilan_ozeti_imza_kontrol();

/* İlanın başlığı ya da metni değişince özet geçersiz. */
create or replace function public.ilan_ozeti_metin_degisti()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if OLD.title is distinct from NEW.title or OLD.description is distinct from NEW.description then
    update public.ilan_ozetleri
       set gecersiz_at = now()
     where listing_id = NEW.id
       and gecersiz_at is null
       and kaynak_imzasi <> public.ilan_ozet_imzasi(NEW.title, NEW.description);
  end if;
  return NEW;
end;
$$;

revoke all on function public.ilan_ozeti_metin_degisti() from public, anon, authenticated;
revoke all on function public.ilan_ozeti_imza_kontrol() from public, anon, authenticated;

create trigger ilan_ozeti_metin_degisti_tg
  after update of title, description on public.listings
  for each row execute function public.ilan_ozeti_metin_degisti();

alter table public.ilan_ozetleri enable row level security;

/*
  Ziyaretçi yalnız GEÇERLİ özeti ve yalnız yayındaki ilanınkini görüyor.
  `listings` okuması çağıranın kendi satır politikasıyla yapılıyor: taslak
  ya da kapalı ilanın özeti sızmıyor.
*/
create policy "gecerli ozet okunur" on public.ilan_ozetleri
  for select to anon, authenticated
  using (
    gecersiz_at is null
    and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'published')
  );

revoke all on public.ilan_ozetleri from anon, authenticated;
grant select (listing_id, ozet, bolumler, ucret, zorunlu_staj, son_basvuru, rehber, yazildi_at)
  on public.ilan_ozetleri to anon, authenticated;
