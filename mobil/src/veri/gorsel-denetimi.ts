/**
 * GÖRSEL DENETİMİ — sitedeki uygunsuz görsel süzgecinin mobil ucu (26 Aralık 2026)
 *
 * Telefonda TensorFlow yok; görünmez WebView (GorselKontrol.tsx) kendi
 * sitemizdeki /gorsel-kontrol sayfasını açıyor, fotoğraf baytları oraya
 * enjekte ediliyor ve aynı model telefonun içinde çalışıyor. Fotoğraf ağa
 * çıkmıyor; oturum ya da kullanıcı bilgisi sayfaya hiç verilmiyor.
 *
 * Sözleşmenin öteki ucu: src/gorsel-kontrol/giris.ts (web).
 *
 * Bu dosya WebView'e dokunmuyor: adres, köken, mesaj ve zaman aşımı
 * kuralları telefonsuz sınanıyor (gorsel-denetimi.test.ts).
 */

/** 'calismadi': model, ağ ya da WebView arızası. Web'deki karar: yükleme durmaz. */
export type DenetimSonucu = 'uygun' | 'uygunsuz' | 'calismadi';
export type GorselDenetleyici = (bayt: Uint8Array, mime: string) => Promise<DenetimSonucu>;

/** İlk denetim sayfanın açılmasını, modelin inmesini ve ısınmasını da bekliyor. */
export const DENETIM_SURELERI = { ilk: 45_000, sonraki: 20_000 };

const CANLI_ADRES = 'https://stajimvar.com/gorsel-kontrol';
const SAYFA_YOLU = /^\/gorsel-kontrol(?:\.html)?$/;

