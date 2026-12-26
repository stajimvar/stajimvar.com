/**
 * PAKET BÖLME — GOOGLEBOT'UN TARAMA BÜTÇESİ (19 Aralık 2026)
 *
 * SORUN: Search Console tarama istatistikleri (90 gün, 17 Aralık 2026):
 * 24.394 isteğin %49'u JavaScript dosyası, yalnız %43'ü HTML. Googlebot
 * sayfayı çizmek için JS dosyalarını indiriyor; dosya adındaki özet
 * değiştiğinde aynı dosyayı yeniden indiriyor.
 *
 * ÖLÇÜLDÜ: tek bir tembel yüklenen bileşende (StajIlanlariIcerik) bir
 * boşluk değişince 167 JS dosyasının 156'sının adı değişiyordu. Neden:
 * paylaşılan modüller giriş dosyasında (index-<özet>.js) duruyordu ve
 * giriş dosyası tembel parçaların adlarını da taşıyor (App.tsx'teki
 * React.lazy içe aktarmaları). Herhangi bir sayfa değişince giriş
 * dosyasının adı değişiyor, onu içe aktaran bütün parçaların içeriği
 * (içe aktarma yolu) ve dolayısıyla adı da değişiyordu. Günde birçok
 * yayın yapılınca Googlebot her gün neredeyse bütün paketi yeniden
 * indiriyordu.
 *
 * ÇÖZÜM: giriş dosyasının STATİK bağımlılıkları "cekirdek" parçasına
 * alınıyor; dinamik içe aktarma yapan modüller (ve onlara statik olarak
 * bağlı olanlar) girişte kalıyor. Böylece tembel parçalar giriş dosyasını
 * değil çekirdeği içe aktarıyor; çekirdek ancak kendi içeriği değişince
 * ad değiştiriyor. Çekirdek de giriş dosyasını içe aktarmıyor (döngü yok):
 * dinamik içe aktarmaya ulaşan her modül kurala göre girişte kalıyor.
 *
 * Ana sayfanın indirdiği toplam bayt değişmiyor: aynı modüller iki dosyaya
 * ayrılıyor (çekirdek modulepreload ile birlikte iniyor).
 *
 * react ve supabase eski kuraldaki gibi kendi parçalarında (sürüm
 * değişmedikçe aynı ad). Eski karar notları: ikon paketi ve konfeti bilerek
 * ayrı parçaya alınmıyor (bkz. git geçmişi, vite.config.ts).
 */

const KUTUPHANE_PARCALARI = [
  ['react', ['/node_modules/react/', '/node_modules/react-dom/', '/node_modules/scheduler/']],
  ['supabase', ['/node_modules/@supabase/']],
  /*
    İKONLAR AYRI VE SABİT ADLI: lucide-react tek bir dosyadan bütün ikonları
    yeniden dışa aktarıyor; Rollup o dosyanın kullanılan ikonlarını giriş
    grafiğindeki parçaya çekiyor. Çekirdeğin içinde kalırlarsa uygulama kodu
    her değiştiğinde yeniden iniyorlar. Kendi parçalarında ancak kullanılan
    ikon kümesi değişince ad değiştiriyorlar. Bedel: kullanılan ikonların
    tamamı ilk açılışta iniyor (ölçüldü: ilk JS yükü 280 KB'den yaklaşık
    295 KB'ye, gzip). Karşılığında tekrar ziyarette ve Googlebot için her
    yayında yeniden inen dosya sayısı 156'dan 10'un altına düşüyor.
  */
  ['ikonlar', ['/node_modules/lucide-react/']],
];

/** Yol ayırıcısını eşitle (Windows'ta da aynı karar). */
const duz = (id) => id.replace(/\\/g, '/');


export function kutuphaneParcasi(id) {
  const y = duz(id);
  for (const [ad, onekler] of KUTUPHANE_PARCALARI) {
    if (onekler.some((o) => y.includes(o))) return ad;
  }
  return null;
}

/**
 * Giriş grafiğini parçalara ayır.
 *
 * 1. react ve supabase modülleri, statik bağımlılıklarıyla birlikte kendi
 *    parçasına (ör. CommonJS yardımcısı react'le gidiyor). Kütüphane parçası
 *    çekirdeği içe aktarmasın: aksi hâlde parçalar arasında döngü oluşur.
 * 2. Girişte kalanlar: dinamik içe aktarma yapanlar ve onlara statik olarak
 *    ulaşanlar (tembel parçaların adlarını taşıyan kod).
 * 3. Geri kalan statik bağımlılıklar: çekirdek.
 *
 * @param {string} giris giriş modülünün kimliği
 * @param {(id: string) => ({importedIds: readonly string[], dynamicallyImportedIds: readonly string[]} | null)} bilgi
 * @returns {Map<string, string>} modül kimliği → parça adı
 */
