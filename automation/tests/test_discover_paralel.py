"""KAYNAKLAR PARALEL (11 Aralık 2026).

Sırayla tarama 55 dakikalık iş sınırını aştı (Baykar 141 sayfa ~25 dk);
iki koşu kesildi ve yayın adımı çalışmadı. Kaynaklar artık aynı anda
işleniyor; her iş parçacığı kendi istemcisini kullanıyor, bir kaynağın
hatası turu düşürmüyor.
"""
from __future__ import annotations

import sys
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import discover  # noqa: E402


class KaynaklarParalel(unittest.TestCase):
    def _kos(self, paralel: str, uyku: float = 0.2):
        configs = [{"id": f"k{i}", "name": f"K{i}", "type": "lever", "enabled": True} for i in range(4)]
        istemciler = []
        kilit = threading.Lock()

        def yeni_istemci():
            nesne = object()
            with kilit:
                istemciler.append((threading.get_ident(), nesne))
            return nesne

        def sahte_kaynak(db, config, source_id, *, write, allow_deactivation):
            time.sleep(uyku)
            if config["id"] == "k3":
                raise RuntimeError("bozuk")
            return {"slug": config["id"], "health": "HEALTHY", "fetched": 1, "created": 0,
                    "updated": 1, "deactivated": 0}

        with patch.object(discover, "load_dotenv"), \
             patch.object(discover.repository, "client", side_effect=yeni_istemci), \
             patch.object(discover.repository, "load_source_ids", return_value={c["id"]: c["id"] for c in configs}), \
             patch.object(discover.scraper, "source_configs", return_value=configs), \
             patch.object(discover, "process_source", side_effect=sahte_kaynak), \
             patch.dict("os.environ", {"KESIF_PARALEL": paralel}), \
             patch.object(sys, "argv", ["discover.py", "--dry-run"]):
            basla = time.monotonic()
            discover.main()
            return time.monotonic() - basla, istemciler

    def test_kaynaklar_ayni_anda_isleniyor(self):
        sure, _ = self._kos("4")
        # 4 kaynak × 0.2 sn: sırayla ~0.8 sn; paralel ~0.2 sn.
        self.assertLess(sure, 0.6)

    def test_her_is_parcacigi_kendi_istemcisini_aliyor(self):
        _, istemciler = self._kos("4")
        # İlki ana iş parçacığının (senkron/okuma); kalanlar işçilerin.
        isci = istemciler[1:]
        self.assertGreaterEqual(len(isci), 2)
        self.assertEqual(len({id(n) for _, n in isci}), len(isci))
        self.assertEqual(len({t for t, _ in isci}), len(isci))

    def test_bir_kaynagin_hatasi_turu_dusurmuyor_ve_tek_isci_eski_davranis(self):
        sure, _ = self._kos("1", uyku=0.05)
        self.assertGreaterEqual(sure, 0.2)


if __name__ == "__main__":
    unittest.main()
