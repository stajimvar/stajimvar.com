import { ilanIli } from '../ilan-ili.mjs';
import { listeTanimi, sehirYolu } from './sehir-sayfalari.mjs';
import { yazStajiIlaniMi, yazStajiYili, yilYazanSayisi } from './yaz-staji.mjs';
import { ARSIV_SAYFA_BOYU, acikIlanMi, arsivSirasi, arsivSayfaNumaralari } from './ilan-arsivi.mjs';
import { istanbulBugun } from './ilan-sayfasi.mjs';
import { kacir } from './metin.mjs';
import { ilanKartlariHtml } from './ilan-karti-html.mjs';

/**
 * ŞEHİR STAJ İLANLARI — /staj-ilanlari/<şehir> (14 Ekim 2026)
 *
 * Yalnız İstanbul. Diğer iller bugün 2–5 açık ilan taşıyor; ince ve
 * birbirinin kopyası sayfalar açılmıyor. Liste bilerek kapalı: yeni bir
 * şehir ancak buraya yazılarak açılır.
 *
 * Seçim (ön render, kenar çizimi ve uygulama AYNI fonksiyon):
 *   yayında + son başvurusu geçmemiş (arşivle aynı kural) + ilanIli(ilan)
 *   === il (lib/ilan-ili: doğrulanmış il önce, boşsa Türkiye ilanının
 *   şehir metninden, belirsizse il yok) + aynı kimlik ya da aynı şirket ve
 *   başlık bir kez.
 *
 * SIRA: SON BAŞVURUSU YAKLAŞAN ÖNCE (18 Kasım 2026). Önce arşivle aynıydı
 * (en yeni önce). Ölçüldü: 17 Kasım teslimiyle en yeni 16 ilanın 14'ü
 * İstanbul'daydı; şehir sayfası arşivin ilk sayfasıyla %51 ortak metne
 * düştü ve "kopya değil" kapısı (tests/sehir-ilanlari) yayını durdurdu.
 * Şehir sayfası artık son başvuru tarihine göre diziliyor (tarihsiz ilan
 * sonda), eşitlikte arşiv sırası. Öğrenci için de yararlı: kaçmak üzere
 * olan ilan üstte.
 *
 * Sayfalama: 30 ilan (ARSIV_SAYFA_BOYU). Birinci sayfa /staj-ilanlari/<şehir>;
 * "/sayfa/1" adresi yok, kenar onu birinci sayfaya 301'liyor.
 *
 * Dizine açma eşiği: en az 10 açık ilan. Altında sayfa `noindex, follow`
 * alıyor ve haritaya girmiyor (ince sayfa kuralı).
 */

/*
  Şehir listesi, adres ve ilan → şehir sayfası bağlantısı
  `sehir-sayfalari.mjs`te (15 Ekim 2026): ilan sayfası onları bu dosyayı
  (dolayısıyla ilan-sayfasi.mjs'i) içe aktarmadan kullanabilsin diye.
  Eski içe aktarımlar çalışsın: aynı adlar buradan da dışa veriliyor.
*/
export { SEHIR_SAYFALARI, KONU_SAYFALARI, LISTE_SAYFASI_SLUGLARI, listeTanimi, sehirYolu, sehirBaglantisi, ilanSehirBaglantisi } from './sehir-sayfalari.mjs';

export const SEHIR_ESIGI = 10;

/** Kenar ve uygulamanın okuduğu alanlar; hepsi ziyaretçiye açık kolonlar. */
export const SEHIR_ILAN_SECIMI =
  'id,title,city,il,ilce,country_code,work_type,is_paid,term,alan_idleri,posted_at,created_at,updated_at,application_deadline,status,companies(name,logo_url)';

/** "Finans, Bankacılık ve Sigorta" alanı (sectors tablosu, slug finans-bankacilik-sigorta). */
export const FINANS_ALANI = 'e3f947e4-cddd-4743-9717-f1f786dfe720';
const UZUN_DONEM = /(uzun\s*dönem|long[\s-]*term|part[\s-]*time|yarı\s*zamanlı)/iu;