export function parcaHaritasi(giris, bilgi) {
  const statik = [];
  const gorulen = new Set();
  const yigin = [giris];
  while (yigin.length) {
    const id = yigin.pop();
    if (gorulen.has(id)) continue;
    const m = bilgi(id);
    if (!m) continue;
    gorulen.add(id);
    statik.push(id);
    for (const i of m.importedIds) yigin.push(i);
  }

  const harita = new Map();
  for (const [ad] of KUTUPHANE_PARCALARI) {
    const kokler = statik.filter((id) => !harita.has(id) && kutuphaneParcasi(id) === ad);
    const y = [...kokler];
    while (y.length) {
      const id = y.pop();
      if (harita.has(id)) continue;
      harita.set(id, ad);
      for (const i of bilgi(id)?.importedIds ?? []) if (!harita.has(i)) y.push(i);
    }
  }

  const kalan = new Set([giris]);
  for (const id of statik) {
    if (!harita.has(id) && (bilgi(id)?.dynamicallyImportedIds.length ?? 0) > 0) kalan.add(id);
  }
  let degisti = true;
  while (degisti) {
    degisti = false;
    for (const id of statik) {
      if (kalan.has(id) || harita.has(id)) continue;
      if (bilgi(id).importedIds.some((i) => kalan.has(i))) {
        kalan.add(id);
        degisti = true;
      }
    }
  }

  for (const id of statik) {
    if (!kalan.has(id) && !harita.has(id)) harita.set(id, 'cekirdek');
  }
  return harita;
}

/**
 * İLK EKRANIN İKONLARI AYRI (23 Aralık 2026)
 *
 * Bütün ekranların ikonları tek parçadaydı ve sayfa bağlanmadan önce hepsi
 * iniyordu. Giriş grafiğiyle ana sayfa vitrininin adıyla içe aktardıkları
 * "ikonlar"da kalıyor, ötekiler "ikonlar-diger"de; onu yalnız gerektiren
 * ekranlar indiriyor. Küme yine ancak kullanılan ikonlar değişince değişiyor.
 *
 * @param {Iterable<string>} modulIdleri ilk ekranın modülleri
 * @param {(id: string) => ({code?: string|null, importedIds: readonly string[]} | null)} bilgi
 * @returns {Set<string> | null} ikon dosyası kimlikleri; okunamazsa null
 */
export function ilkIkonlar(modulIdleri, bilgi) {
  const adlar = new Set();
  let dizin = null;
  for (const id of modulIdleri) {
    const m = bilgi(id);
    if (!m) continue;
    for (const [, liste] of (m.code ?? '').matchAll(/import\s*\{([^}]*)\}\s*from\s*["']lucide-react["']/g)) {
      for (const p of liste.split(',')) if (p.trim()) adlar.add(p.trim().split(/\s+as\s+/)[0]);
      dizin ??= m.importedIds.find((i) => duz(i).includes('/node_modules/lucide-react/')) ?? null;
    }
  }
  const kaynak = dizin && bilgi(dizin);
  if (!kaynak?.code) return null;
  const dosyalar = new Set();
  for (const [, liste, yol] of kaynak.code.matchAll(/export\s*\{([^}]*)\}\s*from\s*["']\.\/(icons\/[^"']+)["']/g)) {
    if (liste.split(',').some((p) => adlar.has(p.trim().split(/\s+as\s+/).pop()))) dosyalar.add(yol);
  }
  if (!dosyalar.size) return null;
  return new Set(kaynak.importedIds.filter((i) => dosyalar.has(duz(i).split('/lucide-react/dist/esm/')[1])));
}

/**
 * İKİNCİ GİRİŞ (/gorsel-kontrol) ÇEKİRDEĞİ İNDİRMESİN (26 Aralık 2026)
 *
 * Görsel süzgeci iki girişte de var ve derleyicinin küçük yardımcılarına
 * (dinamik içe aktarma, CommonJS) dayanıyor. Yardımcılar "cekirdek" ve
 * "react" parçalarında kalsaydı mobilin açtığı o boş sayfa bütün uygulamayı
 * indirip çalıştırırdı. İkisinin de statik bağımlılığı yok; döngü oluşmaz.
 */
export function ortakGirisParcasi(id) {
  const y = duz(id);
  if (/^\0?(vite\/(preload-helper|modulepreload-polyfill)|commonjsHelpers|__vite-browser-external)/.test(y)) return 'yardimcilar';
  if (y.endsWith('/src/lib/gorsel-suzgeci.ts') || y.endsWith('/src/lib/gorsel-karari.mjs')) return 'gorsel-suzgeci';
  return null;
}

/** Rollup `manualChunks` işlevi. Giriş grafiği ilk çağrıda bir kez hesaplanıyor. */
export function paketBolucu(girisYolu, ilkEkranModulleri = []) {
  let harita = null;
  let ikonlar = null;
  return (id, { getModuleInfo }) => {
    if (!harita) {
      harita = getModuleInfo(girisYolu) ? parcaHaritasi(girisYolu, getModuleInfo) : new Map();
      const giris = new Set();
      const yigin = [girisYolu, ...ilkEkranModulleri];
      while (yigin.length) {
        const m = yigin.pop();
        if (giris.has(m) || duz(m).includes('/node_modules/')) continue;
        giris.add(m);
        yigin.push(...(getModuleInfo(m)?.importedIds ?? []));
      }
      ikonlar = ilkIkonlar(giris, getModuleInfo);
    }
    if (ikonlar && duz(id).includes('/node_modules/lucide-react/dist/esm/icons/') && !ikonlar.has(id)) return 'ikonlar-diger';
    return ortakGirisParcasi(id) ?? harita.get(id) ?? kutuphaneParcasi(id) ?? undefined;
  };
}
