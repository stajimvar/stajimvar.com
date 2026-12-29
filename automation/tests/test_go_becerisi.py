"""\"Go\" sozu tek basina programlama dili sayilmaz (28 Aralik 2026)."""
import pytest

from promote import extract_skills


@pytest.mark.parametrize("metin", [
    "Whatever avenue you go down, you'll gain experience",
    "The Go-To-Market Strategy Team",
    "a willingness to go the extra mile",
    "go beyond their job, Python bilgisi",
    "Google Analytics, kategori yönetimi",
])
def test_gundelik_go_beceri_degil(metin):
    assert "Go (Golang)" not in extract_skills(metin)


@pytest.mark.parametrize("metin", [
    "Experience with golang is a plus",
    "Ruby, Java, Javascript, Go, and Scala",
    "Go、Python、PHP、JavaScript",
    "Go - Beginner level",
    "Go programlama dili",
    "Python\n• Go\nSQL",
])
def test_dil_olarak_go_sayiliyor(metin):
    assert "Go (Golang)" in extract_skills(metin)
