import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig, loadEnv} from 'vite';
import {paketBolucu} from './src/lib/paket-bolme.mjs';

/*
  ANAHTARSIZ DERLEMEYİ ENGELLE

  Instagram içerik otomasyonu bir git worktree'sinde çalıştı. `.env`
  gitignore'da olduğu için worktree'de yoktu; derleme sessizce boş
  VITE_SUPABASE_* değerleriyle tamamlandı ve o paket canlıya basıldı.
  Sonuç: uygulama açılışta hata fırlattı, sayfa hiç çizilmedi ve site
  saatlerce açılmadı. Sunucu 200 döndüğü için dışarıdan sağlıklı
  görünüyordu.

  Derleme artık bu durumda BAŞARISIZ oluyor. Çalışmayacağı derleme anında
  belli olan bir paketin üretilmesi, üretilip dağıtılmasından çok daha ucuz
  bir hata.

  Yalnızca üretim derlemesinde: `vite dev` ile uğraşırken anahtar olmadan
  arayüze bakmak meşru.
*/
function anahtarlariDogrula(mod: string) {
  const env = loadEnv(mod, process.cwd(), 'VITE_');
  const eksik = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'].filter(
    (ad) => !env[ad] && !process.env[ad]
  );
  if (!eksik.length) return;

  throw new Error(
    [
      `Derleme durdu: ${eksik.join(' ve ')} tanımlı değil.`,
      `Çalışma dizini: ${process.cwd()}`,
      "Bu değerler olmadan derlenen paket Supabase'e bağlanamıyor ve uygulama açılışta",
      'çöküyor. Bir git worktree içindeysen .env orada yoktur (gitignore\'da): ana',
      'çalışma dizininden derle ya da değişkenleri ortama ver.',
    ].join('\n')
  );
}

/*
  ADSENSE META ETİKETİ — DEĞER `reklam.json`'DAN, ORTAMDAN DEĞİL

  `index.html` içinde `%VITE_ADSENSE_CLIENT%` yazıyordu ve Vite bunu
  yalnızca ortam değişkeni TANIMLIYSA değiştiriyor. CI'da o değişken
  yok; ölçüldü (21 Eylül 2026, canlı ana sayfa):

    <meta name="google-adsense-account" content="%VITE_ADSENSE_CLIENT%" />

  Yani yer tutucunun kendisi aylardır yayındaydı ve Google doğrulama
  için bu etiketi okuduğunda geçersiz bir değer görüyordu.

  Aynı ders `ads.txt` için bir kez öğrenilmişti: değerler `.env`'deydi,
  dağıtım CI'ya taşınınca boşaldılar ve `ads.txt` canlıda kayboldu.
  Çözüm olarak kimlik `reklam.json`'a taşındı — ama `index.html`
  ortam değişkenine bağlı kaldı. Bu eklenti o boşluğu kapatıyor:
  kimlik artık her yerde TEK kaynaktan geliyor.

  KİMLİK YOKSA ETİKET HİÇ YAZILMIYOR. Boş içerikli ya da yer tutuculu
  bir etiket, etiketin hiç olmamasından daha kötü: Google onu okuyup
  geçersiz sayıyor ve doğrulama başarısız oluyor.
*/
const YAYINCI_BICIMI = /^ca-pub-\d{10,}$/;

/*
  `reklam.json` YOLU BİRDEN ÇOK YOLDAN ARANIYOR.

  İlk sürüm `__dirname` kullanıyordu. Vite yapılandırmayı yüklerken onu
  sağlıyor ama dosya bir testten ESM olarak içe aktarıldığında `__dirname`
  TANIMSIZ: okuma hata veriyor, `catch` boş kimlik üretiyor ve eklenti
  etiketi sessizce DÜŞÜRÜYORDU. Test bunu yakaladı — yani "kimlik yoksa
  etiketi kaldır" kuralı, kimlik VARKEN de tetikleniyordu.

  Artık üç aday sırayla deneniyor; ilk okunabilen kazanıyor.
*/
function reklamAyariniOku(): string {
  const adaylar: string[] = [];
  try {
    adaylar.push(path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'reklam.json'));
  } catch { /* CJS'e derlenmiş olabilir */ }
  if (typeof __dirname !== 'undefined') adaylar.push(path.resolve(__dirname, 'reklam.json'));
  adaylar.push(path.resolve(process.cwd(), 'reklam.json'));

  for (const aday of adaylar) {
    try {
      const ayar = JSON.parse(fs.readFileSync(aday, 'utf8'));
      const kimlik = String(ayar.yayinciKimligi ?? '').trim();
      if (kimlik) return kimlik;
    } catch { /* sonraki adaya geç */ }
  }
  return '';
}

export function reklamMetaEtiketi() {
  return {
    name: 'stajimvar-reklam-meta',
    transformIndexHtml(html: string) {
      const kimlik = reklamAyariniOku();

      if (!YAYINCI_BICIMI.test(kimlik)) {
        /* Etiketi komple düşür; yer tutucu yayına çıkmasın. */
        return html.replace(
          /[ \t]*<meta\s+name="google-adsense-account"[^>]*>\s*\n?/i,
          ''
        );
      }
      return html.replace(
        /(<meta\s+name="google-adsense-account"\s+content=")[^"]*(")/i,
        `$1${kimlik}$2`
      );
    },
  };
}

export default defineConfig(({ command, mode }) => {
  if (command === 'build') anahtarlariDogrula(mode);

  return {
    plugins: [react(), tailwindcss(), reklamMetaEtiketi()],
    build: {
      rollupOptions: {
        /*
          İKİ GİRİŞ: site ve mobil uygulamanın görünmez WebView'inin açtığı
          /gorsel-kontrol. *-test.html sayfaları bilerek yok, üretime girmez.
          Yalnız derlemede: `input` yazılınca geliştirme sunucusu bağımlılık
          taramasını da bu iki dosyaya indirir, *-test.html'ler dışarıda kalırdı.
        */
        ...(command === 'build'
          ? {
              input: {
                index: path.resolve(__dirname, 'index.html'),
                'gorsel-kontrol': path.resolve(__dirname, 'gorsel-kontrol.html'),
              },
            }
          : {}),
        output: {
          /*
            PAKETİ PARÇALARA BÖL.

            Ölçüldü: tek bir dosyada 1015 KB (sıkıştırılmış 272 KB). Ön render
            sayesinde metin hemen görünüyor ama sayfa bu dosya inip
            çalışmadan etkileşimli olmuyor — mobil bağlantıda bu fark
            hissediliyor.

            Buradaki bölme kütüphaneleri ayırıyor. Asıl kazanç şurada: bu
            dosyalar sürüm değişmedikçe aynı kalıyor, yani ikinci ziyarette
            yeniden indirilmiyorlar. Uygulama kodu her yayında değişiyor ama
            artık yalnızca o parça yeniden iniyor.
          */
          /*
            BÖLME KURALI src/lib/paket-bolme.mjs'TE (19 Aralık 2026): react ve
            supabase eskisi gibi ayrı; ana sayfanın statik bağımlılıkları
            artık giriş dosyasından ayrı, sabit adlı bir "cekirdek" parçasında.
            Gerekçe ve ölçüm o dosyanın başında.
          */
          manualChunks: paketBolucu(
            path.resolve(__dirname, 'index.html').replace(/\\/g, '/'),
            [path.resolve(__dirname, 'src/components/anasayfa/AnaSayfaVitrini.tsx').replace(/\\/g, '/')],
          ),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
