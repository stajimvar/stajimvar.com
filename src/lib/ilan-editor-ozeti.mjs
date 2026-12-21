import { BOLUM_ADLARI } from '../data/bolum-adlari.mjs';
import { kacir } from './seo/metin.mjs';

/**
 * STAJIMVAR ÖZETİ VE BİLGİ KUTUSU (21 Aralık 2026)
 *
 * İlan sayfasının ana metni şirketin kaynağından geliyor. AdSense bu
 * yüzden siteyi "özgün yayıncı içeriği yok" diye reddediyordu ve reklam
 * yalnız rehberlerde çıkıyordu. Kullanıcı kararı ("Böyle hazırla"):
 *
 *   · her ilana StajımVar'ın KENDİ yazdığı özet ve bilgi kutusu,
 *   · şirket metni kısaltılıp kaynağa bağlanıyor,
 *   · reklam yalnız özeti olan ilanda (gelirin ana kaynağı ilanlar olacak;
 *     özet eklendikçe reklama açılan ilan sayısı büyüyor).
 *
 * Özet `ilan_ozetleri` tablosunda (göç 20270331010000). Şirket metni
 * değişince veritabanı özeti geçersiz işaretliyor ve ziyaretçiye hiç
 * dönmüyor: eski metni anlatan özet sayfada durmuyor, reklam da kapanıyor.
 *
 * Kutudaki alanlar yalnız ilan metninde AÇIKÇA yazanı gösteriyor; yazmıyorsa
 * "ilanda yazmıyor". Kenar/ön render (lib/seo/ilan-sayfasi) ve React
 * (ListingPage) aynı işlevi çağırıyor.
 */

const BOLUMLER = new Map(BOLUM_ADLARI);

/*
  İlan özetinin bağlanabileceği rehberler. Küçük bir liste, çünkü bu dosya
  ilan sayfasının paketine giriyor (rehberler.tsx ~yüzlerce KB). Başlıkların
  rehberlerdeki başlıkla aynı kaldığını tests/ilan-editor-ozeti.test.mjs
  denetliyor.
*/
export const ILAN_REHBERLERI = new Map([
  ['zorunlu-staj-rehberi', 'Zorunlu staj rehberi'],
  ['yaz-staji-ne-zaman-basvurulur', 'Yaz stajı başvuruları ne zaman yapılır?'],
  ['staj-cv-nasil-yazilir', 'Deneyimin yokken staj CV’si nasıl yazılır'],
  ['staj-mulakati', 'Staj mülakatına hazırlık'],
  ['staj-basvuru-epostasi', 'Staj başvuru e-postası nasıl yazılır'],
  ['yurtdisinda-staj', 'Yurt dışında staj: Erasmus+ ve IAESTE'],
  ['erasmus-staj-hareketliligi', 'Erasmus+ staj hareketliliği'],
  ['iaeste-ile-yurtdisinda-staj', 'IAESTE ile yurt dışında staj'],
  ['yurtdisi-staj-vizesi', 'Yurt dışı staj vizesi nasıl alınır?'],
  ['ingilizce-basvuru-epostasi', 'İngilizce başvuru e-postası nasıl yazılır?'],
  ['uzaktan-staj-kabul-edilir-mi', 'Uzaktan staj okul tarafından kabul edilir mi?'],
  ['portfolyo-nasil-hazirlanir', 'Portfolyo nasıl hazırlanır?'],
  ['ats-uyumlu-cv', 'ATS uyumlu CV nasıl hazırlanır?'],
  ['cvde-proje-nasil-anlatilir', 'CV\'de proje nasıl anlatılır?'],
  ['isletmede-mesleki-egitim', 'İşletmede mesleki eğitim (İME) nedir?'],
  ['yeni-mezun-programlari', 'Yeni mezun programları (MT) nasıl işler?'],
  ['online-mulakat', 'Online mülakatta dikkat edilecekler'],
  ['staj-ucreti-nasil-hesaplanir', 'Staj ücreti nasıl hesaplanır?'],
  ['baska-sehirde-staj-barinma', 'Başka şehirde staj yaparken barınma'],
  ['ogrenciyken-yari-zamanli-calisma', 'Öğrenciyken yarı zamanlı çalışmak'],
  ['ilan-acmayan-sirkete-nasil-yazilir', 'İlan açmayan şirkete nasıl yazılır?'],
  ['staj-sigortasi-kim-yapar', 'Staj sigortasını kim yapar?'],
  ['ulusal-staj-programi', 'Ulusal Staj Programı nedir, nasıl başvurulur?'],
]);

