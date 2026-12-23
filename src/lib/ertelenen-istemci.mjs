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
 *
 * YÜKLEME DÜŞERSE bekleyen çağrılar ağ hatası gibi reddediliyor; sonraki ilk
 * çağrı kütüphaneyi yeniden istiyor (aynı anda tek deneme). Abonelikler
 * reddedilmiyor, yükleme başarılı olana kadar saklanıyor: uygulama oturum
 * dinleyicisini bir kez kuruyor, kaybolsaydı girişten sonra ekran değişmezdi.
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
  let sonKur = null;
  let sira = Promise.resolve();
  let coz;
  let dus;
  let hazir;
  const beklemeyiKur = () => {
    hazir = new Promise((c, d) => {
      coz = c;
      dus = d;
    });
    hazir.catch(() => {});
  };
  beklemeyiKur();
  /** Yalnız başarıda çözülüyor: abonelikler buna bağlı. */
  let kaliciCoz;
  const kalici = new Promise((c) => {
    kaliciCoz = c;
  });

  const yukle = (kur) => {
    sonKur = kur;
    yukleme ??= kur().then(
      (deger) => {
        gercek = deger;
        kaliciCoz(deger);
        coz(deger);
        return deger;
      },
      (hata) => {
        dus(hata);
        yukleme = null;
        beklemeyiKur();
        throw hata;
      },
    );
    return yukleme;
  };

  /** Çağrının bağlandığı yükleme; öncekisi düştüyse yenisini başlatıyor. */
  const guncelHazir = () => {
    if (!yukleme && sonKur) yukle(sonKur).catch(() => {});
    return hazir;
  };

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
        /*
          Çağrı sırası korunuyor; kutu beklendiği için uzun süren istek
          ötekileri tutmuyor. Yükleme düşerse sıra açılıyor: saklanan abonelik
          sonraki çağrıları bekletmesin.
        */
        const sonuc = sira.then(calistir);
        sonuc.catch(() => {});
        sira = hazir.then(() => sonuc).catch(() => {});
        return kayit(() => sonuc, null, null, true);
      },
    });
    kayitlar.set(vekil, al);
    return vekil;
  };

  /* Söz çağrı anında alınıyor: düşen yüklemenin sıradaki çağrıları yeni denemeye kaymıyor. */
  const kokOge = (ad, saklanir = false) => {
    const guncel = guncelHazir();
    const kok = () => (saklanir ? kalici : guncel).then((deger) => ({ deger }));
    return kayit(() => kok().then((k) => ({ deger: k.deger[ad] })), kok, ad, !TEMBEL_KOKLER.has(ad));
  };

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
        if (ad === 'auth') {
          return new Proxy({}, { get: (__, p) => kokOge('auth', p === 'onAuthStateChange')[p] });
        }
        return kokOge(ad, ad === 'channel' || ad === 'removeChannel');
      },
    },
  );

  return { istemci, yukle };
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
