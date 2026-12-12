/**
 * STAJ VE İŞ ARAYIŞI — TERCİH ETİKETLERİ VE GÜNCELLİK (20270310010000)
 *
 * Tek sözlük: öğrenci paneli, şirketin aday kartı ve süzgeçler aynı
 * etiketleri kullanıyor. Değerler veritabanı kısıtlarıyla birebir
 * (staj_turu_gecerli, staj_suresi_gecerli, *_calisma_sekli_gecerli,
 * is_turu_gecerli). Çalışma şekli değerleri ilanlarla aynı (work_type).
 */

export const STAJ_TURLERI = [
  { id: 'zorunlu', etiket: 'Zorunlu staj' },
  { id: 'gonullu', etiket: 'Gönüllü staj' },
];

export const STAJ_SURELERI = [
  { id: '20', etiket: '20 iş günü' },
  { id: '30', etiket: '30 iş günü' },
  { id: '40', etiket: '40 iş günü' },
  { id: '60', etiket: '60 iş günü' },
  { id: 'uzun', etiket: '3 aydan uzun' },
];

export const IS_TURLERI = [
  { id: 'part_time', etiket: 'Part-time' },
  { id: 'full_time', etiket: 'Full-time' },
];

export const CALISMA_SEKILLERI = [
  { id: 'On-site', etiket: 'Ofisten' },
  { id: 'Hybrid', etiket: 'Hibrit' },
  { id: 'Remote', etiket: 'Uzaktan' },
];

export const IS_POZISYON_SINIRI = 10;

const bul = (liste, id) => liste.find((x) => x.id === id)?.etiket ?? null;

export const stajTuruEtiketi = (id) => bul(STAJ_TURLERI, id);
export const stajSuresiEtiketi = (id) => bul(STAJ_SURELERI, id);
export const isTuruEtiketi = (id) => bul(IS_TURLERI, id);
export const calismaSekliEtiketi = (id) => bul(CALISMA_SEKILLERI, id);

/** "2027-06-15" → "15.06.2027"; geçersizse null. Saat dilimine takılmasın diye parçalanıyor. */
export function tarihEtiketi(gun) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(gun ?? ''));
  return m ? `${m[3]}.${m[2]}.${m[1]}` : null;
}

/** Şirkete gösterilen kısa tercih satırları; boş alan atlanıyor. */
export function stajOzeti(t) {
  if (!t) return [];
  return [
    stajTuruEtiketi(t.stajTuru),
    tarihEtiketi(t.stajBaslangic) && `Başlangıç: ${tarihEtiketi(t.stajBaslangic)}`,
    stajSuresiEtiketi(t.stajSuresi) && `Süre: ${stajSuresiEtiketi(t.stajSuresi)}`,
    ...(t.stajCalismaSekli ?? []).map(calismaSekliEtiketi),
  ].filter(Boolean);
}

export function isOzeti(t) {
  if (!t) return [];
  return [
    ...(t.isTuru ?? []).map(isTuruEtiketi),
    tarihEtiketi(t.isBaslangic) && `Başlangıç: ${tarihEtiketi(t.isBaslangic)}`,
    ...(t.isCalismaSekli ?? []).map(calismaSekliEtiketi),
  ].filter(Boolean);
}

export const SORU_GUNU = 30;
export const PASIF_GUNU = 45;
const GUN = 24 * 60 * 60 * 1000;

/**
 * Bir arayışın güncellik durumu (sunucudaki `arayis_guncelligi` ile aynı
 * eşikler). Sunucu yetkili; bu yalnız panelde şeridi göstermek için.
 *   'kapali'  — arayış kapalı
 *   'guncel'  — son onaydan 30 gün geçmedi
 *   'soru'    — 30. gün geçti, 45. gün gelmedi: "Hâlâ arıyor musun?"
 * `sonGun`: onaylanmazsa kapanacağı an (onay + 45 gün).
 */
export function guncellik(acik, onayAt, simdi = Date.now()) {
  if (!acik) return { durum: 'kapali', sonGun: null };
  const t = Date.parse(onayAt ?? '');
  if (Number.isNaN(t)) return { durum: 'guncel', sonGun: null };
  const sonGun = new Date(t + PASIF_GUNU * GUN);
  return { durum: simdi - t >= SORU_GUNU * GUN ? 'soru' : 'guncel', sonGun };
}
