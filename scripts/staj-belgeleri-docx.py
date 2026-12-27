#!/usr/bin/env python3
"""Staj belgeleri şablonlarını Word (.docx) olarak üretir.

Kaynak: src/data/staj-belgeleri.json (sayfa ve ön render ile aynı dosya).
Çıktı:  public/staj-belgeleri/<slug>.docx

Metni JSON'da değiştirdikten sonra çalıştır:
    python3 scripts/staj-belgeleri-docx.py
Gerekli: python-docx. Dosyalar depoya işleniyor; derleme bu betiği çalıştırmıyor.
Her dosyanın çekirdek özelliklerinde (comments) ve public/staj-belgeleri/ozet.json'da
JSON'daki metnin özeti var; test özetin güncel olduğunu kontrol ediyor (JSON
değişip betik çalıştırılmadıysa test düşer).
"""
import hashlib
import json
from pathlib import Path

from docx import Document
from docx.shared import Pt

KOK = Path(__file__).resolve().parent.parent
VERI = json.loads((KOK / "src/data/staj-belgeleri.json").read_text(encoding="utf-8"))
CIKTI = KOK / "public/staj-belgeleri"


def ozet(belge: dict) -> str:
    """Test aynı özeti JS tarafında hesaplıyor (tests/staj-belgeleri.test.mjs)."""
    parca = {k: belge.get(k) for k in ("baslik", "metin", "tablo")}
    return hashlib.sha256(json.dumps(parca, ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()[:16]


def yaz(belge: dict) -> None:
    d = Document()
    stil = d.styles["Normal"]
    stil.font.name = "Calibri"
    stil.font.size = Pt(11)
    d.core_properties.title = belge["baslik"]
    d.core_properties.author = "StajımVar"
    d.core_properties.comments = f"stajimvar.com/staj-belgeleri · ozet {ozet(belge)}"
    d.core_properties.revision = 1
    d.add_heading(belge["baslik"], level=1)
    for satir in belge.get("metin", []):
        d.add_paragraph(satir)
    tablo = belge.get("tablo")
    if tablo:
        sutunlar = tablo["sutunlar"]
        satirlar = tablo.get("satirlar") or [[] for _ in range(tablo.get("bosSatir", 5))]
        t = d.add_table(rows=1 + len(satirlar), cols=len(sutunlar))
        t.style = "Table Grid"
        for i, ad in enumerate(sutunlar):
            t.rows[0].cells[i].text = ad
        for r, satir in enumerate(satirlar, start=1):
            for c, deger in enumerate(satir):
                t.rows[r].cells[c].text = deger
    p = d.add_paragraph()
    p.add_run("Okulunun kendi formu varsa onu kullan. Şablon: stajimvar.com/staj-belgeleri").italic = True
    CIKTI.mkdir(parents=True, exist_ok=True)
    d.save(CIKTI / f"{belge['slug']}.docx")


if __name__ == "__main__":
    ozetler = {}
    for b in VERI["belgeler"]:
        yaz(b)
        ozetler[b["slug"]] = ozet(b)
        print(f"  {b['slug']}.docx")
    (CIKTI / "ozet.json").write_text(json.dumps(ozetler, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
