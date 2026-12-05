import { metindekiBolumler } from './ilan-bolumu.mjs';
import { BOLUM_ADLARI } from '../data/bolum-adlari.mjs';
import { istanbulBugun } from './istanbul-bugun.mjs';

/**
 * ŞİRKET PROFİLİ: İLAN SÜZGECİ, SIRALAMA, SİMGE (5 Aralık 2026)
 *
 * Şirket sayfasının sol paneli. Seçenekler şirketin YAYINDAKİ ilanlarından
 * çıkıyor; ilanlarda olmayan bir seçenek (ör. "Uzaktan") panelde yok, sayı
 * her seçeneğin yanında. Boş alanlı ilan o grupta sayılmıyor ama listeden
 * de düşmüyor — süzgeç seçilmedikçe.
 *
 * "En çok görüntülenen" sıralaması YOK: görüntülenme sayısı yalnız şirket
 * panelinde okunabiliyor (herkese açık değil); sayı olmadan bu sıralama
 * uydurma olurdu.
 */

const BOLUM_ADI = new Map(BOLUM_ADLARI);

export const CALISMA_ETIKETI = { 'On-site': 'Ofisten', Hybrid: 'Hibrit', Remote: 'Uzaktan' };

export { istanbulBugun };

/**
 * AÇIK İLAN: yayında ve son başvuru günü geçmemiş. Sayaç ve liste aynı
 * işlevden geçiyor; "6 açık ilan" yazıp 5 kart çizmek olmasın.
 */
export function acikIlanMi(ilan, bugun = istanbulBugun()) {
  const son = String(ilan?.applicationDeadline ?? '').slice(0, 10);
  return !son || son >= bugun;
}

