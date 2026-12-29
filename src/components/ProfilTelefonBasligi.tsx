import React from 'react';
import { Award, Bookmark, Eye, FileText, Send, Settings } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../lib/renk-token';
import { KAPAK_SINIFI } from '../lib/kapak-orani';
import { HAP, HAP_BIRINCIL, OkulKampusBaglantisi, TAM_HUCRE, YARIM_HUCRE } from './sosyal/ProfilKimlikKalibi';
import { Logo } from './Logo';
import { Skeleton } from '../ui';

/**
 * PROFİLİN TELEFON BAŞLIĞI — KENDİ PROFİLİN VE BAŞKASININKİ AYNI BİLEŞEN
 * (29 Aralık 2026, kullanıcı: "ben nasıl görüyorsam başkası da öyle görsün")
 *
 * Yalnız `sm` altında; üstünde aynı bant 600 piksellik sütunda. Burada sorgu da
 * sahiplik kararı da yok: farklı olan her şey (ayarlar/paylaş, düğme sırası,
 * arayış kartı ve kısayollar) çağıranın verdiği yuvalardan geliyor, yani
 * sahibe özel bir öğe ziyaretçide ağaca hiç girmiyor.
 *
 * KAPAK YOK, MARKA BANDI VAR (29 Aralık 2026, kullanıcı kararı): kapak
 * yüklenemiyor; herkeste beyaz zeminde yazılı StajımVar logosu. Bant veriyi
 * beklemiyor, yeri ilk çizimden ayrılı.
 */
export const BANT_DUGMESI = `inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-gray-200 bg-white text-sm font-bold text-gray-900 shadow-sm hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`;

/*
  BANDIN DUVAR KÂĞIDI (29 Aralık 2026, kullanıcının seçtiği görsel): arkada
  öğrencinin eksikleri akıyor, önlerinde duran "StajımVar" onların cevabı.
  Yazılar logonun, avatarın ve düğmelerin arkasından geçiyor, kenarda
  bilerek kesiliyor. Kaydırma (em) satır başlarının alt alta dizilmesini
  önlüyor. Dekoratif: okunmuyor, seçilmiyor, arama özetine girmiyor.
*/
const DUVAR_SATIRLARI: { kayma: number; metinler: string[] }[] = [
  { kayma: -5.19, metinler: ['Mentorum yok', 'Yardım eden yok', 'Çevrem yok', 'Nereden başlasam?', 'İş ilanı yok'] },
  { kayma: -8.58, metinler: ['Tanıdığım yok', 'Nereye başvursam?', 'Fikrim yok', 'Referansım yok', 'Kime sorsam?'] },
  { kayma: -6.42, metinler: ['Referansım yok', 'Rehberim yok', 'İlan bulamıyorum', 'Yol gösteren yok', 'Çevrem yok'] },
  { kayma: -9.62, metinler: ['Rehberim yok', 'İş ilişkim yok', 'Mentorum yok', 'İlan bulamıyorum', 'Fikrim yok'] },
  { kayma: -7.26, metinler: ['Çevrem yok', 'Staj bulamıyorum', 'Bağlantım yok', 'Yolumu bilmiyorum', 'Tanıdığım yok'] },
  { kayma: -5.66, metinler: ['Yolumu bilmiyorum', 'Kime sorsam?', 'İş ilişkim yok', 'Nasıl başvursam?', 'Mentorum yok'] },
];

/* Logonun çevresinde yazılar silikleşiyor; ölçü logonun puntosuna bağlı ki her genişlikte onu sarsın. */
const LOGO_BOSLUGU = 'radial-gradient(ellipse calc(var(--logo-punto) * 31.3 / 11) calc(var(--logo-punto) * 8.4 / 11) at center, transparent 78%, #000 125%)';

