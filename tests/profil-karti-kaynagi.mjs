/**
 * `/cv` kartının DAR hâlinin kaynağı.
 *
 * Kart 28 Aralık 2026'da üç sütunlu masaüstü için ikinci bir yerleşim aldı:
 * sınıflar `duzen(ortakKalıp, genişHâl)` ile seçiliyor. Ortak kalıp
 * testleri (kart = ziyaretçi profili = şirket) ilk değeri ölçmeye devam
 * ediyor; o değer 1440 pikselin altındaki kartın kendisi.
 */
const DEGER = String.raw`(?:'[^']*'|\x60[^\x60]*\x60)`;
export const darHali = (kaynak) =>
  kaynak.replace(new RegExp(String.raw`duzen\(\s*((?:[^,'\x60()]|${DEGER})+),\s*${DEGER},?\s*\)`, 'g'), '$1');
