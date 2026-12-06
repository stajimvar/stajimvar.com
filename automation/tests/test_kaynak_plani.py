"""KAYNAK TARAMA PLANI (20270211010000): duraklatma, bekleme, manuel istek, plan yoksa eski davranış."""
from __future__ import annotations

import sys
import unittest
from datetime import UTC, datetime, timedelta
from pathlib import Path
from unittest.mock import MagicMock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import kaynak_plani  # noqa: E402

SIMDI = datetime(2026, 12, 6, 12, 0, tzinfo=UTC)


class TaramaKarari(unittest.TestCase):
    def test_plan_satiri_yoksa_taranir(self):
        self.assertEqual(kaynak_plani.tarama_karari(None, SIMDI), (True, ""))

    def test_saglikli_kaynak_her_kosuda_taranir(self):
        satir = {"duraklatildi": False, "manuel_istendi": False, "ardisik": 0, "sonraki_deneme_at": None}
        self.assertEqual(kaynak_plani.tarama_karari(satir, SIMDI), (True, ""))

    def test_duraklatilmis_kaynak_taranmaz_manuel_istek_olsa_bile(self):
        satir = {"duraklatildi": True, "manuel_istendi": True, "sonraki_deneme_at": None}
        self.assertEqual(kaynak_plani.tarama_karari(satir, SIMDI), (False, "DURAKLATILDI"))

    def test_bekleme_suresi_dolmadiysa_atlanir(self):
        sonra = (SIMDI + timedelta(hours=2)).isoformat()
        taransin, neden = kaynak_plani.tarama_karari(
            {"duraklatildi": False, "manuel_istendi": False, "ardisik": 7, "sonraki_deneme_at": sonra}, SIMDI)
        self.assertFalse(taransin)
        self.assertTrue(neden.startswith("BEKLIYOR"))

    def test_bekleme_doldugunda_otomatik_yeniden_denenir(self):
        once = (SIMDI - timedelta(minutes=1)).isoformat().replace("+00:00", "Z")
        satir = {"duraklatildi": False, "manuel_istendi": False, "ardisik": 30, "sonraki_deneme_at": once}
        self.assertEqual(kaynak_plani.tarama_karari(satir, SIMDI), (True, ""))

    def test_manuel_istek_beklemeyi_atlar(self):
        sonra = (SIMDI + timedelta(hours=20)).isoformat()
        satir = {"duraklatildi": False, "manuel_istendi": True, "ardisik": 30, "sonraki_deneme_at": sonra}
        self.assertEqual(kaynak_plani.tarama_karari(satir, SIMDI), (True, "MANUEL"))


class PlanOkuma(unittest.TestCase):
    def test_plan_okunamazsa_none_tarama_durmaz(self):
        db = MagicMock()
        db.rpc.side_effect = RuntimeError("PGRST202")
        self.assertIsNone(kaynak_plani.plan_oku(db))

    def test_plan_slug_ile_eslenir(self):
        db = MagicMock()
        db.rpc.return_value.execute.return_value.data = [{"slug": "a", "duraklatildi": True}, {"slug": None}]
        self.assertEqual(list(kaynak_plani.plan_oku(db)), ["a"])

    def test_uyari_uretimi_hata_verirse_kosu_dusmez(self):
        db = MagicMock()
        db.rpc.side_effect = RuntimeError("x")
        self.assertIsNone(kaynak_plani.uyarilari_uret(db))


class KesfetBaglantisi(unittest.TestCase):
    def test_discover_plani_uyguluyor_ve_ilanlara_dokunmuyor(self):
        kod = (Path(__file__).resolve().parents[1] / "discover.py").read_text(encoding="utf-8")
        self.assertIn("kaynak_plani.plan_oku(db) if write and not args.source else None", kod)
        self.assertIn("kaynak_plani.tarama_karari(plan.get(slug) if plan else None, simdi)", kod)
        self.assertIn('if plan_nedeni == "MANUEL" and write:', kod)
        modul = (Path(__file__).resolve().parents[1] / "kaynak_plani.py").read_text(encoding="utf-8")
        self.assertNotIn('table("listings")', modul)
        self.assertNotIn('table("raw_listings")', modul)


if __name__ == "__main__":
    unittest.main()
