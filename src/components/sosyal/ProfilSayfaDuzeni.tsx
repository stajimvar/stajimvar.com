import React from 'react';
import { LG_SORGUSU, SOL_SUTUN_SORGUSU, XL_SORGUSU, useGenisEkran } from './useGenisEkran';

/**
 * PROFİL SAYFA DÜZENİ — X'İN SAYFASI, SOL MENÜ YOK
 *
 * Kullanıcı kararı 24 Eylül 2026: X sayfa düzeni, sol menü yok. Kullanıcı
 * x.com/StajimVar ekran görüntüsünde sol menünün üstünü çizip "ben sana
 * böyle bir şey yap dedim" yazdı. İstenen, başlığın iç düzeninden önce
 * SAYFANIN düzeni: ortada dar bir profil sütunu, sağında ayrı bir yan
 * sütun. Önceki hâlde kart 1440'ta 1343 piksele yayılıyordu.
 *
 *   ana sütun   `max-w-[600px]` — kapak → kimlik → sayaçlar → paylaşımlar
 *   yan sütun   350 piksel, yapışkan — öneriler, son ilanlar, rehberler
 *   aralık      32 piksel (`gap-8`); iki sütun sayfada ortalı
 *
 * Üç profil ekranı (`/cv` ana görünümü, `/profil/:ad`, şirket sayfası)
 * bu kabı paylaşıyor; ölçüler tek yerde.
 *
 * YAN SÜTUN `xl`DE, `lg`DE DEĞİL — ÖLÇÜLDÜ
 * ----------------------------------------
 * Sayfa kabının yan dolgusu `lg:px-8`. Ölçüldü (Chromium, kaydırma çubuğu
 * dahil): 1024 piksellik pencerede içerik alanı 944.8 piksel; 600 + 32 +
 * 350 = 982 sığmıyor. `lg` ile `xl` arasında ana sütun yine 600 ve ortada,
 * yan sütun çizilmiyor. 1280'de içerik alanı 1184.8 piksel; iki sütun
 * sığıyor ve sol/sağ boşluk 141.4 / 141.6.
 *
 * DAR EKRAN: `lg` altında ana sütun tam genişlik (telefonda bugünkü
 * kenarsız yüzey kalıbı) ve yan sütun DOM'a girmiyor — X de dar ekranda
 * gizliyor. CSS ile gizlemek yetmezdi: yan sütun kendi verisini
 * (öneriler, ilanlar) çekiyor; görünmeyen bir sütun için istek atılırdı.
 * Bu yüzden görünürlük bir medya sorgusu kancasıyla veriliyor.
 *
 * SOL MENÜ YOK: sitenin üst çubuğu gezinmeyi zaten taşıyor.
 *
 * SOL SÜTUN: KAMPÜSÜM (kullanıcı tasarımı, 25 Eylül 2026)
 * -------------------------------------------------------
 * Menü değil, bakan öğrencinin kampüs paneli (`KampusumPaneli`). 330
 * piksel, yapışkan; orta 600 ve sağ 350 değişmiyor. Üçü ve iki ara 1344
 * piksel istiyor ve kabın en geniş içeriği 1440 − 80 = 1360.
 * Ölçüldü (Chromium, kaydırma çubuğu 15 piksel): 1440 pencerede içerik
 * alanı 1345, üç sütun 330 / 600 / 350 sığıyor; 1710'da 1360. 1280'de
 * içerik 1185, sol sütun yok ve ana/yan sütun eski yerinde (x 141.4).
 * Eşik bu yüzden 1440 (`SOL_SUTUN_SORGUSU`), bir üst kırılım gerekmedi.
 * Kaydırma çubuğu 17 piksel olan pencerede 1440'ta 1343 kalıyor; o bir
 * piksellik açığı sol sütun karşılıyor (`PROFIL_SOL_SUTUNU` notu).
 *
 * 1024–1439 arasında panel ana sütunda, profil kartının altında
 * çiziliyor. `lg` ALTINDA profilde HİÇ YOK (kullanıcı isteği, 25 Eylül
 * 2026: telefonda Kampüsüm başlıktaki düğmeden açılıyor; profilde
 * tekrarı gereksiz). Düğme `lg:hidden`, yani panelin profilden
 * kalktığı genişlik tam olarak düğmenin olduğu genişlik; 1024–1439'da
 * düğme de sol sütun da yok, ana sütundaki panel oradaki TEK giriş.
 *
 * Üç durumu sayfalar `useKampusYerlesimi` ile okuyor (sol sütun kapla
 * AYNI sorgudan). Her genişlikte en çok bir yerleşim DOM'da: panel kendi
 * verisini (`kampusum()` RPC'si, burs listesi) çekiyor; görünmeyen bir
 * kopya — CSS ile gizlenmiş olsa bile — o istekleri boşuna atardı (yan
 * sütunla aynı gerekçe).
 */

