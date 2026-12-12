/**
 * RENK BELİRTEÇLERİ — web ile birebir aynı değerler (src/index.css,
 * --km-* belirteçleri). Durum renkleri ve logo yedeği paleti web'in
 * Tailwind karşılıklarıyla aynı (emerald/amber, CompanyLogo PALETTE).
 */
export const renk = {
  zemin: '#F3F5F9',
  yuzey: '#FFFFFF',
  kenar: '#E2E7EF',
  metin: '#0B1B3F',
  ikincil: '#52617C',
  soluk: '#8592A8',
  vurgu: '#2563EB',
  vurguKoyu: '#1D4ED8',
  vurguMetin: '#FFFFFF',
  vurguZemin: '#EBF1FE',
  basari: '#047857',
  basariZemin: '#ECFDF5',
  uyari: '#B45309',
  uyariZemin: '#FFFBEB',
  iskelet: '#E6EBF2',
} as const;

/*
  Logosu olmayan kurumun baş harf kutusu: web CompanyLogo.tsx'teki PALETTE
  ile aynı sıra (blue, emerald, orange, violet, rose, cyan · 100/700).
  Sıra ortak paletSirasi() ile seçiliyor; aynı şirket web'le aynı rengi alır.
*/
export const logoPaleti = [
  { zemin: '#DBEAFE', metin: '#1D4ED8' },
  { zemin: '#D1FAE5', metin: '#047857' },
  { zemin: '#FFEDD5', metin: '#C2410C' },
  { zemin: '#EDE9FE', metin: '#6D28D9' },
  { zemin: '#FFE4E6', metin: '#BE123C' },
  { zemin: '#CFFAFE', metin: '#0E7490' },
] as const;
