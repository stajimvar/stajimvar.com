/**
 * ŞİRKET ADAYLAR SAYFASI — SÜZGEÇLER VE SAYILAR (20270310010000)
 *
 * Liste `arayan_ogrenciler('tumu')` ile geliyor: her öğrenci TEK satır,
 * `stajArayan` / `isArayan` bayraklarıyla. Böylece hem staj hem iş arayan
 * öğrenci toplamda iki kez sayılmıyor.
 *
 * Sayılar süzgeçlerle birlikte değişiyor: sekme sayısı (Staj arıyor /
 * İş arıyor / Her ikisi), diğer süzgeçler uygulandıktan SONRA sayılıyor.
 * Saf işlev; arayüz yalnız çağırıyor.
 */

const tr = (d) => String(d ?? '').trim();
const kucuk = (d) => tr(d).toLocaleLowerCase('tr');

export const SEKMELER = [
  { id: 'staj', etiket: 'Staj arıyor' },
  { id: 'is', etiket: 'İş arıyor' },
  { id: 'ikisi', etiket: 'Her ikisi' },
];

/** Öğrenci bu sekmeye düşüyor mu? */
export function sekmeyeUyar(o, sekme) {
  if (sekme === 'is') return !!o?.isArayan;
  if (sekme === 'ikisi') return !!o?.isArayan && !!o?.stajArayan;
  return !!o?.stajArayan;
}

/** Pozisyon: hedef roller + iş için ilgilendiği pozisyonlar (tekrarsız). */
export function pozisyonlari(o) {
  const kume = new Map();
  for (const p of [...(o?.hedefRoller ?? []), ...(o?.isArayan ? o?.isPozisyonlari ?? [] : [])]) {
    const d = tr(p);
    if (d && !kume.has(kucuk(d))) kume.set(kucuk(d), d);
  }
  return [...kume.values()];
}

/** Çalışma şekli: yalnız açık arayış(lar)ın tercihi. */
export function calismaSekilleri(o) {
  const k = new Set();
  if (o?.stajArayan) for (const c of o?.stajCalismaSekli ?? []) k.add(c);
  if (o?.isArayan) for (const c of o?.isCalismaSekli ?? []) k.add(c);
  return [...k];
}

const ALANLAR = {
  universite: (o) => [tr(o?.okul)],
  bolum: (o) => [tr(o?.bolum)],
  sinif: (o) => [tr(o?.sinif)],
  sehir: (o) => [tr(o?.sehir)],
  pozisyon: pozisyonlari,
  yetenek: (o) => (o?.beceriler ?? []).map(tr),
  calisma: calismaSekilleri,
};

export const SUZGEC_ALANLARI = Object.keys(ALANLAR);

/** Bir alanın benzersiz değerleri, Türkçe sırayla; büyük/küçük harf farkı tek seçenek. */
export function adaySecenekleri(ogrenciler, alan) {
  const al = ALANLAR[alan];
  if (!al) return [];
  const kume = new Map();
  for (const o of ogrenciler ?? []) {
    for (const d of al(o)) {
      if (d && !kume.has(kucuk(d))) kume.set(kucuk(d), d);
    }
  }
  return [...kume.values()].sort((a, b) => a.localeCompare(b, 'tr'));
}

/** Seçilen süzgeçlere uyuyor mu? Boş süzgeç "hepsi". Liste alanlarında içerme. */
export function adaySuzgeceUyar(o, suzgec) {
  for (const alan of SUZGEC_ALANLARI) {
    const s = kucuk(suzgec?.[alan]);
    if (!s) continue;
    if (!ALANLAR[alan](o).some((d) => kucuk(d) === s)) return false;
  }
  return true;
}

/**
 * Süzgeçler uygulandıktan sonra sekme sayıları ve tekil toplam.
 * `toplam`: süzgece uyan TEKİL öğrenci (staj + iş arayan bir kez).
 */
export function adaySayilari(ogrenciler, suzgec) {
  const sayi = { staj: 0, is: 0, ikisi: 0, toplam: 0 };
  for (const o of ogrenciler ?? []) {
    if (!adaySuzgeceUyar(o, suzgec)) continue;
    if (!o?.stajArayan && !o?.isArayan) continue;
    sayi.toplam += 1;
    if (o.stajArayan) sayi.staj += 1;
    if (o.isArayan) sayi.is += 1;
    if (o.stajArayan && o.isArayan) sayi.ikisi += 1;
  }
  return sayi;
}

/** Sekme + süzgeç uygulanmış liste (girdi sırası korunuyor). */
export function adaylariSuz(ogrenciler, sekme, suzgec) {
  return (ogrenciler ?? []).filter((o) => sekmeyeUyar(o, sekme) && adaySuzgeceUyar(o, suzgec));
}