/** Konu sayfalarının seçim kuralları (yaz stajı ayrı: başlık ve yıl). */
const KONU_SECICILERI = {
  'ucretli-staj': (i) => i.is_paid === true,
  'uzaktan-staj': (i) => i.work_type === 'Remote',
  'uzun-donem-staj': (i) => String(i.term || '').startsWith('Long-term') || UZUN_DONEM.test(String(i.title || '')),
  'banka-finans-staji': (i) => Array.isArray(i.alan_idleri) && i.alan_idleri.includes(FINANS_ALANI),
};

/**
 * Adresi çözer. Bilinen şehir değilse null (ara katman dokunmuyor).
 * @returns {null | {slug: string, il: string, sayfa: number} | {yonlendir: string}}
 */
export function sehirAdresiniCoz(yol) {
  const m = String(yol || '').match(/^\/staj-ilanlari\/([a-z0-9-]+)(?:\/sayfa\/([0-9]+))?(\/?)$/);
  const tanim = m ? listeTanimi(m[1]) : null;
  if (!tanim) return null;
  const slug = m[1];
  const il = tanim.il ?? null;
  if (m[2] !== undefined) {
    const n = Number(m[2]);
    /* "/sayfa/01", "/sayfa/0": aynı içeriğin ikinci adresi olmasın. */
    if (!Number.isSafeInteger(n) || n < 1 || String(n) !== m[2]) return null;
    if (n === 1) return { yonlendir: sehirYolu(slug) };
    if (m[3]) return { yonlendir: sehirYolu(slug, n) };
    return { slug, il, sayfa: n };
  }
  if (m[3]) return { yonlendir: sehirYolu(slug) };
  return { slug, il, sayfa: 1 };
}

/**
 * Adres bir şehir sayfasının öneki altında mı (geçerli olsun ya da olmasın).
 * "/staj-ilanlari/istanbul/sayfa/0" gibi geçersiz adresler ara katmanda
 * 404'e düşüyor; bu yardımcı o 404'ün paylaşımlı önbelleğe girmemesi için.
 */
export function sehirOnekindeMi(yol) {
  const m = String(yol || '').match(/^\/staj-ilanlari\/([a-z0-9-]+)(?:\/|$)/);
  return Boolean(m && listeTanimi(m[1]));
}

const sade = (t) => String(t || '').trim().toLocaleLowerCase('tr').replace(/\s+/g, ' ');

/** Son başvurusu yakın olan önce; tarihsiz sonda; eşitlikte arşiv sırası. */
export function sehirSirasi(a, b) {
  const t = (i) => String(i?.application_deadline ?? i?.applicationDeadline ?? '').slice(0, 10);
  const ta = t(a);
  const tb = t(b);
  if (ta !== tb) {
    if (!ta) return 1;
    if (!tb) return -1;
    return ta.localeCompare(tb);
  }
  return arsivSirasi(a, b);
}

/**
 * Sayfanın seçim kuralı: şehir için il adı (string), konu için ilan → boolean.
 * Ön render, kenar ve uygulama aynı kuralı buradan alıyor.
 */
export function listeSecicisi(slug) {
  const tanim = listeTanimi(slug);
  if (!tanim) return null;
  if (tanim.tur === 'sehir') return tanim.il;
  if (slug === 'yaz-staji') return (i, bugun) => yazStajiIlaniMi(i, yazStajiYili(bugun));
  return KONU_SECICILERI[slug] ?? null;
}

/**
 * Sayfanın açık ilanları, sıralı ve tekrarsız. İkinci argüman il adı
 * (şehir sayfası) ya da `listeSecicisi`nin verdiği fonksiyon (konu sayfası).
 */
export function sehirIlanlari(ilanlar, il, bugun = istanbulBugun()) {
  const uygun = typeof il === 'function' ? (i) => il(i, bugun) : (i) => ilanIli(i) === il;
  const kimlik = new Set();
  const imza = new Set();
  const sonuc = [];
  for (const i of [...(Array.isArray(ilanlar) ? ilanlar : [])].sort(sehirSirasi)) {
    if (!i || !i.id || !String(i.title || '').trim()) continue;
    if (i.status !== undefined && i.status !== 'published') continue;
    if (!acikIlanMi(i, bugun)) continue;
    if (!uygun(i)) continue;
    const k = `${sade(i.companies?.name)}|${sade(i.title)}`;
    if (kimlik.has(i.id) || imza.has(k)) continue;
    kimlik.add(i.id);
    imza.add(k);
    sonuc.push(i);
  }
  return typeof il === 'function' ? sirketSirasiyla(sonuc) : sonuc;
}

