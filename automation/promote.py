"""Keşif havuzundaki ilanları yayına alır.

    staj mı? → şirket kim? → kaynak güvenilir mi? → duplicate mi?
             → hâlâ aktif mi? → başvuru kanalı ne? → yayınla

Her eleme sebebiyle birlikte `raw_listings.reject_reason` alanına yazılır.
Sessizce kaybolan kayıt olmaz; sınıflandırıcının yanlış elediği ilanlar
sonradan görülebilsin diye.

Kullanım:
    python promote.py --dry-run
    python promote.py
"""
from __future__ import annotations

import argparse
import json
import os
import re
import unicodedata
from pathlib import Path

from dotenv import load_dotenv

import repository

# --- Beceri çıkarımı ---------------------------------------------------------
# İlan açıklamasından beceri etiketi çıkarılmazsa kartlar boş görünür ve
# eşleşme puanı anlamsızlaşır. Sözlük src/data/skillsDictionary.ts'den
# üretiliyor (bkz. `npm run skills:export`), tek doğruluk kaynağı orası.

_SKILLS_PATH = Path(__file__).parent / "skills.json"


def _fold(text: str) -> str:
    """Türkçe karakterleri katlar, karşılaştırma için normalize eder."""
    table = str.maketrans("İIıĞğÜüŞşÖöÇç", "iiiGgUuSsOoCc")
    folded = text.translate(table)
    folded = "".join(
        ch for ch in unicodedata.normalize("NFKD", folded) if not unicodedata.combining(ch)
    )
    return folded.lower()


def _load_skill_patterns() -> list[tuple[str, re.Pattern[str]]]:
    """(görünen ad, arama kalıbı) çiftleri.

    "JavaScript (ES6+)" gibi adlarda parantezli kısım atılıp "javascript"
    aranır; ilan metni sürüm bilgisini nadiren aynı yazar.
    """
    names = json.loads(_SKILLS_PATH.read_text(encoding="utf-8"))["skills"]
    patterns: list[tuple[str, re.Pattern[str]]] = []
    for name in names:
        needle = _fold(re.sub(r"\s*\([^)]*\)", "", name)).strip()
        if len(needle) < 2:
            continue
        # Kelime sınırı: "R" dili gibi kısa adlar her yerde eşleşmesin,
        # "Go" da "google" içinde yakalanmasın.
        patterns.append((name, re.compile(rf"(?<![a-z0-9+#.]){re.escape(needle)}(?![a-z0-9+#])")))
    return patterns


SKILL_PATTERNS = _load_skill_patterns()


# "Go" Ingilizce gundelik bir fiil ("go the extra mile"). 28 Aralik 2026'da
# yayindaki 19 ilanin 14'unde "Go (Golang)" becerisi bu yuzden yanlisti.
# Kural arayuzdekiyle ayni: src/lib/go-dili.mjs. Kucuk harfe cevrilmemis
# metinde araniyor, cunku dil adi buyuk harfle yaziliyor.
_GO_DILI = (
    r"(?:Python|Java|JavaScript|Javascript|TypeScript|Rust|C\+\+|C#|C|Kotlin"
    r"|Ruby|PHP|Scala|Swift|Elixir|Perl|Node(?:\.js)?)"
)
_GO_AYIRICI = r"\s*(?:(?:[,、/|•·]|&)\s*(?:and|or|ve|veya)?|\b(?:and|or|ve|veya|ya da)\b)\s*"
_GO = r"(?<![\w-])Go(?![\w-])"
_GO_KALIPLARI = [
    re.compile(r"\bgolang\b", re.I),
    re.compile(
        r"(?<![\w-])go[ -]?(?:programming|programlama|language|lang|dili|dilinde"
        r"|diliyle|developer|geliştirici|backend|microservices?|mikroservis)\b",
        re.I,
    ),
    re.compile(rf"(?<!\w){_GO_DILI}{_GO_AYIRICI}{_GO}"),
    re.compile(rf"{_GO}{_GO_AYIRICI}{_GO_DILI}(?!\w)"),
    re.compile(
        rf"(?:languages?|diller|dilleri|skills|beceriler|yetenekler)[^:\n]{{0,20}}:[^\n]*{_GO}",
        re.I,
    ),
    re.compile(
        rf"{_GO}\s*[-–:(]\s*(?:beginner|basic|intermediate|advanced|temel|başlangıç|orta|ileri)",
        re.I,
    ),
    re.compile(r"^[ \t]*[-•*▪]?[ \t]*Go[ \t]*$", re.M),
]


