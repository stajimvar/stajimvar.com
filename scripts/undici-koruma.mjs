/**
 * UNDICI İÇ HATASINA KARŞI KORUMA (6 Aralık 2026)
 *
 * Node'un yerleşik `fetch`'i (undici) bazı sunucular bağlantıyı yanıtın
 * ortasında kapattığında kendi içinde bir doğrulama hatası fırlatıyor:
 *
 *   AssertionError … at Parser.finish (node:internal/deps/undici/undici)
 *     at TLSSocket.<anonymous> … at endReadableNT
 *
 * Hata soketin olay döngüsünden geliyor; hiçbir `await fetch` çağrısının
 * `try` bloğuna düşmüyor ve süreci öldürüyor. İlan bağlantı kontrolü
 * 29 Kasım–5 Aralık arasında dört kez bu yüzden yarıda kaldı (koşu
 * 47526694866 ve öncekiler): kalan ilanlar o gün hiç kontrol edilmedi.
 *
 * Bu koruma YALNIZ bu hatayı yakalıyor (yığında undici iç yolu olan
 * AssertionError), kaydediyor ve koşuyu sürdürüyor. O anki istek
 * `AbortSignal.timeout` ile zaman aşımına düşüyor ve çağıran onu
 * "erişilemedi" sayıyor — yani hiçbir ilan bu yüzden KAPANMIYOR.
 * Başka her yakalanmamış hata eskisi gibi süreci 1 ile bitiriyor.
 */

/** Hata, undici'nin iç doğrulama hatası mı? */
export function undiciIcHatasiMi(hata) {
  if (!hata || typeof hata !== 'object') return false;
  const ad = hata.name || hata.constructor?.name || '';
  const kod = hata.code || '';
  const yigin = String(hata.stack || '');
  const doğrulama = ad === 'AssertionError' || kod === 'ERR_ASSERTION';
  return doğrulama && /deps[\/]undici|node_modules[\/]undici/.test(yigin);
}

/**
 * Korumayı kurar. Dönen nesne yakalanan hata sayısını tutuyor; betik
 * özetinde yazılıyor ki sessizce yutulmuş sanılmasın.
 */
export function undiciKorumasiKur({ yaz = console.warn, bitir = (kod) => process.exit(kod) } = {}) {
  const durum = { yakalanan: 0 };
  const isleyici = (hata) => {
    if (undiciIcHatasiMi(hata)) {
      durum.yakalanan += 1;
      yaz(`UYARI: undici iç hatası yakalandı (${durum.yakalanan}); o istek zaman aşımına düşecek ve "erişilemedi" sayılacak.`);
      return;
    }
    yaz(hata && hata.stack ? hata.stack : String(hata));
    bitir(1);
  };
  process.on('uncaughtException', isleyici);
  durum.kaldir = () => process.off('uncaughtException', isleyici);
  durum.isleyici = isleyici;
  return durum;
}