export const EDITOR_OZETI_NOTU =
  'Bu özeti StajımVar editörü ilanın metnini okuyarak kendi cümleleriyle yazdı. Şirketin ilan metni değildir; başvurmadan önce şirketin ilanını da oku.';

export const ILANDA_YAZMIYOR = 'ilanda yazmıyor';

const AYLAR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

function tarih(ham) {
  const p = String(ham ?? '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return p ? `${Number(p[3])} ${AYLAR[Number(p[2]) - 1]} ${p[1]}` : null;
}

const duz = (v) => String(v ?? '').replace(/[ \t]+/g, ' ').trim();

/**
 * İlanın geçerli editör özeti, normalize. Yoksa null.
 *
 * İki biçim: ön render / kenar satırı (`ilan_ozetleri` gömülü nesne,
 * PostgREST bire-bir ilişkiyi nesne olarak döndürüyor; eski sürümler dizi
 * döndürebiliyor) ve istemci ilanı (`editorOzeti`).
 *
 * @returns {null | { paragraflar: string[], bolumler: Array<{yol:string, ad:string}>,
 *   ucret: 'ucretli'|'ucretsiz'|null, zorunluStaj: 'uygun'|'uygun_degil'|null,
 *   sonBasvuru: string|null, rehber: {yol:string, ad:string}|null }}
 */
export function editorOzeti(ilan) {
  if (!ilan || typeof ilan !== 'object') return null;
  let ham = ilan.editorOzeti ?? ilan.ilan_ozetleri ?? null;
  if (Array.isArray(ham)) ham = ham[0] ?? null;
  if (!ham || typeof ham !== 'object') return null;

  const paragraflar = String(ham.ozet ?? '')
    .split(/\n\s*\n/)
    .map(duz)
    .filter(Boolean);
  /* Göçteki alt sınırla aynı: 200 karakterden kısa metin özet sayılmıyor. */
  if (paragraflar.join(' ').length < 200) return null;

  const bolumler = (Array.isArray(ham.bolumler) ? ham.bolumler : [])
    .filter((s) => BOLUMLER.has(s))
    .slice(0, 6)
    .map((s) => ({ yol: `/bolum/${s}`, ad: BOLUMLER.get(s) }));
  const ucret = ham.ucret === 'ucretli' || ham.ucret === 'ucretsiz' ? ham.ucret : null;
  const zorunlu = ham.zorunlu_staj ?? ham.zorunluStaj ?? null;
  const rehberSlug = String(ham.rehber ?? '');

  return {
    paragraflar,
    bolumler,
    ucret,
    zorunluStaj: zorunlu === 'uygun' || zorunlu === 'uygun_degil' ? zorunlu : null,
    sonBasvuru: /^\d{4}-\d{2}-\d{2}/.test(String(ham.son_basvuru ?? ham.sonBasvuru ?? ''))
      ? String(ham.son_basvuru ?? ham.sonBasvuru).slice(0, 10)
      : null,
    rehber: ILAN_REHBERLERI.has(rehberSlug) ? { yol: `/rehber/${rehberSlug}`, ad: ILAN_REHBERLERI.get(rehberSlug) } : null,
  };
}

/**
 * Bilgi kutusunun satırları. Değer düz metin; bağlantılı satırda `baglantilar`.
 *
 * Son başvuru önce ilanın kendi alanından (şirketin/otomasyonun yazdığı),
 * yoksa editörün metinde okuduğu tarihten. Şehir ilanın alanından.
 *
 * @param {object} ilan  ham satır ya da istemci ilanı
 * @param {ReturnType<typeof editorOzeti>} ozet
 * @param {{ sehir?: string|null }} ek  karar şeridindeki şehir (aynı kural)
 */
export function bilgiKutusu(ilan, ozet, ek = {}) {
  if (!ozet) return [];
  const i = ilan || {};
  const satir = (etiket, deger, baglantilar = []) => ({ etiket, deger: deger || ILANDA_YAZMIYOR, yok: !deger && !baglantilar.length, baglantilar });

  const ilanTarihi = i.application_deadline ?? i.applicationDeadline ?? null;
  const son = tarih(ilanTarihi) || tarih(ozet.sonBasvuru);

  const odenir = i.is_paid ?? i.stipend?.isPaid ?? null;
  const ucret =
    odenir === true || ozet.ucret === 'ucretli'
      ? 'Ücretli'
      : odenir === false || ozet.ucret === 'ucretsiz'
        ? 'Ücretsiz'
        : null;

  const zorunlu =
    ozet.zorunluStaj === 'uygun'
      ? 'Uygun (ilanda yazıyor)'
      : ozet.zorunluStaj === 'uygun_degil'
        ? 'Uygun değil (ilanda yazıyor)'
        : null;

  return [
    satir('Son başvuru', son),
    satir('Şehir', ek.sehir || null),
    satir('Bölüm', null, ozet.bolumler),
    satir('Ücret', ucret),
    satir('Zorunlu staj', zorunlu),
    /* Rehber bizim seçimimiz, ilanın bilgisi değil: yoksa satır yok. */
    ...(ozet.rehber ? [satir('İlgili rehber', null, [ozet.rehber])] : []),
  ];
}

/** Bölüm satırında bağlantı yoksa "ilanda yazmıyor". */
function satirHtml(x) {
  const deger = x.baglantilar.length
    ? x.baglantilar.map((b) => `<a href="${kacir(b.yol)}">${kacir(b.ad)}</a>`).join(', ')
    : kacir(x.deger);
  return `<div${x.yok ? ' class="sv-yok"' : ''}><dt>${kacir(x.etiket)}</dt><dd>${deger}</dd></div>`;
}

/**
 * İlk HTML için bölüm: başlık, özet paragrafları, bilgi kutusu, not.
 * Özet yoksa boş dize.
 */
export function editorOzetiHtml(ilan, ozet, ek = {}) {
  if (!ozet) return '';
  return (
    '<section class="sv-editor-ozeti" aria-labelledby="sv-editor-ozeti">' +
    '<h2 id="sv-editor-ozeti">StajımVar özeti</h2>' +
    ozet.paragraflar.map((p) => `<p>${kacir(p)}</p>`).join('') +
    '<dl class="sv-bilgi-kutusu" aria-label="Bilgi kutusu">' +
    bilgiKutusu(ilan, ozet, ek).map(satirHtml).join('') +
    '</dl>' +
    `<p class="sv-not">${kacir(EDITOR_OZETI_NOTU)}</p>` +
    '</section>'
  );
}

/**
 * İLAN SAYFASINDA REKLAM — tek kural (React ve testler çağırıyor).
 *
 * Yalnız: geçerli editör özeti var, ilan dizine açık (ince değil) ve
 * başvuru dönemi kapanmamış. Kapanan ya da ince ilan arama sonucunda
 * zaten yok; reklam da yok.
 */
export function ilanReklamUygun(ilan, { ince = false, suresiGecti = false } = {}) {
  return Boolean(editorOzeti(ilan)) && !ince && !suresiGecti;
}
