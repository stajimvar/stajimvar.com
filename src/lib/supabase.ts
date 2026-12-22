import type { istemciKur } from './supabase-istemcisi';
import { ertelenenIstemci } from './ertelenen-istemci.mjs';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    'VITE_SUPABASE_URL ve VITE_SUPABASE_ANON_KEY tanımlı değil. .env dosyanı kontrol et.'
  );
}

type Istemci = ReturnType<typeof istemciKur>;

/*
  KÜTÜPHANE İLK ÇİZİMİ TUTMUYOR (23 Aralık 2026)

  supabase-js 51 KB (br) ve statik içe aktarılınca sayfa o inene kadar
  bağlanmıyordu; girişsiz ziyaretçinin ilk ekranı ise ona hiç sormuyor
  (ilanlar HTML'in içindeki tohumdan geliyor). Artık ayrı iniyor; o arada
  yapılan çağrılar sıraya giriyor (lib/ertelenen-istemci).

  Oturumu olan ya da giriş/onay bağlantısıyla gelen ziyaretçide main.tsx
  çizmeden önce istemciyi bekliyor: oturum davranışı eskisiyle aynı.

  Dinamik `import()` BURADA DEĞİL main.tsx'te: burada olsaydı paket bölme
  kuralı bütün veri katmanını giriş dosyasına çekerdi (lib/paket-bolme).
*/
const ertelenen = ertelenenIstemci<Istemci>({ url });

export const supabase = ertelenen.istemci;

/** @param yukle main.tsx'teki `import('./lib/supabase-istemcisi')` */
export const supabaseYukle = (yukle: () => Promise<{ istemciKur: typeof istemciKur }>): Promise<Istemci> =>
  ertelenen.yukle(async () => {
    /*
      Düşen yükleme sonraki çağrıda yeniden deneniyor ama bazı Chromium
      sürümleri düşmüş `import()`u hatırlayıp istek bile atmıyor (ölçüldü);
      orada çare sayfa yenilemek. Mesaj giriş penceresinde de görünüyor.
    */
    const modul = await yukle().catch((cause: unknown) => {
      throw new Error('Bağlantı kurulamadı. Sayfayı yenileyip yeniden dene.', { cause });
    });
    return modul.istemciKur(url, anonKey);
  });
