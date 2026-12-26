"""Kaynak adaptörleri: resmî ATS/RSS uç noktalarından staj ilanı çeker.

Bu dosya SAF bir kütüphanedir — veritabanına yazmaz, ağ dışında yan etkisi yoktur.
Kalıcılık `repository.py`'de, koşucu `discover.py`'de.

Ayrım bilinçli: adaptörler dış API'lerin şekline bağlı ve kırılgan; şema ise bizim
kontrolümüzde. İkisi aynı dosyada olsaydı şema her değiştiğinde çalışan
adaptörleri riske atardık.
"""
from __future__ import annotations
import hashlib, json, os, re, time, unicodedata
from dataclasses import dataclass, replace
from html import unescape
from html.parser import HTMLParser
from typing import Any, Iterable
from urllib.parse import parse_qsl, urlencode, urljoin, urlsplit, urlunsplit
import feedparser, requests
import html as html_lib
from country_normalization import infer_country_code, location_country_signals, structured_country_code
from translation import translate_text, translate_title

@dataclass(frozen=True)
class Job:
    source_name: str; source_url: str; title: str
    organization_name: str | None = None; city: str | None = None; work_mode: str | None = None
    description: str = ""; hr_email: str | None = None
    # Bazı kaynaklar şirket sitesini ve logosunu ilanla birlikte veriyor;
    # bunlar şirket kaydını zenginleştirmek için taşınıyor.
    company_website: str | None = None; company_logo: str | None = None
    # KAYNAĞIN KENDİ BAŞLIĞI — ÇEVİRİ BUNU DEĞİŞTİRMİYOR
    #
    # `translate_job` başlığın üzerine yazıyordu ve orijinal hiçbir yere
    # ulaşmıyordu: yayındaki 9 ilanın 9'unda da şirketin resmî ilan adı
    # kayıptı (ölçüldü). Çeviri bir GÖRÜNÜM katmanı; kaynak veriyi
    # değiştiremez.
    source_title: str | None = None
    country_code: str | None = None
    original_language: str | None = None
    # AÇIKLIĞI DOĞRULANMADI
    #
    # Kaynak sayfası duruyor ama ilanın HÂLÂ AÇIK olduğu makine-okunur
    # biçimde kanıtlanamıyor (JSON-LD yok, ATS API'si yok). Bu ilanlar
    # yayına çıkmıyor; `promote` onları taslak olarak kaydediyor.
    aciklik_dogrulanmadi: bool = False

def clean(text: str) -> str: return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", unescape(text))).strip()
# TIKLAMA İZİ PARAMETRELERİ
#
# Bunlar ilanı değil, ziyaretin nereden geldiğini anlatıyor; kimliğin
# parçası değiller ve atılıyorlar. LİSTE KAPALI: tanımadığımız bir
# parametre KİMLİK SAYILIYOR. Ters tercih (her şeyi at) ölçülmüş zarar
# verdi — Porsche'nin dört ayrı ilanı tek kayda düşüyordu.
TAKIP_PARAMETRELERI = {
    "utm", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "fbclid", "gclid", "msclkid", "yclid", "igshid", "mc_cid", "mc_eid",
}

def canonical(url: str) -> str:
    """Adresin kimliği: şema + alan adı + yol + KİMLİK TAŞIYAN sorgu.

    Sorgu dizesi tümüyle atılıyordu. Ölçüldü (15 Eylül 2026, üretim):
    `jobs.porsche.com/index.php?ac=jobad&id=...` biçimindeki dört ilan
    tek kimliğe düştü ve birbirinin üzerine yazdı ("bulunan=4 yeni=1
    güncel=3"). Aynı tuzak Greenhouse'un `?gh_jid=` adreslerinde de var:
    yolun tek başına ilanı ayırt etmediği kaynaklar yaygın.

    Parametreler sıralanıyor: aynı ilanın adresi farklı sırayla gelse de
    kimliği değişmiyor.
    """
    p = urlsplit(url)
    if p.scheme.lower() not in {"http", "https"} or not p.netloc: raise ValueError("unsafe or malformed URL")
    kimlik = sorted(
        (ad, deger) for ad, deger in parse_qsl(p.query, keep_blank_values=True)
        if ad.casefold() not in TAKIP_PARAMETRELERI
    )
    return urlunsplit((p.scheme.lower(), p.netloc.lower(), p.path.rstrip("/"), urlencode(kimlik), ""))
def key(job: Job) -> str: return hashlib.sha256(f"{job.source_name}|{canonical(job.source_url)}".encode()).hexdigest()
def mode(text: str) -> str | None:
    text = text.casefold()
    if "uzaktan" in text or "remote" in text: return "remote"
    if "hibrit" in text or "hybrid" in text: return "hybrid"
    if "ofis" in text or "onsite" in text or "on-site" in text: return "onsite"
    return None
