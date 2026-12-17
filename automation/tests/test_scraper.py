import pathlib, sys, unittest
from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from unittest.mock import Mock, patch
sys.path.insert(0, str(pathlib.Path(__file__).parents[1]))
import repository
import scraper
import stale_safety

class ScraperFixtureTests(unittest.TestCase):
    def test_internship_and_rejection(self):
        self.assertTrue(scraper.is_early_career("Software Intern", "Summer internship"))
        self.assertFalse(scraper.is_early_career("Senior Engineer", "Full-time role"))
    def test_kaynaga_ozel_program_adi(self):
        """Bosch "Smart Start" (10 Aralık 2026): program adı yalnız ayarı
        taşıyan kaynakta, yalnız başlıkta ve tam kelime olarak sayılıyor."""
        bosch = {"country": "TR", "erken_kariyer_ifadeleri": ["Smart Start"]}
        self.assertTrue(scraper.erken_kariyer_mi(bosch, "Smart Start Automation Engineer", ""))
        self.assertTrue(scraper.erken_kariyer_mi(bosch, "Logistics Smart Start", ""))
        # Ayarı olmayan kaynakta kural aynı: ad tek başına yetmiyor.
        self.assertFalse(scraper.erken_kariyer_mi({"country": "TR"}, "Smart Start Automation Engineer", ""))
        # Açıklamada geçmesi, kelime içinde geçmesi sayılmıyor.
        self.assertFalse(scraper.erken_kariyer_mi(bosch, "Automation Engineer", "Smart Start programı"))
        self.assertFalse(scraper.erken_kariyer_mi(bosch, "Smart Starters Lead", ""))
    def test_turkey_and_url_safety(self):
        self.assertTrue(scraper.is_turkey_location("İstanbul, Türkiye"))
        self.assertFalse(scraper.is_turkey_location("Berlin, Germany"))
        self.assertEqual(scraper.canonical("https://Example.com/jobs/?utm=x"), "https://example.com/jobs")
        with self.assertRaises(ValueError): scraper.canonical("javascript:alert(1)")
    def test_turkey_location_covers_all_provinces(self):
        """Konum filtresi 81 ili taniyor, yabanci yer adlarini reddediyor.

        NEDEN BU TEST VAR
        -----------------
        Filtre uzun sure yalnizca alti sehir taniyordu (istanbul, ankara,
        izmir, bursa, kocaeli + "turkey"). Konumu sadece "Antalya" yazan
        ilan eleniyordu ve bu sessizce oluyordu — kimse fark etmiyordu.

        Iki yon de sinaniyor: kacirmamak kadar YANLIS ALMAMAK da onemli.
        Yurt disi bir ilani Turkiye ilani diye gostermek, bir ilani
        kacirmaktan daha cok zarar veriyor.
        """
        for konum in [
            "Antalya", "Gaziantep", "Konya", "Samsun", "Trabzon", "Denizli",
            # Noktasiz i: normalized() bu harfi AYRISTIRMIYOR, ilanlar ise
            # cogunlukla ASCII yaziyor. Iki yazim da gecmeli.
            "Diyarbakır", "Diyarbakir", "Balıkesir", "Balikesir",
            "Şanlıurfa", "Sanliurfa", "Aydın", "Aydin", "Elazığ", "Tekirdağ",
            # Il adi hic gecmeden semt yazan ilanlar
            "Şişli", "Gebze", "Maslak",
            # Eskiden de calisan bicimler bozulmasin
            "İstanbul, Türkiye", "Izmir, Turkey", "Remote (Turkey)",
        ]:
            with self.subTest(konum=konum):
                self.assertTrue(scraper.is_turkey_location(konum))

        for konum in [
            "Berlin, Germany", "London, UK", "Amsterdam, Netherlands",
            "New York, USA", "Paris, France", "Bologna, Italy",
            # Van, Batman ve Mus bilerek listede yok: tek baslarina yabanci
            # metinlerde de geciyorlar.
            "Van Nuys, California", "Vancouver, Canada", "Muscat, Oman",
            # Ulke belirtmeyen uzaktan ilan Turkiye ilani sayilmiyor.
            "Remote", "Remote (Germany)",
        ]:
            with self.subTest(konum=konum):
                self.assertFalse(scraper.is_turkey_location(konum))

    def test_stable_key(self):
        job=scraper.Job("S","https://example.com/a?x=1","Intern")
        self.assertEqual(scraper.key(job), scraper.key(job))

    def test_workable_location_dicts_yield_plain_city(self):
        """Workable `locations` sözlük döndürür; şehir alanına sözlük yazılmamalı."""
        locations = [{"country": "Turkey", "countryCode": "TR", "city": "İzmir",
                      "region": "İzmir", "hidden": False}]
        self.assertEqual(scraper.city_of(locations), "İzmir")
        # Arama metni ülke adını da içermeli ki Türkiye filtresi çalışsın.
        self.assertTrue(scraper.is_turkey_location(scraper.location_text(locations)))

    def test_location_helpers_accept_plain_strings(self):
        self.assertEqual(scraper.city_of(["Istanbul"]), "Istanbul")
        self.assertEqual(scraper.city_of([]), None)
        self.assertEqual(scraper.location_text(["Istanbul", "Ankara"]), "Istanbul Ankara")

    def test_raw_listing_payload_has_reconciliation_state(self):
        job = scraper.Job("Source", "https://example.com/jobs/1?utm=x", "Intern")
        row = repository.raw_listing_payload(
            job, "src-1", scraper.canonical(job.source_url), "2026-08-11T00:00:00+00:00"
        )
        self.assertEqual(row["source_id"], "src-1")
        self.assertEqual(row["canonical_url"], "https://example.com/jobs/1")
        self.assertEqual(row["source_last_checked_at"], row["last_seen_at"])
        self.assertEqual(row["consecutive_missing_runs"], 0)
        self.assertIsNone(row["stale_eligible_at"])
        self.assertEqual(len(row["content_hash"]), 64)

    def test_raw_listing_payload_never_carries_hr_email(self):
        """İK adresi ancak application_channels üzerinden, kanıtıyla kaydedilir.

        Adaptör açıklamadan bir e-posta yakalasa bile keşif kaydına yazılmamalı;
        yoksa doğrulanmamış bir adres sisteme sızmış olur.
        """
        job = scraper.Job(
            "Source", "https://example.com/jobs/2", "Intern",
            description="Başvuru: kariyer@ornek.com", hr_email="kariyer@ornek.com",
        )
        row = repository.raw_listing_payload(job, "src-1", "https://example.com/jobs/2", "2026-08-11T00:00:00+00:00")
        self.assertNotIn("hr_email", row)
        self.assertNotIn("hr_email", row["raw"])

    def test_company_slugs_fold_turkish_characters(self):
        self.assertEqual(repository.slugify("Vertigo Games"), "vertigo-games")
        self.assertEqual(repository.slugify("Şişecam Ürün A.Ş."), "sisecam-urun-a-s")

    @patch("scraper.requests.post")
    def test_workday_public_cxs_fixture(self, post):
        response = Mock()
        response.json.return_value = {"jobPostings": [{
            "title": "Software Engineering Intern",
            "locationsText": "Istanbul, Turkey",
            "externalPath": "/en-US/Careers/job/Istanbul/Intern_REQ-1",
            "timeType": "Full time",
        }]}
        post.return_value = response
        jobs = list(scraper.workday({
            "host": "example.wd3.myworkdayjobs.com", "tenant": "example", "site": "Careers",
            "name": "Example", "company_name": "Example",
        }))
        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0].source_url, "https://example.wd3.myworkdayjobs.com/en-US/Careers/job/Istanbul/Intern_REQ-1")
        self.assertEqual(jobs[0].city, "Istanbul, Turkey")
        self.assertEqual(post.call_count, 1)

    @patch("scraper.requests.post")
    def test_workday_gercek_cxs_yolu_site_parcasini_tasimiyor(self, post):
        """GERÇEK CXS YANITI `/job/...` DÖNDÜRÜYOR — SİTE PARÇASI EKLENMELİ.

        Yukarıdaki fikstür `externalPath` içine `/en-US/Careers/` yazıyordu;
        gerçek yanıt öyle değil. Ölçüldü (15 Eylül 2026, adgbl/Fifty5Blue CXS):
        `externalPath` = `/job/Istanbul-Baglar-Street/..._R100607`.

        Adaptör bunu `https://{host}{path}` diye birleştiriyordu ve adres
        404 veriyordu. Canlı zarar: AstraZeneca "Human Resources Intern"
        (R-259544) Workday API'sine göre AÇIK (canApply=true, son gün
        31 Ekim) ama bağlantı kontrolü 404 görüp ilanı kapatmıştı.
        """
        response = Mock()
        response.json.return_value = {"jobPostings": [{
            "title": "IT Systems & Network Administrator Trainee",
            "locationsText": "Istanbul, Baglar Street",
            "externalPath": "/job/Istanbul-Baglar-Street/IT-Systems---Network-Administrator-Trainee_R100607",
            "timeType": "Full time",
        }]}
        post.return_value = response
        jobs = list(scraper.workday({
            "host": "adgbl.wd502.myworkdayjobs.com", "tenant": "adgbl", "site": "Fifty5Blue",
            "name": "Kantar Media Türkiye", "company_name": "Kantar Media",
        }))
        self.assertEqual(len(jobs), 1)
        self.assertEqual(
            jobs[0].source_url,
            "https://adgbl.wd502.myworkdayjobs.com/Fifty5Blue/job/Istanbul-Baglar-Street/IT-Systems---Network-Administrator-Trainee_R100607",
        )

    def test_workday_ilan_adresi_site_parcasini_iki_kez_eklemiyor(self):
        """Yol zaten site (ve dil) taşıyorsa olduğu gibi kalır."""
        self.assertEqual(
            scraper.workday_ilan_adresi("h.wd3.myworkdayjobs.com", "Careers", "/en-US/Careers/job/X/Y_1"),
            "https://h.wd3.myworkdayjobs.com/en-US/Careers/job/X/Y_1",
        )
        self.assertEqual(
            scraper.workday_ilan_adresi("h.wd3.myworkdayjobs.com", "Careers", "/Careers/job/X/Y_1"),
            "https://h.wd3.myworkdayjobs.com/Careers/job/X/Y_1",
        )
        self.assertEqual(
            scraper.workday_ilan_adresi("h.wd3.myworkdayjobs.com", "Careers", "/job/X/Y_1"),
            "https://h.wd3.myworkdayjobs.com/Careers/job/X/Y_1",
        )

    @patch("scraper.requests.get")
    def test_official_jsonld_extracts_dhl_jobposting(self, get):
        """JobPosting ayrıştırması kırılırsa resmî DHL ilanı sessizce kaybolmamalı."""
        response = Mock()
        response.text = '''
          <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@type": "JobPosting",
            "identifier": {"@type": "PropertyValue", "value": "AV-373558"},
            "title": "Uzun Dönem Stajyer",
            "description": "<p>Haftada minimum 3 gün ofiste çalışabilecek, iyi seviyede İngilizce bilen.</p>",
            "datePosted": "2026-08-24",
            "employmentType": "FULL_TIME",
            "hiringOrganization": {
              "@type": "Organization",
              "name": "DHL Global Forwarding Tasimacilik A.S.",
              "sameAs": "https://careers.dhl.com/global/en"
            },
            "jobLocation": {
              "@type": "Place",
              "address": {
                "@type": "PostalAddress",
                "addressLocality": "Istanbul",
                "addressRegion": "Istanbul",
                "addressCountry": "Turkey"
              }
            },
            "url": "https://careers.dhl.com/global/en/job/DPDHGLOBALAV373558ENGLOBALEXTERNAL/Uzun-D%C3%B6nem-Stajyer"
          }
          </script>
        '''
        response.raise_for_status.return_value = None
        get.return_value = response

        jobs = list(scraper.official_jsonld({
            "name": "DHL Careers",
            "urls": ["https://careers.dhl.com/global/en/job/DPDHGLOBALAV373558ENGLOBALEXTERNAL/Uzun-D%C3%B6nem-Stajyer"],
            "company_name": "DHL Global Forwarding",
        }))

        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0].title, "Uzun Dönem Stajyer")
        self.assertEqual(jobs[0].organization_name, "DHL Global Forwarding Tasimacilik A.S.")
        self.assertEqual(jobs[0].city, "Istanbul")
        self.assertEqual(jobs[0].work_mode, "onsite")
        self.assertIn("minimum 3 gün ofiste", jobs[0].description)
        self.assertEqual(jobs[0].company_website, "https://careers.dhl.com/global/en")
        self.assertEqual(jobs[0].source_url, "https://careers.dhl.com/global/en/job/DPDHGLOBALAV373558ENGLOBALEXTERNAL/Uzun-D%C3%B6nem-Stajyer")

    @patch("scraper.requests.get")
    def test_official_jsonld_skips_gone_url_and_reads_the_rest(self, get):
        """Kalkan tek ilan (410) kaynağın diğer ilanlarını düşürmemeli (P&G, Aralık 2026)."""
        olu = Mock()
        olu.status_code = 410
        olu.raise_for_status.side_effect = scraper.requests.HTTPError("410 Gone")
        canli = Mock()
        canli.status_code = 200
        canli.text = '''<script type="application/ld+json">
          {"@type": "JobPosting", "title": "Stajyer",
           "description": "Istanbul ofisinde staj.",
           "hiringOrganization": {"name": "Ornek A.S."},
           "jobLocation": {"address": {"addressLocality": "Istanbul", "addressCountry": "TR"}}}
          </script>'''
        canli.raise_for_status.return_value = None
        get.side_effect = [olu, canli]

        jobs = list(scraper.official_jsonld({
            "name": "Ornek",
            "urls": ["https://example.com/job/1", "https://example.com/job/2"],
            "company_name": "Ornek",
        }))

        self.assertEqual([j.title for j in jobs], ["Stajyer"])

    @patch("scraper.requests.get")
    def test_official_jsonld_fails_when_every_url_is_gone(self, get):
        """Adreslerin hepsi ölüyse tur sessizce boş dönmemeli; hata görünmeli."""
        olu = Mock()
        olu.status_code = 404
        olu.raise_for_status.side_effect = scraper.requests.HTTPError("404 Not Found")
        get.return_value = olu

        with self.assertRaises(scraper.requests.HTTPError):
            list(scraper.official_jsonld({
                "name": "Ornek",
                "urls": ["https://example.com/job/1", "https://example.com/job/2"],
                "company_name": "Ornek",
            }))

    @patch("scraper.requests.get")
    def test_official_jsonld_still_raises_on_rate_limit(self, get):
        """429 kaynak arızası: atlanmamalı, eskisi gibi yükselmeli."""
        yavas = Mock()
        yavas.status_code = 429
        yavas.raise_for_status.side_effect = scraper.requests.HTTPError("429")
        get.return_value = yavas

        with self.assertRaises(scraper.requests.HTTPError):
            list(scraper.official_jsonld({"name": "Ornek", "urls": ["https://example.com/job/1"]}))

    @patch("scraper.requests.get")
    def test_official_jsonld_reads_address_given_as_list(self, get):
        """Adres liste olarak verilince (Hilti) ilan Türkiye dışı sanılıp elenmemeli."""
        response = Mock()
        response.text = '''
          <script type="application/ld+json">
          {
            "@context": "http://schema.org",
            "@type": "JobPosting",
            "title": "Customer Experience Intern",
            "description": "<p>Internship in our Istanbul office.</p>",
            "datePosted": "2026-10-15T15:27:00+00:00",
            "hiringOrganization": {"@type": "Organization", "name": "Hilti Corporation"},
            "jobLocation": [{
              "@type": "Place",
              "name": "Istanbul, Marmara Region, Türkiye",
              "address": [{
                "@type": "PostalAddress",
                "addressLocality": "Istanbul",
                "addressRegion": "Marmara Region",
                "addressCountry": "Türkiye"
              }]
            }]
          }
          </script>
        '''
        response.raise_for_status.return_value = None
        get.return_value = response

        adres = "https://careers.hilti.group/en/jobs/21578-en/customer-experience-intern/"
        jobs = list(scraper.official_jsonld({"name": "Hilti Kariyer", "country": "TR", "urls": [adres], "company_name": "Hilti"}))

        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0].title, "Customer Experience Intern")
        self.assertEqual(jobs[0].city, "Istanbul")
        self.assertEqual(jobs[0].organization_name, "Hilti Corporation")
        self.assertEqual(jobs[0].source_url, adres)

    @patch("scraper.requests.get")
    def test_official_jsonld_address_list_outside_turkey_still_filtered(self, get):
        """Liste düzeltmesi ülke süzgecini gevşetmemeli: TR kaynağında Almanya adresi alınmıyor."""
        response = Mock()
        response.text = '''<script type="application/ld+json">{"@type":"JobPosting","title":"Customer Experience Intern",
          "description":"Praktikum","jobLocation":[{"address":[{"addressLocality":"Kaufering","addressCountry":"Germany"}]}]}</script>'''
        response.raise_for_status.return_value = None
        get.return_value = response
        jobs = list(scraper.official_jsonld({"name": "Hilti Kariyer", "country": "TR", "urls": ["https://example.com/j"], "company_name": "Hilti"}))
        self.assertEqual(jobs, [])

    @patch("scraper.requests.get")
    def test_official_jsonld_charset_bildirmeyen_utf8_sayfa_bozulmuyor(self, get):
        """Workday charset vermiyor; requests ISO-8859-1 sanıyor. Türkçe karakter ve Türkiye süzgeci bozulmamalı (pladis, Otis)."""
        sayfa = '''<script type="application/ld+json">{"@type":"JobPosting","title":"Intern – Kalite",
          "description":"Staj","jobLocation":{"address":{"addressLocality":"İstanbul - Çamlıca","addressCountry":"Türkiye"}}}</script>'''
        response = Mock()
        response.content = sayfa.encode("utf-8")
        response.encoding = "ISO-8859-1"
        response.text = response.content.decode("ISO-8859-1")
        response.raise_for_status.return_value = None
        get.return_value = response
        jobs = list(scraper.official_jsonld({"name": "pladis Kariyer", "country": "TR", "urls": ["https://example.com/j"], "company_name": "pladis"}))
        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0].title, "Intern – Kalite")
        self.assertEqual(jobs[0].city, "İstanbul - Çamlıca")

    def _kuresel(self, get, adres_json, baslik="Intern - Demand Fulfilment Planning"):
        response = Mock()
        response.text = ('<script type="application/ld+json">{"@type":"JobPosting","title":"%s","description":"x",'
                         '"jobLocation":{"address":%s}}</script>') % (baslik, adres_json)
        response.raise_for_status.return_value = None
        get.return_value = response
        return list(scraper.official_jsonld({"name": "Organon Kariyer", "type": "official_jsonld", "country": "GLOBAL",
                                             "urls": ["https://example.com/j"], "company_name": "Organon"}))

    @patch("scraper.requests.get")
    def test_kuresel_kaynak_ilanin_ulkesini_kendi_adresinden_aliyor(self, get):
        """GLOBAL: Singapur ilanı alınıyor, ülke yapısal adresten (yerel dildeki ad "Singapur")."""
        jobs = self._kuresel(get, '{"addressLocality":"SGP - Singapore - Singapore","addressCountry":"Singapur"}')
        self.assertEqual([(j.title, j.country_code) for j in jobs], [("Intern - Demand Fulfilment Planning", "SG")])

    @patch("scraper.requests.get")
    def test_kuresel_kaynakta_ulke_belirsiz_ya_da_celiskiliyse_ilan_alinmiyor(self, get):
        """Ülke çıkarılamayan (tanınmayan ad, adres yok) ya da şehirle çelişen ilan alınmıyor."""
        self.assertEqual(self._kuresel(get, '{"addressLocality":"Gotham","addressCountry":"Atlantis"}'), [])
        self.assertEqual(self._kuresel(get, '{}'), [])
        self.assertEqual(self._kuresel(get, '{"addressLocality":"Istanbul","addressCountry":"Germany"}'), [])

    @patch("scraper.requests.get")
    def test_kuresel_kaynakta_staj_terimi_basliktan(self, get):
        """GLOBAL: başlıkta staj terimi yoksa ilan alınmıyor."""
        self.assertEqual(self._kuresel(get, '{"addressCountry":"Netherlands"}', baslik="Senior Engineer"), [])

    @patch("scraper.requests.get")
    def test_workable_kuresel_ulke_ilanin_konumundan_dogrulanmis_kimlikle(self, get):
        """Workable GLOBAL: ülke ilanın countryCode'undan; doğrulanmış kip yalnız verilen kimliği bırakıyor."""
        response = Mock()
        response.raise_for_status.return_value = None
        response.json.return_value = {"jobs": [
            {"title": "R&D Intern - Mechatronics", "description": "x", "url": "https://apply.workable.com/j/9FCEA64742",
             "locations": [{"country": "Singapore", "countryCode": "SG", "city": "Singapore"}]},
            {"title": "Marketing Intern", "description": "x", "url": "https://apply.workable.com/j/954D87625C",
             "locations": [{"country": "Malaysia", "countryCode": "MY", "city": "Kuala Lumpur"}]},
            {"title": "Office Intern", "description": "x", "url": "https://apply.workable.com/j/AAAAAAAAAA", "locations": []},
        ]}
        get.return_value = response
        config = {"name": "Rapsodo", "type": "workable", "account": "rapsodo", "country": "GLOBAL",
                  "dogrulanmis_ilanlar": ["9FCEA64742", "954D87625C", "AAAAAAAAAA"]}
        jobs = scraper.dogrulanmis_ilanlarla_sinirla(config, scraper.workable(config))
        self.assertEqual([(j.title, j.country_code) for j in jobs],
                         [("R&D Intern - Mechatronics", "SG"), ("Marketing Intern", "MY")])

    def test_kuresel_profil_pano_uyarlayicilarinda_hata(self):
        """GLOBAL yalnız official_jsonld: pano uyarlayıcısı ülkeyi kaynak düzeyinde varsayıyor."""
        with self.assertRaises(ValueError):
            scraper.kaynak_ulkesi({"name": "x", "type": "greenhouse", "country": "GLOBAL"})
        with self.assertRaises(ValueError):
            scraper.ulke_etiketi({"name": "x", "type": "official_jsonld", "country": "GLOBAL"})

    @patch("scraper.requests.get")
    def test_official_jsonld_tr_kaynaginda_iso_ulke_kodu_kabul(self, get):
        """Ülke yalnız "TR" kodu olarak gelince (Glocalzone) Türkiye ilanı elenmemeli."""
        response = Mock()
        response.text = '''<script type="application/ld+json">{"@type":"JobPosting","title":"Frontend Developer Intern",
          "description":"React","jobLocation":{"address":{"addressCountry":"TR"}}}</script>'''
        response.raise_for_status.return_value = None
        get.return_value = response
        jobs = list(scraper.official_jsonld({"name": "Glocalzone Kariyer", "country": "TR", "urls": ["https://example.com/j"], "company_name": "Glocalzone"}))
        self.assertEqual([j.title for j in jobs], ["Frontend Developer Intern"])

    @patch("scraper.requests.get")
    def test_official_jsonld_tr_kaynaginda_yapisal_ulke_tutuluyor(self, get):
        """P&G Gebze (3 Aralık 2026): konum "1 GEBZE" şehirden ülke vermiyor;
        sayfanın yapısal "Türkiye" bilgisi atılınca ilan ülkesiz kalıp
        Türkiye listesine girmiyordu."""
        response = Mock()
        response.text = '''<script type="application/ld+json">{"@type":"JobPosting","title":"Summer Internship 2027: Manufacturing | Gebze Plant",
          "description":"Internship","jobLocation":{"address":{"addressLocality":"1 GEBZE","addressCountry":"Türkiye"}}}</script>'''
        response.raise_for_status.return_value = None
        get.return_value = response
        jobs = list(scraper.official_jsonld({"name": "P&G", "country": "TR", "urls": ["https://example.com/j"], "company_name": "Procter & Gamble"}))
        self.assertEqual([j.country_code for j in jobs], ["TR"])

    MIKRO_SAYFA = '''
      <header><nav>Skip to main content Search jobs</nav></header>
      <article itemscope itemtype="http://schema.org/JobPosting">
        <span itemprop="hiringOrganization" itemscope itemtype="http://schema.org/Organization">
          <a href="/apply">Apply now &raquo;</a>
          <span itemprop="name">ALPLA Plastik Sanayi Ve Ticaret Ltd. Sirketi</span>
        </span>
        <h1 itemprop="title">Long Term Intern | Human Resources</h1>
        <meta itemprop="datePosted" content="2026-10-15">
        <span itemprop="jobLocation" itemscope itemtype="http://schema.org/Place">
          <span itemprop="address" itemscope itemtype="http://schema.org/PostalAddress">
            <span itemprop="addressLocality">Gebze</span>
            <meta itemprop="addressCountry" content="TR">
          </span>
        </span>
        <div itemprop="description"><p>11 aylık uzun dönem staj.</p><p>Gebze fabrikasında.</p></div>
        <div itemprop="qualifications"><ul><li>3. veya 4. sınıf öğrencisi</li></ul></div>
        <div class="contact">Contact: Semih S., Human Resources</div>
      </article>
      <footer>All rights reserved</footer>
    '''

    @patch("scraper.requests.get")
    def test_official_jsonld_reads_microdata_when_no_jsonld(self, get):
        """JSON-LD vermeyen resmî sayfa (ALPLA, Boehringer, Bosch): microdata alanları okunuyor; menü, iletişim ve alt bilgi alınmıyor."""
        response = Mock()
        response.text = self.MIKRO_SAYFA
        response.raise_for_status.return_value = None
        get.return_value = response
        adres = "https://career.alpla.com/en/jobs/turkey/gebze/long-term-intern-human-resources"
        jobs = list(scraper.official_jsonld({"name": "ALPLA Kariyer", "country": "TR", "urls": [adres], "company_name": "ALPLA"}))

        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0].title, "Long Term Intern | Human Resources")
        self.assertEqual(jobs[0].city, "Gebze")
        self.assertEqual(jobs[0].organization_name, "ALPLA Plastik Sanayi Ve Ticaret Ltd. Sirketi")
        self.assertIn("11 aylık uzun dönem staj.", jobs[0].description)
        self.assertIn("3. veya 4. sınıf öğrencisi", jobs[0].description)
        for disarida in ("Skip to main content", "Semih", "All rights reserved", "Apply now"):
            self.assertNotIn(disarida, jobs[0].description)
        self.assertEqual(jobs[0].source_url, adres)

    @patch("scraper.requests.get")
    def test_microdata_company_name_only_from_name_itemprop(self, get):
        """Şirket adı serbest metinden alınmıyor (Boehringer'de "Apply now »" okunuyordu); name yoksa kaynağın adı."""
        response = Mock()
        response.text = self.MIKRO_SAYFA.replace(
            '<span itemprop="name">ALPLA Plastik Sanayi Ve Ticaret Ltd. Sirketi</span>', '')
        response.raise_for_status.return_value = None
        get.return_value = response
        jobs = list(scraper.official_jsonld({"name": "ALPLA Kariyer", "country": "TR", "urls": ["https://x/j"], "company_name": "ALPLA"}))
        self.assertEqual(len(jobs), 1)
        self.assertEqual(jobs[0].organization_name, "ALPLA")

    @patch("scraper.requests.get")
    def test_jsonld_wins_over_microdata(self, get):
        """İkisi birden varsa yalnız JSON-LD: mevcut kaynakların davranışı değişmiyor, ilan iki kez çıkmıyor."""
        response = Mock()
        response.text = self.MIKRO_SAYFA + '''<script type="application/ld+json">{"@type":"JobPosting","title":"JSON-LD Stajyer",
          "description":"x","jobLocation":{"address":{"addressLocality":"Istanbul","addressCountry":"TR"}}}</script>'''
        response.raise_for_status.return_value = None
        get.return_value = response
        jobs = list(scraper.official_jsonld({"name": "K", "country": "TR", "urls": ["https://x/j"], "company_name": "K"}))
        self.assertEqual([j.title for j in jobs], ["JSON-LD Stajyer"])

    @patch("scraper.requests.get")
    def test_microdata_scope_without_fields_yields_nothing(self, get):
        """Kapsamı açıp alan koymayan sayfa (Eczacıbaşı): uydurma ilan yok."""
        response = Mock()
        response.text = '<div itemscope itemtype="http://schema.org/JobPosting"><h1>KDS Stajyeri</h1><p>İstanbul</p></div>'
        response.raise_for_status.return_value = None
        get.return_value = response
        self.assertEqual(list(scraper.official_jsonld({"name": "E", "country": "TR", "urls": ["https://x/j"], "company_name": "E"})), [])

    @patch("scraper.requests.get")
    def test_microdata_outside_jobposting_scope_ignored(self, get):
        """JobPosting kapsamı dışındaki itemprop'lar (ör. sayfa başlığı) ilan sayılmıyor."""
        response = Mock()
        response.text = '<div itemscope itemtype="http://schema.org/WebPage"><h1 itemprop="title">Kariyer</h1></div>'
        response.raise_for_status.return_value = None
        get.return_value = response
        self.assertEqual(list(scraper.official_jsonld({"name": "E", "country": "TR", "urls": ["https://x/j"], "company_name": "E"})), [])

    @patch("scraper.requests.get")
    def test_official_jsonld_ignores_non_jobposting_documents(self, get):
        """Genel WebPage şeması yanlışlıkla ilan olarak yayınlanmamalı."""
        response = Mock()
        response.text = '<script type="application/ld+json">{"@type":"WebPage","name":"Careers"}</script>'
        response.raise_for_status.return_value = None
        get.return_value = response

        jobs = list(scraper.official_jsonld({
            "name": "Example Careers", "urls": ["https://example.com/careers"]
        }))

        self.assertEqual(jobs, [])

    def source_run(self, **overrides):
        now = datetime.now(UTC)
        values = dict(source_id="fixture", started_at=now, finished_at=now + timedelta(seconds=1), http_status=200, fetch_success=True, parser_success=True, pagination_complete=True, previous_job_count=10, current_job_count=10)
        values.update(overrides)
        return stale_safety.SourceRun(**values)

    def state(self, **overrides):
        values = dict(type="external", importer_managed=True, company_id=None, author_id=None, application_method="external", consecutive_missing_runs=0, last_seen_at=datetime.now(UTC) - timedelta(hours=49))
        values.update(overrides)
        return stale_safety.ListingState(**values)

    def test_stale_health_failures_and_anomalies_do_not_deactivate(self):
        for run in (self.source_run(fetch_success=False), self.source_run(parser_success=False), self.source_run(http_status=429), self.source_run(http_status=500), self.source_run(pagination_complete=False), self.source_run(previous_job_count=10, current_job_count=0), self.source_run(previous_job_count=100, current_job_count=3)):
            self.assertNotEqual(stale_safety.health(run)[0], stale_safety.Health.HEALTHY)
            self.assertFalse(stale_safety.eligible_for_deactivation(run, self.state(consecutive_missing_runs=2), False, datetime.now(UTC)))

    def test_consecutive_miss_and_age_requirements(self):
        run = self.source_run()
        self.assertEqual(stale_safety.next_missing_runs(run, self.state(), False), 1)
        self.assertFalse(stale_safety.eligible_for_deactivation(run, self.state(consecutive_missing_runs=1), False, datetime.now(UTC)))
        self.assertFalse(stale_safety.eligible_for_deactivation(run, self.state(consecutive_missing_runs=2, last_seen_at=datetime.now(UTC) - timedelta(hours=1)), False, datetime.now(UTC)))
        # source_active_count veriliyor: kucuk kaynakta yokluk artik tek
        # basina yetmiyor (bkz. MIN_SOURCE_SIZE_FOR_ABSENCE).
        self.assertTrue(stale_safety.eligible_for_deactivation(run, self.state(consecutive_missing_runs=2), False, datetime.now(UTC), source_active_count=20))
        self.assertEqual(stale_safety.next_missing_runs(run, self.state(consecutive_missing_runs=2), True), 0)

    def test_protected_listings_never_change_stale_state(self):
        run = self.source_run()
        for state in (self.state(type="company_internship"), self.state(importer_managed=False), self.state(company_id="company"), self.state(author_id="author"), self.state(application_method="email_application"), self.state(application_method="manual_test")):
            self.assertTrue(stale_safety.protected(state))
            self.assertFalse(stale_safety.eligible_for_deactivation(run, state, False, datetime.now(UTC)))
            self.assertEqual(stale_safety.next_missing_runs(run, state, False), state.consecutive_missing_runs)

    def test_closed_signal_does_not_treat_transport_errors_as_closed(self):
        self.assertTrue(stale_safety.closed_signal(404))
        self.assertTrue(stale_safety.closed_signal(200, explicit_closed=True))
        self.assertFalse(stale_safety.closed_signal(429))
        self.assertFalse(stale_safety.closed_signal(503))
        self.assertFalse(stale_safety.closed_signal(None))

    def test_circuit_breaker_and_reactivation(self):
        self.assertTrue(stale_safety.mass_deactivation_blocked(3, 10))
        self.assertFalse(stale_safety.mass_deactivation_blocked(2, 10))

    def test_circuit_breaker_uses_absolute_limit_on_small_sources(self):
        """Kucuk kaynakta oran degil mutlak sinir uygulanmali.

        Olculdu: yedi kaynagin altisinda 4'ten az aktif ilan var. Oran kurali
        orada tek bir ilan icin bile %50-100 ediyordu ve devre kesici her
        seferinde devreye giriyordu; yani otomatik dusurme o kaynaklarda hic
        calisamazdi.
        """
        # Tek ilan kaybi her boyutta gecer.
        for aktif in (1, 2, 3, 4, 9, 20):
            self.assertFalse(
                stale_safety.mass_deactivation_blocked(1, aktif),
                f"{aktif} aktif ilanli kaynakta tek kayip engellenmemeli",
            )
        # Kucuk kaynakta ikinci kayip ayni turda gecmez.
        self.assertTrue(stale_safety.mass_deactivation_blocked(2, 2))
        self.assertTrue(stale_safety.mass_deactivation_blocked(2, 7))
        # Buyuk kaynakta oran kurali gecerli kalir.
        self.assertFalse(stale_safety.mass_deactivation_blocked(2, 9))
        self.assertTrue(stale_safety.mass_deactivation_blocked(5, 9))
        # Aktif ilani olmayan kaynakta bolme yapilmaz.
        self.assertFalse(stale_safety.mass_deactivation_blocked(0, 0))

    def test_reactivation_helpers(self):
        self.assertTrue(stale_safety.may_reactivate(self.state(deactivation_reason="stale"), True))
        self.assertFalse(stale_safety.may_reactivate(self.state(company_id="company", deactivation_reason="stale"), True))

    def test_controlled_lifecycle_and_false_flag_are_write_free_decisions(self):
        now = datetime.now(UTC)
        run = self.source_run()
        state = self.state(last_seen_at=now - timedelta(hours=49))
        seen = stale_safety.reconcile(run, state, True, now, False)
        self.assertEqual(seen.consecutive_missing_runs, 0)
        self.assertFalse(seen.would_deactivate)
        miss1 = stale_safety.reconcile(run, state, False, now, False)
        miss2 = stale_safety.reconcile(run, self.state(consecutive_missing_runs=1, last_seen_at=now - timedelta(hours=49)), False, now, False)
        # source_active_count=20: bu test yasam dongusunu sinamak icin
        # kaynagi buyuk kabul ediyor. Kucuk kaynak kurali ayri dosyada.
        miss3 = stale_safety.reconcile(run, self.state(consecutive_missing_runs=2, last_seen_at=now - timedelta(hours=49)), False, now, False, source_active_count=20)
        self.assertEqual((miss1.consecutive_missing_runs, miss2.consecutive_missing_runs, miss3.consecutive_missing_runs), (1, 2, 3))
        self.assertTrue(miss3.stale_eligible)
        self.assertTrue(miss3.would_deactivate)
        self.assertNotIn("is_active", stale_safety.reconciliation_payload(miss3, False, now, False))
        controlled = stale_safety.reconciliation_payload(miss3, False, now, True)
        self.assertEqual((controlled["is_active"], controlled["deactivation_reason"]), (False, "stale"))
        self.assertFalse(stale_safety.reconcile(run, self.state(last_seen_at=now - timedelta(hours=1),), False, now, False).stale_eligible)

    def test_reactivation_only_for_importer_reasons(self):
        run = self.source_run(); now = datetime.now(UTC)
        self.assertTrue(stale_safety.reconcile(run, self.state(deactivation_reason="stale"), True, now, False).would_reactivate)
        self.assertFalse(stale_safety.reconcile(run, self.state(deactivation_reason="manual"), True, now, False).would_reactivate)
        self.assertFalse(stale_safety.reconcile(run, self.state(deactivation_reason="company"), True, now, False).would_reactivate)
        payload = stale_safety.reconciliation_payload(stale_safety.reconcile(run, self.state(deactivation_reason="stale"), True, now, False), True, now, False)
        self.assertEqual((payload["is_active"], payload["consecutive_missing_runs"], payload["stale_eligible_at"]), (True, 0, None))

    def test_source_allowlist_is_fail_closed(self):
        sources = {"ready-source"}
        self.assertFalse(stale_safety.source_deactivation_allowed("ready-source", False, sources))
        self.assertFalse(stale_safety.source_deactivation_allowed("unknown", True, sources))
        self.assertTrue(stale_safety.source_deactivation_allowed("ready-source", True, sources))
        failed = self.source_run(fetch_success=False)
        self.assertFalse(stale_safety.reconcile(failed, self.state(consecutive_missing_runs=2), False, datetime.now(UTC), True).would_deactivate)