/*
  KONU SAYFASINDA ŞİRKETLER SIRAYLA (12 Aralık 2026)

  Yaz stajı ilanlarının 141/166'sı Baykar'ın ve hepsi İstanbul'da. Son
  başvuru sırasıyla dizilince ilk sayfa İstanbul sayfasının ilk sayfasıyla
  büyük ölçüde aynı ilanları taşıyordu (ölçüldü: 30 ilanın 12'si ortak,
  metnin %57'si). Konu sayfası şirketleri sırayla dolaşıyor: her şirketin
  kendi ilanları son başvuru sırasında, şirketler en yakın son başvurusuna
  göre. İlk sayfada her şirket görünüyor; sayfa İstanbul listesinin kopyası
  olmuyor.
*/
function sirketSirasiyla(liste) {
  const gruplar = new Map();
  for (const i of liste) {
    const k = sade(i.companies?.name) || i.id;
    if (!gruplar.has(k)) gruplar.set(k, []);
    gruplar.get(k).push(i);
  }
  const kuyruklar = [...gruplar.values()];
  const sonuc = [];
  for (let n = 0; sonuc.length < liste.length; n++) {
    for (const q of kuyruklar) if (q[n]) sonuc.push(q[n]);
  }
  return sonuc;
}

const SITE = 'https://stajimvar.com';

/**
 * SAYFA METİNLERİ — ön render, kenar ve uygulama aynı cümleleri yazıyor.
 *
 * Şehir sayfasının cümleleri 14 Ekim 2026'dan beri aynı; konu sayfası
 * (yaz stajı) yalnız veriden sayılan sayıları söylüyor: kaç ilan, kaç
 * şirket, kaçının başlığı hedef yılı açıkça yazıyor.
 *
 * @returns {null | {kirinti: string, h1: string, baslik: string, aciklama: string, giris: string, bos: string, rehber: null | Array<[string, string, string]>, h1On?: string, yil?: number, sayilar?: Array<[number, string]>}}
 *   rehber: [önce, bağlantı metni, adres] + ... — yalnız konu sayfasının ilk sayfasında.
 *   h1On, yil, sayilar: yalnız konu sayfasında.
 */
