"""İLAN AÇIKLAMASI KAYNAKTAN (10 Aralık 2026)

NEDEN
-----
Açık 414 ilanın 231'i 50 kelime eşiğinin altında kaldığı için `noindex`
ve site haritası dışıydı (ölçüldü, 10 Aralık 2026). Çoğunun sebebi ilanın
kendisi değil, toplama hattı: Baykar ve Fergani sayfalarında açıklama
sunucuda HTML olarak duruyor ama adaptör yalnız başlığı alıyordu; OCBC
(Workday) açıklamayı hiç sormuyordu; Red Bull ve Grab (SmartRecruiters)
açıklama yerine "Detay için kaynak ilana gidin." yazıyordu.

KURAL
-----
Açıklama yalnız kaynağın kendi metninden alınır; bulunamazsa boş kalır.
Yayındaki ilanın açıklaması yalnız BOŞSA ya da yer tutucuysa doldurulur;
dolu metne dokunulmaz.
"""
import json
import pathlib
import sys
import unittest
from unittest.mock import MagicMock, Mock, patch

sys.path.insert(0, str(pathlib.Path(__file__).parents[1]))
import promote  # noqa: E402
import repository  # noqa: E402
import scraper  # noqa: E402

KOK = pathlib.Path(__file__).parents[2]

# Baykar sayfasının yapısı (10 Aralık 2026'da canlı sayfada görüldü):
# site adı h1, ilan adı h4, gövde paragraf ve listeler, sonra "Başvur".
BAYKAR = """<html><head><title>Baykar Kariyer | 2027 Yaz Dönemi Staj | Web Yazılım Geliştirme</title>
<script>var x = "<p>betik</p>";</script></head><body>
<nav><a href="/">Ana sayfa</a><button>Menü</button></nav>
<h1>Baykar Kariyer</h1>
<div class="detay"><h4>2027 Yaz Dönemi Staj | Web Yazılım Geliştirme</h4>
<p>Web Yazılım Birimi kurum içi uygulamaları geliştirir.</p>
<ul><li>Arayüz geliştirme</li><li>Servis geliştirme</li></ul>
<p>Adaylarda beklediğimiz genel nitelikler;</p>
<ul><li>Üniversitelerin ilgili bölümlerinde öğrenci olmak</li></ul>
<button type="button">Başvur</button></div>
<footer><h3>İLETİŞİM</h3><p>Adres</p></footer></body></html>"""

# Fergani: başlık hem h1 hem h4; başvuru bağlantısı <a>.
FERGANI = """<html><head><title>Fergani Kariyer | 2027 Yaz Dönemi Staj | Gömülü Yazılım</title></head><body>
<h1>2027 Yaz Dönemi Staj | Gömülü Yazılım</h1>
<h4>2027 Yaz Dönemi Staj | Gömülü Yazılım</h4>
<p>SORUMLULUKLAR:</p><ul><li>Gömülü yazılım geliştirme</li></ul>
<p>TEMEL NİTELİKLER:</p><ul><li>C bilgisi</li></ul>
<a class="btn" href="/basvur">Başvur</a>
<h4>Diğer ilanlar</h4><p>Başka bir ilan</p>
<footer>Fergani</footer></body></html>"""


def sayfa(govde: str, status: int = 200):
    r = Mock()
    r.status_code = status
    r.text = govde
    r.raise_for_status.return_value = None
    return r


