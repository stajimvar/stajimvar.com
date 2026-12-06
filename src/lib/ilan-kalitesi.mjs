/**
 * İLAN KALİTE KONTROLÜ — ARAYÜZ YARDIMCILARI (20270213010000)
 *
 * Kurallar veritabanında (`yonetim_ilan_kalitesi`); burada yalnız etiket,
 * açıklama, önem ve süzme var. Kural buraya kopyalanmıyor.
 */

export const KURALLAR = [
  { kod: 'son_tarih_gecti', etiket: 'Son tarihi geçmiş', derece: 'kritik', aciklama: 'Yayında ama son başvuru günü geçti.' },
  { kod: 'basvuru_yolu_yok', etiket: 'Başvuru adresi yok', derece: 'kritik', aciklama: 'Dış başvurulu ama başvuru ve kaynak adresi boş.' },
  { kod: 'erisilemiyor', etiket: 'Erişilemiyor', derece: 'uyari', aciklama: 'Son bağlantı kontrolü sayfaya ulaşamadı.' },
  { kod: 'ardisik_hata', etiket: 'Art arda hata', derece: 'uyari', aciklama: 'Art arda 3+ başarısız bağlantı kontrolü.' },
  { kod: 'dogrulanmadi', etiket: 'Hiç doğrulanmadı', derece: 'uyari', aciklama: 'Kaynak sayfasında ilan henüz doğrulanmadı.' },
  { kod: 'dogrulama_eski', etiket: 'Doğrulama eski', derece: 'bilgi', aciklama: 'Son doğrulama 14 günden eski.' },
  { kod: 'kisa_aciklama', etiket: 'Kısa açıklama', derece: 'bilgi', aciklama: 'Açıklama 200 karakterden kısa.' },
  { kod: 'konumsuz', etiket: 'Konum yok', derece: 'bilgi', aciklama: 'Şehir, ülke ve uzaktan bilgisi yok.' },
];

export const KURAL = Object.fromEntries(KURALLAR.map((k) => [k.kod, k]));

/** Rozet tonu: kritik → kritik, uyarı → uyari, bilgi → notr. */
export function kuralTonu(kod) {
  const d = KURAL[kod]?.derece;
  return d === 'kritik' ? 'kritik' : d === 'uyari' ? 'uyari' : 'notr';
}

/** Kural ve arama (başlık/şirket) süzgeci. */
export function ilanlariSuz(ilanlar, { kural = '', arama = '' } = {}) {
  const q = arama.trim().toLocaleLowerCase('tr');
  return ilanlar.filter((i) => {
    if (kural && !i.sorunlar.includes(kural)) return false;
    if (q && !`${i.baslik} ${i.sirket ?? ''}`.toLocaleLowerCase('tr').includes(q)) return false;
    return true;
  });
}