def _go_dili_geciyor_mu(metin: str) -> bool:
    return any(k.search(metin) for k in _GO_KALIPLARI)


def extract_skills(*texts: str | None) -> list[str]:
    ham = "\n".join(t for t in texts if t)
    haystack = _fold(" ".join(t for t in texts if t))
    return [
        name
        for name, pattern in SKILL_PATTERNS
        if (_go_dili_geciyor_mu(ham) if name == "Go (Golang)" else pattern.search(haystack))
    ]


# --- Sigorta / ücret sinyalleri ---------------------------------------------


def detect_mandatory_staj(description: str | None) -> tuple[bool | None, str | None]:
    """(kabul_ediyor_mu, not) — UC DEGERLI.

    ONCEKI HALI emin olunamadiginda `False` donuyordu ve gerekcesi
    "False saymak yalnizca ilani zorunlu staj filtresinde gostermez"
    idi. Bu yanlisti: sutun `not null default true` oldugu icin false
    arayuzde "kabul ETMIYOR" diye okunabilir hale geldi ve uretimde 53
    kayit boyle duruyordu -- hicbirinde acik ret kaniti yok.

    Uc deger:
      True  kaynakta acik kabul/gereklilik ifadesi
      False kaynakta acik RET ifadesi
      None  kaynak soylemiyor
    """
    text = _fold(description or "")
    if not text:
        return None, None
    # ACIK RET ONCE: "zorunlu staj kabul edilmiyor" icinde "zorunlu
    # staj" da geciyor ve kabul kalibi once bakilsa yanlis True verirdi.
    if re.search(
        r"zorunlu staj (kabul edilmiyor|alinmiyor|kabul edilmemektedir)"
        r"|zorunlu stajyer alinmamaktadir",
        text,
    ):
        return False, "Kaynak zorunlu staj kabul etmediğini yazıyor"
    # SGK / "staj sigortasi" / "social security" ARTIK KANIT DEGIL
    #
    # Olculdu: "okulu tarafindan SGK'si karsilanan" cumlesi bir kaydi
    # `mandatory=true` yapiyordu. O cumle sigortanin KIM tarafindan
    # yapildigini anlatiyor; stajin ZORUNLU olup olmadigini anlatmiyor.
    # Sigorta bilgisi `detect_insurance_provider` ile kendi alanina
    # gidiyor.
    if re.search(
        r"zorunlu staj|isletmede mesleki egitim"
        r"|mandatory internship|compulsory internship",
        text,
    ):
        return True, None
    # KANIT YOKSA None. Onceki hali `False, "Kaynakta belirtilmemiş"`
    # donuyordu; o not da arayuzde bilgi gibi gorunuyordu.
    return None, None


