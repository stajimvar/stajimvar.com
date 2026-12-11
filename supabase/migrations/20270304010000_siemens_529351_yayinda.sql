/*
  SIEMENS 529351 TASLAĞI YAYINDA (11 Aralık 2026, yönetici isteği)

  Yöneticinin Excel teslimindeki (staj-ilanlari-sirket-sayfalari.xlsx)
  Siemens Türkiye "Part-Time Working Student (Accounting and Reporting)"
  ilanı. 20270303010000 göçü çalıştığında kaynak, kapanmış iki bağlantı
  yüzünden durmuştu ve bu ilan henüz taslak bile değildi. Kaynak onarıldı
  (PR 565), 11 Aralık koşusunda taslak düştü. Kural aynı: yalnız bu adres,
  yalnız taslak, yalnız logolu şirket.

  GERİ ALMA
    update public.listings set status = 'draft'
     where canonical_url = 'https://jobs.siemens.com/en_US/externaljobs/JobDetail/529351'
*/

select set_config('request.jwt.claims', '{"role":"service_role"}', true);

update public.listings l
   set status = 'published',
       posted_at = coalesce(l.posted_at, now()),
       raw = coalesce(l.raw, '{}'::jsonb) || '{"yayin_onayi": "yonetici 10 Aralık 2026 (Excel teslimi)"}'::jsonb
  from public.companies c
 where c.id = l.company_id
   and l.status = 'draft'
   and coalesce(c.logo_url, '') <> ''
   and l.canonical_url = 'https://jobs.siemens.com/en_US/externaljobs/JobDetail/529351';
