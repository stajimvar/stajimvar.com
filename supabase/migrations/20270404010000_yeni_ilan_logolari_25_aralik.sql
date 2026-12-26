/*
  25 ARALIK İLANLARININ LOGOLARI — 12 kurum

  20270402010000 göçüyle gelen şirketlerin logosu yoktu. Görseller
  kurumların kendi sitesinden; UNHCR ve Goethe-Institut Wikimedia
  Commons'tan (kamu malı). Yalnız `logo_url` boşsa yazılıyor.

  GERİ ALMA:
    update public.companies set logo_url = null where logo_url in (
      'https://stajimvar.com/isveren-logolari/johnson-johnson.png',
      'https://stajimvar.com/isveren-logolari/midas.png',
      'https://stajimvar.com/isveren-logolari/oyak-maden-metalurji.png',
      'https://stajimvar.com/isveren-logolari/alfa-laval.png',
      'https://stajimvar.com/isveren-logolari/unesco-turkiye.png',
      'https://stajimvar.com/isveren-logolari/unhcr.png',
      'https://stajimvar.com/isveren-logolari/us-commercial-service.png',
      'https://stajimvar.com/isveren-logolari/kei-bsec.png',
      'https://stajimvar.com/isveren-logolari/istanbul-politikalar-merkezi.png',
      'https://stajimvar.com/isveren-logolari/goethe-institut.png',
      'https://stajimvar.com/isveren-logolari/ahk-turkiye.png',
      'https://stajimvar.com/isveren-logolari/bmc.png');
*/

update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/johnson-johnson.png'
where slug = 'johnson-johnson' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/midas.png'
where slug = 'midas' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/oyak-maden-metalurji.png'
where slug = 'oyak-maden-metalurji' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/alfa-laval.png'
where slug = 'alfa-laval' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/unesco-turkiye.png'
where slug = 'unesco-turkiye-milli-komisyonu' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/unhcr.png'
where slug = 'unhcr-turkiye' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/us-commercial-service.png'
where slug = 'us-commercial-service-turkiye' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/kei-bsec.png'
where slug = 'kei-bsec' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/istanbul-politikalar-merkezi.png'
where slug = 'istanbul-politikalar-merkezi' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/goethe-institut.png'
where slug = 'goethe-institut-ankara' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/ahk-turkiye.png'
where slug = 'ahk-turkiye' and nullif(btrim(logo_url), '') is null;
update public.companies set logo_url = 'https://stajimvar.com/isveren-logolari/bmc.png'
where slug = 'bmc-otomotiv' and nullif(btrim(logo_url), '') is null;
