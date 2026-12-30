import { SITE_ICI_BASVURU_ACIK } from './acik-site.mjs';
import { kararSeridi } from './karar-seridi.mjs';

/**
 * KISA AÇIKLAMALI İLANA ÖZET (6 Aralık 2026)
 *
 * Taranan ilanların bir kısmı kaynaktan metinsiz geliyor (yayındaki 281
 * ilanın 95'inde açıklama 200 karakterden kısa, 55'inde hiç yok). Yönetici
 * kararı: silmeden UZATMAK; ama sayfaya tek tek girmeden.
 *
 * Bu yüzden özet yalnız ELİMİZDEKİ bilgiden kuruluyor: ilan başlığı,
 * şirket, karar şeridindeki değerler (son başvuru, şehir, çalışma şekli,
 * ücret — yalnız ilanda açık yazanlar), süre, başvuru yolu ve şirket
 * tanıtımı. Görev ya da aranan nitelik UYDURULMUYOR: metin "ayrıntılar
 * şirketin sayfasında" diyor. Sayfada ayrı bir bölüm olarak, StajımVar'ın
 * hazırladığı yazarak çiziliyor; şirketin metniymiş gibi sunulmuyor.
 *
 * Kaynak gerçek metni getirdiğinde (200+ karakter) özet kendiliğinden
 * çizilmiyor. Tarayıcıdaki sayfa ve ilk HTML aynı fonksiyonu kullanıyor.
 */

export const KISA_ACIKLAMA_SINIRI = 200;
const TANITIM_EN_FAZLA = 420;

const duz = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();

/** Açıklama özet gerektirecek kadar kısa mı (kalite kuralıyla aynı eşik). */
export function kisaAciklamaMi(aciklama) {
  return duz(aciklama).length < KISA_ACIKLAMA_SINIRI;
}

function kisalt(metin, sinir) {
  const m = duz(metin);
  if (m.length <= sinir) return m;
  const kes = m.slice(0, sinir);
  const nokta = kes.lastIndexOf('. ');
  return nokta > sinir * 0.5 ? kes.slice(0, nokta + 1) : `${kes.slice(0, kes.lastIndexOf(' '))}…`;
}

/**
 * Özet paragrafları (düz metin). Kısa olmayan ilanda boş dizi.
 * @param {object} ilan  ListingPage (camelCase) ya da ön render (snake_case) biçimi
 * @param {{ ad?: string, tanitim?: string, sektor?: string }} sirket
 * @param {{ harici?: boolean }} secenek  başvuru şirketin sayfasından mı
 * @returns {string[]}
 */
export function ilanOzeti(ilan, sirket = {}, secenek = {}) {
  if (!ilan || !kisaAciklamaMi(ilan.description)) return [];
  const baslik = duz(ilan.title);
  const ad = duz(sirket.ad);
  if (!baslik) return [];

  const serit = kararSeridi(ilan);
  const deger = (etiket) => serit.find((x) => x.etiket === etiket && !x.yok)?.deger ?? null;
  const sehir = deger('Şehir');
  const calisma = deger('Çalışma şekli');
  const son = deger('Son başvuru');
  const ucret = deger('Ücret');
  const sure = duz(ilan.duration);

  const p = [];
  p.push(ad ? `“${baslik}”, ${ad} tarafından yayımlanan bir staj ilanıdır.` : `“${baslik}” bir staj ilanıdır.`);

  const bilgiler = [
    sehir && `Konum: ${sehir}.`,
    calisma && `Çalışma şekli: ${calisma.toLocaleLowerCase('tr-TR')}.`,
    sure && `Süre: ${sure}.`,
    ucret && `Ücret: ${ucret}.`,
    son ? `Son başvuru tarihi: ${son}.` : 'İlanda son başvuru tarihi yazmıyor.',
  ].filter(Boolean);
  p.push(bilgiler.join(' '));

  p.push(
    secenek.harici
      ? 'Başvurular şirketin kendi kariyer sayfasından alınıyor. Görev tanımı, aranan nitelikler ve başvuru adımları ilanın şirketteki sayfasında yazıyor; başvurmadan önce oradan okumanı öneririz.'
      : SITE_ICI_BASVURU_ACIK
        ? 'Başvuru StajımVar üzerinden alınıyor.'
        : 'StajımVar üzerinden başvuru alınmıyor.',
  );

  const tanitim = duz(sirket.tanitim);
  if (ad && tanitim) p.push(`${ad} hakkında: ${kisalt(tanitim, TANITIM_EN_FAZLA)}`);
  else if (ad && duz(sirket.sektor)) p.push(`${ad}, ${duz(sirket.sektor).toLocaleLowerCase('tr-TR')} alanında faaliyet gösteriyor.`);

  return p;
}

/** Bölüm altındaki not: kim hazırladı, ne değil. */
export const OZET_NOTU =
  'Bu özet, ilanın kaynakta kısa ya da boş olan açıklaması yerine StajımVar tarafından ilanın bilgilerinden hazırlandı; şirketin ilan metni değildir.';
