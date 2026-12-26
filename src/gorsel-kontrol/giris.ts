import { gorselDurumu, modeliHazirla, type GorselDurumu } from '../lib/gorsel-suzgeci';

/**
 * MOBİL GÖRSEL KONTROLÜ (26 Aralık 2026)
 *
 * Mobil uygulamada TensorFlow yok; uygulama bu sayfayı görünmez WebView'de
 * açıp fotoğrafı parça parça enjekte ediyor, sitedeki süzgecin AYNISI burada
 * çalışıyor. Fotoğraf telefondan çıkmıyor: ağa istek yok (gorsel-kontrol.html
 * CSP'si de kapatıyor), hiçbir şey saklanmıyor.
 *
 * Sözleşmenin öteki ucu: mobil/src/veri/gorsel-denetimi.ts
 *   sayfa → uygulama  {tur:'hazir'} · {tur:'sonuc', kimlik, durum}
 *   uygulama → sayfa  window.gorselKontrol({kimlik, mime, sira, toplam, veri})
 */
type Parca = { kimlik: string; mime: string; sira: number; toplam: number; veri: string };

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (metin: string) => void };
    gorselKontrol?: (parca: Parca) => void;
  }
}

const kopru = window.ReactNativeWebView;

/* Tarayıcıda doğrudan açılırsa hiçbir şey yapma; model de inmesin. */
if (kopru) {
  const gonder = (mesaj: object) => kopru.postMessage(JSON.stringify(mesaj));
  const sonuc = (kimlik: string, durum: GorselDurumu) => gonder({ tur: 'sonuc', kimlik, durum });

  /* Aynı anda tek fotoğraf: yenisi başlayınca yarım kalan (zaman aşımı) düşer. */
  let suren: { kimlik: string; parcalar: Uint8Array[] } | null = null;

  window.gorselKontrol = ({ kimlik, mime, sira, toplam, veri }) => {
    if (sira === 0) suren = { kimlik, parcalar: [] };
    if (!suren || suren.kimlik !== kimlik) return;
    try {
      if (suren.parcalar.length !== sira) throw new Error('parça sırası bozuk');
      suren.parcalar.push(Uint8Array.from(atob(veri), (h) => h.charCodeAt(0)));
    } catch {
      suren = null;
      sonuc(kimlik, 'model-calismadi');
      return;
    }
    if (suren.parcalar.length < toplam) return;
    const gorsel = new Blob(suren.parcalar as BlobPart[], { type: mime });
    suren = null;
    void gorselDurumu(gorsel).then((durum) => sonuc(kimlik, durum));
  };

  gonder({ tur: 'hazir' });
  /* Sayfa yalnız fotoğraf seçilince açılıyor; model paylaş düğmesini beklemeden insin. */
  void modeliHazirla();
}