export const PROFIL_SAYFA_DUZENI = 'lg:flex lg:items-start lg:justify-center lg:gap-8';
export const PROFIL_ANA_SUTUNU = 'w-full min-w-0 lg:max-w-[600px]';
export const PROFIL_YAN_SUTUNU = 'w-[350px] shrink-0 sticky top-4 space-y-4';
/*
  Sol sütun `shrink-0` DEĞİL, ana sütun sol sütun varken `shrink-0`:
  kaydırma çubuğu 17 piksel olan bir pencerede eşikte bir iki piksel
  eksik kalabiliyor. Açığı 600'lük profil sütunu değil, "~330" olan panel
  karşılıyor.
*/
export const PROFIL_SOL_SUTUNU = 'w-[330px] min-w-0 sticky';

/*
  SOL SÜTUN EKRANDAN UZUN OLABİLİYOR — X'İN YAPIŞMA KURALI

  Kampüsüm üç bölümle 1440 × 1000 pencerede 1093 piksel ölçüldü
  (ölçüm verisi: dört yemek, dört duyuru, üç burs).
  `top-4` ile yapışsaydı ekrana sığmayan alt kısmı (burslar) sayfa
  bitene kadar hiç görünmezdi. X'in yan sütunu gibi: sütun sayfayla
  kayıyor ve ALT kenarı pencerenin altına gelince orada duruyor. Sığıyorsa
  üst çubuğun hemen altında duruyor (`UST_BOSLUK`). Boy değişince (bölümler
  yüklenince) yeniden hesaplanıyor.
*/
const SOL_BOSLUK = 16;
/*
  Üst çubuk geniş ekranda hep yapışkan ve 73 piksel (ölçüldü, 1280 ve 1536):
  16 ile yapışan sütunun ilk başlığı çubuğun altında kalıyordu.
*/
const UST_BOSLUK = 85;

/* Kutu state'te: sağ sütun kırılımda sökülüp takılıyor ve ölçüm yeni kutuya bağlanmalı. */
function useYapismaUstu(): [(kutu: HTMLElement | null) => void, number] {
  const [kutu, setKutu] = React.useState<HTMLElement | null>(null);
  const [ust, setUst] = React.useState(UST_BOSLUK);
  React.useLayoutEffect(() => {
    if (!kutu) return;
    const hesapla = () => setUst(Math.min(UST_BOSLUK, window.innerHeight - kutu.offsetHeight - SOL_BOSLUK));
    hesapla();
    const gozlemci = typeof ResizeObserver === 'function' ? new ResizeObserver(hesapla) : null;
    gozlemci?.observe(kutu);
    window.addEventListener('resize', hesapla);
    return () => {
      gozlemci?.disconnect();
      window.removeEventListener('resize', hesapla);
    };
  }, [kutu]);
  return [setKutu, ust];
}

const SolSutun: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ref, ust] = useYapismaUstu();
  return (
    <div ref={ref} className={PROFIL_SOL_SUTUNU} style={{ top: ust }}>
      {children}
    </div>
  );
};

/** Sol sütun şu an açık mı — kap sol sütunu buna göre çiziyor. */
export function useSolSutunAcik(): boolean {
  return useGenisEkran(SOL_SUTUN_SORGUSU);
}

