/**
 * RENK BELİRTEÇLERİ — webin telefon görünümüyle aynı değerler.
 *
 * 25 Aralık 2026: değerler canlı sitede 390 px'te ÖLÇÜLDÜ (tarayıcının
 * çizdiği renk, src/index.css'teki --km-* değil). Telefon sayfaları Tailwind
 * slate/gray/blue ile çiziliyor ve Tailwind 4'ün oklch tonları eski hex
 * tablosundan farklı: blue-600 #2563EB değil #155DFC.
 */
export const renk = {
  zemin: '#F9FAFB', // gray-50, sayfa
  yuzey: '#FFFFFF',
  kenar: '#E2E8F0', // slate-200
  metin: '#0F172B', // slate-900
  metinKoyu: '#1D293D', // slate-800, hap yazısı
  ikincil: '#45556C', // slate-600
  soluk: '#62748E', // slate-500
  silik: '#90A1B9', // slate-400, yalnız yer tutucu ve süs simge
  gri: '#F3F4F6', // gray-100, bilgi hapı
  griKenar: '#E5E7EB', // gray-200, İlanlar kartı ve hapları
  hap: '#F1F5F9', // slate-100
  nokta: '#D1D5DC', // gray-300
  vurgu: '#155DFC', // blue-600
  vurguKoyu: '#1447E6', // blue-700
  vurguMetin: '#FFFFFF',
  vurguZemin: '#EFF6FF', // blue-50
  vurguKenar: '#DBEAFE', // blue-100
  basari: '#007A55', // emerald-700
  basariZemin: '#ECFDF5',
  uyari: '#963C00', // amber-800
  uyariZemin: '#FFFBEB',
  iskelet: '#E2E8F0',
} as const;

/* Kart etiketleri, kategori simgeleri ve takvim türleri (web AnaSayfaVitrini sınıflarının ölçülen karşılığı). */
export const ton = {
  mavi: { zemin: '#EFF6FF', metin: '#1447E6' },
  gok: { zemin: '#F0F9FF', metin: '#0084D1' },
  yesil: { zemin: '#ECFDF5', metin: '#006045', simge: '#009966' },
  mor: { zemin: '#F5F3FF', metin: '#7008E7', simge: '#7F22FE' },
  amber: { zemin: '#FFFBEB', metin: '#963C00', simge: '#E17100' },
  gul: { zemin: '#FFF1F2', metin: '#C60036', simge: '#EC003F' },
} as const;

/*
  Logosu olmayan kurumun baş harf kutusu: web CompanyLogo.tsx'teki PALETTE
  ile aynı sıra (blue, emerald, orange, violet, rose, cyan · 100/700).
  Sıra ortak paletSirasi() ile seçiliyor; aynı şirket web'le aynı rengi alır.
*/
export const logoPaleti = [
  { zemin: '#DBEAFE', metin: '#1447E6' },
  { zemin: '#D0FAE5', metin: '#007A55' },
  { zemin: '#FFEDD4', metin: '#CA3500' },
  { zemin: '#EDE9FE', metin: '#7008E7' },
  { zemin: '#FFE4E6', metin: '#C60036' },
  { zemin: '#CEFAFE', metin: '#007595' },
] as const;
