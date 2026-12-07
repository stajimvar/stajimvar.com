/**
 * ANALİTİK — ORTAK HESAPLAR VE ADLAR (20270223010000)
 *
 * Sayılar sunucudan (yonetim_analitik) geliyor. Burada yalnız oran,
 * değişim yüzdesi, kaynak adları ve dışa aktarma var: ekran ve testler
 * aynı hesabı kullansın diye.
 */

/* Kaynak grubu → ekran adı ve renk (lacivert-mavi kimlik, ayırt edilebilir tonlar). */
export const KAYNAK = {
  dogrudan: { ad: 'Doğrudan', renk: '#1E3A8A' },
  google: { ad: 'Google', renk: '#2563EB' },
  chatgpt: { ad: 'ChatGPT', renk: '#60A5FA' },
  instagram: { ad: 'Instagram', renk: '#A855F7' },
  linkedin: { ad: 'LinkedIn', renk: '#14B8A6' },
  arama_diger: { ad: 'Diğer arama motorları', renk: '#93C5FD' },
  yapay_zeka_diger: { ad: 'Diğer yapay zekâ', renk: '#818CF8' },
  eposta: { ad: 'E-posta', renk: '#F59E0B' },
  sosyal_diger: { ad: 'Diğer sosyal medya', renk: '#F472B6' },
  diger: { ad: 'Diğer siteler', renk: '#94A3B8' },
};

/* İstenen beş ana kaynak her zaman listede (sıfır olsa da), diğerleri varsa. */
export const ANA_KAYNAKLAR = ['google', 'chatgpt', 'instagram', 'linkedin', 'dogrudan'];

export function kaynakAdi(grup) {
  return KAYNAK[grup]?.ad ?? grup;
}

/**
 * Kaynak satırlarını ana beşli dahil, ziyarete göre sıralı döndürür.
 * @typedef {{grup:string, ziyaret:number, ilanGoren:number, tiklayan:number, yonlendirilen:number, alanlar:{ad:string, ziyaret:number}[]}} KaynakSatiri
 * @param {KaynakSatiri[]} satirlar
 * @returns {KaynakSatiri[]}
 */
export function kaynaklariTamamla(satirlar) {
  const harita = new Map((satirlar ?? []).map((s) => [s.grup, s]));
  for (const g of ANA_KAYNAKLAR) {
    if (!harita.has(g)) harita.set(g, { grup: g, ziyaret: 0, ilanGoren: 0, tiklayan: 0, yonlendirilen: 0, alanlar: [] });
  }
  return [...harita.values()].sort((a, b) => b.ziyaret - a.ziyaret || ANA_KAYNAKLAR.indexOf(a.grup) - ANA_KAYNAKLAR.indexOf(b.grup));
}

/** Pay/payda (0–1); payda 0 ise null (oran tanımsız, sıfır değil). */
export function oran(pay, payda) {
  if (!payda) return null;
  return pay / payda;
}

/**
 * Önceki döneme göre değişim. Önceki dönem yoksa (ölçüm yok) null.
 * Önceki 0, şimdi >0 ise "yeni" (yüzde tanımsız).
 * @returns {null | { tur: 'yuzde', deger: number } | { tur: 'yeni' } | { tur: 'ayni' }}
 */
export function degisim(simdi, onceki) {
  if (onceki === null || onceki === undefined || simdi === null || simdi === undefined) return null;
  if (onceki === 0) return simdi === 0 ? { tur: 'ayni' } : { tur: 'yeni' };
  return { tur: 'yuzde', deger: (simdi - onceki) / onceki };
}

/** "+%24,7" / "−%4,8" / "yeni" / "değişmedi". */
export function degisimYazisi(d) {
  if (!d) return null;
  if (d.tur === 'yeni') return 'önceki dönemde yoktu';
  if (d.tur === 'ayni' || Math.abs(d.deger) < 0.0005) return 'değişmedi';
  const y = (Math.abs(d.deger) * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  return `${d.deger > 0 ? '+' : '−'}%${y}`;
}

/** Yüzde yazısı: 0.2083 → "%20,8"; null → "—". */
export function yuzdeYaz(o, basamak = 1) {
  if (o === null || o === undefined || Number.isNaN(o)) return '—';
  return `%${(o * 100).toLocaleString('tr-TR', { maximumFractionDigits: basamak, minimumFractionDigits: 0 })}`;
}

/** Huni adımları: her adımın bir öncekine ve ilk adıma oranı. */
export function huniAdimlari(s) {
  if (!s) return [];
  const adimlar = [
    { anahtar: 'ziyaret', ad: 'Site ziyareti', adet: s.ziyaret },
    { anahtar: 'ilan', ad: 'İlan görüntüleme', adet: s.ilanGorenZiyaret },
    { anahtar: 'tiklama', ad: 'Başvuru tıklaması', adet: s.tiklayanZiyaret },
    { anahtar: 'yonlendirme', ad: 'Resmî sayfaya yönlendirme', adet: s.yonlendirilenZiyaret },
  ];
  return adimlar.map((a, i) => ({
    ...a,
    oncekine: i === 0 ? (a.adet ? 1 : null) : oran(a.adet, adimlar[i - 1].adet),
    ilke: oran(a.adet, adimlar[0].adet),
  }));
}

/* Elektronik tablo formül gibi çalıştırmasın. */
function hucre(v) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Dönem verisini ";" ayraçlı CSV'ye çevirir (UTF-8 BOM'u çağıran ekler). */
export function analitikCsv(v, donemAdi) {
  const satir = (...h) => h.map(hucre).join(';');
  const s = v.simdi;
  const o = v.onceki;
  const l = [];
  l.push(satir('StajımVar analitik', donemAdi, `${v.baslangic} – ${v.bitis}`));
  l.push('');
  l.push(satir('Ölçü', 'Bu dönem', 'Önceki dönem'));
  for (const [ad, k] of [['Ziyaret (tekil oturum)', 'ziyaret'], ['Sayfa görüntüleme', 'sayfaGoruntuleme'], ['İlan görüntüleme', 'ilanGoruntuleme'],
    ['İlan gören ziyaret', 'ilanGorenZiyaret'], ['Başvuru tıklaması', 'basvuruTiklamasi'], ['Tıklayan ziyaret', 'tiklayanZiyaret'],
    ['Resmî sayfaya yönlendirme', 'yonlendirme'], ['Site içi başvuru (gönderilen)', 'siteIciBasvuru']]) {
    l.push(satir(ad, s[k], o ? o[k] : ''));
  }
  l.push('');
  l.push(satir('Kaynak', 'Ziyaret', 'İlan gören', 'Başvuru tıklayan', 'Yönlendirilen'));
  for (const k of v.kaynaklar) l.push(satir(kaynakAdi(k.grup), k.ziyaret, k.ilanGoren, k.tiklayan, k.yonlendirilen));
  l.push('');
  l.push(satir('Şehir', 'Ziyaret', 'İlan gören', 'Başvuru tıklayan', 'Yönlendirilen'));
  for (const c of v.sehirler) l.push(satir(c.ad, c.ziyaret, c.ilanGoren, c.tiklayan, c.yonlendirilen));
  l.push('');
  l.push(satir('İlan', 'Şirket', 'Görüntüleme', 'Tekil gören', 'Başvuru tıklaması', 'Yönlendirme', 'Site içi başvuru'));
  for (const i of v.ilanlar) l.push(satir(i.baslik, i.sirket ?? '', i.goruntuleme, i.goren, i.tiklama, i.yonlendirme, i.siteIciBasvuru));
  return l.join('\r\n') + '\r\n';
}