/*
  Punto ve satır aralığı bantla birlikte büyüyor, yani desen her telefonda
  aynı; yalnız 393 pikselin altında punto inmiyor. Cümleler iki kez yazılı:
  tek tur, satırın sağını her genişlikte doldurmuyor.
*/
const DuvarKagidi: React.FC = () => (
  <div
    aria-hidden
    data-nosnippet
    className="pointer-events-none absolute inset-0 select-none overflow-hidden text-[length:var(--bant-yazi)] font-semibold leading-none tracking-[-0.01em]"
    style={{ maskImage: LOGO_BOSLUGU, WebkitMaskImage: LOGO_BOSLUGU }}
  >
    {DUVAR_SATIRLARI.map(({ kayma, metinler }, i) => (
      <div
        key={i}
        className={`absolute flex -translate-y-1/2 gap-[1.8em] whitespace-nowrap ${i % 2 ? 'text-[#b3bac8]' : 'text-[#98a1b5]'}`}
        style={{ top: `${9.9 + i * 16.27}%`, left: `${kayma}em` }}
      >
        {[...metinler, ...metinler].map((metin, k) => (
          <span key={k}>{metin}</span>
        ))}
      </div>
    ))}
  </div>
);

/*
  LOGO TAM ORTADA — satır kutusu değil, GÖRÜNEN harfler. "j"nin kuyruğu ve
  harf aralığı kutuyu kaydırıyor; pay yazı tipine bağlı ve logo sistem yazı
  tipinde (telefondan telefona değişiyor). O yüzden sabit sayı yok, tarayıcıya
  soruluyor. Boyamadan önce ve `transform` ile: hiçbir şey yerinden oynamıyor.
*/
function gorunenYaziyiOrtala(kap: HTMLElement | null) {
  const yazi = kap?.querySelector<HTMLElement>('.font-black');
  const kalem = document.createElement('canvas').getContext('2d');
  if (!kap || !yazi || !kalem) return;
  const stil = getComputedStyle(yazi);
  const punto = parseFloat(stil.fontSize);
  /* Büyük puntoda: küçükte piksel yuvarlaması sonucu oynatıyor. */
  const P = 200;
  kalem.font = `${stil.fontWeight} ${P}px ${stil.fontFamily}`;
  const o = kalem.measureText(yazi.textContent ?? '');
  /*
    Taban çizgisi hesaplanmıyor, sıfır boyutlu bir işaretle okunuyor: tarayıcı
    satır payını tam piksele yuvarlıyor ve hesap 390 pikselde 1,5 piksel şaşıyordu.
  */
  const isaret = document.createElement('span');
  isaret.style.display = 'inline-block';
  yazi.append(isaret);
  const taban = isaret.getBoundingClientRect().bottom;
  isaret.remove();
  const kutu = kap.getBoundingClientRect();
  if (!punto || !kutu.height) return;
  const aralik = ((parseFloat(stil.letterSpacing) || 0) / punto) * P;
  const x = (o.width - o.actualBoundingBoxRight + aralik + o.actualBoundingBoxLeft) / 2 / P;
  const y = (o.actualBoundingBoxAscent - o.actualBoundingBoxDescent) / 2 / P - (taban - kutu.top - kutu.height / 2) / punto;
  kap.style.transform = `translate(calc(${x} * var(--logo-punto)), calc(${y} * var(--logo-punto)))`;
}

/*
  Logonun puntosu genişlikle büyüyor ki 320 pikselde sağdaki düğmeye değmesin.

  GENİŞ EKRAN AYNI BANT, SÜTUNA GÖRE (kullanıcı onaylı görsel, 29 Aralık
  2026): orada bant pencerede değil 600 piksellik sütunda, ölçüler bu yüzden
  `vw` değil `cqw`. Yükseklik 160: 3:1 kimliği ekranın altına itiyordu.
*/
const BANT_OLCUSU = {
  telefon: `${KAPAK_SINIFI} [--bant-yazi:max(10.6px,2.7vw)] [--logo-punto:11vw]`,
  /* Logo bileşeni `sm` üstünde kendi puntosuna dönüyor; burada bandınki geçerli. */
  genis:
    'aspect-[598/160] overflow-hidden rounded-t-[15px] [container-type:inline-size] [--bant-yazi:2.41cqw] [--logo-punto:9.46cqw] [&_.font-black]:text-[length:var(--logo-punto)]',
} as const;

