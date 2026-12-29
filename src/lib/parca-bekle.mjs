/**
 * YAYIN SONRASI GELMEYEN PARÇA: ÖNCE BEKLE, SONRA BİR KEZ YENİLE (29 Aralık 2026)
 *
 * SORUN (canlıda iki kez): yayından hemen sonra yeni bir parça bir süre 404
 * veriyor. Sayfa hemen yenileniyordu, parça yine 404 dönüyor ve ön render
 * kopyası olmayan sayfa (/cv) tamamen boş kalıyordu.
 *
 * AYNI `import()` TEKRARLANMIYOR: tarayıcı düşmüş modülü ve onun alt
 * parçalarını hatırlayabiliyor; adrese ek koyarak yeniden istemek ise aynı
 * modülün ikinci kopyasını (ikinci React bağlamını) doğurabilir. Bunun yerine
 * parçaların sunucudan geldiği `fetch` ile görülüyor, sonra temiz bir belge.
 *
 * SINIR: parçalar hazır olduğu için en fazla BİR yenileme (`HAZIR_ANAHTARI`).
 * Sekmedeki sürüm eskiyse index.html'in kendi kurtarması (dakikada en fazla
 * bir) çalışıyor. İkisi de tükendiyse hata sınıra gidiyor: mesaj ve düğme.
 */
import { tazeAdres } from './ayni-koken.mjs';

export const HAZIR_ANAHTARI = 'sv-parca-hazir-yenilendi';
/** Denemeler arası bekleme; ilk yoklama hemen, sonuncusu 10. saniyede. */
export const BEKLEMELER_MS = [0, 1000, 3000, 6000];
/** Başarı hiç görülmediyse işaret bu süre sonunda da geçersiz. */
const ISARET_OMRU_MS = 10 * 60 * 1000;

/** Yükleyicinin parça adı, özeti olmadan: yeni yayında da aynı kalıyor. */
export function parcaAdi(yukle) {
  const yol = /import\(\s*["'`]([^"'`]+)/.exec(String(yukle))?.[1] ?? '';
  return yol.split('/').pop().replace(/-[\w-]{8}\.js$/, '');
}

/** Hata bekleyen bir yükleyiciye ait: index.html hemen yenilemesin. */
export function beklemeyeAl(hata) {
  if (hata && typeof hata === 'object') hata.svBekleniyor = true;
  return hata;
}

function isaretiOku(depo) {
  try {
    const i = JSON.parse(depo().getItem(HAZIR_ANAHTARI) || 'null');
    return i && Date.now() - i.zaman < ISARET_OMRU_MS ? i : null;
  } catch {
    return null;
  }
}

/** Yenilemeye yol açan parça sonunda geldi: sonraki yayında hak yeniden var. */
export function basariliYukleme(ad, depo = () => window.sessionStorage) {
  if (!ad || isaretiOku(depo)?.ad !== ad) return;
  try {
    depo().removeItem(HAZIR_ANAHTARI);
  } catch {
    /* depolama kapalı */
  }
}

function parcaAdresleri(belge, hata) {
  const adresler = new Set();
  /* Vite, istenen parçanın bütün statik bağımlılıklarını `<head>`e bağlantı olarak yazıyor. */
  for (const b of belge.querySelectorAll('link[rel="modulepreload"][href*="/assets/"]')) adresler.add(b.href);
  const hatadaki = /https?:\/\/[^\s'"]+?\.js/.exec(String(hata?.message ?? ''))?.[0];
  if (hatadaki) adresler.add(hatadaki);
  return adresler;
}

/**
 * @returns {Promise<'yenileniyor' | 'form' | 'yok' | 'yok-kopyali'>}
 *   'form': yenileme gerekiyor ama ekranda yazılmış metin var.
 *   'yok-kopyali': parça gelmedi ama adresin ön render metni var.
 */
export async function parcalariBekle(ad, hata, o) {
  const eksik = parcaAdresleri(o.belge, hata);
  const giris = o.belge.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src');
  let kopyali = false;

  const geldi = async (adres, ilkTur) => {
    /*
      `reload`: ağa gidiyor VE tarayıcının sakladığı bozuk cevabı (404 ya da
      200 + text/html) tazeliyor. `no-store` bozuk kaydı olduğu gibi bırakır,
      yenilenen sayfa yine onu okurdu. İlk tur önbellekten: inmişler inmesin.
    */
    for (const cache of ilkTur ? ['default', 'reload'] : ['reload']) {
      try {
        const c = await o.getir(adres, { cache });
        if (c.ok && /javascript/.test(c.headers.get('content-type') ?? '')) return true;
      } catch {
        /* ağ yok: sonraki turda yeniden */
      }
    }
    return false;
  };
  /** Sunucudaki sürüm bu sekmedekinden yeni mi? Öyleyse eski adlar hiç gelmeyecek. */
  const surumEski = async () => {
    try {
      const c = await o.getir(tazeAdres(o.konum.href, Date.now()), { cache: 'no-store' });
      if (!c.ok) return false;
      const html = await c.text();
      /* İşaret stil bloğunda da geçiyor; yalnız `#root` içi sayılıyor (onrender-yedek ile aynı). */
      const kok = html.indexOf('<div id="root"');
      kopyali = kok !== -1 && /data-seo-prerender|data-onrender-govde/.test(html.slice(kok));
      return Boolean(giris) && html.includes('/assets/index-') && !html.includes(giris);
    } catch {
      return false;
    }
  };

  for (const [tur, ms] of BEKLEMELER_MS.entries()) {
    if (ms) await o.uyu(ms);
    const sonuclar = await Promise.all([...eksik].map(async (a) => [a, await geldi(a, tur === 0)]));
    for (const [a, var_] of sonuclar) if (var_) eksik.delete(a);
    if (eksik.size === 0) {
      if (isaretiOku(o.depo)) break;
      if (o.yaziVar()) return 'form';
      try {
        o.depo().setItem(HAZIR_ANAHTARI, JSON.stringify({ ad, zaman: Date.now() }));
      } catch {
        break; /* işaret yazılamıyorsa döngü riski alınmıyor */
      }
      o.yenile();
      return 'yenileniyor';
    }
    if (await surumEski()) {
      if (o.yaziVar()) return 'form';
      if (o.kurtar()) return 'yenileniyor';
    }
  }
  return kopyali ? 'yok-kopyali' : 'yok';
}
