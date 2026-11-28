"""WORKDAY HIZ SINIRI (29 Kasım 2026)

18 Kasım'dan beri otomasyonda bütün Workday kaynakları 429 ile düşüyordu;
temiz bir koşucudan aynı istekler 200 döndü. scraper.workday_istegi istekler
arasına aralık koyuyor ve 429'da Retry-After'a uyup yeniden deniyor.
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


class YenidenDeneme(unittest.TestCase):
    def test_429_sonra_200(self):
        yanitlar = [_yanit(429, "7"), _yanit(429), _yanit(200)]
        with patch.object(scraper.requests, "post", side_effect=yanitlar) as post, \
             patch.object(scraper.time, "sleep") as uyku, \
             patch.object(scraper, "WORKDAY_YENIDEN_DENEME", (10, 30, 60)):
            yanit = scraper.workday_istegi("post", "https://x/jobs", json={})
        self.assertEqual(yanit.status_code, 200)
        self.assertEqual(post.call_count, 3)
        # Retry-After varsa ona, yoksa sıradaki beklemeye uyuluyor.
        bekleyisler = [c.args[0] for c in uyku.call_args_list if c.args[0] >= 7]
        self.assertEqual(bekleyisler, [7.0, 30])

    def test_hep_429_ise_dorduncu_denemede_429_donuyor(self):
        with patch.object(scraper.requests, "get", return_value=_yanit(429)) as get, \
             patch.object(scraper.time, "sleep"):
            yanit = scraper.workday_istegi("get", "https://x/job/1")
        self.assertEqual(yanit.status_code, 429)
        self.assertEqual(get.call_count, 4)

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
