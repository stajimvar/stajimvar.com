"""DOĞRUDAN ŞİRKET KAYNAKLARI (29 Kasım 2026)

Kullanıcının verdiği 92 şirketlik resmî kariyer sayfası listesi
(automation/dogrudan_sirketler.json) ve keşif betiği
(automation/dogrudan_sirketler.py). Ağa çıkılmıyor.
"""
from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

KOK = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(KOK / "automation"))

import country_normalization as ulkeler  # noqa: E402
import dogrudan_sirketler as ds  # noqa: E402
import scraper  # noqa: E402

DURUMLAR = {"bagli", "mevcut_kaynak", "ayni_kaynak", "uyarlayici_yok", "erisim_yok", "kapsam_disi"}
KAYIT = ds.kayit_defteri()
KAYNAKLAR = json.loads((KOK / "automation" / "sources.json").read_text(encoding="utf-8"))["sources"]
DOGRUDAN = [k for k in KAYNAKLAR if k["id"].startswith(ds.ONEK)]


class KayitDefteri(unittest.TestCase):
    def test_92_sirket_55_avrupa_37_dogu(self):
        self.assertEqual(len(KAYIT), 92)
        self.assertEqual(sum(s["grup"] == "Avrupa" for s in KAYIT), 55)
        self.assertEqual(sum(s["grup"] == "Doğu" for s in KAYIT), 37)

    def test_her_sirketin_durumu_ve_gerekcesi_var(self):
        kimlikler = {k["id"] for k in KAYNAKLAR}
        for s in KAYIT:
            with self.subTest(sirket=s["company"]):
                self.assertIn(s["durum"], DURUMLAR)
                self.assertTrue(s["website"].startswith("https://"), "logo yolu için website şart")
                if s["durum"] == "bagli":
                    self.assertIn(s["kaynak"]["type"], scraper.ADAPTERS)
                    self.assertIn(s["country_code"], scraper.DESTEKLENEN_ULKELER)
                elif s["durum"] == "mevcut_kaynak":
                    self.assertIn(s["mevcut_kaynak"], kimlikler)
                else:
                    self.assertTrue(s.get("neden"), "bağlanamayan şirketin nedeni yazılı olmalı")

    def test_baska_sirketin_panosu_yok(self):
        """Aynı adlı başka şirketin panoları elendi (ölçüldü): jobs.lever.co/dnb
        Dun & Bradstreet, Greenhouse 'wise' başka bir şirket, Allegro'nun
        SmartRecruiters panosu kapanıyor."""
        metin = json.dumps([s.get("kaynak") for s in KAYIT])
        self.assertNotIn('"site": "dnb"', metin)
        self.assertNotIn('"board_token": "wise"', metin)
        self.assertNotIn('"company_identifier": "allegro"', metin)


class Kaynaklar(unittest.TestCase):
    def test_dogrudan_kaynak_kayitli_bagli_sirketten(self):
        beklenen = {ds.kaynak_kimligi(u) for s in KAYIT if s["durum"] == "bagli" for u in ds.ulke_kayitlari(s)}
        self.assertTrue(DOGRUDAN, "doğrudan şirket kaynağı yok")
        for k in DOGRUDAN:
            with self.subTest(kaynak=k["id"]):
                self.assertIn(k["id"], beklenen)
                self.assertTrue(k.get("website"))
                self.assertTrue(k.get("dogrulanmis_ilanlar") or k.get("urls"), "kapsam kuralı: doğrulanmış ilan listesi")
                self.assertEqual(scraper.kaynak_ulkesi(k), k["country"])

    def test_kimlikler_tekil(self):
        kimlikler = [k["id"] for k in KAYNAKLAR]
        self.assertEqual(len(kimlikler), len(set(kimlikler)))


class Kimlikler(unittest.TestCase):
    def test_ilan_kimligi(self):
        ornekler = [
            ("workday", "https://ag.wd3.myworkdayjobs.com/Airbus/job/Paris-Area/STAGE-2027_JR10351234", "JR10351234"),
            ("smartrecruiters", "https://jobs.smartrecruiters.com/grab/744000159051260", "744000159051260"),
            ("greenhouse", "https://stripe.com/jobs/search?gh_jid=8097801", "8097801"),
            ("greenhouse", "https://job-boards.greenhouse.io/adyen/jobs/7095302", "7095302"),
            ("lever", "https://jobs.lever.co/spotify/2a55d6c9-c564-443a-be3e-a3851d0a1b2c", "2a55d6c9-c564-443a-be3e-a3851d0a1b2c"),
            ("workable", "https://apply.workable.com/j/8F4878229B", "8F4878229B"),
        ]
        for tur, adres, kimlik in ornekler:
            with self.subTest(tur=tur):
                self.assertEqual(ds.ilan_kimligi(tur, adres), kimlik)

    def test_yalniz_vatandas_ilani_alinmaz(self):
        self.assertTrue(ds.YALNIZ_VATANDAS.search("Bedayati Trainee - UAE Nationals Only"))
        self.assertTrue(ds.YALNIZ_VATANDAS.search("Graduate Trainee - Technology (UAE Nationals)"))
        self.assertFalse(ds.YALNIZ_VATANDAS.search("International Relations Intern"))
        self.assertFalse(ds.YALNIZ_VATANDAS.search("National Sales Intern"))