def detect_insurance_provider(description: str | None) -> str | None:
    """Staj sigortasini kim sagliyor — kanit yoksa None.

    `mandatory_staj_accepted` kalibindan CIKARILAN sigorta ifadeleri
    buraya tasindi: SGK'dan soz etmek stajin zorunlu oldugunu degil,
    sigortanin yapildigini anlatiyor.

    Doner: 'isveren' | 'universite' | 'aday' | 'yok' | None
    (sema kisitiyla ayni kume, goc 20261001010000).
    """
    text = _fold(description or "")
    if not text:
        return None
    # Ret once: "sigorta yapilmaz" icinde "sigorta" da geciyor.
    if re.search(r"sigorta (yapilmaz|yapilmiyor|karsilanmaz)|sigortasiz", text):
        return "yok"
    if re.search(
        r"okulu(?:nuz)? tarafindan (sgk|sigorta)|universite(?:si)? tarafindan (sgk|sigorta)"
        r"|sgk'?si okulu tarafindan|sigortasi okulu tarafindan",
        text,
    ):
        return "universite"
    if re.search(
        r"sgk (girisi|kaydi)? ?(tarafimizca|sirketimiz tarafindan|isveren tarafindan)"
        r"|tarafimizca (sgk|sigorta)|full social security|sigorta(?:si)? tarafimizdan",
        text,
    ):
        return "isveren"
    return None


def detect_voluntary_staj(description: str | None) -> bool | None:
    """Gonullu staj kabulu — UC DEGERLI.

    Alan once sabit `True` yaziliyordu ve sutun `not null default true`
    oldugu icin uretimdeki 175 ilanin 175'inde true gorunuyordu. Hicbiri
    olculmus degildi: alan hicbir sey ifade etmiyordu.

    ILANIN "STAJ TURU" ILE AYNI SEY DEGIL: bir ilan yaz stajiysa bu,
    sirketin gonullu staj kabul ETMEDIGI anlamina gelmez.
    """
    text = _fold(description or "")
    if not text:
        return None
    if re.search(
        r"gonullu staj (kabul edilmiyor|alinmiyor)|yalnizca zorunlu staj"
        r"|sadece zorunlu staj",
        text,
    ):
        return False
    if re.search(
        r"gonullu staj|gonulluluk esasli staj|zorunlu olmayan staj|voluntary internship",
        text,
    ):
        return True
    return None


# Aciik ucretli ve aciik ucretsiz kaliplari AYRI: ucuncu bir sonuc var.
#
# `burs` KELIME SINIRIYLA ARANIYOR
#
# Onceki kalip cıplak `burs` idi ve "Bursa" ile eslesiyordu. Olculdu
# (14 Eylul 2026, uretim): ucretli sanilan iki kaydin ikisi de sehir
# listesiydi -- "Istanbul, Ankara, Antalya, Adana, Bursa ve Izmir
# ofisleri". Yani Bursa'daki her ilan "ucretli" olarak isaretlenebilirdi.
_UCRETLI = re.compile(
    r"ucretli staj|\bmaas\b|\bburs\b|burslu|bursiyer|stipend|yemek ve yol|paid internship|competitive (salary|compensation)|\bvergutung\b"
)
# 27 Aralik 2026: "competitive salary/compensation" ve Almanca "Verguetung"
# eklendi. Olculdu: 6 acik ilan ucretli oldugunu boyle yaziyordu (Etribes
# "Verguetung: 2.410 EUR brutto", Allianz "attraktive Verguetung", Evyap,
# inca, Lucida AI "competitive salary") ama ucret bilgisi bos kaliyordu.
# "ohne Verguetung" ucretsiz demek; ucretsiz kalibi once bakiliyor.
_UCRETSIZ = re.compile(r"ucretsiz staj|unpaid|ohne vergutung|unvergutet")


def detect_paid(description: str | None) -> bool | None:
    """Ucret bilgisi: True acik ucretli, False acik ucretsiz, None bilinmiyor.

    ONCEKI HALI `bool` donduruyordu ve kanit yoksa False diyordu -- yani
    "kaynak soylemiyor" ile "kaynak ucretsiz diyor" ayni degere
    dusuyordu. Sutun da `not null default false` oldugu icin bu, 166
    ilan hakkinda kanitsiz bir iddiaya donusmustu.

    None DONMEK ONEMLI: cagiran taraf bu degeri veritabanina yaziyor ve
    `is_paid` artik nullable. Bilinmeyeni bos birakmak, yanlis bir
    cevaptan iyi.
    """
    text = _fold(description or "")
    if _UCRETSIZ.search(text):
        return False
    if _UCRETLI.search(text):
        return True
    return None