export const MarkaBandi: React.FC<{ logosuz?: boolean; genis?: boolean; children?: React.ReactNode }> = ({ logosuz = false, genis = false, children }) => {
  const logoRef = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => gorunenYaziyiOrtala(logoRef.current), []);
  return (
    <div className={`relative w-full border-b border-gray-200 bg-white ${BANT_OLCUSU[genis ? 'genis' : 'telefon']}`}>
      {!logosuz && (
        <>
          <DuvarKagidi />
          <div ref={logoRef} aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Logo />
          </div>
        </>
      )}
      {children && <div className="absolute right-3 top-3 flex gap-2">{children}</div>}
    </div>
  );
};

/** Profil okunurken başlığın yeri. Logo yok: gelen sayfa kendi kapağı olan bir şirket olabilir. */
export const ProfilTelefonIskeleti: React.FC = () => (
  <div aria-hidden className="bg-white pb-2">
    <MarkaBandi logosuz />
    <div className="px-4">
      <div className="relative -mt-11.5 h-23 w-23 animate-pulse rounded-full bg-gray-100 ring-4 ring-white" />
      <Skeleton className="mt-3 h-7 w-44" />
      <Skeleton className="mt-1 h-5 w-32" />
      <Skeleton className="mt-2.5 h-5 w-52" />
      <Skeleton className="mt-1 h-5 w-60" />
      <Skeleton className="mt-3 h-5 w-48" />
      <Skeleton className="mt-4 h-11 w-full rounded-full" />
    </div>
  </div>
);

/** Aynı yer tutucunun geniş ekran hâli; ölçüler `OGRENCI_*` kalıbının verdiği satırlarla aynı. */
export const ProfilGenisIskeleti: React.FC = () => (
  <div aria-hidden>
    <MarkaBandi genis logosuz />
    <div className="px-6 pb-5">
      <div className="relative -mt-14 h-28 w-28 animate-pulse rounded-full bg-gray-100 ring-4 ring-white" />
      <Skeleton className="mt-3 h-7.5 w-64" />
      <Skeleton className="mt-0.5 h-6 w-40" />
      <Skeleton className="mt-2 h-5 w-96" />
      <Skeleton className="mt-1 h-5 w-60" />
      <Skeleton className="mt-1 h-5 w-52" />
      <Skeleton className="mb-3 mt-4 h-5 w-64" />
    </div>
    <div className="h-12 border-b border-gray-200" />
  </div>
);

