/**
 * Sistem modüllerinin ortak küçük yardımcıları: tarih, "ne kadar önce",
 * bayt ve CSV indirme. Panel telefonda okunuyor; hepsi görünür metin üretiyor.
 */

const TARIH = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul',
});

export const tarihSaat = (x: string | null | undefined) => (x ? TARIH.format(new Date(x)) : '—');

export function once(x: string | null | undefined): string {
  if (!x) return '—';
  const dk = Math.round((Date.now() - Date.parse(x)) / 60000);
  if (dk < 1) return 'az önce';
  if (dk < 60) return `${dk} dk önce`;
  if (dk < 48 * 60) return `${Math.round(dk / 60)} sa önce`;
  return `${Math.round(dk / 1440)} gün önce`;
}

export function aralikMetni(saat: number): string {
  if (saat < 1) return `${Math.round(saat * 60)} dakikada bir`;
  if (saat === 1) return 'saatlik';
  if (saat < 24) return `${saat} saatte bir`;
  if (saat === 24) return 'günlük';
  return `${Math.round(saat / 24)} günde bir`;
}

export function bayt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  const b = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < b.length - 1) { v /= 1024; i += 1; }
  return `${v.toLocaleString('tr-TR', { maximumFractionDigits: v < 10 && i > 0 ? 1 : 0 })} ${b[i]}`;
}

/** Tarayıcıda dosya indirme (CSV). Ağa hiçbir şey gönderilmiyor. */
export function dosyaIndir(ad: string, icerik: string, tur = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([icerik], { type: tur }));
  const a = document.createElement('a');
  a.href = url;
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