class SuccessFactorsArama(unittest.TestCase):
    HTML = """
      <a href="/job/Goteborg-Intern-Data-417-55/1375579255/" class="jobTitle-link">Intern: Data &amp; AI</a>
      <a href="/job/Goteborg-Intern-Data-417-55/1375579255/" class="jobTitle-link">Intern: Data &amp; AI</a>
      <a href="/Petrom/job/Bucharest-Expert/1439/" class="jobTitle-link">Senior Expert</a>
      <a href="/job/Shippensburg-Intern-Software-PA/1377656755/" class="jobTitle-link">Praktikant Software</a>
    """

    def test_arama_sayfasindan_aday(self):
        yanit = Mock(text=self.HTML, raise_for_status=Mock())
        with patch.object(ds.requests, "get", return_value=yanit) as cagri:
            adaylar = ds.csb_adaylari({"country": "SE", "type": "official_jsonld"}, "https://jobs.volvogroup.com", ["intern"])
        self.assertEqual(adaylar, [
            "https://jobs.volvogroup.com/job/Goteborg-Intern-Data-417-55/1375579255/",
            "https://jobs.volvogroup.com/job/Shippensburg-Intern-Software-PA/1377656755/",
        ])
        # Sayfa dolmadı (25'ten az ilan): ikinci sayfa istenmiyor.
        self.assertEqual(cagri.call_count, 1)


class PhenomArama(unittest.TestCase):
    @staticmethod
    def _sayfa(ilanlar, toplam):
        ddo = {"eagerLoadRefineSearch": {"totalHits": toplam, "data": {"jobs": ilanlar}}}
        return Mock(text=f"<script>phApp.ddo = {json.dumps(ddo)}; phApp.sessionParams = {{}};</script>", raise_for_status=Mock())

    def test_ulke_ve_staj_basligi_suzuluyor(self):
        ilanlar = [
            {"title": "Praktikant Pricing (m/w/d)", "country": "Germany", "jobSeqNo": "AZ1"},
            {"title": "Auditor Intern", "country": "Romania", "jobSeqNo": "AZ2"},
            {"title": "Solution Architect", "country": "Germany", "jobSeqNo": "AZ3"},
            {"title": "Intern: Data & AI", "country": "Deutschland", "jobSeqNo": "AZ4"},
        ]
        with patch.object(ds.requests, "get", return_value=self._sayfa(ilanlar, 4)) as cagri:
            adaylar = ds.phenom_adaylari({"country": "DE"}, "https://careers.allianz.com/global/en", ["intern"])
        self.assertEqual(adaylar, [
            "https://careers.allianz.com/global/en/job/AZ1/Praktikant-Pricing-m-w-d",
            "https://careers.allianz.com/global/en/job/AZ4/Intern-Data-AI",
        ])
        self.assertEqual(cagri.call_count, 1)

    def test_ddo_yoksa_aday_yok(self):
        with patch.object(ds.requests, "get", return_value=Mock(text="<html></html>", raise_for_status=Mock())):
            self.assertEqual(ds.phenom_adaylari({"country": "DE"}, "https://x", ["intern"]), [])


class ListeSayfasi(unittest.TestCase):
    def test_adres_parcasinda_staj_terimi_olan_baglantilar(self):
        html = ('<a href="/careers/job/details/req-1-mr-intern-zh-cn">a</a>'
                '<a href="/careers/job/details/req-2-senior-manager-audit">b</a>'
                '<a href="/careers/job/details/req-3-praktikum-basel">c</a>')
        yanit = Mock(text=html, url="https://www.novartis.com/careers/career-search", raise_for_status=Mock())
        with patch.object(ds.requests, "get", return_value=yanit) as cagri:
            adaylar = ds.liste_adaylari(
                {"country": "CH"}, "https://www.novartis.com/careers/career-search?q={sorgu}", r'href="(/careers/job/details/[^"]+)"'
            )
        self.assertEqual(adaylar, ["https://www.novartis.com/careers/job/details/req-1-mr-intern-zh-cn",
                                   "https://www.novartis.com/careers/job/details/req-3-praktikum-basel"])
        self.assertEqual(cagri.call_count, 1, "şablonda {sayfa} yoksa tek sayfa")


