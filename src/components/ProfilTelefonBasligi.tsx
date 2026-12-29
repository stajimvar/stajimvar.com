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
 * Yalnız `sm` altında; tablet ve masaüstü eski düzeninde. Burada sorgu da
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
  Logo bandın ortasında değil biraz üstünde: altta avatar banda biniyor.
  Punto genişlikle büyüyor ki 320 pikselde avatara ve sağdaki düğmeye değmesin.
*/
const MarkaBandi: React.FC<{ logosuz?: boolean; children?: React.ReactNode }> = ({ logosuz = false, children }) => (
  <div className={`relative w-full border-b border-gray-200 bg-white ${KAPAK_SINIFI}`}>
    {!logosuz && (
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[33%] flex -translate-y-1/2 justify-center [--logo-punto:11vw]">
        <Logo />
      </div>
    )}
    {children && <div className="absolute right-3 top-3 flex gap-2">{children}</div>}
  </div>
);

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
