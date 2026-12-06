"""KAYNAK TARAMA PLANI (20270211010000, Kaynak Sağlığı Merkezi)

Durum makinesi, hata sınıfı ve bekleme süresi veritabanında TEK yerde
(`kaynak_saglik_tablosu`). Bu modül yalnız onun kararını uyguluyor:

  duraklatıldı      → taranmaz (yalnız yönetici duraklatır, otomatik yok)
  manuel istendi    → beklemeye bakılmadan taranır, istek sonra temizlenir
  sonraki deneme    → zamanı gelmediyse bu koşuda atlanır (otomatik yeniden
                      deneme: geçici hata 3/12 saat, kalıcı 6/24 saat)
  plan okunamazsa   → eski davranış: her kaynak taranır

Kaynak hatası ilan kapatmıyor; bu modül ilan tablosuna hiç dokunmuyor.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any


def plan_oku(db: Any) -> dict[str, dict[str, Any]] | None:
    """slug -> plan satırı. Okunamazsa None (göç yok, ağ hatası): tarama eskisi gibi sürer."""
    try:
        satirlar = db.rpc("kaynak_tarama_plani").execute().data or []
    except Exception as hata:  # noqa: BLE001 — plan yoksa tarama durmamalı
        print(f"kaynak planı okunamadı, bütün kaynaklar taranıyor: {type(hata).__name__}")
        return None
    return {str(s["slug"]): s for s in satirlar if s.get("slug")}


def _zaman(deger: Any) -> datetime | None:
    if not deger:
        return None
    if isinstance(deger, datetime):
        return deger
    return datetime.fromisoformat(str(deger).replace("Z", "+00:00"))


def tarama_karari(satir: dict[str, Any] | None, simdi: datetime) -> tuple[bool, str]:
    """(taransın mı, neden). Plan satırı yoksa taranır."""
    if not satir:
        return True, ""
    if satir.get("duraklatildi"):
        return False, "DURAKLATILDI"
    if satir.get("manuel_istendi"):
        return True, "MANUEL"
    sonraki = _zaman(satir.get("sonraki_deneme_at"))
    if sonraki and sonraki > simdi:
        return False, f"BEKLIYOR {sonraki.isoformat(timespec='minutes')}"
    return True, ""


def manuel_istegi_temizle(db: Any, source_id: str) -> None:
    db.table("sources").update(
        {"manuel_tarama_istendi_at": None, "manuel_tarama_isteyen": None}
    ).eq("id", source_id).execute()


def uyarilari_uret(db: Any) -> int | None:
    """Kritik kaynaklar için yönetici bildirimi; aynı hata serisi için bir kez (veritabanında)."""
    try:
        return int(db.rpc("kaynak_uyarilarini_uret").execute().data or 0)
    except Exception as hata:  # noqa: BLE001
        print(f"kaynak uyarıları üretilemedi: {type(hata).__name__}")
        return None
