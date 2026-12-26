/**
 * 2027 STAJ SEZONU RAPORU (26 Aralık 2026) — /staj-sezonu-2027
 *
 * Basına ve kariyer merkezlerine verilebilecek, her sayısı bir kaynağa
 * dayanan kısa rapor. İki veri kaynağı var, ikisi de kodda:
 *
 *   - data/stajSezonu2027.ts: 27 büyük staj programının rapor günündeki
 *     başvuru dönemi (staj takviminden dondurulmuş kopya, her tarih
 *     kaynağına bağlı).
 *   - lib/asgari-ucret.mjs: 2027 ve 2026 net asgari ücret (Resmî Gazete).
 *
 * SAYILAR DONDURULMUŞ: Bir gazeteci "27 programın 16'sı" diye yazdığında
 * sayfa ertesi ay başka sayı göstermemeli. Bu yüzden veri de durum da rapor
 * gününe sabit; güncel durum /staj-takvimi'de. Cümlelerdeki Türkçe ekler
 * ('sı, 'ye) bu sabit sayılara göre yazıldı; testler sayıları kilitliyor.
 * Ön render ve sayfa bileşeni aynı işlevleri çağırıyor.
 *
 * DÜRÜSTLÜK KURALLARI
 *   - Bir programın 2027 tarihi henüz yoksa önceki dönemin tarihi
 *     kullanılıyor; rapor bunu her bulguda söylüyor ("son başvuru
 *     dönemlerine göre").
 *   - Kapanış ayları sezona göre sıralanıyor (Ekim → Eylül): Aralık 2026'da
 *     kapanan bir 2027 programı ile Mart 2026'da kapanan bir önceki dönem
 *     programı aynı sezonun farklı ayları sayılıyor.
 *   - StajımVar'daki ilan sayıları (Baykar tek başına Türkiye ilanlarının
 *     yarısı) Türkiye geneli için temsilî değil; raporda oran olarak
 *     kullanılmıyor.
 */
import { NET_KURUS, ONCEKI, YIL, ORAN, KAYNAK } from './asgari-ucret.mjs';
import { tarihMetni } from './tarih.mjs';

export const RAPOR_TARIHI = '2026-12-26';
export const RAPOR_YOLU = '/staj-sezonu-2027';
export const RAPOR_BASLIGI = '2027 staj sezonu raporu: başvurular ne zaman kapanıyor, staj ücreti ne kadar | StajımVar';
export const RAPOR_H1 = '2027 staj sezonu raporu';

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

/** Ayın sezondaki sırası: Ekim 1, Kasım 2, … Eylül 12. */
function sezonSirasi(ay) {
  return ((ay - 10 + 12) % 12) + 1;
}

/**
 * Takvim kaydından raporun dönemi: 2027 varsa o, yoksa önceki. Dondurulmuş
 * veri (data/stajSezonu2027.ts) bu kuralla üretildi.
 */
export function raporDonemi(kayit) {
  const d = kayit.donem2027 ?? kayit.oncekiDonem;
  if (!d?.kapanis) return null;
  return {
    slug: kayit.slug,
    isveren: kayit.isveren,
    program: kayit.program,
    ...(d.acilis ? { acilis: d.acilis } : {}),
    kapanis: d.kapanis,
    yil2027: Boolean(kayit.donem2027),
    kaynak: d.kaynak,
  };
}

/** Rapor günündeki durum (dondurulmuş dönemden). */
function durum(d, tarih) {
  if (!d.yil2027) return 'duyurulmadi';
  if (d.kapanis < tarih) return 'kapandi';
  if (d.acilis && d.acilis > tarih) return 'yakinda';
  return 'acik';
}

/** İki ISO tarih arasındaki gün sayısı (ikisi de dahil). */
export function gunFarki(a, b) {
  const g = (t) => Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10));
  return Math.round((g(b) - g(a)) / 86_400_000) + 1;
}

function ortanca(sayilar) {
  const s = [...sayilar].sort((x, y) => x - y);
  if (!s.length) return null;
  const o = Math.floor(s.length / 2);
  return s.length % 2 ? s[o] : Math.round((s[o - 1] + s[o]) / 2);
}

