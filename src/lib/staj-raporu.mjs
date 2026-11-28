/**
 * STAJ İLANLARI RAPORU (28 Kasım 2026)
 *
 * Yayındaki ilanlardan hesaplanan, kaynak gösterilebilir istatistikler.
 * Amaç: arama motorundan ve başka sitelerden bağlantı alabilecek, her
 * sayısı sitede doğrulanabilen bir sayfa (/staj-raporu). Ön render ve
 * tarayıcı AYNI işlevi çağırıyor; iki yerde farklı sayı çıkmıyor.
 *
 * DÜRÜSTLÜK KURALLARI
 *   - Çalışma şekli: `work_type` alanının varsayılanı 'On-site'
 *     (0001_initial_schema) — "yerinde" sayısı bilinmeyenle karışık. Bu
 *     yüzden yalnız AÇIKÇA işaretlenmiş uzaktan ve hibrit sayılıyor.
 *   - Ücret: `is_paid` çoğu ilanda boş (bilinmiyor). Rapor "ücretli ilan
 *     oranı" DEMİYOR; "ücretli olduğunu belirten ilan" diyor. Ücretsiz
 *     demek de yanlış olurdu.
 *   - Ülke kodu olmayan ilan Türkiye'ye ya da yurt dışına sayılmıyor,
 *     ayrı gösteriliyor.
 *   - Oran, payda sıfırsa hesaplanmıyor.
 */

const kucuk = (s) => String(s || '').trim();

/** Sayıya göre azalan, eşitlikte ada göre sıralı ilk `adet` kayıt. */
function enCok(sayac, adet) {
  return [...sayac.entries()]
    .map(([ad, sayi]) => ({ ad, sayi }))
    .sort((a, b) => b.sayi - a.sayi || a.ad.localeCompare(b.ad, 'tr'))
    .slice(0, adet);
}

function say(sayac, anahtar) {
  if (!anahtar) return;
  sayac.set(anahtar, (sayac.get(anahtar) || 0) + 1);
}

/** Ülke kodu → Türkçe ad ("DE" → "Almanya"). Tanınmazsa kodun kendisi. */
export function ulkeAdi(kod) {
  const k = kucuk(kod).toUpperCase();
  if (!k) return '';
  try {
    return new Intl.DisplayNames(['tr'], { type: 'region' }).of(k) || k;
  } catch {
    return k;
  }
}

/** Yüzde, tam sayıya yuvarlı; payda 0 ise null. */
export function oran(pay, payda) {
  return payda > 0 ? Math.round((pay / payda) * 100) : null;
}

/**
 * @param {Array<object>} ilanlar  yayındaki ilanlar: country_code, il,
 *   work_type, is_paid, created_at, alan_idleri, companies{name}
 * @param {Array<{id:string, ad:string}>} alanlar  etkin alanlar (sectors)
 * @param {number} simdi
 */
export function stajRaporu(ilanlar, alanlar = [], simdi = Date.now()) {
  const liste = Array.isArray(ilanlar) ? ilanlar : [];
  const alanAdi = new Map(alanlar.map((a) => [a.id, a.ad]));
  const iller = new Map();
  const ulkeler = new Map();
  const sirketler = new Map();
  const alanSayac = new Map();
  let tr = 0;
  let yurtdisi = 0;
  let ulkesiz = 0;
  let uzaktan = 0;
  let hibrit = 0;
  let ucretli = 0;
  let son30 = 0;
  const otuzGun = 30 * 24 * 60 * 60 * 1000;

  for (const i of liste) {
    const ulke = kucuk(i.country_code).toUpperCase();
    if (!ulke) ulkesiz++;
    else if (ulke === 'TR') {
      tr++;
      say(iller, kucuk(i.il));
    } else {
      yurtdisi++;
      say(ulkeler, ulkeAdi(ulke));
    }
    if (i.work_type === 'Remote') uzaktan++;
    else if (i.work_type === 'Hybrid') hibrit++;
    if (i.is_paid === true) ucretli++;
    const eklendi = Date.parse(i.created_at || '');
    if (Number.isFinite(eklendi) && simdi - eklendi <= otuzGun) son30++;
    say(sirketler, kucuk(i.companies?.name));
    for (const id of Array.isArray(i.alan_idleri) ? i.alan_idleri : []) say(alanSayac, alanAdi.get(id));
  }

  const toplam = liste.length;
  return {
    toplam,
    sirketSayisi: sirketler.size,
    son30Gun: son30,
    turkiye: tr,
    yurtdisi,
    ulkesiz,
    turkiyeOrani: oran(tr, toplam),
    yurtdisiOrani: oran(yurtdisi, toplam),
    uzaktan,
    hibrit,
    uzaktanOrani: oran(uzaktan, toplam),
    hibritOrani: oran(hibrit, toplam),
    ucretliBelirten: ucretli,
    ucretliBelirtenOrani: oran(ucretli, toplam),
    enCokIl: enCok(iller, 8),
    enCokUlke: enCok(ulkeler, 8),
    enCokSirket: enCok(sirketler, 10),
    enCokAlan: enCok(alanSayac, 8),
  };
}

/** Yüzde metni Türkçe yazımla: "%33"; oran yoksa "—". */
export function yuzde(o) {
  return o == null ? '—' : `%${o}`;
}

/**
 * Raporun tek cümlelik özeti — meta açıklama ve sayfa girişi için. Ek
 * uyumu gerektirmeyen yapı ("%33'ü/'i" seçimi yapılmıyor).
 */
export function raporOzeti(r) {
  if (!r.toplam) return 'Şu an yayında staj ilanı yok.';
  return (
    `Yayındaki staj ilanı: ${r.toplam} · şirket: ${r.sirketSayisi} · Türkiye: ${yuzde(r.turkiyeOrani)} · ` +
    `yurt dışı: ${yuzde(r.yurtdisiOrani)} · ücretli olduğunu belirten: ${yuzde(r.ucretliBelirtenOrani)} · ` +
    `uzaktan: ${yuzde(r.uzaktanOrani)}.`
  );
}
