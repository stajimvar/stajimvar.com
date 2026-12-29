import React from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, X } from 'lucide-react';
import { gecenSure } from '../../lib/gecen-sure.mjs';
import { sorudanAyir } from '../../lib/gunun-sorusu.mjs';
import { useModalErisim } from '../../lib/modal-erisim';
import { bellegeYaz, bellektenOku } from '../../lib/oturum-bellegi.mjs';
import { SORU_CEVABI_SINIRI, soruCevaplariniGetir, type AkisPaylasimi } from '../../lib/queries/sosyal';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { ProfilFotografi } from './ProfilFotografi';
import { ResmiTik } from './ResmiTik';

const YUZ_ADEDI = 3;

const yazarAdi = (p: AkisPaylasimi) => p.yazar.gorunenAd ?? (p.yazar.kullaniciAdi ? `@${p.yazar.kullaniciAdi}` : 'Kişi');

/**
 * GÜNÜN SORUSUNUN CEVAPLARI (28 Aralık 2026, kullanıcı tasarımı): "Cevapla"nın
 * sağında en çok üç yüz ve "N cevap"; basınca cevaplar listeleniyor.
 *
 * Sayı, okuma kuralının bu kullanıcıya verdiği satırların sayısı: listede kaç
 * cevap varsa o yazıyor. Cevap yoksa, okunurken ve alınamazsa hiçbir şey
 * yazmıyor; satırın boyu "Cevapla" düğmesinden geldiği için kart oynamıyor.
 */
export const SoruCevaplari: React.FC<{
  soru: string;
  kullaniciId: string;
  /** Kendi eski fotoğrafın (AkisKarti'ndaki yedek); başkasınınki okunmuyor. */
  ogrenciAvatarAdresi: string | null;
  /** Paylaşım sonrası artıyor; yeni cevap sayıya giriyor. */
  tazele: number;
  onNavigate: (yol: string) => void;
}> = ({ soru, kullaniciId, ogrenciAvatarAdresi, tazele, onNavigate }) => {
  /* `akis` öneki: paylaşım ve silme `akis` kayıtlarını düşürürken bu da düşüyor. */
  const anahtar = `akis-cevaplari:${soru}`;
  const [cevaplar, setCevaplar] = React.useState<AkisPaylasimi[]>(
    () => (bellektenOku(kullaniciId, anahtar) as AkisPaylasimi[] | undefined) ?? [],
  );
  const [acik, setAcik] = React.useState(false);
  const kapat = React.useCallback(() => setAcik(false), []);
  const kutuRef = useModalErisim<HTMLDivElement>(acik, kapat);

  React.useEffect(() => {
    let iptal = false;
    soruCevaplariniGetir(soru)
      .then((l) => {
        if (iptal) return;
        bellegeYaz(kullaniciId, anahtar, l);
        setCevaplar(l);
      })
      /* Sayı bilinmiyorsa yazılmıyor; soru ve "Cevapla" yerinde. */
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [soru, anahtar, kullaniciId, tazele]);

  if (cevaplar.length === 0) return null;
  const adet = `${cevaplar.length}${cevaplar.length >= SORU_CEVABI_SINIRI ? '+' : ''} cevap`;
  const yuzler = cevaplar.filter((p, i) => cevaplar.findIndex((q) => q.yazarId === p.yazarId) === i).slice(0, YUZ_ADEDI);
  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    setAcik(false);
    onNavigate(yol);
  };
  const yuz = (p: AkisPaylasimi, sinif: string) => (
    <ProfilFotografi
      ad={yazarAdi(p)}
      yol={p.yazar.avatarYolu}
      yedekAdres={(p.yazarId === kullaniciId ? ogrenciAvatarAdresi : null) ?? p.yazar.logoAdresi}
      tur={p.yazar.sirketId ? 'kurum' : 'kisi'}
      className={`shrink-0 rounded-full ${sinif}`}
    />
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setAcik(true)}
        aria-haspopup="dialog"
        aria-expanded={acik}
        aria-label={`${adet}, cevapları göster`}
        className={`-mr-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        <span aria-hidden className="flex -space-x-1">
          {yuzler.map((p) => (
            <span key={p.id} className="rounded-full ring-2 ring-white">{yuz(p, 'h-7 w-7 text-[13px]')}</span>
          ))}
        </span>
        {adet}
        <ChevronRight aria-hidden className="h-4 w-4 text-gray-500" />
      </button>
      {acik &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-4"
            onClick={(olay) => olay.target === olay.currentTarget && kapat()}
          >
            <div
              ref={kutuRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="soru-cevaplari-baslik"
              tabIndex={-1}
              className="flex max-h-[85dvh] w-full flex-col rounded-t-2xl bg-white pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:max-w-lg sm:rounded-2xl"
            >
              <div className="flex shrink-0 items-start justify-between gap-2 border-b border-gray-200 py-2 pl-4 pr-2">
                <div className="min-w-0 py-1.5">
                  <h2 id="soru-cevaplari-baslik" className="text-base font-bold leading-snug text-gray-900">{soru}</h2>
                  <p className="text-[13px] text-gray-600">{adet}</p>
                </div>
                <button
                  type="button"
                  onClick={kapat}
                  aria-label="Kapat"
                  className={`grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full text-gray-700 hover:bg-gray-100 ${ODAK_HALKASI}`}
                >
                  <X aria-hidden className="h-5 w-5" />
                </button>
              </div>
              <ul className="divide-y divide-gray-100 overflow-y-auto overscroll-contain px-4">
                {cevaplar.map((p) => {
                  const kimlik = (
                    <>
                      {yuz(p, 'h-10 w-10 text-sm')}
                      <span className="min-w-0">
                        <span className="flex items-center gap-1 text-sm font-bold text-gray-900">
                          <span className="truncate">{yazarAdi(p)}</span>
                          <ResmiTik resmiMi={p.yazar.resmiMi} className="h-3.5 w-3.5" />
                        </span>
                        <span className="block text-[13px] text-gray-600">{gecenSure(p.olusturmaAni)}</span>
                      </span>
                    </>
                  );
                  const yol = p.yazar.kullaniciAdi ? profilYolu(p.yazar.kullaniciAdi) : null;
                  return (
                    <li key={p.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        {yol ? (
                          <a href={yol} onClick={git(yol)} className={`flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl ${ODAK_HALKASI}`}>{kimlik}</a>
                        ) : (
                          <span className="flex min-h-11 min-w-0 items-center gap-2.5">{kimlik}</span>
                        )}
                        <a
                          href={`/paylasim/${p.id}`}
                          onClick={git(`/paylasim/${p.id}`)}
                          aria-label={`${yazarAdi(p)}: paylaşımı aç`}
                          className={`inline-flex min-h-11 shrink-0 items-center rounded-xl px-2 text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
                        >
                          Paylaşımı aç
                        </a>
                      </div>
                      <p className="mt-1 whitespace-pre-line break-words text-base leading-normal text-gray-900">{sorudanAyir(p.aciklama)?.cevap}</p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
