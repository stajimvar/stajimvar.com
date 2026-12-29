import React from 'react';
import { Award, Bookmark, Eye, FileText, Image as ImageIcon, ImagePlus, Send, Settings } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../lib/renk-token';
import { HAP, HAP_BIRINCIL, OkulKampusBaglantisi, TAM_HUCRE, YARIM_HUCRE } from './sosyal/ProfilKimlikKalibi';
import { KapakFotografi } from './sosyal/KapakFotografi';
import { Skeleton } from '../ui';

/**
 * KENDİ PROFİLİNİN TELEFON BAŞLIĞI (29 Aralık 2026, kullanıcı onaylı görsel)
 *
 * Yalnız `sm` altında ve yalnız sahibinde; tablet, masaüstü ve başkasının
 * profili `ProfilBasligi`nin eski düzeninde. Veri ve eylemlerin tamamı
 * oradan geliyor: burada sorgu da sahiplik kararı da yok.
 *
 * KAPAK YOKSA UYDURMA GÖRSEL YOK: düz açık mavi zemin ve "Kapak ekle".
 * Bandın yeri üç durumda da aynı (3:1), satır gelince bir şey kaymıyor.
 */
const BANT_DUGMESI = `inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-white text-sm font-bold text-gray-900 shadow-sm hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`;

export const ProfilTelefonBasligi: React.FC<{
  className?: string;
  ad: string;
  avatar: React.ReactNode;
  /** `undefined` satır okunmadı, `null` kapak yok. */
  kapakYolu: string | null | undefined;
  /** Satır gelmediyse yok: kaydedilemeyecek bir kapak seçtirilmiyor. */
  onKapak?: () => void;
  onAyarlar: () => void;
  kurucuRozetleri: string[];
  /** `undefined` satır okunmadı: yerinde iskelet. */
  kullaniciAdi: string | null | undefined;
  biyografi?: string | null;
  okul: string;
  /** Bölüm, sınıf ve şehir; boş olanlar yazılmıyor. */
  bilgiler: (string | undefined)[];
  sayaclar: React.ReactNode;
  arayis: React.ReactNode;
  onDuzenle: () => void;
  onCv?: () => void;
  onBasvurular?: () => void;
  onKaydettiklerim?: () => void;
  onBaskasiGibi?: () => void;
  onNavigate?: (yol: string) => void;
}> = ({
  className = '',
  ad,
  avatar,
  kapakYolu,
  onKapak,
  onAyarlar,
  kurucuRozetleri,
  kullaniciAdi,
  biyografi,
  okul,
  bilgiler,
  sayaclar,
  arayis,
  onDuzenle,
  onCv,
  onBasvurular,
  onKaydettiklerim,
  onBaskasiGibi,
  onNavigate,
}) => {
  const bilgi = bilgiler.filter(Boolean).join(' · ');
  const karolar = [
    { etiket: 'Başvurularım', ikon: Send, eylem: onBasvurular, zemin: 'bg-blue-50 hover:bg-blue-100', renk: 'text-blue-700' },
    { etiket: 'Kaydettiklerim', ikon: Bookmark, eylem: onKaydettiklerim, zemin: 'bg-amber-50 hover:bg-amber-100', renk: 'text-amber-700' },
    { etiket: 'Başkası gibi gör', ikon: Eye, eylem: onBaskasiGibi, zemin: 'bg-violet-50 hover:bg-violet-100', renk: 'text-violet-700' },
  ].filter((k) => k.eylem);
  return (
    <div className={`bg-white pb-2 ${className}`}>
      <div className="relative">
        {kapakYolu === null ? (
          <div aria-hidden className="aspect-[3/1] w-full bg-blue-50" />
        ) : (
          <KapakFotografi ad={ad} yol={kapakYolu} className="w-full" />
        )}
        <div className="absolute right-3 top-3 flex gap-2">
          {onKapak && kapakYolu !== undefined && (
            kapakYolu === null ? (
              <button type="button" onClick={onKapak} className={`${BANT_DUGMESI} px-4`}>
                <ImagePlus aria-hidden className="h-5 w-5" /> Kapak ekle
              </button>
            ) : (
              <button type="button" onClick={onKapak} aria-label="Kapağı değiştir" className={BANT_DUGMESI}>
                <ImageIcon aria-hidden className="h-5 w-5" />
              </button>
            )
          )}
          <button type="button" onClick={onAyarlar} aria-haspopup="dialog" aria-label="Ayarlar" className={BANT_DUGMESI}>
            <Settings aria-hidden className="h-5 w-5" />
          </button>
        </div>
      </div>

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

        <h1 className="mt-3 break-words text-[22px] font-extrabold leading-tight tracking-tight text-gray-900">{ad}</h1>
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
            <OkulKampusBaglantisi okul={okul} yol="/kampusum" onNavigate={onNavigate} />
          </p>
        )}
        {bilgi && <p className="mt-1 break-words text-sm text-gray-600">{bilgi}</p>}

        {sayaclar}

        <div className="mt-1.5 flex flex-wrap gap-2">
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

        {arayis && <div className="mt-3">{arayis}</div>}

        {karolar.length > 0 && (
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
        )}
      </div>
    </div>
  );
};