export function listeMetni(slug, { sayfa = 1, toplamSayfa = 1, liste = [], bugun = istanbulBugun() } = {}) {
  const tanim = listeTanimi(slug);
  if (!tanim) return null;
  const ilkSayfa = sayfa === 1;
  const adet = liste.length;
  const sirketSayisi = new Set(liste.map((i) => sade(i.companies?.name)).filter(Boolean)).size;
  const sayfaEki = toplamSayfa > 1 ? ` · sayfa ${sayfa}/${toplamSayfa}` : '';
  if (tanim.tur === 'sehir') {
    return {
      kirinti: tanim.il,
      h1: `${tanim.il} ${ilkSayfa ? 'Staj İlanları' : 'staj ilanları'}`,
      baslik: ilkSayfa
        ? `${tanim.il} Staj İlanları | StajımVar`
        : `${tanim.il} staj ilanları — sayfa ${sayfa}/${toplamSayfa} | StajımVar`,
      aciklama:
        `${tanim.bulunma} ${adet} açık staj ilanı, ${sirketSayisi} şirketin kendi kariyer sayfasından; ` +
        `son başvurusu yaklaşandan başlayarak${sayfaEki}.`,
      giris:
        `${tanim.bulunma} ${adet} açık staj ilanı, ${sirketSayisi} şirketten. ` +
        'Başvuru şirketin kendi sayfasında yapılıyor; son başvurusu geçen ve yayından kalkan ilan listeden çıkıyor.' +
        (toplamSayfa > 1 ? ` Sayfa ${sayfa}/${toplamSayfa}.` : ''),
      bos: `Şu anda ${tanim.bulunma} açık staj ilanı yok.`,
      rehber: null,
    };
  }
  if (slug !== 'yaz-staji') {
    return {
      kirinti: tanim.ad,
      h1: ilkSayfa ? tanim.h1 : tanim.h1.toLocaleLowerCase('tr').replace(/^./, (h) => h.toLocaleUpperCase('tr')),
      baslik: ilkSayfa ? tanim.baslik : `${tanim.h1} — sayfa ${sayfa}/${toplamSayfa} | StajımVar`,
      aciklama:
        `${tanim.tanim[0].toLocaleUpperCase('tr')}${tanim.tanim.slice(1)} ${adet} açık staj ilanı, ${sirketSayisi} şirketten. ` +
        `Başvuru şirketin kendi sayfasında${sayfaEki}.`,
      /* Sayı satırı yok: sayfa bileşeni (SehirIlanlari) çizmiyor; ön render da çizmemeli. */
      giris: tanim.giris + (!ilkSayfa ? ` Sayfa ${sayfa}/${toplamSayfa}.` : ''),
      bos: tanim.bos,
      rehber: ilkSayfa ? tanim.rehber : null,
    };
  }
  const yil = yazStajiYili(bugun);
  const yilli = yilYazanSayisi(liste, yil);
  return {
    kirinti: tanim.ad,
    h1: `${ilkSayfa ? 'Yaz Stajı İlanları' : 'Yaz stajı ilanları'} ${yil}`,
    baslik: ilkSayfa
      ? `Yaz Stajı İlanları ${yil} | Güncel Yaz Stajı Fırsatları - StajımVar`
      : `Yaz stajı ilanları ${yil} — sayfa ${sayfa}/${toplamSayfa} | StajımVar`,
    aciklama:
      `Başlığında yaz dönemi geçen ${adet} açık staj ilanı (${yilli} tanesi ${yil} yazı için), ${sirketSayisi} şirketten. ` +
      `Başvuru şirketin kendi sayfasında${sayfaEki}.`,
    /* H1'in parçaları: uygulama yılı mavi yazıyor, ön render h1'i düz basıyor. */
    h1On: ilkSayfa ? 'Yaz Stajı İlanları' : 'Yaz stajı ilanları',
    yil,
    giris:
      'Başlığında yaz dönemi geçen açık staj ilanları tek yerde. Başvuru şirketin kendi sayfasında yapılıyor.' +
      (!ilkSayfa ? ` Sayfa ${sayfa}/${toplamSayfa}.` : ''),
    /* Üç sayı girişten çıkıp ayrı satıra geçti (25 Aralık 2026 tasarımı); hepsi listeden. */
    sayilar: [
      [adet, 'açık ilan'],
      [sirketSayisi, 'şirket'],
      [yilli, `${yil} yaz dönemi`],
    ],
    bos: 'Şu anda açık yaz stajı ilanı yok.',
    rehber: ilkSayfa
      ? [
          ['Yaz stajının başvurusu yazın değil, kışın yapılıyor: ', 'hangi ay ne açılıyor', '/rehber/yaz-staji-ne-zaman-basvurulur'],
          ['. Okulun stajı zorunlu tutuyorsa ', 'zorunlu staj rehberine', '/rehber/zorunlu-staj-rehberi'],
          [' de bak.', '', ''],
        ]
      : null,
  };
}

/**
 * Şehir sayfasının ön render / kenar girdisi (`sayfaHtml`ın `s` nesnesi).
 *
 * @param {object} o
 * @param {string} o.slug
 * @param {number} o.sayfa
 * @param {Array<object>} o.ilanlar   yayındaki ilanlar (ham satırlar)
 * @param {{konum: Function, calisma: Function}} o.etiketler  lib/sehir'den
 * @param {string} [o.bugun]
 * @returns {null | {s: object, toplamSayfa: number, adet: number, dilim: object[]}}
 *   null: sayfa numarası aralık dışında (404).
 */
