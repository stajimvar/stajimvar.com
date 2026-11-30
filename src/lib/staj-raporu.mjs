/**
 * STAJ İLANLARI RAPORU (28 Kasım 2026)
 *
 * Yayındaki ilanlardan hesaplanan, kaynak gösterilebilir istatistikler.
 * Amaç: arama motorundan ve başka sitelerden bağlantı alabilecek, her
 * sayısı sitede doğrulanabilen bir sayfa (/staj-raporu). Ön render ve
 * tarayıcı AYNI işlevi çağırıyor; iki yerde farklı sayı çıkmıyor.
 * Sayıların kaynağı `ilan_sayaclari()` — /staj-ilanlari ile aynı yer.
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
 * RAPOR TEK SAYAÇTAN (30 Kasım 2026)
 *
 * Önce ilan satırlarını tarayıcıda kendisi sayıyordu: son başvurusu geçmiş
 * ilanı da sayıyor (148, katalog 147) ve ili yarı boş `il` sütunundan
 * alıyordu (İstanbul 51, liste 111). Artık bütün sayılar sunucudaki
 * `ilan_sayaclari()`'ndan (lib/site-sayaclari.mjs); bu işlev yalnız oran
 * hesaplıyor ve listeleri rapor biçimine çeviriyor.
 *
 * @param {ReturnType<import('./site-sayaclari.mjs').sayaclariDuzenle>} s
 */
export function stajRaporu(s) {
  const toplam = s?.acik ?? 0;
  const tr = s?.turkiye ?? 0;
  const yurtdisi = s?.yurtdisi ?? 0;
  const ulkesiz = s?.ulkesiz ?? 0;
  const uzaktan = s?.uzaktan ?? 0;
  const hibrit = s?.hibrit ?? 0;
  const ucretli = s?.ucretliBelirten ?? 0;
  const liste = (x, adet, ad) =>
    (Array.isArray(x) ? x : []).slice(0, adet).map((k) => ({ ad: ad(k), sayi: k.adet }));
  return {
    toplam,
    sirketSayisi: s?.sirket ?? 0,
    son30Gun: s?.son30Gun ?? 0,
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
    konumOkunamayan: s?.konumOkunamayan ?? 0,
    enCokIl: liste(s?.iller, 8, (k) => k.il),
    /*
      KESİK LİSTE ADIYLA (30 Kasım 2026): rapor ilk 8 ili, liste hepsini
      sayıyordu (10); Karaman ve Tekirdağ raporda yoktu. Aynı sorgunun
      kesik hâli: başlık "ilk 8 il" diyor (`kesikBaslik`).
    */
    ilToplami: Array.isArray(s?.iller) ? s.iller.length : 0,
    ulkeToplami: Array.isArray(s?.ulkeler) ? s.ulkeler.length : 0,
    enCokUlke: liste(s?.ulkeler, 8, (k) => ulkeAdi(k.kod)),
    enCokSirket: liste(s?.sirketler, 10, (k) => k.ad),
    enCokAlan: liste(s?.alanlar, 8, (k) => k.ad),
  };
}

/**
 * Kesik listenin başlığı: liste gösterilenden uzunsa "(ilk 8 il, toplam 10 il)".
 * @param {string} baslik
 * @param {number} gosterilen
 * @param {number} toplam
 * @param {string} birim "il", "ülke"
 */
export function kesikBaslik(baslik, gosterilen, toplam, birim) {
  return toplam > gosterilen ? `${baslik} (ilk ${gosterilen} ${birim}, toplam ${toplam} ${birim})` : baslik;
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
