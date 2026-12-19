-- GERİ ALMA: 20270322010000_baglanti_iliskili_alan.sql
-- Göç klasöründe DEĞİL: CI çalıştırmaz. Yönetici elle, tek işlem içinde çalıştırır
-- ya da içeriği yeni bir göç olarak yayına alınır.
-- Kural yeniden yalnız aynı sektöre döner. Bu arada kurulmuş bağlantılar SİLİNMEZ;
-- yalnız yeni istek ve bekleyen isteğin kabulü eski kurala tabi olur.
begin;
drop policy if exists "ayni sektore istek gonderir" on public.connections;
create policy "ayni sektore istek gonderir" on public.connections
  for insert to authenticated
  with check (
    requester_id = auth.uid()
    and sosyal_gizli.sosyal_gorunur(addressee_id)
    and sosyal_gizli.ayni_sektorde(addressee_id)
  );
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
  if not sosyal_gizli.ayni_sektorde(karsi_taraf)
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
    when not exists (
      select 1 from public.social_profiles ben
       where ben.profile_id = auth.uid() and ben.sector_id is not null
    ) then 'alanim-yok'
    when not exists (
      select 1 from public.social_profiles o
       where o.profile_id = hedef and o.sector_id is not null
    ) then 'alani-yok'
    when sosyal_gizli.ayni_sektorde(hedef) then 'yok'
    else 'farkli-alan'
  end
$$;

drop function if exists sosyal_gizli.baglanabilir(uuid);
commit;
