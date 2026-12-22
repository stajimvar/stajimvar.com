/**
 * /staj-ilanlari MASAÜSTÜ DÜZENİNİN SAF HESAPLARI (22 Aralık 2026)
 *
 * Sağ sütundaki "Öne Çıkan Şirketler" ve "Yaklaşan Son Başvurular", orta
 * sütundaki bölge haplarının sayıları ve ilan kartındaki "Yeni" rozeti.
 * Hepsi elde olan GERÇEK kayıtlardan; tahmin ya da yer tutucu yok. Bileşen
 * yalnız sonucu çiziyor, kural burada ve testli (tests/ilanlar-masaustu).
 */
import { calendarDay, daysUntilDeadline } from './opportunity-domain.mjs';
import { kisaTarihMetni } from './tarih.mjs';

/*
  "YENİ" = SON 7 GÜN. Şirket şeridindeki halka 24 saat kullanıyor (orada
  on şirketin onu da yedi günde yeni çıkıyordu ve halka ayırt etmiyordu);
  burada rozet tek bir ilanın kendi tarihini anlatıyor, şerit gibi bir
  karşılaştırma işi yok. Tarih `postedAt` = posted_at ?? created_at.
*/
export const YENI_ILAN_GUN = 7;

/*
  0-7 gün kala kırmızı (rose), gerisi nötr (slate) — ana sayfa kartının
  son başvuru çipiyle aynı sınır (#731, AnaSayfaVitrini.sonBasvuruCipi).
*/
export const SON_BASVURU_YAKIN_GUN = 7;

const GUN_MS = 24 * 60 * 60 * 1000;

/** İlan son 7 günde mi eklendi; tarih yok ya da bozuksa hayır. */
export function yeniIlanMi(postedAt, simdi = new Date()) {
  if (!postedAt) return false;
  const ms = new Date(postedAt).getTime();
  if (Number.isNaN(ms)) return false;
  const fark = simdi.getTime() - ms;
  /* İleri tarihli damga (saat sapması) bugün eklenmiş sayılıyor. */
  return fark < YENI_ILAN_GUN * GUN_MS;
}

/**
 * En çok ilanı olan şirketler. `ilanlar` yüklü katalog; sayı ancak bütün
 * sayfalar eldeyken kesin, o yüzden çağıran taraf `tumuYuklendi` değilse
 * çağırmıyor. Eşitlikte ad sırası: sonuç her çizimde aynı.
 */
export function oneCikanSirketler(ilanlar, adet = 4) {
  const harita = new Map();
  for (const ilan of ilanlar) {
    const ad = typeof ilan?.companyName === 'string' ? ilan.companyName.trim() : '';
    if (!ad) continue;
    const mevcut = harita.get(ad) ?? { ad, logo: undefined, adet: 0 };
    mevcut.adet += 1;
    if (!mevcut.logo && ilan.companyLogo) mevcut.logo = ilan.companyLogo;
    harita.set(ad, mevcut);
  }
  return [...harita.values()]
    .sort((a, b) => b.adet - a.adet || a.ad.localeCompare(b.ad, 'tr'))
    .slice(0, adet);
}

/**
 * Son başvurusu bugün ya da sonra olan en yakın ilanlar. Geçmiş tarihli
 * ilan listeye girmiyor (daysUntilDeadline geçmişi 0'a kırpıyor; "bugün
 * bitiyor" gibi görünmesin diye takvim günü ayrıca karşılaştırılıyor).
 * Gün/ay kutusu `kisaTarihMetni` ("30 Ara") parçalarından — elle tarih
 * biçimlendirme yok.
 */
export function yaklasanSonBasvurular(ilanlar, simdi = new Date(), adet = 3) {
  const bugun = calendarDay(simdi);
  if (bugun == null) return [];
  return ilanlar
    .map((ilan) => ({ ilan, gun: calendarDay(ilan?.applicationDeadline) }))
    .filter((x) => x.gun != null && x.gun >= bugun)
    .sort((a, b) => a.gun - b.gun || String(a.ilan.title ?? '').localeCompare(String(b.ilan.title ?? ''), 'tr'))
    .slice(0, adet)
    .map(({ ilan }) => {
      const [gunMetni = '', ayMetni = ''] = (kisaTarihMetni(ilan.applicationDeadline, { yil: false }) ?? '').split(' ');
      const kalan = daysUntilDeadline(ilan.applicationDeadline, simdi);
      return {
        ilan,
        gun: gunMetni,
        ay: ayMetni.toLocaleUpperCase('tr-TR'),
        yakin: kalan != null && kalan <= SON_BASVURU_YAKIN_GUN,
      };
    });
}

