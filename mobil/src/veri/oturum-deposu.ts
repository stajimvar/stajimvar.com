/**
 * PARÇALI SECURESTORE OTURUM DEPOSU (mobil B2a, 12 Aralık 2026)
 *
 * Supabase oturumu (access_token + refresh_token + kullanıcı kaydı) ölçülen
 * canlı meta veriyle 3–4 KB'a çıkabiliyor. SecureStore'a tek değer olarak
 * sığacağı varsayılmıyor: değer bayt sınırına göre parçalara bölünüyor ve
 * hepsi şifreli SecureStore'da duruyor (düz AsyncStorage KULLANILMIYOR).
 *
 * KAYIT DÜZENİ (anahtarlar yalnız [A-Za-z0-9_.-])
 *   <anahtar>              → künye {"s":1,"nesil":"<id>","adet":N}
 *   <anahtar>.<nesil>.<i>  → parça i
 *
 * YARIM YAZMAYA KARŞI: yeni nesil parçaları yazılır, künye EN SON yazılır,
 * sonra eski nesil silinir. Yazma yarıda kalırsa künye hâlâ eski, sağlam
 * nesli gösterir.
 *
 * EŞZAMANLILIK: okuma, yazma ve silme TEK bir sıralı kuyruktan geçiyor;
 * oturum yenilemesi ile çıkış aynı anda gelse de işlemler üst üste binmez.
 *
 * BOZUK KAYIT: künye geçersizse ya da bir parça EKSİKSE oturum YOK sayılır
 * (null) ve artıklar temizlenir; kullanıcı yeniden giriş yapar.
 *
 * OKUMA HATASI ≠ BOZUK KAYIT (güvenlik incelemesi, B2a): depo okurken
 * istisna fırlatırsa (iOS'ta cihaz kilitliyken, Android anahtar deposunun
 * geçici hatası) null dönülür ama HİÇBİR ŞEY SİLİNMEZ. Aksi hâlde geçici bir
 * hata kullanıcının oturumunu kalıcı olarak kapatırdı. Her okuma bir kez
 * yeniden deneniyor; `oku` 'okunamadi' ile 'yok'u ayırıyor (oturum-izleyici).
 *
 * Bu dosya oturum içeriğini HİÇBİR yere yazdırmaz (console yasak, testli).
 */
import * as SecureStore from 'expo-secure-store';

/** Bir parçanın en çok bayt boyu (UTF-8). */
export const PARCA_BAYT = 1800;
/** En çok parça: ~28 KB. Aşan değer saklanmaz (sessiz kesme yok). */
export const EN_COK_PARCA = 16;
const SURUM = 1;
const ANAHTAR = /^[\w.-]+$/;
const NESIL = /^[a-z0-9]{1,24}$/;

export type GuvenliDepo = {
  getItemAsync(anahtar: string): Promise<string | null>;
  setItemAsync(anahtar: string, deger: string): Promise<void>;
  deleteItemAsync(anahtar: string): Promise<void>;
};

export type DepoOkumasi = { durum: 'var'; deger: string } | { durum: 'yok' } | { durum: 'okunamadi' };

export type OturumDeposu = {
  oku(anahtar: string): Promise<DepoOkumasi>;
  getItem(anahtar: string): Promise<string | null>;
  setItem(anahtar: string, deger: string): Promise<void>;
  removeItem(anahtar: string): Promise<void>;
};

type Kunye = { s: number; nesil: string; adet: number };

/** Bir kod noktasının UTF-8 bayt boyu. */
function kodBayti(kod: number): number {
  return kod < 0x80 ? 1 : kod < 0x800 ? 2 : kod < 0x10000 ? 3 : 4;
}

/**
 * Değeri en çok `boy` baytlık parçalara böler. Bölme kod noktası
 * sınırında yapılır: çok baytlı bir karakter (ı, ş, emoji) ortadan
 * kesilmez.
 */
export function parcala(deger: string, boy = PARCA_BAYT): string[] {
  const parcalar: string[] = [];
  let parca = '';
  let bayt = 0;
  for (const karakter of deger) {
    const b = kodBayti(karakter.codePointAt(0) ?? 0);
    if (bayt + b > boy && parca) {
      parcalar.push(parca);
      parca = '';
      bayt = 0;
    }
    parca += karakter;
    bayt += b;
  }
  if (parca || parcalar.length === 0) parcalar.push(parca);
  return parcalar;
}

/** UTF-8 bayt boyu (TextEncoder'a bağlı kalmadan). */
export function utf8Bayt(deger: string): number {
  let toplam = 0;
  for (const karakter of deger) toplam += kodBayti(karakter.codePointAt(0) ?? 0);
  return toplam;
}

function anahtarDenetle(anahtar: string): void {
  if (!ANAHTAR.test(anahtar)) throw new Error('oturum-deposu: geçersiz anahtar');
}

const parcaAnahtari = (anahtar: string, nesil: string, i: number) => `${anahtar}.${nesil}.${i}`;

