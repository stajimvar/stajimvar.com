/*
  "STAJYERLERİMİZ NE YAPIYOR" (27 Aralık 2026)

  Şirket sayfasının Hakkında sekmesinde, o şirkette staj yapan ya da
  yapmış öğrencilerin YAYINDAKİ (yönetici onaylı, isimsiz) deneyimlerinden
  kısa bir özet: pozisyon, yıl, başlık ve metnin başı. Veri
  `sirket_deneyimleri_listele` RPC'sinden, yani Çalışan Deneyimleri
  sekmesiyle aynı kaynak; yeni tablo ya da alan yok.

  Mülakat deneyimleri burada YOK: başlık "stajyerlerimiz" diyor. Hiç
  stajyer deneyimi yoksa bölüm çizilmiyor; örnek içerik uydurulmuyor.
*/

export const STAJYER_ILISKILERI = ['stajyer', 'eski_stajyer'];
export const OZET_UZUNLUGU = 160;
export const EN_COK = 4;

/** Metnin başı, kelime ortasında kesmeden. */
export function kisalt(metin, sinir = OZET_UZUNLUGU) {
  const t = String(metin ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= sinir) return t;
  const kesik = t.slice(0, sinir);
  const bosluk = kesik.lastIndexOf(' ');
  return `${(bosluk > sinir * 0.6 ? kesik.slice(0, bosluk) : kesik).replace(/[\s,.;:–-]+$/, '')}…`;
}

/**
 * Yayındaki deneyimlerden stajyer izleri. Önce şu an stajyer olanlar,
 * sonra yılı yeni olan, sonra yayın tarihi yeni olan.
 */
export function stajyerIzleri(deneyimler, enCok = EN_COK) {
  const liste = (Array.isArray(deneyimler) ? deneyimler : []).filter(
    (d) => d && STAJYER_ILISKILERI.includes(d.iliski) && String(d.baslik ?? '').trim(),
  );
  const toplam = liste.length;
  const sirali = [...liste].sort((a, b) => {
    const simdiA = a.iliski === 'stajyer' ? 0 : 1;
    const simdiB = b.iliski === 'stajyer' ? 0 : 1;
    if (simdiA !== simdiB) return simdiA - simdiB;
    const yilA = Number(a.yil) || 0;
    const yilB = Number(b.yil) || 0;
    if (yilA !== yilB) return yilB - yilA;
    return String(b.tarih ?? '').localeCompare(String(a.tarih ?? ''));
  });
  return {
    toplam,
    izler: sirali.slice(0, enCok).map((d) => ({
      id: d.id,
      pozisyon: String(d.pozisyon ?? '').trim() || null,
      durum: d.iliski === 'stajyer' ? 'Şu an stajyer' : 'Eski stajyer',
      yil: Number(d.yil) || null,
      baslik: String(d.baslik).trim(),
      ozet: kisalt(d.metin),
    })),
  };
}