class IlanGovdesi(unittest.TestCase):
    def test_baykar_govdesi_baslik_ile_basvur_arasi(self):
        metin = scraper.ilan_govdesi(BAYKAR, "2027 Yaz Dönemi Staj — Web Yazılım Geliştirme")
        self.assertEqual(metin.splitlines(), [
            "Web Yazılım Birimi kurum içi uygulamaları geliştirir.",
            "• Arayüz geliştirme",
            "• Servis geliştirme",
            "Adaylarda beklediğimiz genel nitelikler;",
            "• Üniversitelerin ilgili bölümlerinde öğrenci olmak",
        ])
        self.assertNotIn("betik", metin)
        self.assertNotIn("İLETİŞİM", metin)

    def test_fergani_basvur_baglantisinda_duruyor(self):
        metin = scraper.ilan_govdesi(FERGANI, "2027 Yaz Dönemi Staj — Gömülü Yazılım")
        self.assertIn("• Gömülü yazılım geliştirme", metin)
        self.assertIn("• C bilgisi", metin)
        self.assertNotIn("Başka bir ilan", metin)
        self.assertNotIn("Başvur", metin)

    def test_baslik_bulunamazsa_bos_tahmin_yok(self):
        self.assertEqual(scraper.ilan_govdesi(BAYKAR, "2027 Yaz Dönemi Staj — Başka Birim"), "")
        self.assertEqual(scraper.ilan_govdesi(BAYKAR, ""), "")

    def test_ust_sinir(self):
        uzun = "<h2>Yazılım Stajyeri Pozisyonu</h2>" + "".join(f"<p>{'kelime ' * 50}{i}</p>" for i in range(200))
        metin = scraper.ilan_govdesi(uzun, "Yazılım Stajyeri Pozisyonu")
        self.assertTrue(0 < len(metin) <= scraper.GOVDE_UST_SINIRI)

    @patch("scraper.time.sleep", lambda *a: None)
    @patch("scraper.requests.get")
    def test_adaptor_bayrakla_aciklama_dolduruyor(self, get):
        get.return_value = sayfa(BAYKAR)
        kaynak = {"name": "Baykar", "type": "resmi_ilan_sayfasi", "country": "TR", "company_name": "Baykar",
                  "aciklik_dogrulanmadi": True, "baslik_title_oneki": "Baykar Kariyer |",
                  "urls": ["https://kariyer.baykartech.com/tr/acik-pozisyonlar/detay/x"]}
        (bayraksiz,) = list(scraper.resmi_ilan_sayfasi(dict(kaynak)))
        self.assertEqual(bayraksiz.description, "")
        (bayrakli,) = list(scraper.resmi_ilan_sayfasi({**kaynak, "govde_cikar": True}))
        self.assertTrue(bayrakli.description.startswith("Web Yazılım Birimi"))
        self.assertEqual(bayrakli.title, "2027 Yaz Dönemi Staj — Web Yazılım Geliştirme")

    def test_bayrak_yalniz_dogrulanan_iki_kaynakta(self):
        kaynaklar = json.loads((KOK / "automation" / "sources.json").read_text(encoding="utf-8"))["sources"]
        bayrakli = {k["id"] for k in kaynaklar if k.get("govde_cikar")}
        self.assertEqual(bayrakli, {"baykar-tr-ilan-sayfasi", "fergani-tr-ilan-sayfasi"})
        for k in kaynaklar:
            if k["id"] in bayrakli:
                # Türkçe metin İngilizceden çevrilmiyor.
                self.assertIs(k.get("translate_to_turkish"), False)