function sureAnahtari(sure) {
  return String(sure ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr');
}

/** Süre metni ekranda: "20 iş günü" → "20 İş Günü" değil, ilk harf büyük. */
export function sureEtiketi(sure) {
  const s = String(sure ?? '').trim().replace(/\s+/g, ' ');
  return s ? s.charAt(0).toLocaleUpperCase('tr') + s.slice(1) : '';
}

export function ilanBolumleri(ilan) {
  return metindekiBolumler(ilan).filter((slug) => BOLUM_ADI.has(slug));
}

function say(harita, anahtar, etiket) {
  const kayit = harita.get(anahtar);
  if (kayit) kayit.adet += 1;
  else harita.set(anahtar, { deger: anahtar, etiket, adet: 1 });
}

const sirali = (harita) => [...harita.values()].sort((a, b) => b.adet - a.adet || a.etiket.localeCompare(b.etiket, 'tr'));

/**
 * Panel seçenekleri. `sehirEtiketi` dışarıdan (lib/sehir konumEtiketi):
 * "Istanbul" ve "İstanbul" tek seçenek.
 */
export function suzgecSecenekleri(ilanlar, sehirEtiketi = (x) => x) {
  const calisma = new Map();
  const sehir = new Map();
  const sure = new Map();
  const ucret = new Map();
  const bolum = new Map();
  for (const ilan of ilanlar) {
    if (CALISMA_ETIKETI[ilan.workType]) say(calisma, ilan.workType, CALISMA_ETIKETI[ilan.workType]);
    const yer = ilan.city ? sehirEtiketi(ilan.city) : '';
    if (yer) say(sehir, yer, yer);
    const s = sureAnahtari(ilan.duration);
    if (s) say(sure, s, sureEtiketi(ilan.duration));
    const odeme = ilan.stipend?.isPaid;
    if (odeme === true) say(ucret, 'ucretli', 'Ücretli');
    else if (odeme === false) say(ucret, 'ucretsiz', 'Ücretsiz');
    for (const b of ilanBolumleri(ilan)) say(bolum, b, BOLUM_ADI.get(b));
  }
  return {
    calisma: sirali(calisma),
    sehir: sirali(sehir),
    sure: sirali(sure),
    ucret: sirali(ucret),
    bolum: sirali(bolum),
  };
}

export const BOS_SECIM = Object.freeze({ calisma: [], sehir: [], sure: [], ucret: [], bolum: [] });

export function secimSayisi(secim) {
  return Object.values(secim).reduce((t, x) => t + x.length, 0);
}

/** Grup içinde VEYA, gruplar arasında VE. */
export function ilanlariSuz(ilanlar, secim, sehirEtiketi = (x) => x) {
  return ilanlar.filter((ilan) => {
    if (secim.calisma.length && !secim.calisma.includes(ilan.workType)) return false;
    if (secim.sehir.length && !secim.sehir.includes(ilan.city ? sehirEtiketi(ilan.city) : '')) return false;
    if (secim.sure.length && !secim.sure.includes(sureAnahtari(ilan.duration))) return false;
    if (secim.ucret.length) {
      const odeme = ilan.stipend?.isPaid === true ? 'ucretli' : ilan.stipend?.isPaid === false ? 'ucretsiz' : '';
      if (!secim.ucret.includes(odeme)) return false;
    }
    if (secim.bolum.length) {
      const bolumler = ilanBolumleri(ilan);
      if (!secim.bolum.some((b) => bolumler.includes(b))) return false;
    }
    return true;
  });
}

export const SIRALAMALAR = [
  { deger: 'yeni', etiket: 'En yeni' },
  { deger: 'son-basvuru', etiket: 'Son başvurusu yaklaşan' },
];

const zaman = (x) => {
  const t = Date.parse(x ?? '');
  return Number.isNaN(t) ? 0 : t;
};

/**
 * "En yeni": yayın tarihi azalan, eşitlikte kimlik azalan (katalogla aynı).
 * "Son başvurusu yaklaşan": tarihi olanlar en yakından; tarihi olmayan
 * ilanlar sonda (yakın değiller, kapanış günü bilinmiyor).
 */
export function ilanlariSirala(ilanlar, anahtar) {
  const kopya = [...ilanlar];
  const yeni = (a, b) => zaman(b.postedAt) - zaman(a.postedAt) || String(b.id).localeCompare(String(a.id));
  if (anahtar === 'son-basvuru') {
    return kopya.sort((a, b) => {
      const x = String(a.applicationDeadline ?? '').slice(0, 10);
      const y = String(b.applicationDeadline ?? '').slice(0, 10);
      if (x && y && x !== y) return x < y ? -1 : 1;
      if (x && !y) return -1;
      if (!x && y) return 1;
      return yeni(a, b);
    });
  }
  return kopya.sort(yeni);
}

/**
 * Pozisyona uygun simge anahtarı — başlıktan; eşleşme yoksa 'genel'.
 * Sıra önemli: "Sosyal Medya" pazarlamadan, "Veri Analisti" yazılımdan önce.
 */
const SIMGE_KURALLARI = [
  ['tasarim', /(tasar[ıi]m|design|\bui\b|\bux\b|grafik|g[öo]rsel|illustrat|animasyon)/i],
  ['veri', /(veri|data|analiz|analist|analytics|insight|istatistik|\bbi\b)/i],
  ['sosyal', /(sosyal medya|social media|i[çc]erik|content|ileti[şs]im|communication|\bpr\b|halkla)/i],
  ['pazarlama', /(pazarlama|marketing|marka|brand|reklam|growth)/i],
  ['yazilim', /(yaz[ıi]l[ıi]m|software|developer|geli[şs]tir|frontend|backend|full ?stack|mobil|\bweb\b|\bit\b|bilgi teknoloji|information technology|devops|siber|security)/i],
  ['finans', /(finans|finance|muhasebe|accounting|denetim|audit|vergi|tax|bankac)/i],
  ['ik', /(insan kaynaklar|human resources|\bik\b|\bhr\b|i[şs]e al[ıi]m|recruit|yetenek)/i],
  ['satis', /(sat[ıi][şs]|sales|m[üu][şs]teri|customer|ticari|commercial|e-ticaret)/i],
  ['tedarik', /(tedarik|supply|lojistik|logistic|sat[ıi]n alma|purchas|procurement|operasyon|operation)/i],
  ['muhendislik', /(m[üu]hendis|engineer|[üu]retim|manufactur|imalat|mekanik|elektrik|kalite|quality|ar-?ge|r&d|plant)/i],
  ['hukuk', /(hukuk|legal|avukat|law)/i],
];

export function ilanSimgesi(baslik) {
  const t = String(baslik ?? '');
  for (const [anahtar, desen] of SIMGE_KURALLARI) if (desen.test(t)) return anahtar;
  return 'genel';
}

/** "Asgari staj ücreti" gibi metin; yoksa yalnız Ücretli/Ücretsiz, bilinmiyorsa null. */
export function ucretEtiketi(ilan) {
  if (ilan?.stipend?.isPaid === true) return 'Ücretli';
  if (ilan?.stipend?.isPaid === false) return 'Ücretsiz';
  return null;
}
