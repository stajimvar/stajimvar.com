"""Testlerde Workday istek aralığı ve 429 beklemeleri kapalı (bkz.
scraper.workday_istegi). Gerçek bekleme testleri 3 sn'den 20 sn'ye
çıkarıyordu; aralığın kendisi test_workday_hiz_siniri'nde sınanıyor."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import scraper  # noqa: E402


@pytest.fixture(autouse=True)
def workday_beklemesiz(monkeypatch):
    monkeypatch.setattr(scraper, "WORKDAY_ARALIK", 0)
    monkeypatch.setattr(scraper, "WORKDAY_YENIDEN_DENEME", (0, 0, 0))
