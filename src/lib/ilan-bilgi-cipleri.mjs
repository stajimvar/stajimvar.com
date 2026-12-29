/**
 * İLAN SAYFASI: BİLİNENLER ÇİP, BİLİNMEYENLER TEK SATIR (28 Aralık 2026)
 *
 * "Yazıyor / yazmıyor" kararı burada verilmiyor; karar şeridi
 * (lib/karar-seridi), staj türü (lib/staj-turu) ve editör özeti
 * (lib/ilan-editor-ozeti) ne diyorsa o. Burası yalnız topluyor: bir alan ya
 * çip oluyor ya "İlanda yazmayanlar" satırına giriyor, ikisi birden değil.
 *
 * Konum ve son başvuru çipini sayfa çiziyor (biri ülke rozetiyle, öteki
 * kalan günle); burada yalnız eksiklikleri yazılıyor.
 */

/*
  "YAZMIYOR" DEMEK İÇİN METNE DE BAKILIYOR

  Alan boş olabilir ama şirketin metninde yazıyordur: ölçülen örnekte metin
  "9 ay" diyordu, süre alanı boştu ve sayfa "süre yazmıyor" diyecekti.
  Metinde konuya değen bir söz varsa alan ne çip oluyor ne eksik sayılıyor;
  okuyucu metnin kendisine bakıyor.
*/
const METINDE = {
  son: /son başvuru|başvuru(lar)? tarihi|başvurular .{0,40}(kadar|sona er)|deadline|apply by/iu,
  ucret: /ücret|maaş|burs|ödeme|ödenek|harçlık|salary|stipend|\bpaid\b|allowance|\bTL\b|€|\bEUR\b/iu,
  calisma: /uzaktan|hibrit|ofis|yerinde|evden|remote|hybrid|on-?site|office/iu,
  sure: /\d+\s*([-–]\s*\d+\s*)?(ay|hafta|iş günü|gün|months?|weeks?|days?)(?![a-zçğıöşü]*\s+önce)|(bir|iki|üç|dört|beş|altı|dokuz|on iki)\s+(ay|hafta)|dönem boyunca/iu,
  zorunlu: /zorunlu|okul stajı|mandatory|compulsory/iu,
};

/* Beşinci bölümden sonrası çip sırasını uzatıyor; tamamı "İlgili rehber"de. */
export const EN_FAZLA_BOLUM_CIPI = 4;

/**
 * @param {object | null | undefined} ilan
 * @param {{ serit?: any[], editor?: any, bolumler?: { yol: string, ad: string }[], sonBasvuru?: string|null,
 *   ucret?: string|null, sure?: string|null, donem?: string|null,
 *   stajTuru?: { etiket: string, deger: string }[], sigorta?: string|null }} bilgi
 * @returns {{ cipler: { id: string, tur: string, metin: string }[], yazmayanlar: string[] }}
 */
export function ilanBilgileri(ilan, bilgi = {}) {
  if (!ilan) return { cipler: [], yazmayanlar: [] };
  const { serit = [], editor = null, bolumler = [], sonBasvuru, ucret, sure, donem, stajTuru = [], sigorta } = bilgi;
  const calisma = serit.find((x) => x.etiket === 'Çalışma şekli' && !x.yok)?.deger ?? null;
  const ucretYazisi = ucret || { ucretli: 'Ücretli', ucretsiz: 'Ücretsiz' }[editor?.ucret] || null;
  const zorunluBiliniyor = stajTuru.some((s) => s.etiket === 'Zorunlu staj');
  const zorunlu = zorunluBiliniyor
    ? null
    : { uygun: 'Zorunlu staj: Uygun', uygun_degil: 'Zorunlu staj: Uygun değil' }[editor?.zorunluStaj] ?? null;
  const bolumCipleri = [...new Map([...(editor?.bolumler ?? []), ...bolumler].map((b) => [b.yol, b])).values()];

  const cipler = [
    donem && { id: 'donem', tur: 'donem', metin: donem },
    calisma && { id: 'calisma', tur: 'calisma', metin: calisma },
    sure && { id: 'sure', tur: 'sure', metin: `Süre: ${sure}` },
    ucretYazisi && { id: 'ucret', tur: 'ucret', metin: ucretYazisi },
    ...stajTuru.map((s) => ({ id: s.etiket, tur: 'staj', metin: `${s.etiket}: ${s.deger}` })),
    zorunlu && { id: 'zorunlu', tur: 'staj', metin: zorunlu },
    sigorta && { id: 'sigorta', tur: 'staj', metin: sigorta.startsWith('Sigorta') ? sigorta : `Sigorta: ${sigorta}` },
    ilan.department && { id: 'departman', tur: 'departman', metin: ilan.department },
    ...bolumCipleri.slice(0, EN_FAZLA_BOLUM_CIPI).map((b) => ({ id: b.yol, tur: 'bolum', metin: b.ad })),
  ].filter(Boolean);

  const metin = [ilan.title, ilan.description].filter(Boolean).join('\n');
  const metindeYok = (konu) => !METINDE[konu].test(metin);
  const yazmayanlar = [
    !(ilan.city || ilan.il) && 'şehir',
    !(sonBasvuru || editor?.sonBasvuru) && metindeYok('son') && 'son başvuru tarihi',
    !ucretYazisi && metindeYok('ucret') && 'ücret',
    !calisma && metindeYok('calisma') && 'çalışma şekli',
    !sure && metindeYok('sure') && 'süre',
    !zorunluBiliniyor && !zorunlu && metindeYok('zorunlu') && 'zorunlu staj',
  ].filter(Boolean);

  return { cipler, yazmayanlar };
}