class AtsAciklamalari(unittest.TestCase):
    def test_smartrecruiters_bolumleri_sirket_tanitimi_yok(self):
        item = {"jobAd": {"sections": {
            "companyDescription": {"title": "Company", "text": "<p>We are great.</p>"},
            "jobDescription": {"title": "Job Description", "text": "<p>You will analyse data.</p><ul><li>SQL</li></ul>"},
            "qualifications": {"title": "Qualifications", "text": "<p>Student.</p>"},
        }}}
        metin = scraper.smartrecruiters_aciklamasi(item)
        self.assertEqual(metin.splitlines(), [
            "Job Description", "You will analyse data.", "• SQL", "Qualifications", "Student.",
        ])
        self.assertEqual(scraper.smartrecruiters_aciklamasi({}), "")

    @patch("scraper.requests.get")
    def test_smartrecruiters_dogrulanmis_kip_aciklama(self, get):
        get.return_value = Mock(status_code=200, **{"json.return_value": {
            "id": "744", "name": "Marketing Intern", "active": True,
            "postingUrl": "https://jobs.smartrecruiters.com/redbull/744",
            "location": {"city": "Salzburg", "country": "at"},
            "jobAd": {"sections": {"jobDescription": {"title": "Your Tasks", "text": "<p>Plan events.</p>"}}},
        }})
        (job,) = list(scraper.smartrecruiters({"name": "Red Bull", "country": "AT", "company_identifier": "redbull",
                                               "dogrulanmis_ilanlar": ["744"]}))
        self.assertEqual(job.description, "Your Tasks\nPlan events.")

    @patch("scraper.workday_istegi")
    def test_workday_dogrulanmis_ilanin_detay_aciklamasi(self, istek):
        liste = Mock(status_code=200)
        liste.json.return_value = {"total": 2, "jobPostings": [
            {"title": "Intern", "locationsText": "Singapore", "externalPath": "/job/Singapore/Intern_JR001"},
            {"title": "Intern", "locationsText": "Singapore", "externalPath": "/job/Singapore/Intern_JR999"},
        ]}
        detay = Mock(status_code=200)
        detay.json.return_value = {"jobPostingInfo": {"jobDescription": "<p>Role</p><ul><li>Excel</li></ul>"}}
        istek.side_effect = lambda yontem, adres, **kw: liste if yontem == "post" else detay
        jobs = list(scraper.workday({"name": "OCBC", "country": "SG", "host": "x.wd102.myworkdayjobs.com",
                                     "tenant": "ocbc", "site": "External", "company_name": "OCBC",
                                     "dogrulanmis_ilanlar": ["JR001"]}))
        aciklamalar = {j.source_url.rsplit("_", 1)[-1]: j.description for j in jobs}
        self.assertEqual(aciklamalar["JR001"], "Role\n• Excel")
        # Doğrulanmamış ilan için detay sorulmuyor.
        self.assertEqual(aciklamalar.get("JR999", ""), "")
        self.assertEqual(sum(1 for c in istek.call_args_list if c.args[0] == "get"), 1)

    @patch("scraper.workday_istegi")
    def test_workday_pano_taramasinda_detay_yok(self, istek):
        liste = Mock(status_code=200)
        liste.json.return_value = {"total": 1, "jobPostings": [
            {"title": "Intern", "locationsText": "Singapore", "externalPath": "/job/Singapore/Intern_JR001"}]}
        istek.return_value = liste
        (job,) = list(scraper.workday({"name": "X", "country": "SG", "host": "x.wd3.myworkdayjobs.com",
                                       "tenant": "x", "site": "S"}))
        self.assertEqual(job.description, "")
        self.assertTrue(all(c.args[0] == "post" for c in istek.call_args_list))


class YerTutucu(unittest.TestCase):
    def test_smartrecruiters_cumlesi_yer_tutucu(self):
        self.assertIsNone(promote.ilan_aciklamasi("Detay için kaynak ilana gidin."))
        self.assertIsNone(promote.ilan_aciklamasi("DETAY İÇİN KAYNAK İLANA GİDİN"))


def _db(mevcut_aciklama):
    db = MagicMock()
    tablo = db.table.return_value
    tablo.select.return_value.eq.return_value.limit.return_value.execute.return_value.data = (
        [{"description": mevcut_aciklama}] if mevcut_aciklama is not ... else []
    )
    return db, tablo


class BosAciklamayiDoldur(unittest.TestCase):
    def test_bos_ilan_dolduruluyor(self):
        for mevcut in (None, "", "Detay için kaynak ilana gidin."):
            with self.subTest(mevcut=mevcut):
                db, tablo = _db(mevcut)
                self.assertTrue(repository.bos_aciklamayi_doldur(db, "L1", "Gerçek iş tanımı."))
                tablo.update.assert_called_once_with({"description": "Gerçek iş tanımı."})

    def test_dolu_aciklamaya_dokunulmuyor(self):
        db, tablo = _db("Yöneticinin yazdığı açıklama.")
        self.assertFalse(repository.bos_aciklamayi_doldur(db, "L1", "Kaynaktan yeni metin."))
        tablo.update.assert_not_called()

    def test_kaynak_bos_ya_da_yer_tutucuysa_yazilmiyor(self):
        for kaynak in (None, "", "Detay için kaynak ilana gidin."):
            with self.subTest(kaynak=kaynak):
                db, tablo = _db(None)
                self.assertFalse(repository.bos_aciklamayi_doldur(db, "L1", kaynak))
                tablo.update.assert_not_called()


if __name__ == "__main__":
    unittest.main()