if __name__ == "__main__": unittest.main()


class CloseListingTest(unittest.TestCase):
    """close_promoted_listing: bayat kesif kaydi yayindaki ilani da kapatir.

    Bu halka eksikti: dusurme yolu yalnizca raw_listings.status='stale'
    yaziyordu, yani salter acilsa bile kapanan ilan sitede kaliyordu.
    """

    class SahteSorgu:
        def __init__(self, tablo, gunluk, veri):
            self.tablo, self.gunluk, self.veri = tablo, gunluk, veri
            self.suzgecler = {}
            self.guncelleme = None

        def select(self, *_):
            return self

        def update(self, payload):
            self.guncelleme = payload
            return self

        def eq(self, alan, deger):
            self.suzgecler[alan] = deger
            return self

        def neq(self, alan, deger):
            self.suzgecler["!" + alan] = deger
            return self

        def in_(self, alan, degerler):
            self.suzgecler[alan + "@in"] = degerler
            return self

        def limit(self, _):
            return self

        def execute(self):
            if self.guncelleme is not None:
                self.gunluk.append((self.tablo, self.guncelleme, dict(self.suzgecler)))
                return SimpleNamespace(data=[])
            return SimpleNamespace(data=self.veri)

    class SahteDb:
        def __init__(self, kalan_kayitlar):
            self.gunluk = []
            self.kalan = kalan_kayitlar

        def table(self, ad):
            veri = self.kalan if ad == "raw_listings" else []
            return CloseListingTest.SahteSorgu(ad, self.gunluk, veri)

    def test_yayindaki_ilan_kapatilir(self):
        db = self.SahteDb([])
        sonuc = repository.close_promoted_listing(
            db, {"id": "raw-1", "promoted_listing_id": "listing-1"}, "stale"
        )
        self.assertTrue(sonuc)
        tablo, payload, suzgec = db.gunluk[0]
        self.assertEqual(tablo, "listings")
        self.assertEqual(payload["status"], "closed")
        self.assertEqual(payload["deactivation_reason"], "stale")
        self.assertIsNotNone(payload["deactivated_at"])
        # Sirketin kendi girdigi ilana dokunulmamali.
        self.assertEqual(suzgec["origin"], "scraped")

    def test_baska_kaynak_hala_goruyorsa_kapatilmaz(self):
        """Ayni ilani iki farkli kaynak bulabilir; biri bayatlayinca ilan kapanmaz."""
        db = self.SahteDb([{"id": "raw-2"}])
        sonuc = repository.close_promoted_listing(
            db, {"id": "raw-1", "promoted_listing_id": "listing-1"}, "stale"
        )
        self.assertFalse(sonuc)
        self.assertEqual(db.gunluk, [])

    def test_yayinlanmamis_kayit_icin_islem_yok(self):
        db = self.SahteDb([])
        sonuc = repository.close_promoted_listing(db, {"id": "raw-1", "promoted_listing_id": None}, "stale")
        self.assertFalse(sonuc)
        self.assertEqual(db.gunluk, [])


