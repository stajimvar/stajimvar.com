"""DOĞRUDAN ŞİRKET KAYNAKLARI (29 Kasım 2026)

Kullanıcı 92 şirketin resmî kariyer/ATS sayfasını verdi (55 Avrupa, 37 Doğu;
`stajimvar_dogrudan_sirketler.json`). Kayıt defteri `dogrudan_sirketler.json`:
her şirketin resmî ilan sistemi (yoklandı, aynı adlı başka şirketin panosu
elendi) ya da neden henüz bağlanamadığı.

KAPSAM KURALI DEĞİŞMEDİ
Türkiye dışı kaynak şirketin bütün panosunu değil, yalnız resmî kaynaktan
AÇIK olduğu doğrulanmış ilanları alır (test_ulke_duyarli_hat). Bu betik
doğrulamayı yapan araç: bağlı her şirketin resmî sistemini tam pano kipinde
okur, hedef ülkedeki erken kariyer ilanlarını süzer ve kimliklerini
`sources.json`'daki `dogrudan-*` kaynağına `dogrulanmis_ilanlar` (SAP
SuccessFactors kariyer sitelerinde ilan adresleri, `urls`) olarak yazar. Günlük ilan hattı
yalnız bu kimlikleri çeker.

Kuru çalıştırma varsayılan; `--yaz` sources.json'u günceller:
    python automation/dogrudan_sirketler.py               # rapor
    python automation/dogrudan_sirketler.py --sirket N26  # tek şirket
    python automation/dogrudan_sirketler.py --yaz         # kaynakları yaz

Yazarken: açık ilanı olan şirketin kaynağı eklenir/güncellenir (kapanan
kimlik düşer); ilanı kalmayan şirketin kaynağı çıkar (boş liste kapsam
kuralına aykırı). Resmî sisteme ULAŞILAMAYAN şirketin kaynağına dokunulmaz —
geçici bir ağ hatası açık ilanları silmesin.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
import unicodedata
from html import unescape
from pathlib import Path
from typing import Any
from urllib.parse import quote, urljoin, urlsplit, urlunsplit

import requests

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scraper  # noqa: E402

KAYIT = Path(__file__).with_name("dogrudan_sirketler.json")
KAYNAKLAR = Path(__file__).with_name("sources.json")
ONEK = "dogrudan-"
UA = {"User-Agent": "StajimVarJobs/1.0 (+https://stajimvar.com/bot)"}


def kisa_ad(metin: str) -> str:
    duz = unicodedata.normalize("NFKD", metin).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", duz).strip("-")


def kaynak_kimligi(sirket: dict[str, Any]) -> str:
    return f"{ONEK}{kisa_ad(sirket['company'])}-{sirket['country_code'].lower()}"


def kaynak_yapilandirmasi(sirket: dict[str, Any]) -> dict[str, Any]:
    """Kayıt defterindeki şirketten sources.json kaynağı (ilan listesi hariç)."""
    baglanti = dict(sirket["kaynak"])
    baglanti.pop("csb", None)
    baglanti.pop("phenom", None)
    baglanti.pop("liste", None)
    baglanti.pop("desen", None)
    baglanti.pop("konum", None)
    baglanti.pop("sorgular", None)
    return {
        "id": kaynak_kimligi(sirket),
        "name": f"{sirket['company']} ({sirket['country']})",
        "type": baglanti.pop("type"),
        "enabled": True,
        "country": sirket["country_code"],
        "company_name": sirket.get("company_name") or sirket["company"],
        "careers_url": sirket["url"],
        "website": sirket["website"],
        # Sitesi otomasyonun logo isteğini reddeden şirket (Delivery Hero,
        # Unilever...): kamu malı Commons logosu ya da depodaki dosya.
        **({"logo_url": sirket["logo_url"]} if sirket.get("logo_url") else {}),
        **baglanti,
    }


# ------------------------------------------------------------ kimlikler

def ilan_kimligi(tur: str, adres: str) -> str | None:
    """İlan adresinden `dogrulanmis_ilanlar` kimliği. Kimlik adreste bağımsız
    bir parça olmalı (bkz. scraper.dogrulanmis_ilanlarla_sinirla)."""
    yol = urlsplit(adres)
    if tur == "greenhouse":
        m = re.search(r"gh_jid=(\d+)", yol.query) or re.search(r"/jobs/(\d+)", yol.path)
    elif tur == "smartrecruiters":
        m = re.search(r"/(\d{9,})(?:-|/|$)", yol.path)
    elif tur == "lever":
        m = re.search(r"/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", yol.path)
    elif tur == "workday":
        m = re.search(r"_([A-Za-z0-9-]+)/?$", yol.path)
    elif tur == "workable":
        m = re.search(r"/j/([A-Za-z0-9]+)", yol.path)
    else:
        return None
    return m.group(1) if m else None


# ------------------------------------- SAP SuccessFactors kariyer sitesi

# SuccessFactors kariyer sitelerinin (Career Site Builder) RSS akışı arama
# parametresini yok sayıp yalnız son 20 ilanı veriyor (ölçüldü, 29 Kasım
# 2026: Volvo Group, Scania, OMV). Sunucuda çizilen arama sayfası
# (`/search/?q=`) ise eşleşen ilanların hepsini sayfalı veriyor ve
# robots.txt'te açık. Arama yalnız ADAY üretiyor; ilan ancak sayfasındaki
# JobPosting mikroverisi (ülke + başlık) doğrularsa alınıyor.
_CSB_ILAN = re.compile(r'<a[^>]+href="(/(?:[^"/]+/)?job/[^"]+?/\d+/)"[^>]*class="jobTitle-link[^"]*"[^>]*>([^<]+)</a>')
CSB_SAYFA = 25
CSB_UST_SINIR = 200
CSB_SORGULARI = ("intern", "internship", "trainee")


def csb_adaylari(config: dict[str, Any], kok: str, sorgular: list[str] | None = None, konum: str | None = None) -> list[str]:
    """`konum` (ör. "Germany") sitenin `locationsearch` süzgeci; SAP'nin araması
    süzgeçsiz bütün dünyayı döndürüyor (ölçüldü, 29 Kasım 2026)."""
    adaylar: list[str] = []
    for sorgu in sorgular or CSB_SORGULARI:
        for bas in range(0, CSB_UST_SINIR, CSB_SAYFA):
            yanit = requests.get(
                f"{kok}/search/", params={"q": sorgu, "locale": "en_US", "startrow": bas, **({"locationsearch": konum} if konum else {})}, timeout=30, headers=UA
            )
            yanit.raise_for_status()
            satirlar = _CSB_ILAN.findall(yanit.text)
            for yol, baslik in satirlar:
                adres = urlunsplit(("https", urlsplit(kok).netloc, unescape(yol), "", ""))
                if adres not in adaylar and scraper.erken_kariyer_mi(config, unescape(baslik).strip(), ""):
                    adaylar.append(adres)
            if len({y for y, _ in satirlar}) < CSB_SAYFA:
                break
            time.sleep(1)
    return adaylar


# ------------------------------------------------- Phenom kariyer sitesi

# Phenom sitelerinin arama sonucu sayfası (`/search-results?keywords=`)
# ilanları sunucuda `phApp.ddo` nesnesine gömüyor: başlık, ülke, şehir,
# `jobSeqNo` (ölçüldü, 29 Kasım 2026: Allianz, UCB, Majid Al Futtaim). İlan
# sayfası `/job/<jobSeqNo>/<başlık>` JobPosting JSON-LD taşıyor; mevcut DHL
# kaynağı aynı yapıda. Arama yalnız ADAY; ilan sayfası doğrularsa alınıyor.
_PHENOM_DDO = re.compile(r"phApp\.ddo\s*=\s*(\{.*?\});\s*phApp\.", re.S)
PHENOM_SAYFA = 10
PHENOM_UST_SINIR = 200
PHENOM_SORGULARI = ("intern", "internship", "trainee")


def phenom_adaylari(config: dict[str, Any], kok: str, sorgular: list[str] | None = None) -> list[str]:
    adaylar: list[str] = []
    for sorgu in sorgular or PHENOM_SORGULARI:
        for bas in range(0, PHENOM_UST_SINIR, PHENOM_SAYFA):
            yanit = requests.get(
                f"{kok}/search-results", params={"keywords": sorgu, "from": bas, "s": 1}, timeout=30, headers=UA
            )
            yanit.raise_for_status()
            eslesme = _PHENOM_DDO.search(yanit.text)
            arama = (json.loads(eslesme.group(1)).get("eagerLoadRefineSearch") or {}) if eslesme else {}
            ilanlar = (arama.get("data") or {}).get("jobs") or []
            for ilan in ilanlar:
                baslik = str(ilan.get("title") or "").strip()
                if (
                    ilan.get("jobSeqNo")
                    and scraper.structured_country_code(ilan.get("country")) == config["country"]
                    and scraper.erken_kariyer_mi(config, baslik, "")
                ):
                    adres = f"{kok}/job/{ilan['jobSeqNo']}/{re.sub(r'[^A-Za-z0-9]+', '-', baslik).strip('-')}"
                    if adres not in adaylar:
                        adaylar.append(adres)
            if len(ilanlar) < PHENOM_SAYFA or bas + PHENOM_SAYFA >= int(arama.get("totalHits") or 0):
                break
            time.sleep(1)
    return adaylar


# ------------------------------------------- sunucuda çizilen liste sayfası

# Kendi portalında arama sonucunu sunucuda çizen şirketler (Novartis:
# `/careers/career-search?search_api_fulltext=…&country[]=LOC_CH&page=N`,
# ölçüldü 29 Kasım 2026). Şablon `{sorgu}` ve `{sayfa}` alıyor; `desen`
# ilan bağlantısını tanıyor. Bağlantının adres parçası (başlıktan türemiş)
# staj terimi taşımıyorsa sayfası hiç istenmiyor; ilan yine ilan sayfasındaki
# JobPosting doğrularsa alınıyor.
LISTE_UST_SAYFA = 5


def liste_adaylari(config: dict[str, Any], sablon: str, desen: str, sorgular: list[str] | None = None) -> list[str]:
    adaylar: list[str] = []
    for sorgu in sorgular or ("intern",):
        for sayfa in range(LISTE_UST_SAYFA):
            yanit = requests.get(sablon.format(sorgu=quote(sorgu), sayfa=sayfa), timeout=30, headers=UA)
            yanit.raise_for_status()
            for yol in re.findall(desen, yanit.text):
                adres = urljoin(yanit.url, unescape(yol))
                parca = urlsplit(adres).path.rstrip("/").rsplit("/", 1)[-1].replace("-", " ")
                if adres not in adaylar and scraper.erken_kariyer_mi(config, parca, ""):
                    adaylar.append(adres)
            if not re.search(desen, yanit.text) or "{sayfa}" not in sablon:
                break
            time.sleep(1)
    return adaylar


# ------------------------------------------------- Workday ülke süzgeci

def workday_ulke_facet(config: dict[str, Any]) -> str | None:
    """Panonun `locationCountry` süzgecinde hedef ülkenin kimliği. Ülke adı
    country_normalization'ın yapısal ad tablosundan eşleniyor; bulunamazsa
    None (uyarlayıcı süzgeçsiz arar)."""
    yanit = requests.post(
        f"https://{config['host']}/wday/cxs/{config['tenant']}/{config['site']}/jobs",
        json={"limit": 1, "offset": 0, "searchText": config.get("arama") or "intern"},
        timeout=30, headers=UA,
    )
    yanit.raise_for_status()
    degerler: list[dict[str, Any]] = []
    for facet in yanit.json().get("facets") or []:
        for alt in [facet, *(facet.get("values") or [])]:
            if isinstance(alt, dict) and alt.get("facetParameter") == "locationCountry":
                degerler.extend(alt.get("values") or [])
    for deger in degerler:
        if scraper.structured_country_code(deger.get("descriptor")) == config["country"]:
            return deger.get("id")
    return None


# ------------------------------------------------------------- keşif

# Yalnız o ülkenin vatandaşına açık ilan (Etihad "Bedayati Trainee - UAE
# Nationals Only"; ADNOC "Graduate Trainee (UAE Nationals)", ölçüldü 29 Kasım
# 2026) sitenin öğrencisine açık değil. Tekil "National" ("National Sales
# Intern") eşleşmiyor.
YALNIZ_VATANDAS = re.compile(r"\bnationals\b|\bnational\s+only\b|\bcitizens?\s+only\b", re.I)
# Lise öğrencisine yönelik "Schülerpraktikum" / "Betriebspraktikum für
# Schüler:innen" (SAP, ölçüldü) sitenin kitlesi değil.
LISE_OGRENCISI = re.compile(r"schüler|schueler|high\s+school", re.I)


def kitle_disi(baslik: str) -> bool:
    return bool(YALNIZ_VATANDAS.search(baslik) or LISE_OGRENCISI.search(baslik))

def ulke_kayitlari(sirket: dict[str, Any]) -> list[dict[str, Any]]:
    """Şirketin hedef ülkeleri: listedeki ülke + `ek_ulkeler` (ölçülen ilanlar
    başka ülkedeyse; ör. Unilever UK & Ireland'ın stajları Rotterdam'da)."""
    kopya = lambda ek: {**sirket, **ek, "kaynak": dict(sirket["kaynak"])}  # noqa: E731
    return [kopya({})] + [kopya(ek) for ek in sirket.get("ek_ulkeler") or []]


def acik_ilanlar(sirket: dict[str, Any]) -> tuple[str, list[str]]:
    """(alan adı, değerler): resmî sistemde şu an açık, hedef ülkedeki erken
    kariyer ilanları. Ağ hatası yükseltilir — çağıran kaynağa dokunmaz."""
    config = kaynak_yapilandirmasi(sirket)
    if config["type"] == "workday" and "ulke_facet" not in config:
        facet = workday_ulke_facet(config)
        if facet:
            config["ulke_facet"] = facet
            sirket["kaynak"]["ulke_facet"] = facet
    if config["type"] == "official_jsonld":
        kaynak = sirket["kaynak"]
        if "phenom" in kaynak:
            adaylar = phenom_adaylari(config, kaynak["phenom"], kaynak.get("sorgular"))
        elif "liste" in kaynak:
            adaylar = liste_adaylari(config, kaynak["liste"], kaynak["desen"], kaynak.get("sorgular"))
        else:
            adaylar = csb_adaylari(config, kaynak["csb"], kaynak.get("sorgular"), kaynak.get("konum"))
        dogrulanan = []
        for adres in adaylar:
            try:
                ilanlar = list(scraper.official_jsonld({**config, "urls": [adres]}))
                if ilanlar and not kitle_disi(ilanlar[0].title):
                    dogrulanan.append(adres)
            except requests.RequestException:
                continue
        return "urls", dogrulanan
    kimlikler: list[str] = []
    for ilan in scraper.ADAPTERS[config["type"]](config):
        if kitle_disi(ilan.title):
            continue
        kimlik = ilan_kimligi(config["type"], ilan.source_url)
        if kimlik and kimlik not in kimlikler:
            kimlikler.append(kimlik)
    return "dogrulanmis_ilanlar", kimlikler


def kayit_defteri() -> list[dict[str, Any]]:
    return json.loads(KAYIT.read_text(encoding="utf-8"))["sirketler"]


def main() -> None:
    ayrist = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ayrist.add_argument("--yaz", action="store_true", help="sources.json'u güncelle")
    ayrist.add_argument("--sirket", help="yalnız bu şirket (kayıttaki ad)")
    args = ayrist.parse_args()

    bagli = [s for s in kayit_defteri() if s["durum"] == "bagli"]
    if args.sirket:
        bagli = [s for s in bagli if s["company"] == args.sirket]
        if not bagli:
            raise SystemExit(f"bağlı şirket yok: {args.sirket}")
    bagli = [u for s in bagli for u in ulke_kayitlari(s)]

    belge = json.loads(KAYNAKLAR.read_text(encoding="utf-8"))
    kaynaklar: list[dict[str, Any]] = belge["sources"]
    sira = {k["id"]: i for i, k in enumerate(kaynaklar)}
    toplam = 0
    for sirket in bagli:
        kimlik = kaynak_kimligi(sirket)
        try:
            alan, degerler = acik_ilanlar(sirket)
        except (requests.RequestException, ValueError) as hata:
            print(f"  HATA   {sirket['company']:28} {sirket['country_code']}  {str(hata)[:90]} (kaynağa dokunulmadı)")
            continue
        toplam += len(degerler)
        print(f"  {len(degerler):4}   {sirket['company']:28} {sirket['country_code']}  {kimlik}")
        if not args.yaz:
            continue
        if degerler:
            yeni = {**kaynak_yapilandirmasi(sirket), alan: degerler}
            if kimlik in sira:
                # Yönetici kapattığı kaynak (enabled: false, ör. 6 Aralık 2026
                # ölü kaynak temizliği) yeniden yazımda kendiliğinden açılmasın.
                if kaynaklar[sira[kimlik]] and kaynaklar[sira[kimlik]].get("enabled") is False:
                    yeni["enabled"] = False
                kaynaklar[sira[kimlik]] = yeni
            else:
                sira[kimlik] = len(kaynaklar)
                kaynaklar.append(yeni)
        elif kimlik in sira:
            kaynaklar[sira[kimlik]] = None  # type: ignore[call-overload]

    print(f"toplam açık erken kariyer ilanı: {toplam} ({len(bagli)} bağlı şirket)")
    if args.yaz:
        belge["sources"] = [k for k in kaynaklar if k is not None]
        KAYNAKLAR.write_text(json.dumps(belge, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print("sources.json güncellendi")


if __name__ == "__main__":
    main()
