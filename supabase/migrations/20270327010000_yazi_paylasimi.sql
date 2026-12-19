/*
  YAZI PAYLAŞIMI (19 Aralık 2026, kullanıcı kararı: "X gibi")

  `sosyal_paylasim_tamamla` artık boş medya listesini de kabul ediyor:
  fotoğrafsız paylaşım yalnız açıklama doluysa ve en çok 280 karakterse
  yayına çıkıyor. Fotoğraflı paylaşımın kuralları (1..10, yol öneki,
  kesintisiz sıra) değişmedi. Görünürlük kapısı (kitle + durum) aynı.
*/

create or replace function public.sosyal_paylasim_tamamla(
  p_post_id uuid,
  p_medya jsonb
) returns public.posts
language plpgsql security definer set search_path = public
as $$
declare
  ben uuid := auth.uid();
  hedef public.posts;
  adet integer;
  onek text;
  kayit jsonb;
  sonuc public.posts;
begin
  if ben is null then
    raise exception 'Oturum gerekli' using errcode = '42501';
  end if;

  select * into hedef from public.posts where id = p_post_id;
  if not found or hedef.author_id <> ben then
    /* Var olmayan ve BAŞKASININ paylaşımı aynı hatayı veriyor: hangi
       kimliğin gerçek olduğu bu mesajdan öğrenilemesin. */
    raise exception 'taslak-bulunamadi' using errcode = 'P0001';
  end if;

  if hedef.durum <> 'taslak' then
    raise exception 'zaten-tamamlanmis' using errcode = 'P0001';
  end if;

  if p_medya is null or jsonb_typeof(p_medya) <> 'array' then
    raise exception 'fotograf-listesi-gecersiz' using errcode = 'P0001';
  end if;

  adet := jsonb_array_length(p_medya);

  /*
    YAZI PAYLAŞIMI (19 Aralık 2026, kullanıcı kararı): fotoğrafsız
    paylaşım yalnız metinle ve en çok 280 karakter. Boş paylaşım doğmuyor.
  */
  if adet = 0 then
    if hedef.aciklama is null or char_length(btrim(hedef.aciklama)) = 0 then
      raise exception 'yazi-bos' using errcode = 'P0001';
    end if;
    if char_length(hedef.aciklama) > 280 then
      raise exception 'yazi-280' using errcode = 'P0001';
    end if;
    update public.posts set durum = 'hazir', updated_at = now()
     where id = p_post_id
    returning * into sonuc;
    return sonuc;
  end if;

  if adet > 10 then
    /* Şemadaki sira CHECK'i 1..10; burada SAYIYI da sınırlıyoruz ki
       "0 fotoğraflı paylaşım" hiç doğmasın. */
    raise exception 'fotograf-sayisi-1-10' using errcode = 'P0001';
  end if;

  /*
    YOL SUNUCUDA DOĞRULANIYOR

    Storage politikası yüklemeyi zaten kendi klasörüne kilitliyor; ama
    post_media satırına başkasının yolunu yazmak da engellenmeli. Aksi
    hâlde bir kullanıcı, görme hakkı olduğu bir dosyayı kendi
    paylaşımına iliştirip başkalarına servis edebilirdi.
  */
  onek := ben::text || '/' || p_post_id::text || '/';

  for kayit in select * from jsonb_array_elements(p_medya) loop
    if coalesce(kayit ->> 'storage_path', '') not like onek || '%' then
      raise exception 'gecersiz-dosya-yolu' using errcode = 'P0001';
    end if;
  end loop;

  insert into public.post_media (post_id, sira, storage_path, genislik, yukseklik, alt)
  select
    p_post_id,
    (m ->> 'sira')::integer,
    m ->> 'storage_path',
    nullif(m ->> 'genislik', '')::integer,
    nullif(m ->> 'yukseklik', '')::integer,
    nullif(btrim(coalesce(m ->> 'alt', '')), '')
  from jsonb_array_elements(p_medya) as m;

  /* Sıra 1..adet olmalı: kopuk ya da tekrarlı sıra kapağı belirsiz kılar.
     PK(post_id, sira) tekrarı zaten reddediyor; boşluğu burada yakalıyoruz. */
  if (select count(*) from public.post_media where post_id = p_post_id and sira between 1 and adet) <> adet then
    raise exception 'fotograf-sirasi-kopuk' using errcode = 'P0001';
  end if;

  update public.posts set durum = 'hazir', updated_at = now()
   where id = p_post_id
  returning * into sonuc;

  return sonuc;
end;
$$;