class ReopenListingTest(unittest.TestCase):
    """reopen_promoted_listing: kapatma otomatikse acma da otomatik olmali."""

    class SahteSorgu:
        def __init__(self, tablo, gunluk, donen):
            self.tablo, self.gunluk, self.donen = tablo, gunluk, donen
            self.suzgecler, self.guncelleme = {}, None

        def update(self, payload):
            self.guncelleme = payload
            return self

        def eq(self, alan, deger):
            self.suzgecler[alan] = deger
            return self

        def execute(self):
            self.gunluk.append((self.tablo, self.guncelleme, dict(self.suzgecler)))
            return SimpleNamespace(data=self.donen)

    class SahteDb:
        def __init__(self, donen):
            self.gunluk, self.donen = [], donen

        def table(self, ad):
            return ReopenListingTest.SahteSorgu(ad, self.gunluk, self.donen)

    def test_bayat_diye_kapatilan_ilan_geri_acilir(self):
        db = self.SahteDb([{"id": "listing-1"}])
        self.assertTrue(
            repository.reopen_promoted_listing(db, {"promoted_listing_id": "listing-1"})
        )
        _, payload, suzgec = db.gunluk[0]
        self.assertEqual(payload["status"], "published")
        self.assertIsNone(payload["deactivated_at"])
        self.assertIsNone(payload["deactivation_reason"])
        # Yalnizca otomasyonun kapattigi ilan acilir.
        self.assertEqual(suzgec["deactivation_reason"], "stale")
        self.assertEqual(suzgec["origin"], "scraped")

    def test_elle_kapatilan_ilana_dokunulmaz(self):
        """Suzgec eslesmezse veritabani hicbir satir dondurmuyor."""
        db = self.SahteDb([])
        self.assertFalse(
            repository.reopen_promoted_listing(db, {"promoted_listing_id": "listing-1"})
        )

    def test_yayinlanmamis_kayit_icin_islem_yok(self):
        db = self.SahteDb([{"id": "x"}])
        self.assertFalse(repository.reopen_promoted_listing(db, {"promoted_listing_id": None}))
        self.assertEqual(db.gunluk, [])
