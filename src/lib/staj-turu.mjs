/**
 * STAJ TÜRÜ KABULÜ — GÖSTERİM KARARI
 *
 * `mandatoryStajAccepted` ve `voluntaryStajAccepted` BİRBİRİNİ
 * DIŞLAMIYOR: bir ilan hem zorunlu hem gönüllü staj kabul edebilir.
 * Ölçüldü (14 Eylül 2026, üretim): 175 ilanın 122'sinde ikisi de true.
 *
 * Bir ara gönüllü rozetini yalnız zorunlu YOKKEN çiziyordum; o kural
 * 122 ilanda gönüllü bilgisini gizliyordu — gönüllü staj arayan
 * öğrenciye uygun ilanı saklamak.
 *
 * ÜÇ DEĞER, DÖRT HÂL
 *   ikisi true       "Zorunlu ve gönüllü"  (tek kompakt rozet)
 *   yalnız biri true o rozet
 *   açık RET (false) "… kabul etmiyor"     (false GERÇEK bilgi)
 *   ikisi null       rozet YOK
 *
 * Ayrı dosya olmasının sebebi test: kart ve detay aynı kararı
 * kullanıyor ve kural React ağacı kurmadan sınanabilmeli.
 */

/**
 * Kart için tek satırlık rozet metni. Gösterilecek bir şey yoksa `null`.
 *
 * KOMPAKT: iki ayrı rozet yerine tek metin, çünkü kartın rozet şeridi
 * zaten uyum/ücret/sigorta/kaynak taşıyor ve dördüncü bir rozet 375
 * pikselde satırı ikiye katlıyor. Ayrıntı detay sayfasında.
 */
export function stajTuruRozeti(ilan) {
  const z = ilan?.mandatoryStajAccepted ?? null;
  const g = ilan?.voluntaryStajAccepted ?? null;

  if (z === true && g === true) return 'Zorunlu ve gönüllü staj';
  if (z === true) return 'Zorunlu Staj (SGK)';
  if (g === true) return 'Gönüllü staj';

  /*
    AÇIK RET DE BİLGİ — ama yalnız tek taraf biliniyorsa yazılıyor.
    İkisi de false ise "staj kabul etmiyor" demek gerekirdi ve öyle bir
    ilanın listede olmaması lazım; o hâli rozete çevirmek yanlış yerde
    bir iddia olurdu.
  */
  if (z === false && g === null) return 'Zorunlu staj kabul etmiyor';
  if (g === false && z === null) return 'Gönüllü staj kabul etmiyor';

  return null;
}

/**
 * Detay sayfası için: BİLİNEN İKİ BİLGİ DE AÇIKÇA.
 *
 * Kartta yer yok, detayda var. Her bilinen alan kendi satırında —
 * kompakt birleştirme burada bilgi kaybı olurdu.
 *
 * @returns {Array<{etiket: string, deger: string}>}
 */
export function stajTuruSatirlari(ilan) {
  const satirlar = [];
  const z = ilan?.mandatoryStajAccepted ?? null;
  const g = ilan?.voluntaryStajAccepted ?? null;

  if (z !== null) {
    satirlar.push({
      etiket: 'Zorunlu staj',
      deger: z ? 'Kabul ediliyor' : 'Kabul edilmiyor',
    });
  }
  if (g !== null) {
    satirlar.push({
      etiket: 'Gönüllü staj',
      deger: g ? 'Kabul ediliyor' : 'Kabul edilmiyor',
    });
  }
  return satirlar;
}

/**
 * SİGORTAYI SAĞLAYAN TARAF — okunabilir ad.
 *
 * `undefined`/`null` (kaynak söylemiyor) hiçbir şey döndürmüyor.
 * `'yok'` DÖNDÜRÜYOR: o kaynağın açık beyanı ve öğrenci için gerçek
 * bilgi — bilinmeyeni "sigortasız" göstermekle karıştırılmamalı.
 */
export function sigortaMetni(saglayici) {
  switch (saglayici) {
    case 'isveren':
      return 'İşveren sağlıyor';
    case 'universite':
      return 'Üniversite sağlıyor';
    case 'aday':
      return 'Adayın kendisi sağlıyor';
    case 'yok':
      return 'Sigorta yok';
    default:
      return null;
  }
}

