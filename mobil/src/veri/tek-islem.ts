/**
 * TEK UÇUŞ KİLİDİ: hızlı iki dokunuş iki istek üretmesin. Kilit durum
 * değişkeni değil ref: `disabled` ancak yeniden çizimden sonra etkili,
 * ikinci dokunuş o arada gelebiliyor. İş hata verse de kilit açılır;
 * yoksa "yeniden dene" sessizce hiçbir şey yapmazdı.
 *
 * Dönüş: iş gerçekten koştuysa true, kilit yüzünden atlandıysa false.
 */
export type Kilit = { current: boolean };

export async function kilitliCalistir(kilit: Kilit, is: () => Promise<void>): Promise<boolean> {
  if (kilit.current) return false;
  kilit.current = true;
  try {
    await is();
    return true;
  } finally {
    kilit.current = false;
  }
}
