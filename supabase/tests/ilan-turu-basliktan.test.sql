-- İLAN TÜRÜ BAŞLIKTAN (20270411010000). Yerel test veritabanında koşuyor.
\set ON_ERROR_STOP on
do $$
declare r record;
begin
  for r in select * from (values
    ('Stilist Stajyeri', 'staj'),
    ('2027 Yaz Dönemi Staj — ERP Mühendisi', 'staj'),
    ('Software Engineer, Intern (Summer or Winter)', 'staj'),
    ('Internship: Group Human Resources', 'staj'),
    ('Praktikant*in Ideation', 'staj'),
    ('Vodafone Uzun Dönem Staj Programı - Network', 'uzun_donem'),
    ('Lighting Design Long-Term Intern', 'uzun_donem'),
    ('Audit Services Long Term Trainees (İstanbul)', 'trainee'),
    ('Management Trainee', 'mt'),
    ('Genç Yetenek İş Analisti Stajyer Programı', null),
    ('Early Career Program 2027: Engineering and Research Interns', null),
    ('International Sales Specialist', null),
    ('Internal Audit Specialist', null),
    ('Working Student HRIS', null),
    ('Product Designer', null)
  ) v(baslik, beklenen) loop
    if public.ilan_turu_basliktan(r.baslik) is distinct from r.beklenen then
      raise exception 'DUSTU  % -> %, beklenen %', r.baslik, public.ilan_turu_basliktan(r.baslik), r.beklenen;
    end if;
    raise notice 'GECTI  % -> %', r.baslik, coalesce(r.beklenen, 'bos');
  end loop;
  if exists (select 1 from public.listings
              where ilan_tipi is null and public.ilan_turu_basliktan(title) is not null) then
    raise exception 'DUSTU  basligi acik ama turu bos ilan kaldi';
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'listings_tur_doldur' and tgenabled = 'O') then
    raise exception 'DUSTU  yeni ilanlarda tur dolduran tetikleyici yok';
  end if;
  raise notice 'GECTI  tetikleyici acik, bos kalan yok';
end $$;
