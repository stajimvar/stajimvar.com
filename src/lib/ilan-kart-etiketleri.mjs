/**
 * ANA SAYFA İLAN KARTI — ETİKET KURALLARI (23 Aralık 2026)
 *
 * Kartta gördüğümüz her etiket ilanın kendi kaydından geliyor; koşulu
 * tutmayan etiket hiç çizilmiyor. Kural burada ve testli
 * (tests/ilan-kart-etiketleri), bileşen yalnız sonucu çiziyor.
 */
import { basvuruYolu } from './basvuru-yolu.mjs';
import { calendarDay, daysUntilDeadline } from './opportunity-domain.mjs';
import { SON_BASVURU_YAKIN_GUN, yeniIlanMi } from './ilanlar-yan-sutun.mjs';
import { istanbulBugun } from './istanbul-bugun.mjs';
import { kisaTarihMetni, tarihMetni } from './tarih.mjs';

/* Bundan uzağı "372 gün kaldı" diye saymak bilgi değil; tarih hapı yetiyor.
   /staj-ilanlari süzgecindeki "30 gün içinde" seçeneğiyle aynı pencere. */
export const KALAN_GUN_PENCERESI = 30;

/* /staj-ilanlari'daki "yüksek uyum" süzgeciyle aynı eşik (matchesCategory). */
export const SANA_UYGUN_ESIGI = 80;

/*
  BAŞVURU SAYISI ANCAK 10'U GEÇİNCE (23 Aralık 2026, kullanıcı kararı):
  "2 başvuru" ilanı ilgisiz gösteriyor. 10 dahil değil, 11'de başlıyor.
  Yalnız herkese açık yüzey; işveren paneli gerçek sayıyı hep görüyor.
*/
export const BASVURU_SAYISI_ESIGI = 10;

/**
 * Yan kutudaki son gün. Yıl yalnız içinde bulunulan yıldan (İstanbul)
 * farklıysa: 21 Aralık 2027'de biten ilan 27 Aralık 2026'da "21 Aralık"
 * görünüyor, geçmiş sanılıyordu.
 */
export function sonGunMetni(sonBasvuru, bugun = istanbulBugun()) {
  const tam = tarihMetni(sonBasvuru);
  return tam?.endsWith(` ${bugun.slice(0, 4)}`) ? tarihMetni(sonBasvuru, { yil: false }) : tam;
}

/** Herkese gösterilecek başvuru sayısı ya da null. */
export function gosterilecekBasvuru(adet) {
  return Number.isFinite(adet) && adet > BASVURU_SAYISI_ESIGI ? adet : null;
}

/**
 * Öğrenci bu ilana StajımVar üzerinden başvurdu mu.
 *
 * Yalnız kendi başvuru kaydından. Geri çekilen başvuru sayılmıyor; dış
 * ilanda kayıt öğrencinin takip notu, başvuru değil (ListingPage ile aynı
 * koşul). Liste yüklenirken ya da okunamazsa boş geliyor: etiket yok.
 */
export function basvurulduMu(ilan, ogrenciId, basvurular) {
  if (!ogrenciId || !basvurular?.length || basvuruYolu(ilan).anaEylem !== 'platform-ici') return false;
  return basvurular.some((b) => b.listingId === ilan.id && b.studentId === ogrenciId && b.status !== 'withdrawn');
}

/* Üçüncü etiket 320 px'te ikinci satıra iniyor ve başlığın önüne geçiyor. */
export const EN_FAZLA_ETIKET = 2;

/**
 * Son başvurunun metni ve kalan günü (İstanbul takvim günü).
 *
 * Yıl, son başvuru bu takvim yılında değilse yazılıyor: 21 Aralık 2026'da
 * "21 Ara 2027" ilanı yılsız görününce bugün bitiyor sanılmıştı (#731).
 * Geçmiş tarih ayrıca eleniyor: daysUntilDeadline geçmişi 0'a kırpıyor,
 * süzülmezse kapanmış ilan "Bugün son gün!" derdi.
 */
export function sonBasvuruDurumu(sonBasvuru, simdi = new Date()) {
  if (!sonBasvuru) return null;
  const sonGun = calendarDay(sonBasvuru);
  const bugun = calendarDay(simdi);
  if (sonGun == null || bugun == null) return null;
  const ayniYil = new Date(sonGun).getUTCFullYear() === new Date(bugun).getUTCFullYear();
  const metin = kisaTarihMetni(sonBasvuru, { yil: !ayniYil });
  if (!metin) return null;
  const kalan = sonGun < bugun ? null : daysUntilDeadline(sonBasvuru, simdi);
  const yakin = kalan != null && kalan <= SON_BASVURU_YAKIN_GUN;
  let kalanMetni = null;
  if (kalan === 0) kalanMetni = 'Bugün son gün!';
  else if (kalan != null && kalan <= KALAN_GUN_PENCERESI) kalanMetni = `${kalan} gün kaldı`;
  return { metin, yakin, kalanMetni, bugun: kalan === 0 };
}

/**
 * Gösterilecek uyum yüzdesi ya da null.
 *
 * Yetenek listesi boş profilde ve şart yazmayan ilanda puan konum ve
 * varsayılanlardan oluşurdu; ikisinde de "sana uygun" denmiyor.
 */
export function gosterilecekUyum(ogrenci, ilan, hesapla) {
  if (!ogrenci?.id || !ogrenci.skills?.length || !ilan?.requiredSkills?.length) return null;
  const sonuc = hesapla(ogrenci, ilan);
  return sonuc.isScorable && sonuc.overallScore >= SANA_UYGUN_ESIGI ? sonuc.overallScore : null;
}

/**
 * Karttaki etiketler, önem sırasıyla, en fazla iki.
 *
 * "Uzaktan" yok: çalışma şekli hapında zaten yazıyor. "Uzun Dönem" ilanın
 * türünden ya da işverenin seçtiği dönemden; serbest `duration` metni
 * ("90 iş günü", "3-12 ay") yorumlanmıyor. Uyum da etiket değil: kartın
 * altındaki "Sana Uygunluk" çubuğu aynı şeyi yüzdesiyle söylüyor.
 *
 * `haric`: yüzeyin çizmediği etiketler. Sınırdan ÖNCE eleniyor; yoksa
 * çizilmeyen etiket yer kaplayıp "Uzun Dönem"i düşürürdü.
 */
export function ilanEtiketleri(ilan, { simdi = new Date(), haric = [] } = {}) {
  const etiketler = [];
  if (ilan.featured === true) etiketler.push({ id: 'one-cikan', etiket: 'Öne Çıkan' });
  if (sonBasvuruDurumu(ilan.applicationDeadline, simdi)?.yakin) etiketler.push({ id: 'son-cagri', etiket: 'Son Çağrı' });
  if (yeniIlanMi(ilan.postedAt, simdi)) etiketler.push({ id: 'yeni', etiket: 'Yeni' });
  if (ilan.ilanTipi === 'uzun_donem' || ilan.term === 'Long-term 2026') etiketler.push({ id: 'uzun-donem', etiket: 'Uzun Dönem' });
  return etiketler.filter((e) => !haric.includes(e.id)).slice(0, EN_FAZLA_ETIKET);
}