function yeniNesil(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`.slice(0, 24);
}

function kunyeCoz(ham: string | null): Kunye | null {
  if (ham == null) return null;
  try {
    const k = JSON.parse(ham) as Partial<Kunye>;
    if (
      k && k.s === SURUM && typeof k.nesil === 'string' && NESIL.test(k.nesil) &&
      Number.isInteger(k.adet) && (k.adet as number) >= 1 && (k.adet as number) <= EN_COK_PARCA
    ) {
      return k as Kunye;
    }
  } catch {
    /* bozuk künye: aşağıda geçersiz sayılıyor */
  }
  return null;
}

export function parcaliDepoOlustur(depo: GuvenliDepo = SecureStore): OturumDeposu {
  /* TEK SIRALI KUYRUK: her işlem bir öncekinin bitmesini bekliyor. */
  let kuyruk: Promise<unknown> = Promise.resolve();
  const sirayla = <T>(is: () => Promise<T>): Promise<T> => {
    const sonuc = kuyruk.then(is, is);
    kuyruk = sonuc.catch(() => undefined);
    return sonuc;
  };

  const okuDene = async (anahtar: string): Promise<string | null> => {
    try {
      return await depo.getItemAsync(anahtar);
    } catch {
      await new Promise((r) => setTimeout(r, 120));
      return depo.getItemAsync(anahtar);
    }
  };
  const sessizSil = async (anahtar: string) => {
    try {
      await depo.deleteItemAsync(anahtar);
    } catch {
      /* temizlik en iyi çaba; hata oturumu etkilemez */
    }
  };
  const nesliSil = async (anahtar: string, nesil: string, adet: number) => {
    for (let i = 0; i < adet; i++) await sessizSil(parcaAnahtari(anahtar, nesil, i));
  };
  /* okunamadi: depo istisna fırlattı (geçici olabilir) → hiçbir şey silinmez. */
  const kunyeOku = async (
    anahtar: string,
  ): Promise<{ ham: string | null; kunye: Kunye | null; okunamadi: boolean }> => {
    try {
      const ham = await okuDene(anahtar);
      return { ham, kunye: kunyeCoz(ham), okunamadi: false };
    } catch {
      return { ham: null, kunye: null, okunamadi: true };
    }
  };

  const oku = (anahtar: string): Promise<DepoOkumasi> =>
    sirayla(async (): Promise<DepoOkumasi> => {
      anahtarDenetle(anahtar);
      const { ham, kunye, okunamadi } = await kunyeOku(anahtar);
      if (okunamadi) return { durum: 'okunamadi' };
      if (ham == null) return { durum: 'yok' };
      if (!kunye) {
        await sessizSil(anahtar);
        return { durum: 'yok' };
      }
      const parcalar: string[] = [];
      for (let i = 0; i < kunye.adet; i++) {
        let parca: string | null = null;
        try {
          parca = await okuDene(parcaAnahtari(anahtar, kunye.nesil, i));
        } catch {
          /* Geçici okuma hatası: kayıt bozuk sayılmaz, silinmez. */
          return { durum: 'okunamadi' };
        }
        if (parca == null) {
          await nesliSil(anahtar, kunye.nesil, kunye.adet);
          await sessizSil(anahtar);
          return { durum: 'yok' };
        }
        parcalar.push(parca);
      }
      return { durum: 'var', deger: parcalar.join('') };
    });

  return {
    oku,
    getItem: async (anahtar) => {
      const o = await oku(anahtar);
      return o.durum === 'var' ? o.deger : null;
    },

    setItem: (anahtar, deger) =>
      sirayla(async () => {
        anahtarDenetle(anahtar);
        const parcalar = parcala(deger);
        if (parcalar.length > EN_COK_PARCA) throw new Error('oturum-deposu: değer çok büyük');
        const { kunye: eski } = await kunyeOku(anahtar);
        const nesil = yeniNesil();
        let yazilan = 0;
        try {
          for (let i = 0; i < parcalar.length; i++) {
            await depo.setItemAsync(parcaAnahtari(anahtar, nesil, i), parcalar[i]);
            yazilan = i + 1;
          }
          await depo.setItemAsync(anahtar, JSON.stringify({ s: SURUM, nesil, adet: parcalar.length }));
        } catch {
          /* Künye eski nesilde kaldı; yarım yeni nesil temizleniyor. */
          await nesliSil(anahtar, nesil, yazilan);
          throw new Error('oturum-deposu: yazılamadı');
        }
        if (eski && eski.nesil !== nesil) await nesliSil(anahtar, eski.nesil, eski.adet);
      }),

    /*
      ÇIKIŞ: künye silinmezse oturum diskte kalır ve sonraki açılışta geri
      gelir. Bu yüzden künye silmesi bir kez yeniden deneniyor; yine
      olmazsa hata fırlatılıyor (sessizce "çıkıldı" denmiyor). Parça
      silmeleri en iyi çaba: künye yokken parçalar okunamaz.
    */
    removeItem: (anahtar) =>
      sirayla(async () => {
        anahtarDenetle(anahtar);
        const { kunye } = await kunyeOku(anahtar);
        if (kunye) await nesliSil(anahtar, kunye.nesil, kunye.adet);
        try {
          await depo.deleteItemAsync(anahtar);
        } catch {
          try {
            await depo.deleteItemAsync(anahtar);
          } catch {
            throw new Error('oturum-deposu: silinemedi');
          }
        }
      }),
  };
}