/*
  SON BAŞVURU SÜZGECİ — /staj-ilanlari sol paneli. "Belirtilmemiş" ayrı bir
  seçenek: tarihi yazmayan ilan hiçbir güne sokulmuyor, ama bulunabiliyor.
*/
export const SON_BASVURU_SECENEKLERI = /** @type {const} */ ([
  { id: '7', etiket: '7 gün içinde' },
  { id: '30', etiket: '30 gün içinde' },
  { id: 'yok', etiket: 'Tarih belirtilmemiş' },
]);

/**
 * İlan seçilen son başvuru aralığında mı. Süresi geçmiş ilan hiçbir güne
 * girmiyor: daysUntilDeadline geçmişi 0'a kırpıyor, o yüzden takvim günü
 * ayrıca karşılaştırılıyor. Bozuk tarih "belirtilmemiş" sayılıyor.
 */
export function sonBasvuruUyuyorMu(sonBasvuru, secim, simdi = new Date()) {
  if (secim === 'all') return true;
  const gun = sonBasvuru ? calendarDay(sonBasvuru) : null;
  if (secim === 'yok') return gun == null;
  const bugun = calendarDay(simdi);
  if (gun == null || bugun == null || gun < bugun) return false;
  return daysUntilDeadline(sonBasvuru, simdi) <= Number(secim);
}

/**
 * Bölge haplarındaki sayılar. Ülke dağılımı (`facets.countries`) sunucuda
 * bütün yayındaki ilanlardan, seçili ülkeden bağımsız sayılıyor; ülkesi
 * boş ilan o dağılımda yok. Bu yüzden:
 *   - Türkiye: dağılımdaki TR
 *   - Yurt Dışı: TR dışındaki ülkelerin toplamı
 *   - Tümü: ancak "Tümü" görünümündeyken sunucu toplamı (`catalogTotal`)
 *     kesin; başka görünümde ülkesiz ilanlar bilinmediği için sayı yok.
 * Başka bir daraltma (arama, süzgeç) varken bölge toplamı listeyle
 * çelişir; o durumda hiçbir hapta sayı yazılmıyor. Bilinmeyen sayı `null`.
 *
 * SEÇİLİ HAP LİSTEYLE AYNI SAYIYI SÖYLÜYOR: `seciliSayi` listenin "N ilan
 * bulundu" sayısı (kesinse). Verilirse seçili bölgenin hapı onu yazıyor;
 * hap ile başlık iki ayrı sayım yapıp ayrışmasın.
 */
export function bolgeSayilari({ countryFacets = [], catalogTotal, seciliBolge, daraltmaVar, seciliSayi = null }) {
  const bos = { tumu: null, turkiye: null, yurtdisi: null };
  if (daraltmaVar) return bos;
  const dagilim = Array.isArray(countryFacets) ? countryFacets : [];
  const tr = dagilim.find((u) => u.code === 'TR');
  const yurtdisi = dagilim.filter((u) => u.code !== 'TR').reduce((n, u) => n + (Number(u.count) || 0), 0);
  const sonuc = {
    tumu: seciliBolge === 'tumu' && Number.isFinite(catalogTotal) && catalogTotal >= 0 ? Math.trunc(catalogTotal) : null,
    turkiye: dagilim.length > 0 ? (tr ? Number(tr.count) || 0 : 0) : null,
    yurtdisi: dagilim.length > 0 ? yurtdisi : null,
  };
  if (seciliBolge && seciliBolge in sonuc && Number.isFinite(seciliSayi) && seciliSayi >= 0) {
    sonuc[seciliBolge] = Math.trunc(seciliSayi);
  }
  return sonuc;
}