/** Kuruş → "10.956,33 TL". */
export function tlMetni(kurus) {
  return (kurus / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
}

/** Net asgari ücretten staj alt sınırı (kuruş). */
export function altSinirKurus(netKurus, oran) {
  return Math.round((netKurus * oran) / 100);
}

/** Staj ücreti alt sınırları: 2027, önceki yıl ve artış yüzdesi (bir ondalık). */
export function ucretBulgusu() {
  const satir = (oran) => {
    const yeni = altSinirKurus(NET_KURUS, oran);
    const eski = altSinirKurus(ONCEKI.netKurus, oran);
    return { oran, yeni, eski, artis: Math.round(((yeni - eski) / eski) * 1000) / 10 };
  };
  return { yil: YIL, oncekiYil: ONCEKI.yil, buyuk: satir(ORAN.buyukIsyeri), kucuk: satir(ORAN.kucukIsyeri) };
}

/**
 * Takvim bulguları, rapor gününe göre.
 * @param {Array<{slug:string,isveren:string,program:string,acilis?:string,kapanis:string,yil2027:boolean}>} donemler
 */
export function takvimBulgulari(donemler, tarih = RAPOR_TARIHI) {
  const kapanisAyi = (d) => +d.kapanis.slice(5, 7);
  const sezonIcinde = (sonAy) => donemler.filter((d) => sezonSirasi(kapanisAyi(d)) <= sezonSirasi(sonAy)).length;

  const ayDagilimi = [];
  for (let s = 1; s <= 12; s++) {
    const ay = ((s + 8) % 12) + 1;
    const adet = donemler.filter((d) => kapanisAyi(d) === ay).length;
    if (adet) ayDagilimi.push({ ay: AYLAR[ay - 1], adet });
  }

  const pencereler = donemler.filter((d) => d.acilis).map((d) => gunFarki(d.acilis, d.kapanis));
  const durumlar = donemler.map((d) => durum(d, tarih));
  return {
    tarih,
    toplam: donemler.length,
    yil2027Bilinen: donemler.filter((d) => d.yil2027).length,
    martSonunaKadar: sezonIcinde(3),
    nisanSonunaKadar: sezonIcinde(4),
    ayDagilimi,
    pencereBilinen: pencereler.length,
    ortancaPencere: ortanca(pencereler),
    dortHaftadanKisa: pencereler.filter((g) => g < 28).length,
    enKisaPencere: pencereler.length ? Math.min(...pencereler) : null,
    acik: durumlar.filter((d) => d === 'acik').length,
    kapandi: durumlar.filter((d) => d === 'kapandi').length,
    ocaktaKapanan: donemler
      .filter((d) => durum(d, tarih) === 'acik' && d.kapanis.slice(5, 7) === '01')
      .sort((a, b) => a.kapanis.localeCompare(b.kapanis))
      .map((d) => ({ isveren: d.isveren, program: d.program, kapanis: d.kapanis })),
  };
}

const yuzdeMetni = (x) => '%' + String(x).replace('.', ',');

/** Raporun başlık bulguları: sayfa, ön render ve basın bülteni aynı cümleleri kullanıyor. */
export function anaBulgular(donemler) {
  const t = takvimBulgulari(donemler);
  const u = ucretBulgusu();
  return [
    `StajımVar staj takvimindeki ${t.toplam} büyük staj programının ${t.martSonunaKadar}'sı, son başvuru dönemlerine göre başvuruyu Mart sonuna kadar kapatıyor; Nisan sonunda bu sayı ${t.nisanSonunaKadar}'ye çıkıyor.`,
    `Başvuru günleri belli olan ${t.pencereBilinen} programın yarısında başvuru en fazla ${t.ortancaPencere} gün açık kalıyor; ${t.dortHaftadanKisa} programda dört haftadan kısa, en kısası ${t.enKisaPencere} gün.`,
    `${tarihMetni(t.tarih)} itibarıyla ${t.kapandi} programın 2027 başvurusu kapanmıştı, ${t.acik} program başvuru alıyordu.`,
    `Zorunlu stajda ödenmesi gereken en düşük ücret ${u.yil}'de ${tlMetni(u.buyuk.yeni)} (20 ve üzeri çalışanı olan işyeri) ve ${tlMetni(u.kucuk.yeni)} (20'den az çalışanı olan işyeri). ${u.oncekiYil} yılına göre artış ${yuzdeMetni(u.buyuk.artis)}.`,
  ];
}

/** Meta açıklama ve giriş cümlesi. */
export function raporOzetCumlesi(donemler) {
  const t = takvimBulgulari(donemler);
  const u = ucretBulgusu();
  return `${t.toplam} büyük staj programının ${t.martSonunaKadar}'sı başvuruyu Mart sonuna kadar kapatıyor. Zorunlu stajda en düşük ücret ${u.yil}'de ${tlMetni(u.buyuk.yeni)}.`;
}

export function kapanisAciklamasi(t) {
  return `${t.toplam} programın son başvuru dönemine göre başvurunun kapandığı ay, sezon sırasıyla (Ekim’den Eylül’e). ${t.yil2027Bilinen} programda 2027 tarihi, diğerlerinde önceki dönemin tarihi kullanıldı.`;
}

export function ucretAciklamasi() {
  return `Zorunlu staj yapan öğrenciye işyeri en az net asgari ücretin %${ORAN.buyukIsyeri}’unu (20 ve üzeri çalışan) ya da %${ORAN.kucukIsyeri}’ini (20’den az çalışan) ödemek zorunda. Stajını kendi okulunda ya da üniversitesinde yapan öğrenci bu kuralın kapsamı dışında.`;
}

/** Ücret tablosu satırları. */
export function ucretSatirlari() {
  const u = ucretBulgusu();
  return [
    { etiket: '20 ve üzeri çalışan', yeni: tlMetni(u.buyuk.yeni), eski: tlMetni(u.buyuk.eski) },
    { etiket: '20’den az çalışan', yeni: tlMetni(u.kucuk.yeni), eski: tlMetni(u.kucuk.eski) },
  ];
}

export const RAPOR_YONTEMI = [
  'Takvim bulguları, StajımVar staj takvimindeki 27 büyük staj programının en son başvuru döneminden hesaplandı. 2027 tarihi duyurulmuş programlarda 2027 dönemi, duyurulmamışlarda bir önceki dönem kullanıldı. Her tarih staj takviminde kaynağına bağlı.',
  'Aylar sezona göre sayıldı (Ekim’den Eylül’e): Aralık 2026’da kapanan bir 2027 programı ile Mart 2026’da kapanan bir önceki dönem programı aynı sezonun ayları kabul edildi.',
  'Başvuru süresi, açılış ve kapanış günü kaynakta yazan programlar için iki gün de dahil sayıldı. “Yarısında en fazla” ifadesi ortancayı anlatır.',
  'Staj ücreti alt sınırı 3308 sayılı Mesleki Eğitim Kanunu’nun 25. maddesine göre net asgari ücretin %30’u (20 ve üzeri çalışan) ve %15’idir (20’den az çalışan). Net asgari ücret Resmî Gazete’de yayımlanan Asgari Ücret Tespit Komisyonu kararından alındı.',
  'StajımVar’daki ilan sayıları Türkiye geneli için temsilî olmadığından bu raporda oran olarak kullanılmadı.',
  'Bu sayfadaki sayıları kaynak göstererek kullanabilirsiniz: “Kaynak: StajımVar 2027 staj sezonu raporu (stajimvar.com/staj-sezonu-2027)”.',
];

export const RAPOR_KAYNAKLARI = [
  { etiket: 'StajımVar staj takvimi 2027 (her tarihin kaynağı)', adres: '/staj-takvimi' },
  { etiket: KAYNAK.karar.etiket, adres: KAYNAK.karar.adres },
  { etiket: ORAN.kaynak.etiket, adres: ORAN.kaynak.adres },
];

const kacir = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Ön render gövdesi; bileşenin çizdiği metnin aynısı. */
export function raporHtml(donemler) {
  const t = takvimBulgulari(donemler);
  const u = ucretBulgusu();
  const liste = (xs) => '<ul>' + xs.map((x) => `<li>${x}</li>`).join('') + '</ul>';
  return (
    `<p>Rapor tarihi: ${kacir(tarihMetni(t.tarih))}. Sayılar bu güne sabit; güncel başvuru durumu <a href="/staj-takvimi">staj takviminde</a>.</p>` +
    `<section><h2>Öne çıkanlar</h2>${liste(anaBulgular(donemler).map(kacir))}</section>` +
    `<section><h2>Başvurular hangi ayda kapanıyor?</h2><p>${kacir(kapanisAciklamasi(t))}</p>` +
    liste(t.ayDagilimi.map((a) => `${kacir(a.ay)}: ${a.adet} program`)) +
    '</section>' +
    `<section><h2>Ocak ayında kapanan başvurular</h2>` +
    liste(t.ocaktaKapanan.map((o) => `${kacir(o.isveren)}: ${kacir(o.program)} (son başvuru ${kacir(tarihMetni(o.kapanis))})`)) +
    '</section>' +
    `<section><h2>Zorunlu stajda en düşük ücret</h2><p>${kacir(ucretAciklamasi())}</p>` +
    liste(ucretSatirlari().map((s) => `${kacir(s.etiket)}: ${kacir(s.yeni)} (${u.oncekiYil}: ${kacir(s.eski)})`)) +
    '<p><a href="/araclar/staj-ucreti-hesaplama">Staj ücreti hesaplama</a></p></section>' +
    `<section><h2>Yöntem</h2>${liste(RAPOR_YONTEMI.map(kacir))}</section>` +
    `<section><h2>Kaynaklar</h2>${liste(RAPOR_KAYNAKLARI.map((k) => `<a href="${kacir(k.adres)}">${kacir(k.etiket)}</a>`))}</section>`
  );
}
