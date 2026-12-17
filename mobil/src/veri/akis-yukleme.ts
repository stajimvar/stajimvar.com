/**
 * AKIŞ YÜKLEME KURALLARI (mobil Y6) — saf parçalar: görsel önbelleği,
 * eşzamanlı indirme sınırı ve "hangi kartın verisi istenir" seçimi.
 *
 * NEDEN: emülatörde yerel Supabase'le akışın ilk açılışı 10 saniyeyi
 * aştı. Kodda üç çarpan vardı: (1) FlatList varsayılanlarıyla ilk sayfanın
 * 20 kartının hepsi kısa sürede bağlanıyor ve her kart görselini aynı anda
 * indiriyordu; (2) her indirme Blob → FileReader → base64 yolundan geçiyor
 * (RN uyarısı: "Response.blob() ... reads it back through base64
 * encoding"), bu iş JS iş parçacığında sıraya giriyor; (3) sonuç
 * saklanmıyordu: geri kaydırınca ve ayrıntıya girince aynı görsel yeniden
 * iniyordu. Yeni paket (expo-image, dosya önbelleği) bu görevde yok;
 * çözüm istek sayısını düşürmek.
 *
 * Saf tutuldu: React ve Supabase'e bağlı değil, jest'te doğrudan sınanıyor.
 */

/**
 * Boyut sınırlı LRU. İki sınırdan hangisi önce dolarsa en eski kullanılan
 * tahliye edilir. Uzunluk KARAKTER sayısı (data: adresinin length'i);
 * bellekteki bayt karşılığı motorun dize gösterimine bağlı, burada ölçülmedi.
 */
export class VeriAdresiOnbellegi {
  private kayitlar = new Map<string, string>();
  private toplam = 0;

  constructor(
    readonly enCokAdet: number,
    readonly enCokUzunluk: number,
  ) {}

  /** Bulursa en yeni kullanılan yapar (Map ekleme sırası = kullanım sırası). */
  al(anahtar: string): string | undefined {
    const deger = this.kayitlar.get(anahtar);
    if (deger === undefined) return undefined;
    this.kayitlar.delete(anahtar);
    this.kayitlar.set(anahtar, deger);
    return deger;
  }

  /** Tek başına toplam sınırı aşan değer saklanmaz: bütün önbelleği boşaltıp yine sığmazdı. */
  koy(anahtar: string, deger: string): void {
    if (deger.length > this.enCokUzunluk) return;
    const eski = this.kayitlar.get(anahtar);
    if (eski !== undefined) {
      this.kayitlar.delete(anahtar);
      this.toplam -= eski.length;
    }
    this.kayitlar.set(anahtar, deger);
    this.toplam += deger.length;
    while (this.kayitlar.size > this.enCokAdet || this.toplam > this.enCokUzunluk) {
      const ilk = this.kayitlar.keys().next().value as string;
      this.toplam -= (this.kayitlar.get(ilk) as string).length;
      this.kayitlar.delete(ilk);
    }
  }

  temizle(): void {
    this.kayitlar.clear();
    this.toplam = 0;
  }

  get adet(): number {
    return this.kayitlar.size;
  }

  get toplamUzunluk(): number {
    return this.toplam;
  }

  anahtarlar(): string[] {
    return [...this.kayitlar.keys()];
  }
}

/**
 * Aynı anda en çok `sinir` iş. Sıra ilk gelen ilk çıkar: ilk istenen
 * görünür kart, sonra öndeki kartlar (istenecekKimlikler'in sırası).
 */
export class EszamanlilikSiniri {
  private calisan = 0;
  private bekleyen: (() => void)[] = [];

  constructor(readonly sinir: number) {}

  calistir<T>(is: () => Promise<T>): Promise<T> {
    return new Promise<T>((coz, reddet) => {
      const basla = () => {
        this.calisan++;
        is()
          .then(coz, reddet)
          .finally(() => {
            this.calisan--;
            this.bekleyen.shift()?.();
          });
      };
      if (this.calisan < this.sinir) basla();
      else this.bekleyen.push(basla);
    });
  }

  get calisanSayisi(): number {
    return this.calisan;
  }

  get bekleyenSayisi(): number {
    return this.bekleyen.length;
  }
}

/**
 * Görünür kartlar ve hemen arkasından gelen `onden` kart. Ekran dışındaki
 * kart buraya girmediği için ne görsel ne beğeni sayısı isteği başlatır.
 * Sıra: görünürler (liste sırasıyla), sonra öndekiler.
 */
export function istenecekKimlikler(gorunurIndeksler: (number | null | undefined)[], kimlikler: string[], onden: number): string[] {
  const indeksler = gorunurIndeksler.filter((i): i is number => typeof i === 'number' && i >= 0 && i < kimlikler.length).sort((a, b) => a - b);
  if (!indeksler.length) return [];
  const son = indeksler[indeksler.length - 1];
  const kume = new Set(indeksler);
  for (let i = son + 1; i <= Math.min(son + onden, kimlikler.length - 1); i++) kume.add(i);
  return [...kume].map((i) => kimlikler[i]);
}