export function sehirSayfasi({ slug, sayfa = 1, ilanlar, etiketler, bugun = istanbulBugun() }) {
  const secici = listeSecicisi(slug);
  if (!secici) return null;
  const liste = sehirIlanlari(ilanlar, secici, bugun);
  const toplamSayfa = Math.max(1, Math.ceil(liste.length / ARSIV_SAYFA_BOYU));
  if (!Number.isInteger(sayfa) || sayfa < 1 || sayfa > toplamSayfa) return null;
  const dilim = liste.slice((sayfa - 1) * ARSIV_SAYFA_BOYU, sayfa * ARSIV_SAYFA_BOYU);

  /* Çalışma şekli dağılımı: yalnız veride olan değerler, uydurma yok. */
  const sekiller = new Map();
  for (const i of liste) {
    const e = i.work_type ? etiketler.calisma(i.work_type) : null;
    if (e) sekiller.set(e, (sekiller.get(e) || 0) + 1);
  }
  const dagilim = [...sekiller.entries()].sort((a, b) => b[1] - a[1]).map(([e, n]) => `${e} ${n}`).join(' · ');

  const ilkSayfa = sayfa === 1;
  const yol = sehirYolu(slug, sayfa);
  const metin = listeMetni(slug, { sayfa, toplamSayfa, liste, bugun });
  const { baslik, aciklama } = metin;
  const sayiSatiri = metin.sayilar
    ? `<p>${metin.sayilar.map(([n, ad]) => `<strong>${n}</strong> ${kacir(ad)}`).join(' · ')}</p>`
    : '';
  const rehberSatiri = metin.rehber
    ? `<p>${metin.rehber.map(([once, bag, adres]) => kacir(once) + (adres ? `<a href="${adres}">${kacir(bag)}</a>` : '')).join('')}</p>`
    : '';

  const numaralar =
    toplamSayfa > 1
      ? arsivSayfaNumaralari(sayfa, toplamSayfa)
          .map((k) =>
            k === null
              ? '<span aria-hidden="true">…</span>'
              : k === sayfa
                ? `<span aria-current="page">${k}</span>`
                : `<a href="${sehirYolu(slug, k)}">${k}</a>`,
          )
          .join(' ')
      : '';
  const gezinme = [
    sayfa > 1 ? `<a href="${sehirYolu(slug, sayfa - 1)}">← Önceki sayfa</a>` : '',
    numaralar,
    sayfa < toplamSayfa ? `<a href="${sehirYolu(slug, sayfa + 1)}">Sonraki sayfa →</a>` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const govde =
    '<main>' +
    `<nav aria-label="Sayfa yolu" class="sv-kirinti"><a href="/staj-ilanlari">Staj ilanları</a> › ${kacir(metin.kirinti)}</nav>` +
    `<h1>${kacir(metin.h1)}</h1>` +
    `<p>${kacir(metin.giris)}</p>` +
    sayiSatiri +
    rehberSatiri +
    /*
      Konu sayfasında dağılım yok: `work_type`ın veritabanı varsayılanı
      "On-site" ve uygulama artık beyan edilmemiş biçimi "Belirtilmemiş"
      diye sayıyor (lib/yaz-staji-suzgec); burada "Ofisten 155" çelişirdi.
    */
    /* Düz bilgi satırı: `.sv-alt` mavi vurgu, bağlantı gibi görünüyordu (telefonda görüldü). */
    (dagilim && listeTanimi(slug)?.tur === 'sehir' ? `<p>Çalışma şekli: ${kacir(dagilim)}</p>` : '') +
    (dilim.length
      ? ilanKartlariHtml(dilim, etiketler)
      : `<p>${kacir(metin.bos)}</p>`) +
    (gezinme ? `<nav aria-label="Sayfalar" class="sv-sayfalar"><p>${gezinme}</p></nav>` : '') +
    '<p class="sv-tum-ilanlar"><a href="/staj-ilanlari">Türkiye\'deki tüm staj ilanları →</a></p>' +
    '</main>';

  const kirinti = [
    { name: 'Ana sayfa', item: `${SITE}/` },
    { name: 'Staj ilanları', item: `${SITE}/staj-ilanlari` },
    { name: metin.kirinti, item: `${SITE}${sehirYolu(slug)}` },
    ...(ilkSayfa ? [] : [{ name: `Sayfa ${sayfa}`, item: `${SITE}${yol}` }]),
  ].map((o, n) => ({ '@type': 'ListItem', position: n + 1, ...o }));

  return {
    s: {
      baslik,
      aciklama,
      govde,
      kirintiYok: true,
      jsonLd: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: kirinti },
      dizinDisi: liste.length < SEHIR_ESIGI,
      lastmod: dilim.map((i) => String(i.updated_at || '').slice(0, 10)).filter(Boolean).sort().pop() || null,
    },
    toplamSayfa,
    adet: liste.length,
    dilim,
  };
}
