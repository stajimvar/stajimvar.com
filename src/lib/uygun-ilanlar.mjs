import { bolumSkoru } from './bolum-eslestirme.mjs';
import { sirketBasinaSinirla } from './anasayfa-arama.mjs';
import { TR_ILLERI } from './il-bul.mjs';
import { katla, ogrenciAlani, ogrenciSehirleri, sehirUyar } from './senin-icin.mjs';

/**
 * PROFİLDEKİ "SANA UYGUN İLANLAR" (29 Aralık 2026)
 *
 * Ana sayfadaki "Senin İçin" listeyi şehre uyanlarla ve en yenilerle
 * dolduruyor; orada doğru, burada değil: canlıda tekstil öğrencisine yalnız
 * İstanbul'da olduğu için Mekatronik Mühendisliği ve MESEM Çıraklık
 * öneriliyordu. Bu kutuda ALANI UYMAYAN ilan yok, doldurma yok; bir ilan da
 * gösterilir, hiç yoksa kutu çizilmez.
 *
 * Sıra: alan + şehir, yalnız alan, sonra (yer kalırsa) katalogda bölüm
 * etiketi öğrencinin alanı olanlar. Her kümede son başvurusu yakın olan önce,
 * tarihsizler sonda.
 *
 * Sektörü bilinmeyen öğrencide katalogdan etiket ya da başlık eşleşmesi.
 * Açıklamadan eşleşen (skor 1) sayılmıyor: metinde geçen kelime ilanın işi
 * değil.
 */
export const UYGUN_ILAN_EN_COK = 5;

/** Öğrencinin şehirleri, sunucudaki `listings.il` yazımıyla. */
export function ogrenciIlleri(ogrenci) {
  const sehirler = ogrenciSehirleri(ogrenci);
  return TR_ILLERI.filter((il) => sehirler.includes(katla(il)));
}

function gunBasi(bugun) {
  const g = new Date(bugun);
  g.setHours(0, 0, 0, 0);
  return g.getTime();
}

/**
 * @template T
 * @param {object} o
 * @param {T[]} o.sektorIlanlari öğrencinin sektörüne bağlı yayındaki ilanlar (sunucudan)
 * @param {T[]} o.katalog yüklü katalog sayfası
 * @param {object|null} o.ogrenci
 * @param {string|null} o.sektorId
 * @param {number} [o.enCok]
 * @param {Date} [o.bugun]
 * @returns {T[]}
 */
export function profilUygunIlanlari({ sektorIlanlari, katalog, ogrenci, sektorId, enCok = UYGUN_ILAN_EN_COK, bugun = new Date() }) {
  if (!ogrenci) return [];
  const alan = ogrenciAlani(ogrenci);
  const sehirler = ogrenciSehirleri(ogrenci);
  const simdi = gunBasi(bugun);
  const gorulen = new Set();
  const adaylar = [];
  const ekle = (ilan, kume) => {
    const id = String(ilan?.id ?? '');
    if (!id || gorulen.has(id)) return;
    const zaman = Date.parse(ilan.applicationDeadline ?? '');
    const bitis = Number.isFinite(zaman) ? zaman : Infinity;
    if (bitis < simdi) return;
    gorulen.add(id);
    adaylar.push({ ilan, kume, uzak: sehirUyar(ilan, sehirler) ? 0 : 1, bitis, i: adaylar.length });
  };

  for (const ilan of sektorIlanlari ?? []) ekle(ilan, 0);
  for (const ilan of katalog ?? []) {
    if (sektorId && ilan?.alanIdleri?.includes(sektorId)) ekle(ilan, 0);
    else {
      const skor = alan ? bolumSkoru(ilan, alan) : 0;
      if (skor >= (sektorId ? 3 : 2)) ekle(ilan, 4 - skor);
    }
  }
  adaylar.sort((a, b) => a.kume - b.kume || a.uzak - b.uzak || (a.bitis === b.bitis ? 0 : a.bitis - b.bitis) || a.i - b.i);
  /* Şirket anahtarı ad: sunucu satırı kimlik taşımıyor, katalog taşıyor; aynı şirket iki kez sayılmasın. */
  return sirketBasinaSinirla(adaylar, undefined, (x) => ({ companyName: x.ilan.companyName }))
    .slice(0, enCok)
    .map((x) => x.ilan);
}