class KitleDisi(unittest.TestCase):
    def test_lise_ogrencisi_ilani_alinmaz(self):
        self.assertTrue(ds.kitle_disi("Winterferienpraktikum für Schüler:innen (m/w/d)"))
        self.assertTrue(ds.kitle_disi("High School Summer Intern"))
        self.assertFalse(ds.kitle_disi("SAP iXp Intern (f/m/d)"))


class WorkdayUlkeSuzgeci(unittest.TestCase):
    def _gonderilen(self, config):
        yanit = Mock(raise_for_status=Mock(), json=Mock(return_value={"jobPostings": []}))
        with patch.object(scraper.requests, "post", return_value=yanit) as cagri:
            list(scraper.workday(config))
        return cagri.call_args.kwargs["json"]

    def test_facet_yalniz_verilince_gonderiliyor(self):
        temel = {"name": "X", "host": "x.wd3.myworkdayjobs.com", "tenant": "x", "site": "Ext", "country": "FR"}
        self.assertEqual(self._gonderilen(temel), {"limit": 20, "offset": 0, "searchText": "intern"})
        self.assertEqual(
            self._gonderilen({**temel, "ulke_facet": "54c5"})["appliedFacets"], {"locationCountry": ["54c5"]}
        )

    def test_facet_kimligi_panodan(self):
        yanit = Mock(raise_for_status=Mock(), json=Mock(return_value={"facets": [
            {"facetParameter": "locationMainGroup", "values": [
                {"facetParameter": "locationCountry", "values": [
                    {"descriptor": "Netherlands", "id": "nl-id"}, {"descriptor": "France", "id": "fr-id"}]}]}]}))
        with patch.object(ds.requests, "post", return_value=yanit):
            kimlik = ds.workday_ulke_facet({"host": "h", "tenant": "t", "site": "s", "country": "FR"})
        self.assertEqual(kimlik, "fr-id")


class UlkeProfilleri(unittest.TestCase):
    def test_yerel_staj_terimleri_basliktan(self):
        dogru = [("NL", "Stagiair Marketing"), ("PL", "Stażysta IT"), ("JP", "28卒 インターンシップ"),
                 ("KR", "[체험형 인턴] 데이터"), ("AT", "Werkstudent Finance"), ("ES", "Prácticas Marketing"),
                 ("IT", "Tirocinio HR"), ("AZ", "Təcrübəçi proqramı"), ("SG", "Software Engineer Intern")]
        for ulke, baslik in dogru:
            with self.subTest(ulke=ulke):
                self.assertTrue(scraper.erken_kariyer_mi({"country": ulke}, baslik, ""))
        self.assertFalse(scraper.erken_kariyer_mi({"country": "SE"}, "Senior Engineer", "internship"))
        # DE profili değişmedi: Werkstudent orada staj sayılmıyor.
        self.assertFalse(scraper.erken_kariyer_mi({"country": "DE"}, "Werkstudent Finance", ""))

    def test_yeni_sehirler_ve_karisan_adlar(self):
        self.assertEqual(ulkeler.location_country_signals("Veldhoven"), {"NL"})
        self.assertEqual(ulkeler.location_country_signals("Basel, Switzerland"), {"CH"})
        self.assertEqual(ulkeler.location_country_signals("Tbilisi"), {"GE"})
        for metin in ["Georgia, Atlanta", "Best practices", "Cambridge, MA", "Bergen"]:
            with self.subTest(metin=metin):
                self.assertEqual(ulkeler.location_country_signals(metin), set())

    def test_brezilya_hala_desteklenmiyor(self):
        with self.assertRaises(ValueError):
            scraper.kaynak_ulkesi({"country": "BR"})


if __name__ == "__main__":
    unittest.main()


class SuccessFactorsAdresi(unittest.TestCase):
    def _ilan(self, html):
        m = scraper._MikroVeriIlani()
        m.feed(html)
        return m.ilan()["jobLocation"]["address"]

    def test_street_address_kalibi(self):
        html = ('<div itemscope itemtype="http://schema.org/JobPosting"><meta itemprop="streetAddress" '
                'content="Walldorf, DE, 69190"><span itemprop="title">Intern</span></div>')
        self.assertEqual(self._ilan(html), {"addressLocality": "Walldorf", "addressCountry": "DE"})

    def test_yapisal_alan_varsa_dokunulmuyor(self):
        html = ('<div itemscope itemtype="http://schema.org/JobPosting"><meta itemprop="streetAddress" '
                'content="Walldorf, DE, 69190"><meta itemprop="addressCountry" content="AT">'
                '<span itemprop="title">Intern</span></div>')
        self.assertEqual(self._ilan(html)["addressCountry"], "AT")

    def test_serbest_adres_ulke_vermiyor(self):
        html = ('<div itemscope itemtype="http://schema.org/JobPosting"><meta itemprop="streetAddress" '
                'content="Hauptstrasse 5"><span itemprop="title">Intern</span></div>')
        self.assertEqual(self._ilan(html), {"addressLocality": None, "addressCountry": None})