/**
 * Kampüsüm paneli profilde nerede çizilecek — ya da hiç çizilmeyecek mi.
 *
 *   ≥ 1440       'sutun'  sol sütunda (kap çiziyor)
 *   1024 – 1439  'akis'   ana sütunda, profil kartının altında
 *   < 1024       null     profilde yok; başlıktaki Kampüsüm düğmesi
 *                         `/kampusum`u açıyor (kullanıcı isteği, 25 Eylül
 *                         2026: profilde tekrarı gereksiz)
 *
 * İki sorgu da ilk değeri SENKRON okuyor (`useGenisEkran`), effect'i
 * beklemiyor: telefonda ilk çizim zaten `null`, panel bağlanıp sökülmüyor
 * ve isteği hiç atılmıyor. `true` varsayılanla başlasaydı telefonda panel
 * bir kare bağlanır, effect'i RPC'yi yine de atardı; `false` varsayılanla
 * 1024–1439'da panel bir kare geç gelirdi. Profil sayfaları ön render
 * edilmiyor (`scripts/onrender.mjs` listesinde yoklar) ve uygulama
 * `createRoot` ile istemcide çiziliyor; ilk çizimde okunacak bir pencere
 * hep var.
 */
export function useKampusYerlesimi(): 'sutun' | 'akis' | null {
  const solAcik = useSolSutunAcik();
  const lg = useGenisEkran(LG_SORGUSU);
  if (solAcik) return 'sutun';
  return lg ? 'akis' : null;
}

/**
 * Yan sütunun içeriği gelene kadar yerini tutan boş kart. Sütunun yeri ilk
 * çizimden ayrılmasaydı içerik gelince orta sütun yana kayardı (ölçüldü:
 * 1280'de 340'tan 149'a).
 */
export const SutunYerTutucu: React.FC = () => (
  <div aria-hidden className="h-72 animate-pulse rounded-2xl border border-gray-200 bg-white" />
);

export const ProfilSayfaDuzeni: React.FC<{
  /**
   * Yan sütunun içeriği. Verilmezse (oturum yok) ana sütun tek başına
   * ortada duruyor; boş bir sütun ya da yer tutucu çizilmiyor.
   */
  yanSutun?: React.ReactNode;
  /**
   * Sol sütunun içeriği (Kampüsüm). Yalnız `SOL_SUTUN_SORGUSU` tuttuğunda
   * çiziliyor; tutmadığında çağıran aynı paneli ana sütuna koyuyor.
   */
  solSutun?: React.ReactNode;
  /**
   * Düzen uygulanmasın — `/cv` DÜZENLEME kipi. O kip kendi iki sütunlu
   * iskeletini (solda bölüm listesi, sağda form) kullanıyor ve 600
   * piksellik sütuna sığdırılmıyor; içerik olduğu gibi çiziliyor.
   */
  devreDisi?: boolean;
  /**
   * Yan sütun ekrandan uzun olabiliyor: sol sütunun yapışma kuralı ona da
   * uygulansın, alttaki kutu sayfa bitmeden görünsün. Kendi profilin
   * ve başkasınınki istiyor; şirket sayfasının sütunu aynı.
   */
  yanSutunUzun?: boolean;
  /**
   * İçerik yüklenirken ana sütun en az ekran boyunda: alt bilgi görünür
   * alanda belirip içerik gelince aşağı kaçmasın.
   */
  yukleniyor?: boolean;
  children: React.ReactNode;
}> = ({ yanSutun, solSutun, devreDisi = false, yanSutunUzun = false, yukleniyor = false, children }) => {
  const genis = useGenisEkran(XL_SORGUSU);
  const [yanRef, yanUst] = useYapismaUstu();
  const solAcik = useSolSutunAcik();
  if (devreDisi) return <>{children}</>;
  const sol = solAcik && solSutun ? solSutun : null;
  return (
    <div className={PROFIL_SAYFA_DUZENI}>
      {sol && <SolSutun>{sol}</SolSutun>}
      <div className={`${PROFIL_ANA_SUTUNU}${sol ? ' shrink-0' : ''}${yukleniyor ? ' min-h-dvh' : ''}`}>{children}</div>
      {genis && yanSutun && (
        <aside
          aria-label="Önerilenler"
          ref={yanRef}
          className={PROFIL_YAN_SUTUNU}
          style={yanSutunUzun ? { top: yanUst } : undefined}
        >
          {yanSutun}
        </aside>
      )}
    </div>
  );
};
