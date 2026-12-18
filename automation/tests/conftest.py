"""Testlerde Workday istek aralığı ve 429 beklemesi kapalı, kesici her
testte kapalı başlıyor (bkz. scraper.workday_istegi). Gerçek bekleme
testleri 3 sn'den 20 sn'ye çıkarıyordu; davranışın kendisi
test_workday_hiz_siniri'nde sınanıyor."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import scraper  # noqa: E402


@pytest.fixture(autouse=True)
def workday_beklemesiz(monkeypatch):
    monkeypatch.setattr(scraper, "WORKDAY_ARALIK", 0)
    monkeypatch.setattr(scraper, "WORKDAY_429_BEKLEME", 0)
    monkeypatch.setattr(scraper, "_workday_kesici", set())
    # Koşu ortamında vekil tanımlı olsa da testler dışarı istek atmasın.
    monkeypatch.delenv("KAYNAK_VEKILI_URL", raising=False)
    monkeypatch.delenv("KAYNAK_VEKIL_ANAHTARI", raising=False)
