/**
 * Aramayı kaydetmek için girişe giden misafirin panel seçimleri. Yalnız bu
 * sekmede (`sessionStorage`), bir kez okunup siliniyor. Eskiyen kayıt
 * uygulanmıyor: yarım saat sonra gelen girişte eski süzgeç şaşırtırdı.
 */
const ANAHTAR = 'stajimvar:suzgec-donusu';
export const SUZGEC_DONUSU_OMRU_MS = 30 * 60_000;

const varsayilanDepo = () => (typeof window === 'undefined' ? null : window.sessionStorage);

/** @param {object} suzgecler */
export function suzgecleriSakla(suzgecler, depoAl = varsayilanDepo, simdi = Date.now()) {
  try {
    depoAl()?.setItem(ANAHTAR, JSON.stringify({ zaman: simdi, suzgecler }));
  } catch {
    /* Depo kapalıysa e-posta girişinde seçimler zaten sayfada duruyor. */
  }
}

/**
 * @template T
 * @returns {T | null}
 */
export function saklananSuzgecleriAl(depoAl = varsayilanDepo, simdi = Date.now()) {
  try {
    const ham = depoAl()?.getItem(ANAHTAR);
    if (!ham) return null;
    depoAl()?.removeItem(ANAHTAR);
    const { zaman, suzgecler } = JSON.parse(ham);
    return suzgecler && simdi - zaman < SUZGEC_DONUSU_OMRU_MS ? suzgecler : null;
  } catch {
    return null;
  }
}

/**
 * İLANDAN GERİ DÖNÜŞ (28 Aralık 2026): panel seçimleri adreste değil, liste
 * de ilan açılınca sökülüyor; geri gelince hepsi sıfırdan kuruluyordu.
 * Seçimler listenin KENDİ geçmiş kaydına yazılıyor: geri tuşu o kaydı
 * getiriyor, menüden yeni açılan liste ise süzgeçsiz başlıyor.
 */
const varsayilanGecmis = () => (typeof window === 'undefined' ? null : window.history);

/** @param {object} suzgecler */
export function suzgecleriGecmiseYaz(suzgecler, gecmisAl = varsayilanGecmis) {
  const gecmis = gecmisAl();
  try {
    gecmis?.replaceState({ ...(gecmis.state ?? {}), ilanSuzgecleri: suzgecler }, '');
  } catch {
    /* Tarayıcı reddederse yalnız geri dönüşte seçim kaybolur. */
  }
}

/** @returns {Record<string, any>} */
export function gecmistekiSuzgecler(gecmisAl = varsayilanGecmis) {
  const s = gecmisAl()?.state?.ilanSuzgecleri;
  return s && typeof s === 'object' ? s : {};
}
