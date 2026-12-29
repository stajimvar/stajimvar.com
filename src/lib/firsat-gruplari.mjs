/**
 * FIRSAT LİSTESİ: SON GÜNLER, SONRA AY AY (28 Aralık 2026, kullanıcının
 * onayladığı görsel). Yalnız varsayılan sırada; kullanıcı bir sıra seçtiyse
 * liste düz kalıyor, yoksa seçtiği sıra gruplara bölünüp bozulurdu.
 *
 * Gün hesabı kartın kalan gün yazısıyla aynı yerden (opportunity-domain,
 * İstanbul takvim günü). Tarihi olmayan kayıt en sonda: "ne zaman bitiyor"
 * bilinmiyor, uydurulmuyor.
 */
import { calendarDay, daysUntilDeadline } from './opportunity-domain.mjs';

export const SON_GUNLER = 7;

const AYLAR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];
const ayNo = (d) => d.getUTCFullYear() * 12 + d.getUTCMonth();

/**
 * @template {{ applicationDeadline?: string|null }} T
 * @param {readonly T[]} items sıralı liste; aynı güne denk gelenlerin sırası korunuyor
 * @param {Date} [simdi]
 * @returns {{ id: string, baslik: string, items: T[] }[]}
 */
export function firsatGruplari(items, simdi = new Date()) {
  const tarihli = [];
  const tarihsiz = [];
  for (const item of items) {
    const gun = item.applicationDeadline ? calendarDay(item.applicationDeadline) : null;
    if (gun == null) tarihsiz.push(item);
    else tarihli.push({ item, gun });
  }
  tarihli.sort((a, b) => a.gun - b.gun);

  const buAy = ayNo(new Date(calendarDay(simdi)));
  const gruplar = new Map();
  const ekle = (id, baslik, item) => {
    if (!gruplar.has(id)) gruplar.set(id, { id, baslik, items: [] });
    gruplar.get(id).items.push(item);
  };
  for (const { item, gun } of tarihli) {
    if (daysUntilDeadline(item.applicationDeadline, simdi) <= SON_GUNLER) {
      ekle('son-gunler', 'Son günler', item);
      continue;
    }
    const d = new Date(gun);
    const ay = AYLAR[d.getUTCMonth()];
    /* Bir yıldan uzak ay yılsız yazılınca bu yılınki sanılıyor. */
    const baslik = ayNo(d) - buAy >= 12 ? `${ay} ${d.getUTCFullYear()} içinde bitenler` : `${ay} ayında bitenler`;
    ekle(`ay-${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`, baslik, item);
  }
  if (tarihsiz.length) gruplar.set('tarihsiz', { id: 'tarihsiz', baslik: 'Tarihi açıklanmayanlar', items: tarihsiz });
  return [...gruplar.values()];
}
