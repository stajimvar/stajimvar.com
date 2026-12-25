import { ilanIli } from './ilan-ili.mjs';
import { aciklanmisCalisma } from './karar-seridi.mjs';
import { alanaUyuyorMu } from './ilan-alan-suzgeci.mjs';

/**
 * YAZ STAJI SAYFASININ SÜZGECİ VE SIRALAMASI (25 Aralık 2026)
 *
 * Saf fonksiyonlar: girdi sayfanın TÜM listesi (açık sayfanın 30 ilanı
 * değil), çıktı süzülmüş/sıralanmış yeni dizi. Varsayılan durumda dizi
 * olduğu gibi dönüyor; o sıra ön render ve kenar çizimiyle ortak.
 *
 * ÇALIŞMA YERİ YALNIZ AÇIK BEYANDAN. Veritabanında `work_type`ın varsayılanı
 * 'On-site': ölçüldü (25 Aralık 2026), 157 yaz stajının 155'i "On-site" ve
 * hiçbiri işverenin beyanı değil. "Ofisten (155)" yazmak kaynağın söylemediği
 * bir şeyi söylemek olurdu; ilan kartıyla aynı kural (aciklanmisCalisma)
 * kullanılıyor, gerisi "Belirtilmemiş".
 */
export const BELIRTILMEMIS = 'belirtilmemis';

/** Sıfırdan çizim: hiçbir süzgeç yok. */
export const BOS_SUZGEC = Object.freeze({ calisma: Object.freeze([]), sehir: '', alan: '' });

const CALISMA_SIRASI = [
  ['On-site', 'Ofisten'],
  ['Remote', 'Uzaktan'],
  ['Hybrid', 'Hibrit'],
  [BELIRTILMEMIS, 'Belirtilmemiş'],
];

export const calismaAnahtari = (ilan) => aciklanmisCalisma(ilan) ?? BELIRTILMEMIS;

/** Türkiye'de normalize il, yurt dışında kaynağın şehri; bilinmiyorsa boş. */
export const sehirAdi = (ilan) => ilanIli(ilan) || String(ilan?.city ?? '').trim();

export const suzgecVarMi = (s) => Boolean(s.calisma.length || s.sehir || s.alan);

export function yazIlanlariniSuz(liste, s) {
  if (!suzgecVarMi(s)) return liste;
  return liste.filter(
    (i) =>
      (s.calisma.length === 0 || s.calisma.includes(calismaAnahtari(i))) &&
      (!s.sehir || sehirAdi(i) === s.sehir) &&
      alanaUyuyorMu(i.alan_idleri, s.alan ? [s.alan] : []),
  );
}

/** Seçenekler ve sayıları tüm listeden; listede hiç geçmeyen seçenek yok. */
export function yazSecenekleri(liste, alanlar = []) {
  const say = (anahtarlar) => {
    const m = new Map();
    for (const i of liste) for (const k of anahtarlar(i)) if (k) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  };
  const calisma = say((i) => [calismaAnahtari(i)]);
  const sehir = say((i) => [sehirAdi(i)]);
  const alan = say((i) => (Array.isArray(i.alan_idleri) ? i.alan_idleri : []));
  return {
    calisma: CALISMA_SIRASI.filter(([k]) => calisma.has(k)).map(([id, ad]) => ({ id, ad, adet: calisma.get(id) })),
    sehirler: [...sehir].map(([id, adet]) => ({ id, ad: id, adet })).sort((a, b) => b.adet - a.adet || a.ad.localeCompare(b.ad, 'tr')),
    alanlar: alanlar.filter((a) => alan.has(a.id)).map((a) => ({ id: a.id, ad: a.ad, adet: alan.get(a.id) })),
    alansiz: liste.filter((i) => !i.alan_idleri?.length).length,
  };
}

const gun = (t) => String(t ?? '').slice(0, 10);

/*
  "En yeni" yalnız kaynağın yayın tarihinden (posted_at). Sisteme eklenme
  günü yayın tarihi değil; tarihi olmayan ilan sonda kalıyor.
*/
const SIRALAR = {
  yeni: { ad: 'En yeni', alan: 'posted_at', yon: -1 },
  basvuru: { ad: 'Son başvurusu yaklaşan', alan: 'application_deadline', yon: 1 },
};

/** Varsayılanın adı "En yeni" değil: liste şirketleri sırayla dolaşıyor. */
export function siralamaSecenekleri(liste) {
  return [
    { id: 'onerilen', ad: 'Önerilen' },
    ...Object.entries(SIRALAR)
      .filter(([, s]) => liste.some((i) => i[s.alan]))
      .map(([id, s]) => ({ id, ad: s.ad })),
  ];
}

export function yazIlanlariniSirala(liste, sira) {
  const s = SIRALAR[sira];
  if (!s) return liste;
  return [...liste].sort((a, b) => {
    const ta = gun(a[s.alan]);
    const tb = gun(b[s.alan]);
    if (ta === tb) return 0;
    if (!ta) return 1;
    if (!tb) return -1;
    return ta.localeCompare(tb) * s.yon;
  });
}