/** Köken (küçük harf) ve yol; http(s) değilse ya da köken belirsizse null. */
function ayir(url: unknown): { koken: string; yol: string } | null {
  const m = typeof url === 'string' ? /^(https?:\/\/[a-z0-9.-]+(?::\d+)?)(\/[^?#\\]*)?(?:[?#].*)?$/i.exec(url) : null;
  return m ? { koken: m[1].toLowerCase(), yol: m[2] ?? '/' } : null;
}

/** Yalnız geliştirmede: ortam değişkeni kontrol sayfasını göstermiyorsa canlı adres. */
export function gelistirmeAdresi(ham: string | undefined): string {
  const a = ayir(ham);
  return a && SAYFA_YOLU.test(a.yol) ? a.koken + a.yol : CANLI_ADRES;
}

/*
  `__DEV__` koşulu burada, çağrının DIŞINDA: yayın derlemesinde dal siliniyor
  ve geliştirme adresi pakete hiç girmiyor. process.env.EXPO_PUBLIC_* tam bu
  yazımla kalmalı (Expo değeri derlemede yerleştiriyor).
*/
export const GORSEL_KONTROL_ADRESI = __DEV__ ? gelistirmeAdresi(process.env.EXPO_PUBLIC_GORSEL_KONTROL_ADRESI) : CANLI_ADRES;

export const kontrolKokeni = (adres: string = GORSEL_KONTROL_ADRESI): string => ayir(adres)?.koken ?? '';

/** WebView yalnız kontrol sayfasını açabilir (Pages .html'yi uzantısız adrese yönlendiriyor). */
export function gezinmeSerbestMi(url: string, adres: string = GORSEL_KONTROL_ADRESI): boolean {
  const a = ayir(url);
  return a !== null && a.koken === kontrolKokeni(adres) && SAYFA_YOLU.test(a.yol);
}

export type SayfaMesaji = { tur: 'hazir' } | { tur: 'sonuc'; kimlik: string; durum: DenetimSonucu };

const DURUMLAR = new Map<unknown, DenetimSonucu>([['uygun', 'uygun'], ['uygunsuz', 'uygunsuz'], ['model-calismadi', 'calismadi']]);

/**
 * Sayfadan gelen mesaj; köken ya da biçim tutmuyorsa null.
 * Yalnız KÖKEN karşılaştırılıyor: Android, mesajla sayfa adresini değil
 * gönderenin kökenini veriyor (RNCWebView onPostMessage → sourceOrigin).
 */
export function mesajiCoz(veri: unknown, url: unknown, adres: string = GORSEL_KONTROL_ADRESI): SayfaMesaji | null {
  if (typeof veri !== 'string' || veri.length > 500 || !ayir(url) || ayir(url)?.koken !== kontrolKokeni(adres)) return null;
  let m: Record<string, unknown> | null;
  try {
    m = JSON.parse(veri);
  } catch {
    return null;
  }
  if (m?.tur === 'hazir') return { tur: 'hazir' };
  const durum = DURUMLAR.get(m?.durum);
  return m?.tur === 'sonuc' && typeof m.kimlik === 'string' && durum ? { tur: 'sonuc', kimlik: m.kimlik, durum } : null;
}

/* ---------------------------------------------------------------- base64 */

/*
  3'ün katı: parçalar ayrı ayrı çözülebiliyor (ara dolgu yok). apply'a en çok
  8190 öğe gidiyor; bütün fotoğraf tek çağrıda yığını taşırırdı.
*/
const DILIM = 8190;
export const PARCA_BOYU = DILIM * 32;

const HARFLER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** btoa olmayan motor için (Hermes'te sürüme bağlı); testte de karşılaştırılıyor. */
export function elleBase64(ikili: string): string {
  let c = '';
  for (let i = 0; i < ikili.length; i += 3) {
    const n = (ikili.charCodeAt(i) << 16) | ((ikili.charCodeAt(i + 1) || 0) << 8) | (ikili.charCodeAt(i + 2) || 0);
    c += HARFLER[n >> 18] + HARFLER[(n >> 12) & 63] + (i + 1 < ikili.length ? HARFLER[(n >> 6) & 63] : '=') + (i + 2 < ikili.length ? HARFLER[n & 63] : '=');
  }
  return c;
}

export function base64Parcasi(bayt: Uint8Array, sira: number): string {
  const kodla = typeof btoa === 'function' ? btoa : elleBase64;
  const son = Math.min(bayt.length, (sira + 1) * PARCA_BOYU);
  let c = '';
  for (let i = sira * PARCA_BOYU; i < son; i += DILIM) {
    c += kodla(String.fromCharCode.apply(null, bayt.subarray(i, Math.min(son, i + DILIM)) as unknown as number[]));
  }
  return c;
}

/* ---------------------------------------------------------------- köprü */

type Kopru = {
  /** WebView'de betik çalıştırır. */
  enjekte: (betik: string) => void;
  /** WebView'i sıfırdan açar (önceki yükleme düştüyse). */
  yenile: () => void;
};

/** Arayüzle paylaşılan iş parçacığı parçalar arasında bırakılıyor. */
const nefes = () => new Promise<void>((coz) => setTimeout(coz, 0));

export class GorselKoprusu {
  private hazir = false;
  private bozuk = false;
  /** Bu WebView'de bir denetim bitti: sonrakiler kısa süreyle. */
  private isindi = false;
  private sayac = 0;
  private hazirBekleyen = new Set<() => void>();
  private bekleyenler = new Map<string, (s: DenetimSonucu) => void>();

  constructor(
    private kopru: Kopru,
    private sureler: { ilk: number; sonraki: number } = DENETIM_SURELERI,
  ) {}

  /** Hiçbir zaman hata fırlatmaz; süre dolarsa 'calismadi'. */
  denetle: GorselDenetleyici = (bayt, mime) =>
    new Promise((coz) => {
      this.sayac += 1;
      const kimlik = `g${this.sayac}`;
      const bitir = (s: DenetimSonucu) => {
        if (!this.bekleyenler.delete(kimlik)) return;
        clearTimeout(sureci);
        this.isindi = !this.bozuk;
        coz(s);
      };
      const sureci = setTimeout(() => bitir('calismadi'), this.isindi ? this.sureler.sonraki : this.sureler.ilk);
      this.bekleyenler.set(kimlik, bitir);
      if (this.bozuk) {
        this.bozuk = false;
        this.kopru.yenile();
      }
      this.gonder(kimlik, bayt, mime).catch(() => bitir('calismadi'));
    });

  private async gonder(kimlik: string, bayt: Uint8Array, mime: string): Promise<void> {
    if (!this.hazir) await new Promise<void>((coz) => this.hazirBekleyen.add(coz));
    const toplam = Math.max(1, Math.ceil(bayt.length / PARCA_BOYU));
    for (let sira = 0; sira < toplam; sira += 1) {
      if (!this.bekleyenler.has(kimlik)) return;
      const parca = JSON.stringify({ kimlik, mime, sira, toplam, veri: base64Parcasi(bayt, sira) });
      this.kopru.enjekte(`window.gorselKontrol&&window.gorselKontrol(${parca});true;`);
      await nefes();
    }
  }

  mesaj(veri: unknown, url: unknown): void {
    const m = mesajiCoz(veri, url);
    if (m?.tur === 'hazir') {
      this.hazir = true;
      for (const coz of this.hazirBekleyen) coz();
      this.hazirBekleyen.clear();
    } else if (m) this.bekleyenler.get(m.kimlik)?.(m.durum);
  }

  /** Yükleme hatası, işlem çökmesi ya da ekran kapanması: bekleyen denetim süreyi beklemeden biter. */
  bozuldu(): void {
    this.hazir = false;
    this.bozuk = true;
    this.isindi = false;
    this.hazirBekleyen.clear();
    for (const bitir of [...this.bekleyenler.values()]) bitir('calismadi');
  }
}