/**
 * ÜCRET METNİ — ÜÇ DEĞER
 *
 *   true  tutar varsa tutar, yoksa "Ücretli"
 *   false "Ücretsiz" (kaynağın açık beyanı)
 *   null  gösterilmiyor
 */
export function ucretMetniHesapla(stipend) {
  const odenir = stipend?.isPaid ?? null;
  if (odenir === true) return stipend?.amountText?.trim() || 'Ücretli';
  if (odenir === false) return 'Ücretsiz';
  return null;
}

/**
 * DÖNEM ETİKETİ — ENUM DEĞERİ EKRANA SIZMASIN
 *
 * Ölçüldü (canlı, 14 Eylül 2026): detay sayfasında "DÖNEM: All Year"
 * yazıyordu. `listing_term` şema enum'ı ("Summer 2026",
 * "Long-term 2026", "All Year") ve ham hâliyle Türkçe bir arayüze
 * İngilizce bir teknik değer basıyordu.
 *
 * Tanınmayan değer OLDUĞU GİBİ dönüyor: uydurma bir çeviri üretmek,
 * yeni bir dönem değeri eklendiğinde onu sessizce yanlış göstermek
 * olurdu.
 */
export function donemEtiketi(term) {
  const ham = (term || '').trim();
  if (!ham) return null;
  const sozluk = {
    'Summer 2026': 'Yaz 2026',
    'Fall 2026': 'Güz 2026',
    'Long-term 2026': 'Uzun dönem 2026',
    'All Year': 'Yıl boyu',
  };
  return sozluk[ham] ?? ham;
}

/**
 * KAYNAKTA YAZAN DÖNEM (30 Kasım 2026)
 *
 * `term` sütununun varsayılanı 'All Year' ve otomasyon onu hiç
 * doldurmuyor; şirket formu da dönem SORMUYOR — "zorunlu/gönüllü"
 * seçilince 'All Year' kendiliğinden yazılıyor (lib/ilan-formu). Yani
 * 'All Year' hiçbir ilanda kaynağın söylediği bir şey değil: dönem
 * sayılmıyor. Varsayılan dışı bir değer ('Summer 2026', 'Long-term
 * 2026'...) biri onu bilerek seçtiği için dönem.
 *
 * @param {{ term?: string|null }} ilan
 * @returns {string|null}
 */
export function kaynaktakiDonem(ilan) {
  const term = String(ilan?.term ?? '').trim();
  if (!term || term === 'All Year') return null;
  return donemEtiketi(term);
}

/**
 * Dönemin bittiği gün (YYYY-AA-GG): "Summer 2026" → 2026-09-30,
 * "Fall/Long-term 2026" → 2026-12-31. Tanınmazsa null (bitmiş sayılmaz).
 * Veritabanındaki `ilan_sayaclari().donemler` aynı tarihleri kullanıyor.
 */
export function donemBitisi(term) {
  const m = String(term ?? '').trim().match(/^(Summer|Fall|Long-term) (\d{4})$/);
  if (!m) return null;
  return m[1] === 'Summer' ? `${m[2]}-09-30` : `${m[2]}-12-31`;
}

/**
 * AÇIK DÖNEM — süzgeç ve ana sayfa formu için (30 Kasım 2026).
 *
 * "Yaz 2026" Kasım 2026'da açık bir dönem değil. Dönemi geçmiş ilan, son
 * başvurusu kaynakta GELECEKTE yazmıyorsa seçenek olarak çıkmıyor (ilan
 * yine listede; ilan sayfası kaynaktaki dönemi yazıyor).
 *
 * @param {{ term?: string|null, application_deadline?: string|null, applicationDeadline?: string|null }} ilan
 * @param {string} bugun YYYY-AA-GG (Europe/Istanbul)
 */
export function acikDonem(ilan, bugun) {
  const d = kaynaktakiDonem(ilan);
  if (!d) return null;
  const bitis = donemBitisi(ilan?.term);
  if (!bitis || bitis >= bugun) return d;
  const son = String(ilan?.application_deadline ?? ilan?.applicationDeadline ?? '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(son) && son >= bugun ? d : null;
}

/** Türkiye takvim günü (YYYY-AA-GG); Türkiye 2016'dan beri sabit UTC+3. */
export function bugunIstanbul(simdi = Date.now()) {
  return new Date(simdi + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

/** Dönem kaynakta yoksa yazılan cümle — tek yerde. */
export const DONEM_YOK = 'Dönem kaynakta yok';
