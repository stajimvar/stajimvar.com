"""WORKDAY HIZ SINIRI VE KESİCİ (29 Kasım 2026)

Otomasyonda Workday 429 veriyor. İlk düzeltmenin uzun yeniden denemeleri
koşuyu 40 dk sınırına taşıdı ve yayın adımı çalışmadı (ölçüldü). Kural:
tek kısa yeniden deneme, sonra kesici — aynı koşudaki öteki Workday
istekleri hiç gönderilmeden düşer.
"""
from __future__ import annotations

import sys
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import scraper  # noqa: E402


def _yanit(durum, retry_after=None):
    return Mock(status_code=durum, headers={"Retry-After": retry_after} if retry_after else {})


class Kesici(unittest.TestCase):
    def setUp(self):
        scraper._workday_kesici.clear()

    def tearDown(self):
        scraper._workday_kesici.clear()

    def test_429_sonra_200_kesici_kapali(self):
        with patch.object(scraper.requests, "post", side_effect=[_yanit(429, "7"), _yanit(200)]) as post, \
             patch.object(scraper.time, "sleep") as uyku, \
             patch.object(scraper, "WORKDAY_429_BEKLEME", 15):
            yanit = scraper.workday_istegi("post", "https://x/jobs", json={})
        self.assertEqual(yanit.status_code, 200)
        self.assertEqual(post.call_count, 2)
        self.assertIn(7.0, [c.args[0] for c in uyku.call_args_list])
        self.assertEqual(scraper._workday_kesici, set())

    def test_retry_after_ust_sinirla_kirpiliyor(self):
        with patch.object(scraper.requests, "post", side_effect=[_yanit(429, "600"), _yanit(200)]), \
             patch.object(scraper.time, "sleep") as uyku, \
             patch.object(scraper, "WORKDAY_429_BEKLEME", 15):
            scraper.workday_istegi("post", "https://x/jobs", json={})
        self.assertLessEqual(max(c.args[0] for c in uyku.call_args_list), 15)

    def test_iki_kez_429_kesiciyi_aciyor_sonraki_istek_gitmiyor(self):
        with patch.object(scraper.requests, "get", return_value=_yanit(429)) as get, \
             patch.object(scraper.time, "sleep"):
            self.assertEqual(scraper.workday_istegi("get", "https://ag.wd3.myworkdayjobs.com/j/1").status_code, 429)
            self.assertEqual(get.call_count, 2)
            with self.assertRaises(scraper.WorkdayKesici):
                scraper.workday_istegi("get", "https://shell.wd3.myworkdayjobs.com/j/2")
            self.assertEqual(get.call_count, 2, "aynı kümede kesici açıkken istek gönderilmemeli")

    def test_kesici_kume_basina(self):
        """wd3 Cloudflare doğrulamasına takılınca wd102 (OCBC) etkilenmez."""
        scraper._workday_kesici.add("wd3")
        with patch.object(scraper.requests, "post", return_value=_yanit(200)) as post:
            self.assertEqual(scraper.workday_istegi("post", "https://ocbc.wd102.myworkdayjobs.com/x").status_code, 200)
        self.assertEqual(post.call_count, 1)
        self.assertEqual(scraper.workday_kumesi("https://ag.wd3.myworkdayjobs.com/wday/cxs"), "wd3")

    def test_kesici_acikken_detay_sessizce_bos(self):
        scraper._workday_kesici.add("wd3")
        self.assertIsNone(scraper._workday_detay_ulkesi("x.wd3.myworkdayjobs.com", "t", "s", "/job/1"))

    def test_istekler_arasinda_aralik(self):
        with patch.object(scraper.requests, "post", return_value=_yanit(200)), \
             patch.object(scraper.time, "sleep") as uyku, \
             patch.object(scraper, "WORKDAY_ARALIK", 1.5), \
             patch.object(scraper, "_workday_son_istek", 0.0), \
             patch.object(scraper.time, "monotonic", side_effect=[100.0, 100.0, 100.2, 100.2]):
            scraper.workday_istegi("post", "https://x/jobs", json={})
            scraper.workday_istegi("post", "https://x/jobs", json={})
        self.assertAlmostEqual(uyku.call_args_list[-1].args[0], 1.3, places=5)

    def test_workday_uyarlayicisi_yardimciyi_kullaniyor(self):
        kod = Path(scraper.__file__).read_text(encoding="utf-8")
        govde = kod[kod.index("def workday(config"):kod.index("def smartrecruiters(config")]
        self.assertNotIn("requests.post(", govde)
        self.assertNotIn("requests.get(", govde)


if __name__ == "__main__":
    unittest.main()
