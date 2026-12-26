import { UYGUNSUZ_GORSEL_MESAJI, uygunsuzGorselKarari } from './gorsel-karari.mjs';

/**
 * UYGUNSUZ GÖRSEL SÜZGECİ (20 Aralık 2026, kullanıcı kararı: ücretsiz,
 * tarayıcıda model)
 *
 * Kullanıcının yüklediği fotoğraf (paylaşım, profil, kapak, şirket
 * galerisi) YÜKLENMEDEN önce tarayıcıda açık kaynak nsfwjs modelinden
 * geçiyor. Model ve TensorFlow.js yalnız ilk fotoğraf seçildiğinde ayrı
 * parça olarak iniyor; sayfa açılışını ağırlaştırmıyor. Bir kez inen
 * model aynı oturumda yeniden kullanılıyor.
 *
 * SINIRLAR (kullanıcıya söylendi): tarayıcıda çalıştığı için kararlı
 * biri atlatabilir; model şiddet içeriğini tanımıyor. Model yüklenemezse
 * (eski cihaz, ağ) yükleme ENGELLENMİYOR: süzgecin arızası gerçek
 * öğrencinin fotoğrafını durdurmamalı.
 */

type Model = { classify: (girdi: HTMLCanvasElement) => Promise<Array<{ className: string; probability: number }>> };

let modelSozu: Promise<Model> | null = null;

function modeliYukle(): Promise<Model> {
  if (!modelSozu) {
    modelSozu = (async () => {
      const [tf, cekirdek, tanim] = await Promise.all([
        import('@tensorflow/tfjs'),
        import('nsfwjs/core'),
        import('nsfwjs/models/mobilenet_v2'),
      ]);
      tf.enableProdMode();
      return (await cekirdek.load('MobileNetV2', { modelDefinitions: [tanim.MobileNetV2Model] })) as unknown as Model;
    })().catch((e) => {
      modelSozu = null;
      throw e;
    });
  }
  return modelSozu;
}

async function tuvaleCiz(gorsel: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(gorsel);
  const kenar = 224;
  const tuval = document.createElement('canvas');
  tuval.width = kenar;
  tuval.height = kenar;
  tuval.getContext('2d')!.drawImage(bitmap, 0, 0, kenar, kenar);
  bitmap.close?.();
  return tuval;
}

export type GorselDurumu = 'uygunsuz' | 'uygun' | 'model-calismadi';

/** Üç durum ayrı: mobil (src/gorsel-kontrol/giris.ts) arızayı "uygun" diye bildirmiyor. */
export async function gorselDurumu(gorsel: Blob): Promise<GorselDurumu> {
  try {
    const [model, tuval] = await Promise.all([modeliYukle(), tuvaleCiz(gorsel)]);
    return uygunsuzGorselKarari(await model.classify(tuval)) ? 'uygunsuz' : 'uygun';
  } catch {
    return 'model-calismadi';
  }
}

/** Modeli önceden indirir; hata yutulur, ilk denetim yeniden dener. */
export async function modeliHazirla(): Promise<void> {
  await modeliYukle().catch(() => undefined);
}

/** Uygunsuz görünüyorsa true; model çalışmazsa false (yükleme durmaz). */
export async function gorselUygunsuzMu(gorsel: Blob): Promise<boolean> {
  return (await gorselDurumu(gorsel)) === 'uygunsuz';
}

/** Uygunsuzsa kullanıcıya gösterilecek cümleyle hata fırlatıyor. */
export async function gorselSuzgecindenGecir(gorsel: Blob): Promise<void> {
  if (await gorselUygunsuzMu(gorsel)) throw new Error(UYGUNSUZ_GORSEL_MESAJI);
}

export { UYGUNSUZ_GORSEL_MESAJI };
