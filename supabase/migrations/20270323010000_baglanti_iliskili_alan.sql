-- BAĞLANTI: AYNI YA DA İLİŞKİLİ MESLEKİ ALAN (Faz B-3, 19 Aralık 2026)
--
-- KULLANICI KARARI: "getir" — mesajlaşmadaki kural (8 Aralık: ilişkili
-- alan → istek) bağlantıya da geliyor.
--
-- ÖLÇÜLEN SORUN (canlı, 19 Aralık 2026): öneriler mesleki alandan (45 alan,
-- 84 ilişki) geliyor, bağlantı kuralı hâlâ 24'lük sektöre bakıyordu
-- (`ayni_sektorde`, 20261019010000). Bir öğrencinin ilişkili alanlarında
-- 12 yayında öğrenci vardı; hepsi başka sektörde olduğu için kural eliyor,
-- "Tanıyor olabileceğin kişiler" boş kalıyordu.
--
-- KURAL: bağlantı, taraflar
--   · aynı sektördeyse (eski kural, kimse bağlantı hakkını kaybetmiyor) YA DA
--   · aynı ya da ilişkili mesleki alandaysa (`alanlar_iliskili`, 20270226010000)
-- kurulabilir. İki uçta da (gönderme politikası + kabul tetikleyicisi)
-- aynı yardımcı: kural çiğneyen istek oluşmuyor, araya giren değişiklikte
-- kabul edilemiyor. Engel kontrolü aynen duruyor.
--
-- DOKUNULMAYANLAR: profil görünürlüğü (`sosyal_gorunur`), paylaşım
-- görünürlüğü, alan topluluğu kitlesi, `ayni_sektorde`in kendisi (başka
-- yerlerde de kullanılıyor; değiştirilmiyor, sarmalanıyor).
-- Gövdeler 20261019010000'deki sürümlerin AYNISI; yalnız kural çağrısı
-- `baglanabilir` oldu ve `baglanti_engeli` sebebi mesleki alanı da sayıyor.

create or replace function sosyal_gizli.baglanabilir(hedef uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    sosyal_gizli.ayni_sektorde(hedef)
    or sosyal_gizli.alanlar_iliskili(sosyal_gizli.mesleki_alan(auth.uid()), sosyal_gizli.mesleki_alan(hedef)),
    false)
$$;

revoke all on function sosyal_gizli.baglanabilir(uuid) from public, anon, authenticated;
-- Politika ve tetikleyici çağıranın kimliğiyle değerlendiriliyor.
grant execute on function sosyal_gizli.baglanabilir(uuid) to authenticated;

comment on function sosyal_gizli.baglanabilir(uuid) is
  'Bağlantı kuralı (20270323010000): aynı sektör YA DA aynı/ilişkili mesleki alan. Profil görünürlüğü buna bağlı değil.';

/* 1) GÖNDERME UCU */
drop policy if exists "ayni sektore istek gonderir" on public.connections;
create policy "ayni sektore istek gonderir" on public.connections
  for insert to authenticated
  with check (
    requester_id = auth.uid()
    and sosyal_gizli.sosyal_gorunur(addressee_id)
    and sosyal_gizli.baglanabilir(addressee_id)
  );