WORK_TYPE = {"remote": "Remote", "hybrid": "Hybrid", "onsite": "On-site"}


# --- Pipeline ----------------------------------------------------------------


# Toplama hattının eskiden boş açıklama yerine yazdığı cümle (15 Ekim 2026'ya
# kadar). İş tanımı değil: JobPosting'e gerçek açıklama gibi giriyordu
# (canlıda 7 ilan). Kaynakta da aynı metin gelirse açıklama yok sayılır.
# Web tarafındaki karşılığı: src/lib/ilan-yer-tutucu.mjs.
YER_TUTUCU_CUMLELER = (
    "bu ilanın ayrıntıları şirketin kendi kariyer sayfasında",
    "başvurmak için ilana git",
    # SmartRecruiters adaptörünün 10 Aralık 2026 öncesinde yazdığı cümle.
    "detay için kaynak ilana gidin",
)


def ilan_aciklamasi(ham: str | None) -> str | None:
    """Kaynak açıklama; yoksa ya da yalnız yer tutucuysa None.

    Uydurma açıklama ÜRETİLMİYOR: kaynak vermediyse alan boş kalır. Web
    tarafı boş açıklamada JobPosting yazmıyor, sayfa yine yayımlanıyor.
    """
    metin = (ham or "").strip()
    if not metin:
        return None
    # Türkçe küçük harf: Python'ın lower()'ı "İ"yi "i̇" (noktalı bileşik), "I"yı
    # "i" yapıyor; önce Türkçe karşılıkları konuyor.
    kalan = re.sub(r"<[^>]+>", " ", metin).replace("İ", "i").replace("I", "ı").lower()
    kalan = re.sub(r"\s+", " ", kalan)
    for cumle in YER_TUTUCU_CUMLELER:
        kalan = kalan.replace(cumle, " ")
    if not re.sub(r"[\s.,;:!?…—–-]+", "", kalan):
        return None
    return metin


def ilan_durumu(raw: dict) -> str:
    """Yayına mı çıkacak, taslakta mı kalacak?

    AÇIKLIĞI DOĞRULANMAMIŞ İLAN YAYINLANMAZ. Kaynak sayfası duruyor ama
    ilanın hâlâ açık olduğu kanıtlanamıyorsa (ne JSON-LD ne ATS API'si),
    onu yayına koymak "bu staj açık" demek olurdu. Taslak kayıt hem
    envanterde durur hem günlük bağlantı kontrolüne girer; öğrenciye
    yalnız doğrulanmış ilanlar gösterilir.
    """
    return "draft" if (raw.get("raw") or {}).get("aciklik_dogrulanmadi") else "published"


def reject(db, row_id: str, reason: str, *, run_source: str, dry: bool) -> None:
    if dry:
        return
    db.table("raw_listings").update(
        {"status": "rejected", "reject_reason": reason, "processed_at": repository.now_iso()}
    ).eq("id", row_id).execute()
    repository.log_event(
        db, run_id=None, source_id=run_source, raw_listing_id=row_id,
        event_type="rejected", message=reason,
    )


def sirket_logosu_var(db, company_id: str) -> bool:
    kayit = db.table("companies").select("logo_url").eq("id", company_id).limit(1).execute().data
    return bool(kayit and str(kayit[0].get("logo_url") or "").strip())


