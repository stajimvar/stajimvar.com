"""KAYNAK VEKİLİ (19 Aralık 2026): GitHub koşucusunun adresine 429/403 veren
kaynaklar sitenin vekilinden (functions/api/kaynak-vekili.ts) isteniyor.
İzin listesi src/lib/kaynak-vekili.mjs ile aynı olmalı."""
import re
from pathlib import Path

import requests

import scraper

VEKIL = "https://stajimvar.com/api/kaynak-vekili"


class Yanit:
    def __init__(self, durum=200, basliklar=None):
        self.status_code = durum
        self.headers = basliklar or {}


def test_izin_listesi_web_kopyasiyla_ayni():
    mjs = (Path(__file__).resolve().parents[2] / "src/lib/kaynak-vekili.mjs").read_text(encoding="utf-8")
    blok = mjs.split("const IZINLI = [", 1)[1].split("];", 1)[0]
    web = re.findall(r"/(\^.+?\$)/", blok)
    assert web == [k.pattern for k in scraper._VEKIL_IZINLI]


def test_izinli_adresler():
    for u in (
        "https://pladis.wd3.myworkdayjobs.com/wday/cxs/pladis/pladis_Careers/jobs",
        "https://jobs.workable.com/api/v1/jobs?query=intern",
        "https://www.novartis.com.tr/",
    ):
        assert scraper.vekil_hedefi_izinli(u), u
    for u in (
        "http://pladis.wd3.myworkdayjobs.com/x",
        "https://pladis.wd3.myworkdayjobs.com:8443/x",
        "https://myworkdayjobs.com.evil.com/x",
        "https://user:pw@jobs.workable.com/",
        "https://www.workable.com/api/accounts/x",
        "https://boards.greenhouse.io/x",
        "",
    ):
        assert not scraper.vekil_hedefi_izinli(u), u


def test_ortam_yoksa_dogrudan(monkeypatch):
    giden = []
    monkeypatch.setattr(scraper.requests, "get", lambda u, **kw: giden.append((u, kw)) or Yanit())
    scraper.kaynak_istegi("get", "https://jobs.workable.com/api/v1/jobs", timeout=25, headers={"User-Agent": "UA"})
    assert giden == [("https://jobs.workable.com/api/v1/jobs", {"timeout": 25, "headers": {"User-Agent": "UA"}})]


def test_izinli_hedef_vekilden_gider_kimlik_ayni(monkeypatch):
    monkeypatch.setenv("KAYNAK_VEKILI_URL", VEKIL)
    monkeypatch.setenv("KAYNAK_VEKIL_ANAHTARI", "gizli")
    giden = []

    def post(u, **kw):
        giden.append((u, kw))
        return Yanit(429, {"x-vekil-hedef-durum": "429", "Retry-After": "30"})

    monkeypatch.setattr(scraper.requests, "post", post)
    hedef = "https://pladis.wd3.myworkdayjobs.com/wday/cxs/pladis/pladis_Careers/jobs"
    y = scraper.kaynak_istegi("post", hedef, timeout=25, headers={"User-Agent": "StajimVarJobs/1.0"}, json={"limit": 20})
    assert y.status_code == 429, "hedefin 429'u olduğu gibi döner; kesici çalışır"
    (u, kw), = giden
    assert u == VEKIL and kw["params"] == {"u": hedef}
    assert kw["headers"] == {"x-vekil-anahtar": "gizli", "x-vekil-ua": "StajimVarJobs/1.0"}
    assert kw["json"] == {"limit": 20}


def test_izinsiz_hedef_vekile_gitmez(monkeypatch):
    monkeypatch.setenv("KAYNAK_VEKILI_URL", VEKIL)
    monkeypatch.setenv("KAYNAK_VEKIL_ANAHTARI", "gizli")
    giden = []
    monkeypatch.setattr(scraper.requests, "get", lambda u, **kw: giden.append(u) or Yanit())
    scraper.kaynak_istegi("get", "https://boards-api.greenhouse.io/v1/boards/x/jobs", timeout=25)
    assert giden == ["https://boards-api.greenhouse.io/v1/boards/x/jobs"]


def test_vekil_yanit_veremezse_dogrudan_denenir(monkeypatch):
    monkeypatch.setenv("KAYNAK_VEKILI_URL", VEKIL)
    monkeypatch.setenv("KAYNAK_VEKIL_ANAHTARI", "gizli")
    giden = []

    def get(u, **kw):
        giden.append(u)
        if u == VEKIL:
            if len(giden) == 1:
                return Yanit(503)  # vekil yapılandırılmamış: hedef durumu yok
            raise requests.ConnectionError("ağ")
        return Yanit(200)

    monkeypatch.setattr(scraper.requests, "get", get)
    hedef = "https://www.novartis.com.tr/"
    assert scraper.kaynak_istegi("get", hedef, timeout=25).status_code == 200
    assert scraper.kaynak_istegi("get", hedef, timeout=25).status_code == 200
    assert giden == [VEKIL, hedef, VEKIL, hedef]
