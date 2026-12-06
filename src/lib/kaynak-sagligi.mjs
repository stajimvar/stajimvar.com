/**
 * KAYNAK SAĞLIĞI — ARAYÜZ YARDIMCILARI (20270211010000)
 *
 * Durum, hata sınıfı ve bekleme KURALI veritabanında
 * (`kaynak_saglik_tablosu`); burada yalnız etiket, filtre, sıralama ve
 * CSV var. Kural buraya kopyalanmıyor: panel sunucunun verdiği `durum`u
 * gösteriyor.
 */

export const DURUMLAR = ['hatali', 'erisilemiyor', 'uyarili', 'yetersiz_veri', 'duraklatildi', 'saglikli'];

export const DURUM_ETIKETI = {
  saglikli: 'Sağlıklı',
  uyarili: 'Uyarılı',
  hatali: 'Hatalı',
  erisilemiyor: 'Erişilemiyor',
  duraklatildi: 'Duraklatılmış',
  yetersiz_veri: 'Yeterli veri yok',
};

export const DURUM_RENGI = {
  saglikli: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  uyarili: 'bg-amber-50 text-amber-900 ring-amber-200',
  hatali: 'bg-rose-50 text-rose-800 ring-rose-200',
  erisilemiyor: 'bg-orange-50 text-orange-900 ring-orange-200',
  duraklatildi: 'bg-slate-100 text-slate-700 ring-slate-200',
  yetersiz_veri: 'bg-gray-50 text-gray-700 ring-gray-200',
};

export const SINIF_ETIKETI = {
  oran_siniri: '429 · istek sınırı',
  erisim_engeli: '403 · erişim engeli',
  bulunamadi: '404 · bulunamadı',
  kaldirildi: '410 · kaldırıldı',
  sunucu_hatasi: '5xx · sunucu hatası',
  zaman_asimi: 'Zaman aşımı',
  dns: 'DNS',
  baglanti: 'Bağlantı',
  sifir_sonuc: 'Sıfır sonuç',
  ayristirma: 'Ayrıştırma',
  diger: 'Diğer',
};

export const KALICI_SINIFLAR = new Set(['bulunamadi', 'kaldirildi', 'ayristirma']);

/** Başarı oranı yüzdesi; koşu yoksa null (0 değil: ölçülmemiş). */
export function basariOrani(basarili, kosu) {
  if (!kosu) return null;
  return Math.round((basarili / kosu) * 1000) / 10;
}

export function durumSayilari(kaynaklar) {
  const s = Object.fromEntries(DURUMLAR.map((d) => [d, 0]));
  for (const k of kaynaklar) if (k.durum in s) s[k.durum] += 1;
  return s;
}

/** Arama (ad/slug), durum ve tür süzgeci. */
export function kaynaklariSuz(kaynaklar, { arama = '', durum = '', tur = '' } = {}) {
  const q = arama.trim().toLocaleLowerCase('tr');
  return kaynaklar.filter((k) => {
    if (durum && k.durum !== durum) return false;
    if (tur && k.adapter !== tur) return false;
    if (q && !`${k.ad} ${k.slug}`.toLocaleLowerCase('tr').includes(q)) return false;
    return true;
  });
}

const zaman = (x) => (x ? Date.parse(x) : 0);

/** Varsayılan: önce sorun (durum önceliği), sonra ardışık hata çok olan. */
export function kaynaklariSirala(kaynaklar, anahtar = 'oncelik') {
  const k = [...kaynaklar];
  const ad = (a, b) => String(a.ad).localeCompare(String(b.ad), 'tr');
  switch (anahtar) {
    case 'ad':
      return k.sort(ad);
    case 'ardisik':
      return k.sort((a, b) => b.ardisik - a.ardisik || ad(a, b));
    case 'basari7g':
      return k.sort((a, b) => (basariOrani(a.basarili_7g, a.kosu_7g) ?? 101) - (basariOrani(b.basarili_7g, b.kosu_7g) ?? 101) || ad(a, b));
    case 'son_basari':
      return k.sort((a, b) => zaman(a.son_basari_at) - zaman(b.son_basari_at) || ad(a, b));
    case 'yayinda':
      return k.sort((a, b) => Number(b.yayinda_ilan) - Number(a.yayinda_ilan) || ad(a, b));
    default:
      return k.sort(
        (a, b) => DURUMLAR.indexOf(a.durum) - DURUMLAR.indexOf(b.durum) || b.ardisik - a.ardisik || ad(a, b),
      );
  }
}

/**
 * RFC 4180 CSV; Excel Türkçe karakter için BOM ile.
 *
 * FORMÜL ENJEKSİYONU: ilan başlığı ve kaynak adı dışarıdan geliyor. "=",
 * "+", "-", "@", sekme ya da satır başıyla başlayan METİN hücresi Excel'de
 * formül olarak çalışabilir; başına ' ekleniyor. Sayılar (eksi değer
 * dahil) olduğu gibi kalıyor.
 */
export function csv(satirlar, sutunlar) {
  const kacir = (v) => {
    let s = v === null || v === undefined ? '' : String(v);
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r;']/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const bas = sutunlar.map((s) => kacir(s.baslik)).join(',');
  const govde = satirlar.map((r) => sutunlar.map((s) => kacir(s.deger(r))).join(',')).join('\r\n');
  return `﻿${bas}\r\n${govde}`;
}