def promote_one(db, raw: dict, source: dict, *, dry: bool) -> str:
    """Tek keşif kaydını değerlendirir. Sonuç etiketini döndürür."""
    raw_id = raw["id"]
    source_id = raw["source_id"]

    # 1. Staj mı?
    if raw.get("is_internship") is not True:
        reject(db, raw_id, "not_internship", run_source=source_id, dry=dry)
        return "not_internship"

    # 2. Hâlâ aktif mi?
    if raw["status"] == "stale":
        reject(db, raw_id, "inactive", run_source=source_id, dry=dry)
        return "inactive"

    # 3. Kaynak güvenilir mi?
    if source["trust"] == "discovery_signal":
        # Şirketin resmî kaynağında doğrulanmadan yayınlanamaz.
        if not dry:
            db.table("raw_listings").update({"status": "needs_verification"}).eq("id", raw_id).execute()
        return "needs_verification"

    # 4. Şirket kim?
    company_id = source.get("company_id")
    if not company_id and raw.get("company_name_raw"):
        # Çok şirketli kaynaklarda şirket her ilandan çözülür. Kaynak site ve
        # logo verdiyse yeni şirket kaydı bunlarla açılır — logos.py'nin ayrıca
        # tahmin yürütmesine gerek kalmaz.
        ham = raw.get("raw") or {}
        company_id = (
            repository.ensure_company(
                db,
                raw["company_name_raw"],
                website=ham.get("company_website"),
                logo=ham.get("company_logo"),
            )
            if not dry
            else "dry"
        )
    if not company_id:
        reject(db, raw_id, "company_unresolved", run_source=source_id, dry=dry)
        return "company_unresolved"

    # 5. Başvuru kanalı ne?
    # Toplanan ilanlarda başvuru şirketin kendi sisteminden yapılır: external.
    apply_url = raw.get("apply_url") or raw.get("url")
    if not apply_url:
        reject(db, raw_id, "no_application_channel", run_source=source_id, dry=dry)
        return "no_application_channel"

    # 6. Duplicate mi?
    #
    # İki katman gerekiyor. Kanonik URL yalnızca aynı adresten gelen tekrarları
    # yakalar; aynı ilan iki farklı kaynaktan gelirse (Workable araması
    # jobs.workable.com/view/..., doğrudan pano apply.workable.com/j/...)
    # adresler farklı olur ve ilan sitede iki kez görünür. İkinci katman
    # şirket + başlık + şehir imzasına bakıyor.
    canonical = raw.get("canonical_url") or apply_url
    if not dry:
        existing = (
            db.table("listings").select("id").eq("canonical_url", canonical).limit(1).execute().data
        )
        if not existing:
            ayni_sirket = (
                db.table("listings").select("id,title,city")
                .eq("company_id", company_id).execute().data
                or []
            )
            imza = (_fold(raw["title"] or ""), _fold(raw.get("city") or ""))
            for aday in ayni_sirket:
                if (_fold(aday.get("title") or ""), _fold(aday.get("city") or "")) == imza:
                    existing = [aday]
                    break

        if existing:
            db.table("raw_listings").update(
                {"status": "promoted", "promoted_listing_id": existing[0]["id"],
                 "processed_at": repository.now_iso()}
            ).eq("id", raw_id).execute()
            return "duplicate"

    # 7. Logosu var mı? (25 Kasım 2026, kullanıcı: "logosuz eklemesin")
    #
    # Logosu boş şirketin ilanı yayına ÇIKMIYOR. Kayıt keşif havuzunda
    # olduğu gibi kalıyor; iş akışı yayından önce logos.py'yi koşturuyor,
    # logo gelince sonraki koşu ilanı yayınlıyor. Taslak (açıklığı
    # doğrulanmamış) ilan zaten yayında değil; onu bekletmek yöneticiden
    # saklamak olurdu.
    if not dry and ilan_durumu(raw) == "published" and not sirket_logosu_var(db, company_id):
        return "logo_bekliyor"

    # 8. Yayınla
    # Yer tutucu ya da boş açıklama None: uydurma metin yazılmıyor.
    aciklama = ilan_aciklamasi(raw.get("description"))
    description = aciklama or ""
    mandatory, insurance_note = detect_mandatory_staj(description)
    skills = extract_skills(raw.get("title"), description)

    payload = {
        "company_id": company_id,
        "title": raw["title"],
        # Şirketin resmî kaynağındaki ad. Çeviri `title`'ı değiştirebilir;
        # bu alan değişmiyor ve ilan detayında şeffaflık için kullanılıyor.
        "source_title": (raw.get("raw") or {}).get("source_title"),
        "work_type": WORK_TYPE.get(raw.get("work_type_guess") or "", "On-site"),
        "city": raw.get("city"),
        "country_code": (raw.get("raw") or {}).get("country_code"),
        "original_language": (raw.get("raw") or {}).get("original_language"),
        "mandatory_staj_accepted": mandatory,
        # SABIT True DEGIL: alan sirketin "gonullu staj kabul ediyorum"
        # beyanini iddia ediyor. Sabit True, 175 ilan hakkinda kanitsiz
        # bir iddiaydi (olculdu; goc 20261005010000).
        "voluntary_staj_accepted": detect_voluntary_staj(description),
        "is_paid": detect_paid(description),
        "insurance_note": insurance_note,
        # Bazı kaynaklar (ör. Workday) listede açıklama vermiyor. Eskiden yerine
        # yönlendirme cümlesi yazılıyordu; o cümle JobPosting'e iş tanımı gibi
        # giriyordu (15 Ekim 2026). Artık açıklama yoksa alan boş (None).
        "description": aciklama,
        # Beceri çıkarımı tahminî; ilkler zorunlu, kalanlar tercih edilen sayılıyor.
        "required_skills": skills[:4],
        "preferred_skills": skills[4:10],
        "status": ilan_durumu(raw),
        "origin": "scraped",
        "source_id": source_id,
        "source_url": raw.get("url"),
        "canonical_url": canonical,
        "apply_url": apply_url,
        "application_method": "external",
        "raw_listing_id": raw_id,
        "posted_at": raw.get("posted_at"),
        "application_deadline": raw.get("deadline"),
        "imported_at": repository.now_iso(),
        "first_seen_at": raw.get("first_seen_at"),
        "last_seen_at": raw.get("last_seen_at"),
    }

    if dry:
        return "would_publish"

    created = db.table("listings").insert(payload).execute().data
    listing_id = created[0]["id"]
    db.table("raw_listings").update(
        {"status": "promoted", "promoted_listing_id": listing_id,
         "processed_at": repository.now_iso()}
    ).eq("id", raw_id).execute()
    repository.log_event(
        db, run_id=None, source_id=source_id, raw_listing_id=raw_id,
        event_type="promoted", message=raw["title"],
    )
    return ilan_durumu(raw)


def main() -> None:
    parser = argparse.ArgumentParser(description="Keşif havuzundan yayına geçiş")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    load_dotenv()
    if not args.dry_run and os.getenv("ALLOW_INSERT_UPDATE") != "true":
        raise SystemExit("Yazma modu ALLOW_INSERT_UPDATE=true gerektirir")

    db = repository.client()
    rows = (
        db.table("raw_listings")
        .select("*")
        .in_("status", ["discovered", "needs_verification"])
        .execute()
        .data
        or []
    )
    sources = {
        s["id"]: s
        for s in (db.table("sources").select("id,trust,company_id,name").execute().data or [])
    }

    counts: dict[str, int] = {}
    for raw in rows:
        source = sources.get(raw["source_id"])
        if not source:
            continue
        result = promote_one(db, raw, source, dry=args.dry_run)
        counts[result] = counts.get(result, 0) + 1
        if result in {"published", "would_publish"}:
            print(f"  + {raw['title'][:64]}")

    print(f"\n{len(rows)} keşif kaydı işlendi")
    for key, value in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"  {key:<22} {value}")


if __name__ == "__main__":
    main()
