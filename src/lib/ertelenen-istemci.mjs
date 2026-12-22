/**
 * SONRADAN GELEN İSTEMCİ (23 Aralık 2026)
 *
 * `istemci` gerçek supabase istemcisi gibi kullanılıyor. Kütüphane inmişse
 * çağrı doğrudan ona gidiyor; inmemişse zincir kaydedilip gelince aynı
 * sırayla oynatılıyor. Yalnız sayfa açılışındaki kısa aralık için var.
 *
 * Supabase'in iki davranışı korunuyor:
 * - `from/rpc/schema` zinciri ancak beklenince (`then`) istek atıyor;
 * - ötekiler (`auth`, `channel`, `functions`, `storage`) çağrıldığı an
 *   çalışıyor, sonucu beklenmese de.
 */

const TEMBEL_KOKLER = new Set(['from', 'rpc', 'schema']);

/**
 * @template T
 * @param {{ url: string }} ayar
 * @returns {{ istemci: T, yukle: (kur: () => Promise<T>) => Promise<T> }}
 */
export function ertelenenIstemci({ url }) {
  let gercek = null;
  let yukleme = null;
  let coz;
  let dus;
  let hazir;
  let sira = Promise.resolve();
  const beklemeyiKur = () => {
    hazir = new Promise((c, d) => {
      coz = c;
      dus = d;
    });
    hazir.catch(() => {});
  };
  beklemeyiKur();

  /** Kayıtlı öğe → gerçek değeri veren söz; değer kutuda, yoksa `then`i olan değer erken açılırdı. */
  const kayitlar = new WeakMap();
  const argumanlar = (liste) =>
    Promise.all(liste.map((a) => (kayitlar.has(a) ? kayitlar.get(a)().then((k) => k.deger) : a)));

  /** @param {() => Promise<{deger: any}>} al @param {(() => Promise<{deger: any}>) | null} ust @param {boolean} hemen */
  const kayit = (al, ust, ad, hemen) => {
    const vekil = new Proxy(function () {}, {
      get(_, p) {
        if (typeof p === 'symbol') return undefined;
        if (p === 'then') return (tamam, hata) => al().then((k) => k.deger).then(tamam, hata);
        if (p === 'catch') return (hata) => al().then((k) => k.deger).then(undefined, hata);
        if (p === 'finally') return (son) => al().then((k) => k.deger).finally(son);
        return kayit(() => al().then((k) => ({ deger: k.deger[p] })), al, p, hemen);
      },
      apply(_, __, liste) {
        const calistir = async () => {
          const [sahip, girdi] = [(await ust()).deger, await argumanlar(liste)];
          return { deger: sahip[ad](...girdi) };
        };
        if (!hemen) return kayit(calistir, null, null, false);
        /* Çağrı sırası korunuyor; kutu beklendiği için uzun süren istek ötekileri tutmuyor. */
        const sonuc = sira.then(calistir);
        sira = sonuc.catch(() => {});
        return kayit(() => sonuc, null, null, true);
      },
    });
    kayitlar.set(vekil, al);
    return vekil;
  };

  const kok = () => hazir.then((deger) => ({ deger }));
  const kokOge = (ad) => kayit(() => kok().then((k) => ({ deger: k.deger[ad] })), kok, ad, !TEMBEL_KOKLER.has(ad));

  const istemci = new Proxy(
    {},
    {
      get(_, ad) {
        if (typeof ad === 'symbol' || ad === 'then') return undefined;
        if (gercek) {
          const deger = gercek[ad];
          if (typeof deger !== 'function') return deger;
          return (...liste) =>
            /* Kütüphane inmeden açılmış kanal gibi kayıtlı bir öğe geri veriliyor olabilir. */
            liste.some((a) => kayitlar.has(a))
              ? argumanlar(liste).then((g) => gercek[ad](...g))
              : gercek[ad](...liste);
        }
        if (ad === 'storage') {
          /* Tek eşzamanlı depo çağrısı: adres üretiyor, istek atmıyor. */
          return {
            from: (kova) =>
              new Proxy(
                {},
                {
                  get: (__, p) =>
                    p === 'getPublicUrl'
                      ? (yol) => ({ data: { publicUrl: encodeURI(`${url}/storage/v1/object/public/${kova}/${yol}`) } })
                      : kokOge('storage').from(kova)[p],
                },
              ),
          };
        }
        return kokOge(ad);
      },
    },
  );

  return {
    istemci,
    yukle(kur) {
      yukleme ??= kur().then(
        (deger) => {
          gercek = deger;
          coz(deger);
          return deger;
        },
        (hata) => {
          /* Bekleyen çağrılar ağ hatası gibi düşüyor; sonraki deneme yeniden yükleyebilir. */
          dus(hata);
          yukleme = null;
          beklemeyiKur();
          throw hata;
        },
      );
      return yukleme;
    },
  };
}

/**
 * Adres ya da depo bir oturuma işaret ediyor mu? Öyleyse istemci çizimden
 * önce bekleniyor: oturumlu kullanıcı bir an girişsiz görünmesin, giriş ve
 * e-posta bağlantısındaki parametreler App okumadan önce işlensin.
 *
 * @param {{ search: string, hash: string }} adres
 * @param {() => string[]} anahtarlar  localStorage anahtarları
 */
export function oturumIziVar(adres, anahtarlar) {
  if (/(?:^|[?&#])(?:code|token_hash|access_token|refresh_token|error|error_code)=/.test(adres.search + adres.hash)) return true;
  try {
    return anahtarlar().some((a) => a.startsWith('sb-'));
  } catch {
    return true;
  }
}
