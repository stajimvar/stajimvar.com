import { istanbulBugun } from './istanbul-bugun.mjs';
import { gorusmeOgrenciCumlesi, ogrenciDurumCumlesi } from './basvuru-durumu.mjs';

/**
 * ANA SAYFA "SENİN İÇİN" KUTUSU: hangi satırlar çizilecek (saf karar).
 *
 * Verisi olmayan satır dönmüyor; hiç satır yoksa boş dizi dönüyor ve ana
 * sayfa Duyurular'ı gösteriyor.
 *
 * "BÖLÜMÜNE UYGUN N YENİ İLAN" SATIRI YOK: ilan listesi `?gun=`'ü adresten
 * uygulamıyor, "Sana uygun" seçiminin adresi yok, `?bolum=` ise bölümü hiç
 * yazmayan ilanları da listeliyor. Satırdaki sayı ile açılan liste
 * tutmazdı.
 */

export const KAYITLI_ILAN_UFKU_GUN = 14;
/** İki kayıtlı ilan + bir başvuru: kutu Duyurular gibi en çok üç satır. */
export const KAYITLI_ILAN_SATIRI = 2;

/*
  Günün Istanbul karşılığı. Son gün Türkiye'de bitiyor; saatli gelen değeri
  baştan on harf kesmek, gece yarısına yakın UTC damgasında bir gün
  kaydırırdı. Saatsiz gün olduğu gibi okunuyor.
*/
function gunSirasi(deger) {
  if (!deger) return null;
  let gun = deger;
  if (typeof deger !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(deger)) {
    const an = new Date(deger);
    if (!Number.isFinite(an.getTime())) return null;
    gun = istanbulBugun(an);
  }
  const ms = Date.parse(`${gun}T00:00:00Z`);
  return Number.isFinite(ms) ? ms / 86_400_000 : null;
}

/** Son güne kalan gün; tarih yoksa ya da okunamıyorsa null, geçmişse eksi. */
export function kalanGun(sonTarih, simdi = new Date()) {
  const son = gunSirasi(sonTarih);
  return son === null ? null : son - gunSirasi(simdi);
}

/** Kaydedilen yayındaki ilanlardan son günü en yakın olanlar; ufuk dışındakiler yok. */
export function yaklasanKayitliIlanlar(ilanlar, kayitliIdler, simdi = new Date()) {
  const kayitli = new Set([...(kayitliIdler ?? [])].map(String));
  return (ilanlar ?? [])
    .filter((i) => kayitli.has(String(i.id)) && i.status === 'published')
    .map((ilan) => ({ ilan, kalan: kalanGun(ilan.sonTarih, simdi) }))
    .filter(({ kalan }) => kalan !== null && kalan >= 0 && kalan <= KAYITLI_ILAN_UFKU_GUN)
    /* Aynı günde bitenlerde kimlik: her açılışta aynı ilan görünsün. */
    .sort((a, b) => a.kalan - b.kalan || String(a.ilan.id).localeCompare(String(b.ilan.id)))
    .slice(0, KAYITLI_ILAN_SATIRI);
}

/*
  "Güncellendi" = DURUM değişti. `updatedAt` izin açıp kapatmada da
  oynadığı için ölçü değil; durumu hiç değişmemişse başvuru anı.
*/
const durumAni = (b) => Date.parse(b.statusChangedAt ?? b.appliedAt ?? '') || 0;

/** En son güncellenen SİTE İÇİ başvuru: dış başvurunun durumunu bilmiyoruz. */
export function sonSiteIciBasvuru(basvurular) {
  return (
    (basvurular ?? [])
      .filter((b) => b.applicationMethod === 'internal')
      .sort((a, b) => durumAni(b) - durumAni(a) || String(a.id).localeCompare(String(b.id)))[0] ?? null
  );
}

/**
 * @param {{ ilanlar: Array<{ id: string, title: string, status: string, sonTarih: string | null }>,
 *   kayitliIdler: Iterable<string>, basvurular: Array<any>, simdi?: Date }} g
 * @returns {Array<{ tur: 'kayitli' | 'basvuru', baslik: string, alt: string, ilan: { id: string, title: string } | null }>}
 */
export function seninIcinSatirlari({ ilanlar, kayitliIdler, basvurular, simdi = new Date() }) {
  const satirlar = [];
  for (const kayitli of yaklasanKayitliIlanlar(ilanlar, kayitliIdler, simdi)) {
    satirlar.push({
      tur: 'kayitli',
      baslik: kayitli.ilan.title,
      alt: `Kaydettin · ${kayitli.kalan === 0 ? 'Bugün son gün' : `${kayitli.kalan} gün kaldı`}`,
      ilan: kayitli.ilan,
    });
  }
  const basvuru = sonSiteIciBasvuru(basvurular);
  if (basvuru) {
    const ilan = (ilanlar ?? []).find((i) => String(i.id) === String(basvuru.listingId));
    satirlar.push({
      tur: 'basvuru',
      /* İlan artık okunamıyorsa Başvurularım ekranındaki yedek adın aynısı. */
      baslik: ilan?.title || 'Staj Başvurusu',
      alt:
        basvuru.status === 'interview_scheduled'
          ? gorusmeOgrenciCumlesi(basvuru.interviewResponse)
          : ogrenciDurumCumlesi(basvuru.status),
      ilan: null,
    });
  }
  return satirlar;
}