def email(text: str) -> str | None:
    found = re.search(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", text, re.I); return found.group(0).lower() if found else None

# "Working student" (1 Kasım 2026): kalite kapısı (staj_kalitesi.STAJ_KANITI)
# ve radar onu zaten staj kanıtı sayıyordu; yalnız bu ilk süzgeç
# tanımıyordu ve Siemens'in yarı zamanlı öğrenci ilanları kapıya hiç
# ulaşmıyordu. İki kural artık aynı.
# 25 Kasım 2026: çoğullar da (PwC "Long Term Trainees", "Internships") —
# kelime sınırı yüzünden "Trainees" eşleşmiyordu.
EARLY_CAREER = re.compile(r"\b(staj(?:yer)?|intern(?:ship)?s?|summer\s+intern|winter\s+intern|trainees?|co-op|working\s+student)\b", re.I)
# TURKIYE KONUM FILTRESI
#
# Once yalnizca alti sehir taniniyordu: istanbul, ankara, izmir, bursa,
# kocaeli ve "turkey/turkiye". Konumu SADECE "Antalya" veya "Gaziantep"
# yazan bir ilan eleniyordu. Kendi arama kaynagimiz yirmi sehri ayri ayri
# sorgularken filtrenin altisini tanimasi tutarsizdi.
#
# NOKTASIZ I TUZAGI
# normalized() NFKD uygulayip birlesen isaretleri atiyor: s<-s, g<-g,
# u<-u, o<-o, c<-c ve I<-i doniyor. Ama noktasiz "i" (U+0131) AYRISMIYOR,
# oldugu gibi kaliyor. Yani "Diyarbakir" normalize edilince icinde noktasiz
# i tasiyor, oysa ilanlarin cogu ASCII yaziyor. Bu yuzden o harflerin
# gectigi yerlerde [ii] siniflari var — iki yazim da esleser.
#
# VAN, BATMAN VE MUS BILEREK YOK
# Tek baslarina yabanci metinlerde de geciyorlar ("Van Nuys", "van der",
# Batman markasi). Yanlis eslesme, bir ilani kacirmaktan kotu: yurt disi
# bir ilani Turkiye ilani diye gostermek guveni bozar. O illerdeki ilanlar
# zaten "Van, Turkey" yazarsa "turkey" uzerinden geciyor.
_ILLER = (
    "adana|ad[ii]yaman|afyon(?:karahisar)?|agr[ii]|aksaray|amasya|ankara|antalya|ardahan|"
    "artvin|ayd[ii]n|bal[ii]kesir|bart[ii]n|bayburt|bilecik|bingol|bitlis|bolu|burdur|bursa|"
    "canakkale|cank[ii]r[ii]|corum|denizli|diyarbak[ii]r|duzce|edirne|elaz[ii]g|erzincan|"
    "erzurum|eskisehir|gaziantep|giresun|gumushane|hakkari|hatay|[ii]gd[ii]r|isparta|istanbul|"
    "izmir|kahramanmaras|karabuk|karaman|kars|kastamonu|kayseri|kilis|k[ii]r[ii]kkale|"
    "k[ii]rklareli|k[ii]rsehir|kocaeli|konya|kutahya|malatya|manisa|mardin|mersin|mugla|"
    "nevsehir|nigde|ordu|osmaniye|rize|sakarya|samsun|sanl[ii]urfa|siirt|sinop|s[ii]rnak|"
    "sivas|tekirdag|tokat|trabzon|tunceli|usak|yalova|yozgat|zonguldak"
)

# Ilan metinlerinde il yerine dogrudan gecen, baska hicbir seye benzemeyen
# is merkezleri. "Sisli" veya "Gebze" yazan ilan il adi hic gecmeden geliyor.
_SEMTLER = (
    "maslak|levent|sisli|kad[ii]koy|atasehir|umraniye|besiktas|sar[ii]yer|"
    "gebze|cay[ii]rova|tuzla|kozyatag[ii]|altunizade|bomonti"
)

TURKEY_LOCATION = re.compile(
    rf"(?:turkey|turkiye|remote\s*\(\s*turkey\s*\)|\b(?:{_ILLER}|{_SEMTLER})\b)",
    re.I,
)
def normalized(text: str) -> str:
    return "".join(char for char in unicodedata.normalize("NFKD", text).casefold() if not unicodedata.combining(char))
def is_turkey_location(location: str | None) -> bool: return bool(TURKEY_LOCATION.search(normalized(location or "")))
def is_early_career(title: str, description: str) -> bool:
    return bool(EARLY_CAREER.search(f"{title} {description}"))

# ÜLKE PROFİLLERİ — TÜRKİYE BİREBİR AYNI
#
# Hat yapısal olarak yalnız Türkiye'yi işliyordu: kullanıcının verdiği 13
# Almanya kaynağı gerçek adaptörlerle kuru çalıştırıldı, 13'ü de 0 ilan
# üretti (15 Eylül 2026). Kaynağın `country` alanı artık profili seçiyor.
#
# Türkiye profili eski iki fonksiyonu olduğu gibi çağırıyor. Almanya ve
# Fransa'da konum ancak TEK ülke sinyali verirse eşleşiyor; yapısal ülke
# alanı metinle çelişirse ilan alınmıyor. Bilinmeyen ülke kodu sessizce
# Türkiye'ye düşmüyor: kaynak koşusu hata veriyor.
DESTEKLENEN_ULKELER = frozenset({"TR", "DE", "FR"})

# DOĞRUDAN ŞİRKET ÜLKELERİ (29 Kasım 2026): kullanıcının verdiği 92 şirketlik
# resmî kariyer sayfası listesinin ülkeleri. Profil Almanya/Fransa ile aynı
# kural: konum ancak TEK ülke sinyali verirse eşleşiyor, yapısal ülke metinle
# çelişirse ilan alınmıyor. Kapsam kuralı da aynı — Türkiye dışı kaynak
# yalnız tek tek doğrulanmış ilanları alır (bkz. automation/dogrudan_sirketler.py).
DOGRUDAN_ULKELER = frozenset({
    "GB", "NL", "IE", "PL", "ES", "BE", "CH", "SE", "DK", "FI", "AT", "IT", "NO", "EE", "CZ",
    "AE", "SG", "JP", "KR", "QA", "SA", "CN", "AZ", "KZ", "GE",
})
DESTEKLENEN_ULKELER = DESTEKLENEN_ULKELER | DOGRUDAN_ULKELER

# KÜRESEL PROFİL (25 Ekim 2026, "global bir site bizimkisi")
#
# `country: "GLOBAL"` kaynağın ülkesini sabitlemiyor: her ilanın ülkesi
# kendi yapısal adresinden (addressCountry, şehir) çıkarılıyor. Ülke
# çıkarılamazsa ya da şehir ile ülke çelişirse ilan ALINMIYOR. Staj terimi
# Türkiye dışı profillerdeki gibi yalnız başlıkta aranıyor.
#
# Yalnız ilan başına yapısal ülke veren uyarlayıcılar: `official_jsonld`
# (her adres tek tek verilmiş resmî ilan sayfası) ve `workable` (her ilanın
# `countryCode` alanı var). Öteki pano uyarlayıcıları ülkeyi kaynak
# düzeyinde varsayıyor (`ulke_etiketi`); onlarda küresel profil sessizce
# yanlış ülke yazardı, o yüzden kaynak koşusu hata veriyor.
KURESEL = "GLOBAL"
KURESEL_UYARLAYICILAR = frozenset({"official_jsonld", "workable"})

# Türkiye dışı profillerde staj terimleri YALNIZ BAŞLIKTA aranıyor:
# Almanca açıklamada "intern" ("dahilî") sıradan bir kelime, Fransızca
# metinde "stage" başka anlamlarda da geçiyor; açıklama her ilanı staj
# sayardı.
_ALMANCA = r"\b(?:pflicht)?praktik(?:um|ant\w*)"
_FRANSIZCA = r"\b(?:stagiaire|stage)s?\b"
YEREL_STAJ_TERIMLERI = {
    "DE": re.compile(_ALMANCA, re.I),
    "FR": re.compile(_FRANSIZCA, re.I),
    # 29 Kasım 2026, doğrudan şirket ülkeleri; yine YALNIZ BAŞLIKTA.
    # "Werkstudent" yalnız yeni Almanca konuşulan ülkelerde (AT, CH): DE
    # profilinin davranışı değişmesin.
    "AT": re.compile(rf"{_ALMANCA}|\bwerkstudent\w*", re.I),
    "CH": re.compile(rf"{_ALMANCA}|{_FRANSIZCA}|\bwerkstudent\w*|\bstagiair\w*", re.I),
    "BE": re.compile(rf"{_FRANSIZCA}|\bstagiair\w*", re.I),
    "NL": re.compile(r"\bstagiair\w*|\bstage\b|\bafstudeer\w*", re.I),
    "PL": re.compile(r"\bsta[zż]\w*|\bpraktyk\w*", re.I),
    "ES": re.compile(r"\bpr[aá]ctic(?:a|as|o|os)\b|\bbecari[oa]s?\b", re.I),
    "IT": re.compile(r"\btirocin\w*|\bstagist\w*|\bstage\b", re.I),
    "SE": re.compile(r"\bpraktikant\w*|\bsommarjobb\w*", re.I),
    "DK": re.compile(r"\bpraktikant\w*|\bstudentermedhj[æa]lp\w*", re.I),
    "NO": re.compile(r"\bpraktikant\w*|\bsommerjobb\w*|\bsommerstudent\w*", re.I),
    "FI": re.compile(r"\bharjoittelij\w*|\bkes[äa]ty[öo]\w*", re.I),
    "EE": re.compile(r"\bpraktikant\w*", re.I),
    "CZ": re.compile(r"\bst[áa][žz]\w*", re.I),
    "JP": re.compile(r"インターン"),
    "KR": re.compile(r"인턴"),
    "CN": re.compile(r"实习"),
    "AZ": re.compile(r"t[əe]cr[üu]b[əe][çc]i|\bstaj", re.I),
    "KZ": re.compile(r"\bстаж[её]р\w*|\bпрактикант\w*", re.I),
}

def kaynak_ulkesi(config: dict[str, Any]) -> str:
    ulke = str(config.get("country") or "TR").strip().upper()
    if ulke == KURESEL:
        if config.get("type") not in KURESEL_UYARLAYICILAR:
            raise ValueError(f"{config.get('name', 'kaynak')}: GLOBAL yalnız {sorted(KURESEL_UYARLAYICILAR)} kaynaklarında")
        return ulke
    if ulke not in DESTEKLENEN_ULKELER:
        raise ValueError(f"{config.get('name', 'kaynak')}: desteklenmeyen ülke {ulke!r}")
    return ulke

def konum_eslesiyor(config: dict[str, Any], konum: str | None, yapisal_ulke: Any = None) -> bool:
    ulke = kaynak_ulkesi(config)
    if ulke == "TR":
        return is_turkey_location(konum)
    if ulke == KURESEL:
        return infer_country_code(structured_country=yapisal_ulke, location=konum) is not None
    sinyaller = location_country_signals(konum)
    yapisal = structured_country_code(yapisal_ulke)
    if yapisal and yapisal != ulke:
        return False
    if sinyaller and sinyaller != {ulke}:
        return False
    return yapisal == ulke or sinyaller == {ulke}

def erken_kariyer_mi(config: dict[str, Any], baslik: str, aciklama: str) -> bool:
    # KAYNAĞA ÖZEL PROGRAM ADI (10 Aralık 2026): bazı şirketler öğrenci
    # programına "staj" demeden kendi adını veriyor. Bosch Türkiye'nin uzun
    # dönem staj programı "Smart Start"; ilanın yapılandırılmış verisinde ne
    # "staj" ne "intern" geçiyor (sayfa "Intern" türü ve "3. ya da 4. sınıf
    # lisans öğrencisi" şartı yazıyor). Ad YALNIZ o kaynakta ve YALNIZ
    # başlıkta tam kelime olarak sayılıyor; öteki kaynakların kuralı aynı.
    for ifade in config.get("erken_kariyer_ifadeleri") or []:
        if re.search(rf"(?<!\w){re.escape(ifade)}(?!\w)", baslik, re.I):
            return True
    ulke = kaynak_ulkesi(config)
    if ulke == "TR":
        return is_early_career(baslik, aciklama)
    yerel = YEREL_STAJ_TERIMLERI.get(ulke)
    return bool(EARLY_CAREER.search(baslik) or (yerel and yerel.search(baslik)))

def ulke_etiketi(config: dict[str, Any]) -> str | None:
    """Türkiye ilanlarında alan boş kalıyor (davranış değişmesin); ülke
    eskisi gibi şehirden çıkarılıyor."""
    ulke = kaynak_ulkesi(config)
    if ulke == KURESEL:
        raise ValueError("GLOBAL kaynakta ülke ilan başına belirleniyor; kaynak düzeyinde etiket yok")
    return None if ulke == "TR" else ulke

def dogrulanmis_ilanlarla_sinirla(config: dict[str, Any], jobs: Iterable[Job]) -> list[Job]:
    """DOĞRULANMIŞ KİP: kaynak şirketin bütün panosunu değil, resmî
    kaynaktan açık olduğu tek tek doğrulanmış ilanları alır.

    `dogrulanmis_ilanlar` ilan kimlikleri; kimlik adreste bağımsız bir
    parça olarak geçmeli ("222", ".../jobs/2224"ü tutmaz). Alan yoksa
    sınırlama yok; alan var ama boşsa HİÇBİR ilan alınmıyor (fail-closed).
    """
    jobs = list(jobs)
    if "dogrulanmis_ilanlar" not in config:
        return jobs
    return [job for job in jobs if _dogrulanmis_mi(config, job.source_url)]

def translate_job(job: Job, config: dict[str, Any]) -> Job:
    """Ilani gorunum icin Turkcelestirir; KAYNAK BASLIGI korunur.

    `source_title` her durumda dolduruluyor — ceviri kapali olsa bile.
    Boylece "bu baslik kaynagin kendi basligi mi, bizim cevirimiz mi"
    sorusu her kayitta cevaplanabiliyor.
    """
    kaynak_basligi = job.source_title or job.title
    if config.get("translate_to_turkish", True) is False:
        return replace(job, source_title=kaynak_basligi)
    return replace(
        job,
        source_title=kaynak_basligi,
        title=translate_title(job.title),
        description=translate_text(job.description) if job.description else job.description,
    )

def rss(config: dict[str, Any]) -> Iterable[Job]:
    feed = feedparser.parse(config["url"])
    if getattr(feed, "bozo", False): raise RuntimeError(f"{config['name']}: RSS okunamadı")
    for item in feed.entries:
        description = clean(item.get("summary", item.get("description", ""))); url = item.get("link"); title = clean(item.get("title", ""))
        if url and title: yield Job(config["name"], url, title, item.get("author") or None, description=description, work_mode=mode(title + " " + description), hr_email=email(description))

def json_api(config: dict[str, Any]) -> Iterable[Job]:
    response = requests.get(config["url"], timeout=20, headers={"User-Agent":"StajimVarJobs/1.0"}); response.raise_for_status()
    data = response.json(); rows = data.get("jobs", data) if isinstance(data, dict) else data
    for item in rows:
        if not item.get("title") or not item.get("url"): continue
        description = clean(item.get("description", ""))
        yield Job(config["name"], item["url"], clean(item["title"]), item.get("company"), item.get("city"), item.get("work_mode") or mode(description), description, item.get("hr_email") or email(description))


class _JsonLdScripts(HTMLParser):
    """Sayfadaki JSON-LD bloklarını HTML'i kazımadan güvenli biçimde toplar."""

    def __init__(self) -> None:
        super().__init__()
        self._inside = False
        self._parts: list[str] = []
        self.scripts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = {name.casefold(): value for name, value in attrs}
        if tag.casefold() == "script" and (values.get("type") or "").casefold() == "application/ld+json":
            self._inside = True
            self._parts = []

    def handle_data(self, data: str) -> None:
        if self._inside:
            self._parts.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.casefold() == "script" and self._inside:
            self.scripts.append("".join(self._parts))
            self._inside = False
            self._parts = []


_BOS_ETIKETLER = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
_MIKRO_ALANLAR = {
    "title", "description", "responsibilities", "qualifications", "datePosted", "validThrough",
    "addressLocality", "addressCountry", "employmentType", "streetAddress",
}

# SAP SuccessFactors kariyer sitelerinin bazıları (SAP, 29 Kasım 2026
# ölçüldü) adresi yalnız `streetAddress` içinde veriyor: "Walldorf, DE,
# 69190". Şehir ve ülke alanı BOŞSA ve metin tam bu kalıptaysa (şehir, iki
# harfli ülke kodu, isteğe bağlı posta kodu) oradan alınıyor.
_SF_ADRES = re.compile(r"^\s*([^,]+?),\s*([A-Z]{2})(?:,\s*[\w -]+)?\s*$")


class _MikroVeriIlani(HTMLParser):
    """schema.org JobPosting MICRODATA'sını okur (JSON-LD vermeyen resmî sayfalar).

    ALPLA, Eczacıbaşı ve Boehringer (SuccessFactors), Bosch (SmartRecruiters)
    ilanı JSON-LD yerine `itemscope itemtype="…/JobPosting"` ile işaretliyor
    (ölçüldü, 18 Ekim 2026). Yalnız o kapsamın içindeki `itemprop` alanları
    alınıyor; menü, alt bilgi ve iletişim bloğu dışarıda kalıyor. Her alanın
    İLK görülen değeri tutuluyor; `content` niteliği varsa o, yoksa öğenin
    görünür metni.
    """

    def __init__(self) -> None:
        super().__init__()
        self.alanlar: dict[str, str] = {}
        self.organizasyon: str | None = None
        self._kapsam = 0          # JobPosting itemscope içinde mi (derinlik)
        self._etiket_yigini: list[bool] = []
        self._yakala: str | None = None
        self._yakala_etiket = ""
        self._yakala_derinlik = 0
        self._parcalar: list[str] = []
        self._org_bekle = False
        self._atla = 0

    def handle_starttag(self, tag: str, attrs) -> None:
        a = {k.casefold(): (v or "") for k, v in attrs}
        if tag in {"script", "style", "noscript"}:
            self._atla += 1
        if tag in _BOS_ETIKETLER:
            self._oz(a)
            return
        is_kapsam = "itemscope" in a and "jobposting" in a.get("itemtype", "").casefold()
        self._etiket_yigini.append(is_kapsam)
        if is_kapsam:
            self._kapsam += 1
        if self._yakala:
            if tag == self._yakala_etiket:
                self._yakala_derinlik += 1
            if tag in {"p", "li", "div", "h2", "h3", "h4"}:
                self._parcalar.append("\n")
            return
        self._oz(a, tag)

    def _oz(self, a: dict[str, str], tag: str | None = None) -> None:
        if not self._kapsam:
            return
        prop = a.get("itemprop", "")
        if prop == "hiringOrganization":
            self._org_bekle = True
            return
        # Şirket adı YALNIZ hiringOrganization'dan sonraki işaretli `name`
        # alanından (Boehringer'de serbest metin "Apply now »" idi).
        if prop == "name" and self._org_bekle:
            self._org_bekle = False
            prop = "_org"
        elif prop not in _MIKRO_ALANLAR:
            return
        if prop in self.alanlar:
            return
        if a.get("content"):
            self.alanlar[prop] = clean(a["content"])
        elif tag is not None:
            self._yakala, self._yakala_etiket, self._yakala_derinlik, self._parcalar = prop, tag, 1, []

    def handle_endtag(self, tag: str) -> None:
        if tag in {"script", "style", "noscript"} and self._atla:
            self._atla -= 1
        if tag in _BOS_ETIKETLER:
            return
        if self._yakala and tag == self._yakala_etiket:
            self._yakala_derinlik -= 1
            if self._yakala_derinlik == 0:
                metin = re.sub(r"[ \t\r\f\v]+", " ", "".join(self._parcalar))
                metin = re.sub(r"\s*\n\s*", "\n", metin).strip()
                if metin:
                    self.alanlar[self._yakala] = metin
                self._yakala = None
        if self._etiket_yigini and self._etiket_yigini.pop():
            self._kapsam -= 1

    def handle_data(self, veri: str) -> None:
        if self._atla:
            return
        if self._yakala:
            self._parcalar.append(veri)

    def ilan(self) -> dict[str, Any] | None:
        if not self.alanlar.get("title"):
            return None
        self.organizasyon = clean(self.alanlar.get("_org", "")) or None
        aciklama = self.alanlar.get("description", "")
        for ek in ("responsibilities", "qualifications"):
            parca = self.alanlar.get(ek, "")
            if parca and parca not in aciklama:
                aciklama = f"{aciklama}\n{parca}".strip()
        sehir, ulke = self.alanlar.get("addressLocality"), self.alanlar.get("addressCountry")
        if not sehir and not ulke:
            eslesme = _SF_ADRES.match(self.alanlar.get("streetAddress", ""))
            if eslesme:
                sehir, ulke = eslesme.group(1), eslesme.group(2)
        return {
            "@type": "JobPosting",
            "title": self.alanlar["title"],
            "description": aciklama,
            "datePosted": self.alanlar.get("datePosted"),
            "validThrough": self.alanlar.get("validThrough"),
            "hiringOrganization": {"name": self.organizasyon} if self.organizasyon else {},
            "jobLocation": {"address": {"addressLocality": sehir, "addressCountry": ulke}},
        }


# KAYNAK VEKİLİ (19 Aralık 2026)
#
# Workday (*.myworkdayjobs.com), Workable (jobs/apply.workable.com) ve
# Novartis, GitHub Actions koşucusunun adresinden gelen isteğe 429/403
# veriyor; aynı sayfalar başka adresten 200 dönüyor (18 Aralık'ta ölçüldü).
# Bu alan adlarına giden istek sitenin vekilinden (functions/api/
# kaynak-vekili.ts) çıkıyor. İzin listesi src/lib/kaynak-vekili.mjs ile
# aynı; vekil de listeyi kendisi denetliyor.
#
#   · Ortamda KAYNAK_VEKILI_URL ve KAYNAK_VEKIL_ANAHTARI yoksa (testler,
#     yerel koşu) istek eskisi gibi doğrudan gider.
#   · Kimlik değişmiyor: hedefe aynı User-Agent gider (x-vekil-ua).
#   · Hız sınırı ve 429/403'te kaynağı bırakma kuralları aynen geçerli;
#     vekilden de 429 gelirse kaynak yine bırakılır.
#   · Vekil kendisi yanıt veremezse (yapılandırma, ağ) istek doğrudan
#     denenir; hedefin yanıtı `x-vekil-hedef-durum` başlığından tanınır.
_VEKIL_IZINLI = (
    re.compile(r"^[a-z0-9-]+\.wd\d+\.myworkdayjobs\.com$"),
    re.compile(r"^jobs\.workable\.com$"),
    re.compile(r"^apply\.workable\.com$"),
    re.compile(r"^www\.novartis\.com$"),
    re.compile(r"^www\.novartis\.com\.tr$"),
)


def vekil_hedefi_izinli(adres: str) -> bool:
    try:
        u = urlsplit(adres)
        port = u.port
    except ValueError:
        return False
    if u.scheme != "https" or (port and port != 443) or u.username or u.password:
        return False
    ana = (u.hostname or "").lower()
    return any(k.match(ana) for k in _VEKIL_IZINLI)


def kaynak_istegi(yontem: str, adres: str, **kw: Any) -> Any:
    """`requests.<yontem>(adres, **kw)`; izinli alan adında vekil üzerinden."""
    vekil = os.environ.get("KAYNAK_VEKILI_URL", "").strip()
    anahtar = os.environ.get("KAYNAK_VEKIL_ANAHTARI", "").strip()
    if not vekil or not anahtar or not vekil_hedefi_izinli(adres):
        return getattr(requests, yontem)(adres, **kw)
    basliklar = dict(kw.pop("headers", None) or {})
    vekil_basliklari = {"x-vekil-anahtar": anahtar}
    for ad, deger in basliklar.items():
        if ad.lower() == "user-agent":
            vekil_basliklari["x-vekil-ua"] = deger
        elif ad.lower() in {"accept", "accept-language", "content-type"}:
            vekil_basliklari[ad] = deger
    try:
        yanit = getattr(requests, yontem)(
            vekil, params={"u": adres}, headers=vekil_basliklari, **kw
        )
    except requests.RequestException:
        yanit = None
    if yanit is not None and "x-vekil-hedef-durum" in yanit.headers:
        return yanit
    return getattr(requests, yontem)(adres, headers=basliklar, **kw)


def _jsonld_items(value: Any) -> Iterable[dict[str, Any]]:
    if isinstance(value, list):
        for item in value:
            yield from _jsonld_items(item)
    elif isinstance(value, dict):
        graph = value.get("@graph")
        if graph is not None:
            yield from _jsonld_items(graph)
        else:
            yield value


def _basvuru_ulkesi(item: dict[str, Any]) -> str | None:
    gereksinim = item.get("applicantLocationRequirements")
    adaylar = gereksinim if isinstance(gereksinim, list) else [gereksinim]
    adlar = {str(a.get("name")) for a in adaylar if isinstance(a, dict) and a.get("name")}
    # Birden çok başvuru ülkesi tek ülke kanıtı değil.
    return next(iter(adlar)) if len(adlar) == 1 else None


def _sayfa_metni(response: Any) -> str:
    """Yanıt metni; karakter kümesi bildirilmemiş UTF-8 sayfa bozulmadan.

    `requests`, Content-Type'ta charset yoksa metni ISO-8859-1 sayıyor.
    Workday sayfaları charset vermiyor ve UTF-8 gönderiyor: "İSTANBUL"
    "Ä°STANBUL", "Türkiye" "TÃ¼rkiye" oluyordu; Türkiye süzgeci de bu
    yüzden pladis ilanını eliyordu (ölçüldü, 25 Ekim 2026). Baytlar geçerli
    UTF-8 ise o okunuyor; değilse eski davranış.
    """
    icerik = getattr(response, "content", None)
    if getattr(response, "encoding", None) == "ISO-8859-1" and isinstance(icerik, bytes):
        try:
            return icerik.decode("utf-8")
        except UnicodeDecodeError:
            pass
    return response.text

def official_jsonld(config: dict[str, Any]) -> Iterable[Job]:
    """İzinli resmî kariyer sayfalarındaki schema.org JobPosting verisini okur."""
    # Kalkan ilan (404/410) bütün kaynağı düşürmesin. Önce tek bir ölü
    # adres raise_for_status ile turu bitiriyordu: P&G'nin ilk adresi 410
    # dönünce kalan 8 ilan da okunmadı, kaynak "Hatalı" göründü (ölçüldü,
    # 16–17 Aralık 2026). Ölü adres atlanıyor; adreslerin HEPSİ ölüyse tur
    # yine hata veriyor, çünkü o durumda kaynağın kendisi değişmiş olabilir.
    # 404/410 dışındaki hatalar (429, 5xx) eskisi gibi yükseliyor.
    adresler = list(config.get("urls", []))
    olu_hata: requests.HTTPError | None = None
    olu_sayisi = 0
    for requested_url in adresler:
        response = kaynak_istegi(
            "get", requested_url, timeout=25, headers={"User-Agent": "StajimVarJobs/1.0"}
        )
        if getattr(response, "status_code", None) in {404, 410}:
            try:
                response.raise_for_status()
            except requests.HTTPError as hata:
                olu_hata = hata
            olu_sayisi += 1
            if olu_sayisi == len(adresler):
                raise olu_hata or requests.HTTPError(
                    f"{response.status_code} {requested_url}", response=response
                )
            continue
        response.raise_for_status()
        sayfa = _sayfa_metni(response)
        parser = _JsonLdScripts()
        parser.feed(sayfa)

        bloklar: list[list[dict[str, Any]]] = []
        for block in parser.scripts:
            try:
                bloklar.append(list(_jsonld_items(json.loads(block))))
            except (TypeError, ValueError, json.JSONDecodeError):
                continue
        # JSON-LD JobPosting yoksa microdata (bkz. _MikroVeriIlani). İkisi
        # birden varsa JSON-LD kazanıyor: mevcut kaynakların davranışı aynı.
        if not any("JobPosting" in str(i.get("@type")) for b in bloklar for i in b):
            mikro = _MikroVeriIlani()
            mikro.feed(sayfa)
            bulunan = mikro.ilan()
            if bulunan:
                bloklar.append([bulunan])

        for values in bloklar:

            for item in values:
                types = item.get("@type", [])
                if isinstance(types, str):
                    types = [types]
                if "JobPosting" not in types:
                    continue

                title = clean(str(item.get("title") or ""))
                description = clean(str(item.get("description") or ""))
                organization = item.get("hiringOrganization") or {}
                location = item.get("jobLocation") or {}
                if isinstance(location, list):
                    location = location[0] if location else {}
                address = location.get("address") or {} if isinstance(location, dict) else {}
                # schema.org adresi tek nesne ya da LİSTE olarak verilebiliyor
                # (Hilti: "address": [{...}]). Liste görülünce şehir/ülke boş
                # kalıyor ve ilan "Türkiye değil" diye sessizce eleniyordu
                # (ölçüldü, 18 Ekim 2026). İlk adres okunuyor.
                if isinstance(address, list):
                    address = next((a for a in address if isinstance(a, dict)), {})
                city = address.get("addressLocality") if isinstance(address, dict) else None
                country = address.get("addressCountry") if isinstance(address, dict) else None
                if isinstance(country, dict):
                    country = country.get("name")
                location_label = " ".join(str(x) for x in (city, country) if x)
                uzaktan = str(item.get("jobLocationType") or "").upper() == "TELECOMMUTE"

                if not title:
                    continue
                ilan_ulkesi: str | None = None
                if kaynak_ulkesi(config) == KURESEL:
                    ilan_ulkesi = infer_country_code(structured_country=country, location=city)
                    if not ilan_ulkesi and uzaktan and not (city or country):
                        ilan_ulkesi = structured_country_code(_basvuru_ulkesi(item))
                    if not ilan_ulkesi:
                        continue
                elif kaynak_ulkesi(config) == "TR":
                    # Ülke yalnız ISO kodu olarak da gelebiliyor ("TR",
                    # Glocalzone); "tr" metin olarak şehir listesinde yok.
                    if not (is_turkey_location(location_label) or structured_country_code(country) == "TR"):
                        continue
                    # Sayfa ülkeyi yapısal olarak "Türkiye" diyorsa o kanıt
                    # tutuluyor. Atılınca ülke yalnız şehirden çıkarılıyordu:
                    # P&G Gebze ilanının konumu "1 GEBZE", şehir tanınmadı,
                    # ülke boş kaldı ve ilan Türkiye listesine hiç girmedi
                    # (3 Aralık 2026).
                    if structured_country_code(country) == "TR":
                        ilan_ulkesi = "TR"
                elif city or country:
                    if not konum_eslesiyor(config, city, country):
                        continue
                elif not (uzaktan and konum_eslesiyor(config, None, _basvuru_ulkesi(item))):
                    # Uzaktan ilanın ülke kanıtı schema.org
                    # `applicantLocationRequirements`; o da yoksa ilan alınmıyor.
                    continue
                if not erken_kariyer_mi(config, title, description):
                    continue

                source_url = item.get("url") or requested_url
                yield Job(
                    config["name"],
                    source_url,
                    title,
                    organization.get("name") or config.get("company_name"),
                    city,
                    "remote" if uzaktan and (ilan_ulkesi or ulke_etiketi(config)) else mode(f"{title} {description} {item.get('jobLocationType', '')}"),
                    description,
                    email(description),
                    company_website=organization.get("sameAs"),
                    company_logo=organization.get("logo"),
                    country_code=ilan_ulkesi or ulke_etiketi(config),
                )

class _Baglantilar(HTMLParser):
    """Sayfadaki tum href'leri toplar."""

    def __init__(self) -> None:
        super().__init__()
        self.hrefs: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        if tag != "a":
            return
        for ad, deger in attrs:
            if ad == "href" and deger:
                self.hrefs.append(deger)


class _GorunurMetin(HTMLParser):
    """Betik ve stil disindaki metni toplar."""

    def __init__(self) -> None:
        super().__init__()
        self.parcalar: list[str] = []
        self._atla = 0
        self.baslik: str | None = None
        self._h1 = False

    def handle_starttag(self, tag: str, attrs) -> None:
        if tag in {"script", "style", "noscript"}:
            self._atla += 1
        elif tag == "h1":
            self._h1 = True

    def handle_endtag(self, tag: str) -> None:
        if tag in {"script", "style", "noscript"} and self._atla:
            self._atla -= 1
        elif tag == "h1":
            self._h1 = False

    def handle_data(self, veri: str) -> None:
        if self._atla:
            return
        if self._h1 and self.baslik is None:
            metin = clean(veri)
            if metin:
                self.baslik = metin
        self.parcalar.append(veri)

    @property
    def metin(self) -> str:
        return clean(" ".join(self.parcalar))


def kurumsal_html(config: dict[str, Any]) -> Iterable[Job]:
    """Kurumun kendi sitesindeki ilan sayfalarini okur.

    Yapilandirma:
      list_url          ilan listesinin adresi
      job_url_pattern   TEK ILANA giden adres kalibi (regex)
      company_name      ilan sahibi
      max_jobs          bir kosuda en fazla kac ilan sayfasi (varsayilan 40)

    UCUNCU TARAFIN SUNUCUSUNA SAYGI: ilan sayfalari SIRAYLA ve arada
    bekleyerek cagriliyor; ust sinir var. Engel (401/403/429) gorulurse
    o kaynak BIRAKILIYOR -- asilmiyor.
    """
    liste_adresi = config.get("list_url")
    kalip_metni = config.get("job_url_pattern")
    if not liste_adresi or not kalip_metni:
        return
    kalip = re.compile(kalip_metni)
    basliklar = {"User-Agent": "StajimVarJobs/1.0 (+https://stajimvar.com/bot)"}

    yanit = kaynak_istegi("get", liste_adresi, timeout=25, headers=basliklar)
    if yanit.status_code in {401, 403, 429}:
        # Engeli asmak bu projenin isi degil: kaynak sessizce birakiliyor.
        return
    yanit.raise_for_status()

    ayirici = _Baglantilar()
    ayirici.feed(yanit.text)

    adresler: list[str] = []
    gorulen: set[str] = set()
    for href in ayirici.hrefs:
        tam = urljoin(liste_adresi, href.strip())
        # Kirik kacis dizileri (%0D%0A) ayni ilani ikiye bolerdi.
        tam = tam.split("%0D")[0].split("#")[0].rstrip("/")
        if not kalip.search(tam) or tam in gorulen:
            continue
        gorulen.add(tam)
        adresler.append(tam)

    ust_sinir = int(config.get("max_jobs") or 40)
    for adres in adresler[:ust_sinir]:
        try:
            sayfa = kaynak_istegi("get", adres, timeout=25, headers=basliklar)
            if sayfa.status_code in {401, 403, 429}:
                return
            sayfa.raise_for_status()
        except requests.RequestException:
            # Tek bir ilanin okunamamasi kaynagi dusurmemeli.
            continue
        finally:
            time.sleep(float(config.get("crawl_delay_seconds") or 1.5))

        okuyucu = _GorunurMetin()
        okuyucu.feed(sayfa.text)
        baslik = okuyucu.baslik or ""
        aciklama = okuyucu.metin[:12000]
        if not baslik:
            continue

        # STAJ/YENI MEZUN OLMAYAN POZISYON ALINMIYOR: kurumun listesinde
        # 20 ilan olup hicbiri staj degilse sonuc 0 olur.
        if not erken_kariyer_mi(config, baslik, aciklama):
            continue

        sehir = config.get("city_hint")
        if ulke_etiketi(config) and not konum_eslesiyor(config, sehir):
            return
        yield Job(
            config["name"],
            adres,
            baslik,
            config.get("company_name"),
            sehir,
            mode(f"{baslik} {aciklama}"),
            aciklama,
            email(aciklama),
            company_website=config.get("website"),
            country_code=ulke_etiketi(config),
        )


def greenhouse(config: dict[str, Any]) -> Iterable[Job]:
    """Greenhouse resmî Job Board API: yalnızca yayımlanmış iş panoları."""
    url = f"https://boards-api.greenhouse.io/v1/boards/{config['board_token']}/jobs?content=true"
    response = requests.get(url, timeout=25, headers={"User-Agent":"StajimVarJobs/1.0"}); response.raise_for_status()
    for item in response.json().get("jobs", []):
        description = clean(item.get("content", "")); title = clean(item.get("title", ""))
        location = (item.get("location") or {}).get("name")
        if not konum_eslesiyor(config, location) or not erken_kariyer_mi(config, title, description): continue
        yield Job(config["name"], item["absolute_url"], title, config.get("organization_name") or item.get("company_name"), location, mode(title + " " + description), description, email(description), country_code=ulke_etiketi(config))

def ashby(config: dict[str, Any]) -> Iterable[Job]:
    """Ashby resmî Public Job Postings API: yalnızca yayımlanmış ilanlar."""
    url = f"https://api.ashbyhq.com/posting-api/job-board/{config['job_board']}"
    response = requests.get(url, timeout=25, headers={"User-Agent":"StajimVarJobs/1.0"}); response.raise_for_status()
    for item in response.json().get("jobs", []):
        if not item.get("isListed", True): continue
        description = clean(item.get("descriptionPlain", item.get("descriptionHtml", ""))); title = clean(item.get("title", ""))
        locations = " ".join([item.get("location") or ""] + [entry.get("location", "") for entry in item.get("secondaryLocations") or []])
        yapisal = ((item.get("address") or {}).get("postalAddress") or {}).get("addressCountry")
        if not konum_eslesiyor(config, locations, yapisal) or not erken_kariyer_mi(config, title, description): continue
        workplace = (item.get("workplaceType") or "").lower()
        work_mode = "remote" if item.get("isRemote") or workplace == "remote" else ("hybrid" if workplace == "hybrid" else mode(title + " " + description))
        yield Job(config["name"], item.get("jobUrl") or item["applyUrl"], title, config.get("organization_name"), item.get("location"), work_mode, description, email(description), country_code=ulke_etiketi(config))

def lever(config: dict[str, Any]) -> Iterable[Job]:
    """Lever'in herkese açık Postings API'si; yalnızca Türkiye konumlu erken kariyer ilanları."""
    url = f"https://api.lever.co/v0/postings/{config['site']}?mode=json"
    response = requests.get(url, timeout=25, headers={"User-Agent":"StajimVarJobs/1.0"}); response.raise_for_status()
    for item in response.json():
        categories = item.get("categories") or {}; location = " ".join([categories.get("location") or ""] + (categories.get("allLocations") or []))
        title = clean(item.get("text", "")); description = clean(item.get("descriptionPlain", item.get("description", "")))
        if not konum_eslesiyor(config, location, item.get("country")) or not erken_kariyer_mi(config, title, description): continue
        workplace = (item.get("workplaceType") or "").lower()
        work_mode = "remote" if workplace == "remote" else ("hybrid" if workplace == "hybrid" else "onsite")
        yield Job(config["name"], item.get("hostedUrl") or item["applyUrl"], title, config.get("organization_name"), categories.get("location"), work_mode, description, email(description), country_code=ulke_etiketi(config))

def location_text(locations: Any) -> str:
    """Konum listesini arama metnine çevirir. Workable sözlük, diğerleri düz metin döndürür."""
    parts: list[str] = []
    for entry in locations or []:
        if isinstance(entry, dict):
            parts.extend(str(value) for value in entry.values() if isinstance(value, str))
        elif entry:
            parts.append(str(entry))
    return " ".join(parts)

def city_of(locations: Any) -> str | None:
    """Konum listesinden şehir adını çıkarır.

    Workable `locations` alanı {'country','city','region',...} sözlükleri döndürür;
    listeyi olduğu gibi şehir alanına yazmak veritabanına stringe çevrilmiş sözlük
    kaydeder. Sözlükten yalnızca `city` alınır.
    """
    for entry in locations or []:
        if isinstance(entry, dict):
            city = entry.get("city") or entry.get("region")
            if city: return str(city)
        elif entry:
            return str(entry)
    return None

def workable(config: dict[str, Any]) -> Iterable[Job]:
    """Workable'ın yayımlanmış ilanlar için önerdiği açık account endpoint'i."""
    url = f"https://www.workable.com/api/accounts/{config['account']}?details=true"
    response = requests.get(url, timeout=25, headers={"User-Agent":"StajimVarJobs/1.0"}); response.raise_for_status()
    kuresel = kaynak_ulkesi(config) == KURESEL
    for item in response.json().get("jobs", []):
        locations = item.get("locations", [])
        location = location_text(locations)
        title = clean(item.get("title", "")); description = clean(item.get("description", ""))
        if kuresel:
            # İlk konumun yapısal ülke kodu; şehirle çelişirse ülke yok, ilan yok.
            ilk = locations[0] if locations and isinstance(locations[0], dict) else {}
            ilan_ulkesi = infer_country_code(structured_country=ilk.get("countryCode") or ilk.get("country"), location=ilk.get("city"))
            if not ilan_ulkesi or not erken_kariyer_mi(config, title, description): continue
        else:
            if not konum_eslesiyor(config, location) or not erken_kariyer_mi(config, title, description): continue
            ilan_ulkesi = ulke_etiketi(config)
        yield Job(config["name"], item["url"], title, config.get("organization_name") or config.get("company_name"), city_of(locations), mode(str(item.get("workplace_type", ""))), description, email(description), country_code=ilan_ulkesi)

def workday_ilan_adresi(host: str, site: str, path: str) -> str:
    """Workday ilanının herkese açık adresi.

    GERÇEK CXS YANITINDA `externalPath` SİTEYİ TAŞIMIYOR. Ölçüldü
    (15 Eylül 2026): `/job/Istanbul-Baglar-Street/..._R100607`. Eskiden
    `https://{host}{path}` diye birleştiriliyordu ve adres 404 veriyordu;
    site parçasıyla aynı adres 200. Canlı zarar: AstraZeneca R-259544
    Workday API'sine göre AÇIK iken bağlantı kontrolü 404 görüp ilanı
    kapatmıştı.

    Yol site parçasını zaten taşıyorsa (`/Careers/job/...` ya da
    `/en-US/Careers/job/...`) ikinci kez eklenmiyor.
    """
    parcalar = [p for p in path.split("/") if p]
    if site in parcalar[:2]:
        return f"https://{host}{path}"
    return f"https://{host}/{site}{path}"

WORKDAY_DETAY_UST_SINIRI = 25

# WORKDAY HIZ SINIRI (29 Kasım 2026)
#
# 18 Kasım'dan beri otomasyonda BÜTÜN Workday kaynakları 429 (Too Many
# Requests) ile düşüyor: AstraZeneca, PUMA, PwC, Diageo... Workday CXS
# Cloudflare arkasında. Temiz bir GitHub koşucusundan aynı istekler 200
# döndü (tanı iş akışı); otomasyon koşusunda ise ilk Workday isteğinden
# itibaren 429 sürüyor.
#
# İlk düzeltme (10/30/60 sn bekleyip yeniden deneme) İŞE YARAMADI ve
# ZARARLIYDI: 429 geçmedi, her Workday kaynağı ~100 sn, PUMA (sayfa + detay
# istekleri) 11 dk bekledi ve koşu 40 dk sınırına takılıp yayın adımı hiç
# çalışmadı (ölçüldü, 29 Kasım 2026). Şimdiki kural:
#   - istekler arasında en az WORKDAY_ARALIK sn;
#   - 429'da tek kısa yeniden deneme (Retry-After, en çok WORKDAY_429_BEKLEME);
#   - yine 429 ise KESİCİ açılır: bu koşuda AYNI Workday kümesine (wd3,
#     wd5, wd102...) giden öteki istekler hiç gönderilmeden düşer. Koşu
#     süresi eski hâlinden uzamaz.
#
# Kök neden (ikinci tanı, 29 Kasım 2026): 429 yanıtı `cf-mitigated:
# challenge` taşıyor — Cloudflare'in bot doğrulaması, koşucu IP'sine göre
# değişiyor (51.x koşucusu 200, 52.x koşucusu ilk istekten 429). Bot
# doğrulaması AŞILMAZ. Cloudflare arkasında olmayan küme (OCBC, wd102)
# etkilenmiyor; kesici bu yüzden küme başına.
#
# 19 Aralık 2026: istekler artık sitenin vekilinden çıkıyor (bkz.
# kaynak_istegi). Vekilden de 429 gelirse kesici aynen çalışır.
WORKDAY_ARALIK = 1.5
WORKDAY_429_BEKLEME = 15
_workday_son_istek = 0.0
_workday_kesici: set[str] = set()


def workday_kumesi(adres: str) -> str:
    """"https://ag.wd3.myworkdayjobs.com/..." -> "wd3"."""
    parcalar = urlsplit(adres).netloc.split(".")
    return parcalar[1] if len(parcalar) > 2 else urlsplit(adres).netloc


class WorkdayKesici(requests.RequestException):
    """Bu koşuda Workday 429 veriyor; istek gönderilmedi."""


def workday_istegi(yontem: str, adres: str, **kw: Any) -> Any:
    global _workday_son_istek
    kume = workday_kumesi(adres)
    if kume in _workday_kesici:
        raise WorkdayKesici(f"Workday ({kume}) bu koşuda 429 veriyor; istek gönderilmedi")
    for deneme in range(2):
        fark = time.monotonic() - _workday_son_istek
        if fark < WORKDAY_ARALIK:
            time.sleep(WORKDAY_ARALIK - fark)
        yanit = kaynak_istegi(yontem, adres, timeout=25, headers={"User-Agent": "StajimVarJobs/1.0"}, **kw)
        _workday_son_istek = time.monotonic()
        if yanit.status_code != 429:
            return yanit
        if deneme == 0:
            try:
                sure = min(float(yanit.headers.get("Retry-After") or WORKDAY_429_BEKLEME), WORKDAY_429_BEKLEME)
            except (TypeError, ValueError):
                sure = WORKDAY_429_BEKLEME
            time.sleep(sure)
    _workday_kesici.add(kume)
    return yanit


def workday(config: dict[str, Any]) -> Iterable[Job]:
    """Public Workday CXS search; bounded pagination and no company-specific DOM parsing.

    Türkiye dışı profilde konum metni ülke vermeyebiliyor: PUMA'nın
    ilanında yalnız "PUMA Way PEG" yazıyor, "Germany" yalnız ilan
    detayında (`jobPostingInfo.country`). Detay yalnız erken-kariyer
    başlıklarında ve koşu başına üst sınırla soruluyor; Türkiye profilinde
    hiç sorulmuyor (davranış aynı).
    """
    host, tenant, site = config["host"], config["tenant"], config["site"]
    endpoint = f"https://{host}/wday/cxs/{tenant}/{site}/jobs"
    detay_hakki = WORKDAY_DETAY_UST_SINIRI
    istek: dict[str, Any] = {"searchText": config.get("arama") or "intern"}
    # `ulke_facet` (29 Kasım 2026): Workday'in ülke süzgeci. Büyük panolarda
    # "intern" araması binlerce sonuç veriyor (Airbus 2000); ilk 200'e hedef
    # ülkenin ilanı girmeyebiliyor. Kimlik panonun kendi `locationCountry`
    # değerinden (bkz. dogrudan_sirketler.py). Alan yoksa istek eskisi gibi.
    if config.get("ulke_facet"):
        istek["appliedFacets"] = {"locationCountry": [config["ulke_facet"]]}
    for offset in range(0, 200, 20):
        # `arama` (25 Kasım 2026): bazı şirketler stajı "trainee" diye yazıyor
        # (PwC); varsayılan "intern" değişmedi.
        response = workday_istegi("post", endpoint, json={"limit":20,"offset":offset,**istek}); response.raise_for_status()
        veri = response.json()
        postings = veri.get("jobPostings", [])
        # Toplam yalnız ilk sayfada güvenilir. Workday ofseti aşınca aynı
        # sayfayı yeniden veriyor (ölçüldü, 29 Kasım 2026: Unilever 20 ilan,
        # 10 istek, 200 kopya); toplam dolunca durulur.
        if offset == 0:
            toplam = int(veri.get("total") or 0)
        if not postings: break
        for item in postings:
            title=clean(item.get("title", "")); location=item.get("locationsText") or ""; path=item.get("externalPath")
            if not path or not erken_kariyer_mi(config, title, ""): continue
            if not konum_eslesiyor(config, location):
                # Türkiye profilinde detay yalnız DOĞRULANMIŞ kipte soruluyor
                # (25 Kasım 2026): Bentley'nin ilanı "2 Locations" diyor,
                # ülke yalnız detayda. Pano taramasının davranışı aynı.
                if (kaynak_ulkesi(config) == "TR" and "dogrulanmis_ilanlar" not in config) or detay_hakki <= 0: continue
                detay_hakki -= 1
                detay_ulkesi = _workday_detay_ulkesi(host, tenant, site, path)
                if kaynak_ulkesi(config) == "TR":
                    # Genel Türkiye süzgeci yapısal ülkeyi bilerek okumuyor;
                    # burada yalnız tek tek doğrulanmış ilanın detayına bakılıyor.
                    if structured_country_code(detay_ulkesi) != "TR": continue
                elif not konum_eslesiyor(config, None, detay_ulkesi): continue
            # "4 Locations" bir şehir değil; şehir alanına yazılmıyor.
            sehir = None if re.fullmatch(r"\d+ Locations?", location.strip()) else location
            # Doğrulanmış kipte ilan sayısı küçük ve elle seçilmiş; açıklama
            # ilanın kendi detayından alınır (10 Aralık 2026: OCBC'nin 15
            # ilanı boş açıklamayla `noindex` kalıyordu). Pano taramasında
            # detay sorulmuyor, davranış aynı.
            aciklama = ""
            if "dogrulanmis_ilanlar" in config and detay_hakki > 0 and _dogrulanmis_mi(config, path):
                detay_hakki -= 1
                aciklama = _workday_detay_aciklamasi(host, tenant, site, path)
            yield Job(config["name"], workday_ilan_adresi(host, site, path), title, config.get("company_name"), sehir, mode(item.get("timeType", "")), aciklama, country_code=ulke_etiketi(config))
        if len(postings) < 20 or (toplam and offset + 20 >= toplam): break

def _dogrulanmis_mi(config: dict[str, Any], adres: str) -> bool:
    """`dogrulanmis_ilanlarla_sinirla` ile aynı kimlik kuralı."""
    return any(
        re.search(rf"(?<![A-Za-z0-9]){re.escape(str(k))}(?![A-Za-z0-9])", adres)
        for k in config.get("dogrulanmis_ilanlar") or []
    )


def _workday_detay_aciklamasi(host: str, tenant: str, site: str, path: str) -> str:
    try:
        yanit = workday_istegi("get", f"https://{host}/wday/cxs/{tenant}/{site}{path}")
        if yanit.status_code != 200:
            return ""
        return html_satirlari((yanit.json().get("jobPostingInfo") or {}).get("jobDescription"))
    except (requests.RequestException, ValueError, AttributeError):
        return ""


def _workday_detay_ulkesi(host: str, tenant: str, site: str, path: str) -> str | None:
    try:
        yanit = workday_istegi("get", f"https://{host}/wday/cxs/{tenant}/{site}{path}")
        if yanit.status_code != 200:
            return None
        return ((yanit.json().get("jobPostingInfo") or {}).get("country") or {}).get("descriptor")
    except (requests.RequestException, ValueError, AttributeError):
        return None

def smartrecruiters(config: dict[str, Any]) -> Iterable[Job]:
    """SmartRecruiters herkese açık Posting API'si.

    Eskiden burada SMARTRECRUITERS_API_KEY zorunlu tutuluyordu; oysa
    `/v1/companies/{id}/postings` uç noktası anahtarsız çalışıyor (test edildi).
    Anahtar şartı, çalışabilecek bir kaynağı gereksiz yere kapatıyordu.

    ÜLKE PARAMETRESİ KÜÇÜK HARF. Ölçüldü (15 Eylül 2026): Delivery Hero
    için `country=TR` 0 ilan, `country=tr` 6 ilan döndürüyor. Büyük harf
    sabit olduğu için bu kaynak sessizce hep boş dönüyordu.

    `ref` API ADRESİ, BAŞVURU ADRESİ DEĞİL. Liste öğesinin `ref` alanı
    `api.smartrecruiters.com/.../postings/<id>`; öğrenciye JSON açılırdı.
    Herkese açık ilan `jobs.smartrecruiters.com/<şirket>/<id>` (200).

    DOĞRULANMIŞ KİPTE liste taranmıyor: Bertelsmann'ın Almanya'da 471
    ilanı var, doğrulanmış ilan ilk 100'de değildi. İlan kimliğiyle
    çekiliyor; 404 ya da `active=false` ilan alınmıyor.
    """
    sirket = config["company_identifier"]
    basliklar = {"User-Agent":"StajimVarJobs/1.0"}
    if "dogrulanmis_ilanlar" in config:
        for kimlik in config.get("dogrulanmis_ilanlar") or []:
            response = requests.get(f"https://api.smartrecruiters.com/v1/companies/{sirket}/postings/{kimlik}", timeout=25, headers=basliklar)
            if response.status_code == 404: continue
            response.raise_for_status()
            item = response.json()
            if item.get("active") is False: continue
            yield from _smartrecruiters_ilani(config, item, item.get("postingUrl"))
        return
    url = f"https://api.smartrecruiters.com/v1/companies/{sirket}/postings?country={kaynak_ulkesi(config).lower()}&limit=100"
    response = requests.get(url, timeout=25, headers=basliklar); response.raise_for_status()
    for item in response.json().get("content", []):
        yield from _smartrecruiters_ilani(config, item, None)

def _smartrecruiters_ilani(config: dict[str, Any], item: dict[str, Any], ilan_adresi: str | None) -> Iterable[Job]:
    konum = item.get("location") or {}
    location = " ".join(filter(None, [konum.get("city"), konum.get("country")])); title = clean(item.get("name", ""))
    eslesme = is_turkey_location(location) if kaynak_ulkesi(config) == "TR" else konum_eslesiyor(config, konum.get("city"), konum.get("country"))
    if not eslesme or not erken_kariyer_mi(config, title, ""): return
    adres = ilan_adresi or f"https://jobs.smartrecruiters.com/{config['company_identifier']}/{item['id']}"
    yield Job(config["name"], adres, title, config.get("organization_name"), location, None, smartrecruiters_aciklamasi(item), country_code=ulke_etiketi(config))

# SMARTRECRUITERS AÇIKLAMASI (10 Aralık 2026)
#
# Eskiden açıklama yerine "Detay için kaynak ilana gidin." yazılıyordu; bu
# bir iş tanımı değil ve ilan 50 kelime eşiğinin altında kalıp `noindex`
# oluyordu (Red Bull 14, Grab 12 ilan). Doğrulanmış kipte zaten çekilen
# ilan detayı (`jobAd.sections`) işin kendi tanımını veriyor. Şirket
# tanıtımı (`companyDescription`) alınmıyor: ilanın değil şirketin metni.
# Liste kipinde bölüm yok; açıklama boş kalır, uydurulmuyor.
SMARTRECRUITERS_BOLUMLERI = ("jobDescription", "qualifications", "additionalInformation")


def smartrecruiters_aciklamasi(item: dict[str, Any]) -> str:
    bolumler = ((item.get("jobAd") or {}).get("sections") or {})
    parcalar: list[str] = []
    for ad in SMARTRECRUITERS_BOLUMLERI:
        bolum = bolumler.get(ad) or {}
        if not isinstance(bolum, dict):
            continue
        metin = html_satirlari(bolum.get("text"))
        if not metin:
            continue
        baslik = clean(bolum.get("title") or "")
        parcalar.append(f"{baslik}\n{metin}" if baslik else metin)
    return "\n".join(parcalar)[:GOVDE_UST_SINIRI]

def workable_search(config: dict[str, Any]) -> Iterable[Job]:
    """Workable'ın şirketler arası herkese açık iş arama uç noktası.

    Diğer adaptörler tek bir şirketin panosunu okur; bu adaptör konuma göre
    TÜM Workable müşterilerini tarar. Yani hangi şirketin Workable kullandığını
    önceden bilmemize gerek kalmıyor — kaynak keşfi ile ilan keşfi tek adımda.

    Sınırlar: sayfa başına 20 kayıt, `page` ile sayfalama. Türkçe sorgular
    ("staj", "stajyer") sonuç döndürmüyor, bu yüzden İngilizce terimler
    kullanılıyor; ilan başlıkları Türkçe olsa bile dizin İngilizce eşliyor.
    """
    queries = config.get("queries") or ["intern", "internship", "trainee", "co-op"]
    # Tek "Turkey" sorgusu sayfa başına 20 ile sınırlı geliyor ve şehir bazlı
    # ilanları kaçırıyor. Şehirleri ayrı sorgulamak kapsamı belirgin artırıyor
    # (ölçüldü: 8 -> 25 benzersiz aday).
    locations = config.get("locations") or [config.get("location", "Turkey")]
    max_pages = int(config.get("max_pages", 5))
    gorulen: set[str] = set()

    # ARAMA BİRİMİ KAPSAMASI
    #
    # Bu kaynak tek bir istek değil, şehir × sorgu kadar ALT İSTEK yapıyor
    # (20 × 14 = 280). Toplam ilan sayısı bu alt isteklerin kaçının
    # gerçekten çalıştığını söylemiyor: yarısı sessizce boş dönse sonuç
    # yine "sağlıklı ama daha az ilan" gibi görünürdü ve o ilanlar
    # kapanmış sayılırdı.
    #
    # Sayaç çağıranın sözlüğüne yazılıyor; discover.py bunu okuyup turun
    # sağlığına karar veriyor.
    kapsama = {
        "beklenen_birim": len(locations) * len(queries),
        "denenen_birim": 0,
        "basarili_birim": 0,
        "bos_birim": 0,
        "bozuk_birim": 0,
        "sayfalama_tamamlanmadi": 0,
    }
    config["_kapsama"] = kapsama

    for location in locations:
      for query in queries:
        kapsama["denenen_birim"] += 1
        birim_sonucu = 0
        birim_bozuk = False
        sayfa_bitti = False
        for page in range(1, max_pages + 1):
            url = (
                "https://jobs.workable.com/api/v1/jobs"
                f"?query={requests.utils.quote(query)}"
                f"&location={requests.utils.quote(location)}&page={page}"
            )
            response = kaynak_istegi(
                "get", url, timeout=25,
                headers={"User-Agent": "StajimVarJobs/1.0", "Accept": "application/json"},
            )
            # 4xx/5xx (429 dahil) yükseltiliyor: tur FAILED olur ve hiçbir
            # ilan kapanmaz. Ölçüldü: hız sınırı gerçekten 429 dönüyor,
            # sessiz boş yanıt değil.
            response.raise_for_status()

            # YUMUŞAK HATA BURADA YAKALANIYOR
            #
            # `data.get("jobs") or []` bir zamanlar beklenmedik gövdeyi de
            # "boş sonuç" sayıyordu: HTTP 200 + {"error": ...} gerçek bir
            # sıfır sonuçtan ayırt edilemiyordu. Artık `jobs` anahtarı
            # YOKSA bu birim BOZUK sayılıyor ve tur DEGRADED oluyor.
            try:
                data = response.json()
            except ValueError:
                birim_bozuk = True
                break
            if not isinstance(data, dict) or "jobs" not in data:
                birim_bozuk = True
                break

            jobs = data.get("jobs") or []
            if not jobs:
                # Boş sayfa gerçek sayfalama sonu: 1. sayfada sıfır sonuç
                # bu şehir+sorgu için geçerli bir cevap.
                sayfa_bitti = True
                break

            for item in jobs:
                job_url = item.get("url")
                if not job_url or job_url in gorulen:
                    continue
                gorulen.add(job_url)

                title = clean(item.get("title", ""))
                description = clean(
                    item.get("description", "") or item.get("socialSharingDescription", "")
                )
                loc = item.get("location") or {}
                location_text = " ".join(
                    str(v) for v in [loc.get("city"), loc.get("region"), loc.get("countryName")] if v
                )
                if not konum_eslesiyor(config, location_text, loc.get("countryCode")):
                    continue
                if not erken_kariyer_mi(config, title, description):
                    continue

                birim_sonucu += 1
                company = item.get("company") or {}
                yield Job(
                    config["name"],
                    job_url,
                    title,
                    company.get("title"),
                    loc.get("city"),
                    mode(f"{title} {description} {item.get('workplace', '')}"),
                    description,
                    email(description),
                    company_website=company.get("website"),
                    company_logo=company.get("image"),
                    country_code=ulke_etiketi(config),
                )

            # Bu sorgunun son sayfasına gelindiyse dur.
            if len(jobs) < 20:
                sayfa_bitti = True
                break

        # --- birim sonucu ---
        if birim_bozuk:
            kapsama["bozuk_birim"] += 1
        else:
            kapsama["basarili_birim"] += 1
            if birim_sonucu == 0:
                kapsama["bos_birim"] += 1
            if not sayfa_bitti:
                # max_pages'e dayandık: bu birimde daha fazla ilan olabilir.
                kapsama["sayfalama_tamamlanmadi"] += 1


def personio(config: dict[str, Any]) -> Iterable[Job]:
    """Personio'nun herkese açık XML iş akışı.

    Personio her müşteriye `https://<tenant>.jobs.personio.de/xml` adresinde
    kimlik doğrulaması istemeyen bir XML akışı veriyor. Bu akış ilanların
    dışarıdan okunması için yayınlanıyor — kazıma değil.

    `seniority` alanı ayrıca işe yarıyor: Personio "intern" ve "student"
    değerlerini kendi ayırıyor, yani başlıkta "staj" geçmese bile stajı
    yakalayabiliyoruz. Başlığa güvenen diğer adaptörlerde bu bilgi yok.
    """
    import xml.etree.ElementTree as ET

    tenant = config["tenant"]
    alan = config.get("domain", "de")  # personio.de veya personio.com
    url = f"https://{tenant}.jobs.personio.{alan}/xml"
    response = requests.get(url, timeout=25, headers={"User-Agent": "StajimVarJobs/1.0"})
    response.raise_for_status()

    kok = ET.fromstring(response.content)
    for item in kok.findall("position"):
        def al(etiket: str) -> str:
            dugum = item.find(etiket)
            return clean(dugum.text or "") if dugum is not None and dugum.text else ""

        ilan_id = al("id")
        title = al("name")
        if not ilan_id or not title:
            continue

        ofisler = " ".join(filter(None, [al("office"), al("additionalOffices")]))
        # Açıklama iç içe düğümlerde duruyor; hepsini düz metne indiriyoruz.
        aciklama_dugumu = item.find("jobDescriptions")
        description = clean(ET.tostring(aciklama_dugumu, encoding="unicode")) if aciklama_dugumu is not None else ""

        kidem = al("seniority").casefold()
        erken_kariyer = kidem in {"intern", "student", "entry"} or erken_kariyer_mi(config, title, description)

        if not konum_eslesiyor(config, ofisler) or not erken_kariyer:
            continue

        yield Job(
            config["name"],
            f"https://{tenant}.jobs.personio.{alan}/job/{ilan_id}",
            title,
            config.get("organization_name") or al("subcompany") or None,
            al("office") or None,
            mode(f"{title} {description} {al('schedule')}"),
            description,
            email(description),
            country_code=ulke_etiketi(config),
        )


# SAYFANIN KENDİ KAPANMA BEYANI
#
# Bu kalıplar ilanın kapandığını SAYFANIN SÖYLEDİĞİ durumlar. Ölçüldü
# (15 Eylül 2026): UBS ilan sayfası HTTP 200 dönüyor ama metninde
# "expired" ve "no longer" geçiyor — sayfa duruyor diye açık saymak
# öğrenciyi kapanmış ilana gönderirdi.
KAPANMA_ISARETLERI = re.compile(
    r"(?:no longer accept|position (?:has been )?(?:filled|closed)"
    r"|job\s*(?:posting|ad)?\s*(?:has\s*)?expired|posting has expired"
    r"|nicht mehr verf[uü]gbar|anzeige ist abgelaufen|bewerbungsfrist abgelaufen"
    r"|stelle ist besetzt)",
    re.I,
)

# Sayfa başlığındaki site ekleri. "Praktikum HR: Recruiting (SoSe 27)
# Stellendetails | Festool Group" ilanın adı değil; ilanın adı + sitenin
# imzası. İmza atılıyor, uydurma yapılmıyor.
# Ayraçlı tekil ek de atılıyor: Siemens <title>'ı "… - Job Detail".
BASLIK_EKLERI = re.compile(r"\s*[-–|]?\s*(?:stellendetails|stellenangebot|stellenanzeige|job details?|job description)\s*$", re.I)

def ilan_sayfasi_basligi(html: str, title_oneki: str | None = None, title_kullan: bool = False) -> str | None:
    """Önce h1, yoksa <title>. Hiçbiri yoksa None — başlık uydurulmuyor.

    `title_oneki` (kaynakta `baslik_title_oneki`, 14 Kasım 2026): bazı resmî
    sayfalarda ilk h1 sitenin kendi adı ("Baykar Kariyer") ve ilan adı yalnız
    <title>'da: "Baykar Kariyer | 2027 Yaz Dönemi Staj | Web Yazılım
    Geliştirme". Önek verilirse başlık <title>'dan, önek atılarak alınır ve
    kalan bölümler " — " ile birleştirilir. Önek tutmazsa None (uydurma yok).

    `title_kullan` (kaynakta `baslik_title_kullan`, 24 Kasım 2026): BMW'nin
    SuccessFactors sayfasında ilk h1 "Job Title:" etiketi; ilan adı yalnız
    <title>'da ("… (f/m/x) Job Details | BMW Group"). Verilirse h1 atlanır.
    """
    if title_oneki:
        eslesme = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
        metin = clean(html_lib.unescape(eslesme.group(1))) if eslesme else ""
        if not metin.startswith(title_oneki):
            return None
        parcalar = [x.strip() for x in metin[len(title_oneki):].split("|") if x.strip()]
        return " — ".join(parcalar) or None
    okuyucu = _GorunurMetin()
    okuyucu.feed(html)
    if okuyucu.baslik and not title_kullan:
        return okuyucu.baslik
    eslesme = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    if not eslesme:
        return None
    baslik = BASLIK_EKLERI.sub("", clean(eslesme.group(1)).split("|")[0].strip()).strip()
    return baslik or None


# İLAN GÖVDESİ (10 Aralık 2026)
#
# Baykar ve Fergani'nin resmî ilan sayfaları açıklamayı sunucuda HTML olarak
# veriyor ama makine-okunur alan (JSON-LD) yok; adaptör yalnız başlığı alıp
# açıklamayı boş bırakıyordu. Ölçüldü (10 Aralık 2026): açık 414 ilanın
# 231'i 50 kelimenin altında kaldığı için `noindex`; bunların 153'ü bu iki
# şirketin ilanı ve açıklamaları tamamen boş.
#
# Gövde yalnız SAYFANIN KENDİ METNİNDEN, ilan başlığının yazdığı başlık
# öğesinden sonra gelen bloklardan alınıyor; ilk düğmede (Başvur), formda,
# sayfa altlığında ya da h1–h3 düzeyindeki bir sonraki başlıkta duruyor.
# Başlık öğesi bulunamazsa açıklama BOŞ kalır — tahmin yok.
GOVDE_BLOKLARI = {
    "p", "div", "section", "article", "main", "header", "aside", "nav",
    "ul", "ol", "li", "dl", "dt", "dd", "table", "tr", "td", "th",
    "blockquote", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6",
}
GOVDE_DURAKLARI = {"button", "footer", "form"}
GOVDE_ATLA = {"script", "style", "noscript", "template", "svg"}
GOVDE_UST_SINIRI = 12_000
# Başvuru düğmesi bazen <a role="button"> olarak geliyor; yazısında da durulur.
GOVDE_DURAK_METINLERI = {"başvur", "hemenbaşvur", "başvuruyap", "şimdibaşvur", "apply", "applynow"}


class _IlanBloklari(HTMLParser):
    """Sayfayı (tür, metin) bloklarına ayırır; düğme/altlık/form "dur" olur."""

    def __init__(self) -> None:
        super().__init__()
        self.bloklar: list[tuple[str, str]] = []
        self._tampon: list[str] = []
        self._tur = "p"
        self._atla = 0

    def _bosalt(self) -> None:
        metin = clean(" ".join(self._tampon))
        self._tampon = []
        if metin:
            self.bloklar.append((self._tur, metin))

    def handle_starttag(self, tag: str, attrs) -> None:
        if tag in GOVDE_ATLA:
            self._atla += 1
            return
        if self._atla:
            return
        if tag in GOVDE_DURAKLARI:
            self._bosalt()
            self.bloklar.append(("dur", ""))
        elif tag in GOVDE_BLOKLARI:
            self._bosalt()
            if tag == "li" or re.fullmatch(r"h[1-6]", tag):
                self._tur = tag

    def handle_startendtag(self, tag: str, attrs) -> None:
        if not self._atla and tag in GOVDE_BLOKLARI:
            self._bosalt()

    def handle_endtag(self, tag: str) -> None:
        if tag in GOVDE_ATLA:
            if self._atla:
                self._atla -= 1
            return
        if self._atla:
            return
        if tag in GOVDE_BLOKLARI or tag in GOVDE_DURAKLARI:
            self._bosalt()
            self._tur = "p"

    def handle_data(self, veri: str) -> None:
        if not self._atla:
            self._tampon.append(veri)

    def close(self) -> None:
        super().close()
        self._bosalt()


def _baslik_anahtari(metin: str) -> str:
    """Başlık karşılaştırması: büyük/küçük harf, boşluk ve ayraç ("|", "—") farkı yok."""
    return re.sub(r"[\W_]+", "", metin.casefold())


def ilan_govdesi(html: str, baslik: str) -> str:
    """İlan başlığının altındaki metin; bulunamazsa boş metin.

    Başlık birden çok yerde geçebiliyor (Fergani'de h1 ve h4); her eşleşmenin
    altı okunur ve en dolu olanı alınır. Maddeler "• " ile, bloklar satır
    sonuyla ayrılır: web tarafı açıklamayı `whitespace-pre-line` ile gösteriyor.
    """
    anahtar = _baslik_anahtari(baslik or "")
    if len(anahtar) < 8:
        return ""
    okuyucu = _IlanBloklari()
    okuyucu.feed(html)
    okuyucu.close()
    bloklar = okuyucu.bloklar

    en_iyi: list[str] = []
    for i, (tur, metin) in enumerate(bloklar):
        if not re.fullmatch(r"h[1-6]", tur) or _baslik_anahtari(metin) != anahtar:
            continue
        satirlar: list[str] = []
        for tur2, metin2 in bloklar[i + 1:]:
            if tur2 == "dur" or tur2 in {"h1", "h2", "h3"} or _baslik_anahtari(metin2) in GOVDE_DURAK_METINLERI:
                break
            if _baslik_anahtari(metin2) == anahtar:
                continue
            satirlar.append(f"• {metin2}" if tur2 == "li" else metin2)
        if sum(len(x) for x in satirlar) > sum(len(x) for x in en_iyi):
            en_iyi = satirlar

    govde = ""
    for satir in en_iyi:
        if len(govde) + len(satir) + 1 > GOVDE_UST_SINIRI:
            break
        govde = f"{govde}\n{satir}" if govde else satir
    return govde


def html_satirlari(html: str | None) -> str:
    """ATS'nin HTML açıklamasını satırlı düz metne çevirir (maddeler "• ").

    Web tarafı açıklamayı düz metin olarak, satır sonlarını koruyarak
    gösteriyor; etiketler saklanmıyor.
    """
    if not html:
        return ""
    okuyucu = _IlanBloklari()
    okuyucu.feed(html)
    okuyucu.close()
    satirlar = [f"• {m}" if t == "li" else m for t, m in okuyucu.bloklar if t != "dur" and m]
    metin = ""
    for satir in satirlar:
        if len(metin) + len(satir) + 1 > GOVDE_UST_SINIRI:
            break
        metin = f"{metin}\n{satir}" if metin else satir
    return metin


def resmi_ilan_sayfasi(config: dict[str, Any]) -> Iterable[Job]:
    """AÇIKLIĞI DOĞRULANMAMIŞ ilan sayfası: tek tek adresler okunur.

    Kullanıcının verdiği 15 Almanya ilanının hiçbiri makine-okunur
    JobPosting verisi vermiyor (ölçüldü, 15 Eylül 2026): ne JSON-LD ne de
    resmî bir ATS uç noktası var. Yani "bu ilan açık" diyemiyoruz; yalnız
    "şirketin resmî ilan sayfası şu anda duruyor" diyebiliyoruz.

    Bu yüzden:
      · başlık SAYFANIN KENDİ metninden alınır (h1, yoksa <title>),
      · ülke KÜRATÖR beyanıdır (`country`) ve ham kayıtta öyle işaretlenir,
      · her ilan `aciklik_dogrulanmadi` ile damgalanır ve TASLAK kalır,
      · sayfa kapandığını söylüyorsa ya da 404/410 dönüyorsa alınmaz,
      · 401/403/429 görülürse kaynak BIRAKILIR — engel aşılmaz.

    Bayrak zorunlu: bu adaptör yanlışlıkla doğrulanmış hatta kullanılırsa
    kanıtsız ilan yayına çıkardı.
    """
    if config.get("aciklik_dogrulanmadi") is not True:
        raise ValueError(f"{config.get('name', 'kaynak')}: resmi_ilan_sayfasi yalnız açıklığı doğrulanmamış hatta kullanılır")

    basliklar = {"User-Agent": "StajimVarJobs/1.0 (+https://stajimvar.com/bot)"}
    for adres in config.get("urls", []):
        try:
            yanit = kaynak_istegi("get", adres, timeout=25, headers=basliklar)
        except requests.RequestException:
            # Tek sayfanın okunamaması kaynağı düşürmemeli.
            continue
        finally:
            time.sleep(float(config.get("crawl_delay_seconds") or 1.5))

        if yanit.status_code in {401, 403, 429}:
            return
        if yanit.status_code != 200:
            continue

        okuyucu = _GorunurMetin()
        okuyucu.feed(yanit.text)
        if KAPANMA_ISARETLERI.search(okuyucu.metin):
            continue

        baslik = ilan_sayfasi_basligi(
            yanit.text, config.get("baslik_title_oneki"), config.get("baslik_title_kullan") is True
        )
        # `baslik_soneki` (17 Kasım 2026): bazı portallar h1'e site imzası
        # ekliyor ("… Staj Programı, İstanbul | Koç Kariyerim"). Yalnız tam
        # bu sonekle bitiyorsa atılır; tutmazsa başlık olduğu gibi kalır.
        sonek = config.get("baslik_soneki")
        if baslik and sonek and baslik.endswith(sonek):
            baslik = baslik[: -len(sonek)].strip() or None
        if not baslik or not erken_kariyer_mi(config, baslik, ""):
            continue

        # `govde_cikar` (10 Aralık 2026): yalnız sayfa yapısı doğrulanmış
        # kaynaklarda açıklama sayfanın kendi metninden alınır.
        aciklama = ilan_govdesi(yanit.text, baslik) if config.get("govde_cikar") is True else ""

        yield Job(
            config["name"],
            adres,
            baslik,
            config.get("company_name"),
            config.get("city_hint"),
            None,
            aciklama,
            country_code=ulke_etiketi(config),
            aciklik_dogrulanmadi=True,
        )


def recruitee(config: dict[str, Any]) -> Iterable[Job]:
    """Recruitee'nin herkese açık teklif (offers) API'si.

    `https://<tenant>.recruitee.com/api/offers/` kimlik doğrulaması istemiyor
    ve Recruitee bunu kariyer sayfalarının kendi verisini çekmesi için
    yayınlıyor.
    """
    tenant = config["tenant"]
    url = f"https://{tenant}.recruitee.com/api/offers/"
    response = requests.get(url, timeout=25, headers={"User-Agent": "StajimVarJobs/1.0"})
    response.raise_for_status()

    for item in response.json().get("offers", []):
        if item.get("status") and item["status"] != "published":
            continue
        title = clean(item.get("title", ""))
        description = clean(f"{item.get('description', '')} {item.get('requirements', '')}")
        location = " ".join(
            str(v) for v in [item.get("city"), item.get("country_code"), item.get("location")] if v
        )
        if not konum_eslesiyor(config, location, item.get("country_code")) or not erken_kariyer_mi(config, title, description):
            continue

        yield Job(
            config["name"],
            item.get("careers_url") or item.get("url"),
            title,
            config.get("organization_name") or item.get("company_name"),
            item.get("city"),
            mode(f"{title} {description} {item.get('remote', '')}"),
            description,
            email(description),
            country_code=ulke_etiketi(config),
        )


def source_configs() -> list[dict[str, Any]]:
    with open(os.path.join(os.path.dirname(__file__), "sources.json"), encoding="utf-8") as handle:
        registry = json.load(handle).get("sources", [])
    # A checked-in verified registry is preferred; legacy SOURCES_JSON remains a fallback.
    return registry or json.loads(os.getenv("SOURCES_JSON", "[]"))

ADAPTERS = {
    "rss": rss,
    "json": json_api,
    "greenhouse": greenhouse,
    "ashby": ashby,
    "lever": lever,
    "workable": workable,
    "workday": workday,
    "smartrecruiters": smartrecruiters,
    "workable_search": workable_search,
    "personio": personio,
    "recruitee": recruitee,
    "official_jsonld": official_jsonld,
    "kurumsal_html": kurumsal_html,
    "resmi_ilan_sayfasi": resmi_ilan_sayfasi,
}