export const ProfilTelefonBasligi: React.FC<{
  className?: string;
  ad: string;
  /** Adın yanındaki resmî hesap işareti. */
  tik?: React.ReactNode;
  avatar: React.ReactNode;
  /** Bandın sağ üstü: kendi profilinde ayarlar, başkasınınkinde paylaş. */
  bantEylemi?: React.ReactNode;
  kurucuRozetleri: string[];
  /** `undefined` satır okunmadı: yerinde iskelet. */
  kullaniciAdi: string | null | undefined;
  biyografi?: string | null;
  okul: string | null;
  okulYolu: string;
  /** Okul ayrı istekte geliyor: cevabı gelene kadar satırın yeri. */
  okulBekliyor?: boolean;
  /** Bölüm, sınıf ve şehir; boş olanlar yazılmıyor. */
  bilgiler: (string | null | undefined)[];
  sayaclar: React.ReactNode;
  /** Sayaçların altındaki düğme sırası. */
  eylemler?: React.ReactNode;
  onNavigate?: (yol: string) => void;
  /** Yalnız kendi profilinde: arayış kartı ve kısayollar. */
  children?: React.ReactNode;
}> = ({
  className = '',
  ad,
  tik,
  avatar,
  bantEylemi,
  kurucuRozetleri,
  kullaniciAdi,
  biyografi,
  okul,
  okulYolu,
  okulBekliyor = false,
  bilgiler,
  sayaclar,
  eylemler,
  onNavigate,
  children,
}) => {
  const bilgi = bilgiler.filter(Boolean).join(' · ');
  return (
    <div className={`bg-white pb-2 ${className}`}>
      <MarkaBandi>{bantEylemi}</MarkaBandi>

      <div className="px-4">
        <div className="flex items-start gap-3">
          <div className="relative -mt-11.5 shrink-0">{avatar}</div>
          {kurucuRozetleri.length > 0 && (
            <ul aria-label="Rozetler" className="flex min-w-0 flex-1 flex-wrap justify-end gap-1.5 pt-1">
              {kurucuRozetleri.map((alan) => (
                <li key={alan} className="inline-flex min-w-0 items-center gap-1 rounded-2xl bg-amber-100 px-3 py-1 text-[13px] font-bold leading-tight text-amber-900">
                  <Award aria-hidden className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 break-words">Kurucu Üye · {alan}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2">
          <h1 className="min-w-0 max-w-full break-words text-[22px] font-extrabold leading-tight tracking-tight text-gray-900">{ad}</h1>
          {tik}
        </div>
        {kullaniciAdi === undefined ? (
          <Skeleton className="mt-0.5 h-5 w-32" />
        ) : (
          /* Bağlantı değil: adres yine bu sayfaya dönüyordu. */
          kullaniciAdi && <p className="mt-0.5 truncate text-sm text-gray-600">@{kullaniciAdi}</p>
        )}
        {biyografi && <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-gray-800">{biyografi}</p>}
        {okul && (
          /* `after` kutusu satır içindeki bağlantıyı 44 piksellik dokunma alanına tamamlıyor. */
          <p className="mt-2.5 break-words text-sm [&>a]:relative [&>a]:font-semibold [&>a]:after:absolute [&>a]:after:-inset-y-3 [&>a]:after:inset-x-0 [&>a]:after:content-['']">
            <OkulKampusBaglantisi okul={okul} yol={okulYolu} onNavigate={onNavigate} />
          </p>
        )}
        {!okul && okulBekliyor && <Skeleton className="mt-2.5 h-5 w-52" />}
        {bilgi && <p className="mt-1 break-words text-sm text-gray-600">{bilgi}</p>}

        {sayaclar}

        {eylemler && <div className="mt-1.5">{eylemler}</div>}

        {children}
      </div>
    </div>
  );
};

/** Kendi profilinin bant düğmesi. */
export const TelefonAyarDugmesi: React.FC<{ onAyarlar: () => void }> = ({ onAyarlar }) => (
  <button type="button" onClick={onAyarlar} aria-haspopup="dialog" aria-label="Ayarlar" className={BANT_DUGMESI}>
    <Settings aria-hidden className="h-5 w-5" />
  </button>
);

/** Kendi profilinin düğme sırası. */
export const TelefonSahipEylemleri: React.FC<{ onDuzenle: () => void; onCv?: () => void }> = ({ onDuzenle, onCv }) => (
  <div className="flex flex-wrap gap-2">
    <button type="button" onClick={onDuzenle} className={`${HAP_BIRINCIL} ${onCv ? YARIM_HUCRE : TAM_HUCRE}`}>
      Profili düzenle
    </button>
    {onCv && (
      <button type="button" onClick={onCv} className={`${HAP} ${YARIM_HUCRE}`}>
        <FileText aria-hidden className="h-4 w-4 shrink-0" />
        Özgeçmiş
      </button>
    )}
  </div>
);

/** Kendi profilinin üç kısayolu. */
export const TelefonKisayollari: React.FC<{
  onBasvurular?: () => void;
  onKaydettiklerim?: () => void;
  onBaskasiGibi?: () => void;
}> = ({ onBasvurular, onKaydettiklerim, onBaskasiGibi }) => {
  const karolar = [
    { etiket: 'Başvurularım', ikon: Send, eylem: onBasvurular, zemin: 'bg-blue-50 hover:bg-blue-100', renk: 'text-blue-700' },
    { etiket: 'Kaydettiklerim', ikon: Bookmark, eylem: onKaydettiklerim, zemin: 'bg-amber-50 hover:bg-amber-100', renk: 'text-amber-700' },
    { etiket: 'Başkası gibi gör', ikon: Eye, eylem: onBaskasiGibi, zemin: 'bg-violet-50 hover:bg-violet-100', renk: 'text-violet-700' },
  ].filter((k) => k.eylem);
  if (karolar.length === 0) return null;
  return (
    <div className="mt-3 flex gap-2.5">
      {karolar.map((k) => (
        <button
          key={k.etiket}
          type="button"
          onClick={k.eylem}
          className={`flex min-h-19 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl px-1 py-2.5 text-center text-[13px] font-bold leading-tight text-gray-900 ${k.zemin} ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          <k.ikon aria-hidden className={`h-5 w-5 ${k.renk}`} />
          {k.etiket}
        </button>
      ))}
    </div>
  );
};