/* 2) KABUL UCU */
create or replace function public.baglanti_gecis_kontrol()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  karsi_taraf uuid;
begin
  /* ---------------------------------------------------------- INSERT */
  if tg_op = 'INSERT' then
    if new.durum <> 'bekliyor' then
      raise exception 'Bağlantı yalnız "bekliyor" durumunda açılabilir.'
        using errcode = '42501';
    end if;
    /* İstemci ne gönderirse göndersin: yeni istekte yanıt zamanı yok. */
    new.responded_at := null;
    return new;
  end if;

  /* ---------------------------------------------------------- UPDATE */

  /*
    KİMLİK ALANLARI DEĞİŞMEZ

    Bu olmasaydı kullanıcı kendi satırındaki addressee_id'yi başka birine
    çevirip o kişiyle "kabul edilmiş" bir bağlantı uydurabilirdi.
  */
  if new.requester_id is distinct from old.requester_id
     or new.addressee_id is distinct from old.addressee_id then
    raise exception 'Bağlantının tarafları değiştirilemez.'
      using errcode = '42501';
  end if;

  /*
    OTURUMSUZ ÇAĞRI: aktöre bağlı kurallar değerlendirilemiyor. Bu yola
    yalnız service_role, göç betikleri ve bakım işleri düşüyor; hepsi
    RLS'i zaten atlıyor, yani burada bir ayrıcalık kazanılmıyor. Kimlik
    değişmezliği yukarıda, bu daldan ÖNCE uygulanıyor.
  */
  if auth.uid() is null then
    return new;
  end if;

  karsi_taraf := case when auth.uid() = old.requester_id
                      then old.addressee_id else old.requester_id end;

  /*
    ALAN VE ENGEL HER GEÇİŞTE YENİDEN OKUNUYOR. Gönderme ucunda da
    sınanıyor; burası araya giren değişiklik için.
  */
  if not sosyal_gizli.baglanabilir(karsi_taraf)
     or sosyal_gizli.engelli_mi(karsi_taraf) then
    raise exception 'Farklı alan ya da engel varken bağlantı değiştirilemez.'
      using errcode = '42501';
  end if;

  if new.durum is not distinct from old.durum then
    /* Durum dışı güncelleme: yanıt zamanı istemciyle oynatılamaz. */
    new.responded_at := old.responded_at;
    return new;
  end if;

  /* ------------------------------------------ red → bekliyor (yeniden dene) */
  if old.durum = 'red' and new.durum = 'bekliyor' then
    if auth.uid() is distinct from old.requester_id then
      raise exception 'Reddedilen isteği yalnız gönderen yeniden başlatabilir.'
        using errcode = '42501';
    end if;

    /*
      Süre ESKİ satırın yanıt zamanından ölçülüyor: istemci `responded_at`
      alanına eski bir tarih yazarak süreyi atlayamıyor.
    */
    if old.responded_at is null
       or now() - old.responded_at < public.baglanti_red_bekleme() then
      raise exception 'Reddedilen isteği yeniden göndermek için bekleme süresi dolmadı.'
        using errcode = '42501';
    end if;

    new.responded_at := null;
    return new;
  end if;

  /* ------------------------------------------------- bekliyor → kabul/red */
  if old.durum <> 'bekliyor' then
    raise exception 'Yalnız bekleyen bir istek kabul veya reddedilebilir.'
      using errcode = '42501';
  end if;

  if new.durum not in ('kabul', 'red') then
    raise exception 'Geçersiz bağlantı durumu geçişi.'
      using errcode = '42501';
  end if;

  /*
    KABUL VE RED YALNIZ İSTEĞİ ALANA AİT. Gönderen kendi isteğini kabul
    edemiyor; simetrik bağlantı modelinin tamamı buna dayanıyor.
  */
  if auth.uid() is distinct from old.addressee_id then
    raise exception 'Bir isteği yalnız isteği alan kullanıcı yanıtlayabilir.'
      using errcode = '42501';
  end if;

  new.responded_at := now();
  return new;
end;
$$;

/* 3) SEBEP */
create or replace function public.baglanti_engeli(hedef uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null or hedef is null then 'gorunmez'
    when hedef = auth.uid() then 'yok'
    when sosyal_gizli.engelli_mi(hedef) then 'engel'
    when not exists (
      select 1 from public.social_profiles o
       where o.profile_id = hedef and o.yayinda_mi
    ) then 'gorunmez'
    -- B-3: aynı sektör ya da aynı/ilişkili mesleki alan → kurulabilir.
    when sosyal_gizli.baglanabilir(hedef) then 'yok'
    -- Kurulamıyorsa sebep: önce benim alanım, sonra onunki, sonra fark.
    when sosyal_gizli.mesleki_alan(auth.uid()) is null and not exists (
      select 1 from public.social_profiles ben
       where ben.profile_id = auth.uid() and ben.sector_id is not null
    ) then 'alanim-yok'
    when sosyal_gizli.mesleki_alan(hedef) is null and not exists (
      select 1 from public.social_profiles o
       where o.profile_id = hedef and o.sector_id is not null
    ) then 'alani-yok'
    else 'farkli-alan'
  end
$$;

revoke all on function public.baglanti_engeli(uuid) from public, anon;
grant execute on function public.baglanti_engeli(uuid) to authenticated;
