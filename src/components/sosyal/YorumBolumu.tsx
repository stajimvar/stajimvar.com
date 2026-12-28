import React from 'react';
import { Heart } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  SosyalHata,
  YORUM_EN_FAZLA,
  paylasimYorumlariGetir,
  yorumBegeniDegistir,
  yorumSil,
  yorumYaz,
  type PaylasimYorumu,
} from '../../lib/queries/sosyal';
import { gecenSure } from '../../lib/gecen-sure.mjs';
import { ResmiTik } from './ResmiTik';
import { ProfilFotografi } from './ProfilFotografi';

/**
 * YORUM BÖLÜMÜ (19 Aralık 2026, "Facebook gibi")
 *
 * Yorumlar eskiden yeniye; yanıtlar üst yorumun altında, tek seviye.
 * Yanıta "Yanıtla" denince aynı üst yoruma @ad ile yazılıyor. Her yorumda
 * kalp ve gerçek beğeni sayısı; beğenenlerin kimliği gösterilmiyor.
 * Silme yalnız yorumun ya da paylaşımın sahibine görünüyor (sunucu da
 * aynı kuralla siliyor).
 */
export const YorumBolumu: React.FC<{
  postId: string;
  onProfilAc: (kullaniciAdi: string) => void;
  onSayiDegisti?: (adet: number) => void;
  /** Karttaki "Yorum yaz…" satırından açıldı: imleç yazma kutusunda başlıyor. */
  odakla?: boolean;
}> = ({ postId, onProfilAc, onSayiDegisti, odakla }) => {
  const [yorumlar, setYorumlar] = React.useState<PaylasimYorumu[] | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [tazele, setTazele] = React.useState(0);
  const [yanitlanan, setYanitlanan] = React.useState<{ ustId: string; ad: string } | null>(null);
  const onSayiRef = React.useRef(onSayiDegisti);
  onSayiRef.current = onSayiDegisti;

  React.useEffect(() => {
    let iptal = false;
    paylasimYorumlariGetir(postId)
      .then((l) => {
        if (iptal) return;
        setYorumlar(l);
        setHata(null);
        onSayiRef.current?.(l.length);
      })
      .catch((e) => !iptal && setHata(e instanceof SosyalHata ? e.message : 'Yorumlar alınamadı.'));
    return () => {
      iptal = true;
    };
  }, [postId, tazele]);

  const yenile = () => setTazele((n) => n + 1);

  const begen = async (y: PaylasimYorumu) => {
    const yeni = !y.begendim;
    /* Anlık görünüm; hata olursa sunucudan yeniden okunuyor. */
    setYorumlar((l) =>
      l?.map((x) => (x.id === y.id ? { ...x, begendim: yeni, begeniAdedi: x.begeniAdedi + (yeni ? 1 : -1) } : x)) ?? l,
    );
    try {
      await yorumBegeniDegistir(y.id, yeni);
    } catch {
      yenile();
    }
  };

  const sil = async (y: PaylasimYorumu) => {
    if (!window.confirm('Yorum silinsin mi? Yanıtlarıyla birlikte kaldırılır.')) return;
    try {
      await yorumSil(y.id);
    } finally {
      yenile();
    }
  };

  const ustler = (yorumlar ?? []).filter((y) => !y.ustId);
  const yanitlari = (id: string) => (yorumlar ?? []).filter((y) => y.ustId === id);
  const adi = (y: PaylasimYorumu) => y.gorunenAd || (y.kullaniciAdi ? `@${y.kullaniciAdi}` : 'Bir öğrenci');

  const Satir: React.FC<{ y: PaylasimYorumu; ustId: string; yanitMi: boolean }> = ({ y, ustId, yanitMi }) => (
    <li className="flex gap-2.5">
      <ProfilFotografi ad={adi(y)} yol={y.avatarYolu} className={`${yanitMi ? 'h-7 w-7' : 'h-8 w-8'} shrink-0 rounded-full text-xs`} />
      <div className="min-w-0 flex-1">
        <div className="inline-block max-w-full rounded-2xl bg-gray-100 px-3 py-2">
          {y.kullaniciAdi ? (
            <button
              type="button"
              onClick={() => onProfilAc(y.kullaniciAdi!)}
              className={`cursor-pointer text-sm font-bold text-gray-900 hover:underline ${ODAK_HALKASI}`}
            >
              {adi(y)}
            </button>
          ) : (
            <span className="text-sm font-bold text-gray-900">{adi(y)}</span>
          )}
          <ResmiTik resmiMi={y.resmiMi} className="ml-1 h-3.5 w-3.5 align-[-2px]" />
          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-gray-800">{y.metin}</p>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-3 px-2 text-[13px] font-semibold text-gray-500">
          <span>{gecenSure(y.olusturmaAni)}</span>
          <button
            type="button"
            onClick={() => void begen(y)}
            aria-pressed={y.begendim}
            aria-label={y.begendim ? 'Yorum beğenisini kaldır' : 'Yorumu beğen'}
            className={`inline-flex min-h-8 cursor-pointer items-center gap-1 ${y.begendim ? 'text-rose-600' : 'hover:text-gray-800'} ${ODAK_HALKASI}`}
          >
            <Heart aria-hidden className={`h-3.5 w-3.5 ${y.begendim ? 'fill-rose-600' : ''}`} />
            {y.begeniAdedi > 0 ? y.begeniAdedi : 'Beğen'}
          </button>
          <button
            type="button"
            onClick={() => setYanitlanan({ ustId, ad: y.kullaniciAdi ?? '' })}
            className={`min-h-8 cursor-pointer hover:text-gray-800 ${ODAK_HALKASI}`}
          >
            Yanıtla
          </button>
          {y.silebilir && (
            <button
              type="button"
              onClick={() => void sil(y)}
              className={`min-h-8 cursor-pointer hover:text-rose-700 ${ODAK_HALKASI}`}
            >
              Sil
            </button>
          )}
        </div>
      </div>
    </li>
  );

  return (
    <section aria-label="Yorumlar" className="space-y-3 border-t border-gray-100 px-4 py-3">
      {hata && <p role="alert" className="text-xs font-semibold text-rose-700">{hata}</p>}
      {yorumlar === null && !hata && <div aria-busy="true" className="h-10 animate-pulse rounded-xl bg-gray-100" />}
      {ustler.length > 0 && (
        <ul className="space-y-3">
          {ustler.map((y) => (
            <React.Fragment key={y.id}>
              <Satir y={y} ustId={y.id} yanitMi={false} />
              {(yanitlari(y.id).length > 0 || yanitlanan?.ustId === y.id) && (
                <li className="pl-10">
                  <ul className="space-y-2">
                    {yanitlari(y.id).map((r) => (
                      <Satir key={r.id} y={r} ustId={y.id} yanitMi />
                    ))}
                  </ul>
                  {yanitlanan && yanitlanan.ustId === y.id && (
                    <YorumGirisi
                      key={`${y.id}-${yanitlanan.ad}`}
                      postId={postId}
                      ustId={y.id}
                      baslangic={yanitlanan.ad ? `@${yanitlanan.ad} ` : ''}
                      yerTutucu="Yanıt yaz…"
                      odakla
                      onGonderildi={() => {
                        setYanitlanan(null);
                        yenile();
                      }}
                      onVazgec={() => setYanitlanan(null)}
                    />
                  )}
                </li>
              )}
            </React.Fragment>
          ))}
        </ul>
      )}
      <YorumGirisi postId={postId} ustId={null} yerTutucu="Yorum yaz…" odakla={odakla} onGonderildi={yenile} />
    </section>
  );
};

const YorumGirisi: React.FC<{
  postId: string;
  ustId: string | null;
  yerTutucu: string;
  baslangic?: string;
  odakla?: boolean;
  onGonderildi: () => void;
  onVazgec?: () => void;
}> = ({ postId, ustId, yerTutucu, baslangic = '', odakla, onGonderildi, onVazgec }) => {
  const [metin, setMetin] = React.useState(baslangic);
  const [gonderiliyor, setGonderiliyor] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  const kimlik = React.useId();

  const gonder = async (olay: React.FormEvent) => {
    olay.preventDefault();
    if (gonderiliyor || !metin.trim()) return;
    setGonderiliyor(true);
    setHata(null);
    try {
      await yorumYaz(postId, metin, ustId);
      setMetin('');
      onGonderildi();
    } catch (e) {
      setHata(e instanceof SosyalHata ? e.message : 'Yorum gönderilemedi.');
    } finally {
      setGonderiliyor(false);
    }
  };

  return (
    <form onSubmit={gonder} className="mt-2 space-y-1">
      <div className="flex items-end gap-2">
        <label htmlFor={kimlik} className="sr-only">{yerTutucu}</label>
        <textarea
          id={kimlik}
          value={metin}
          autoFocus={odakla}
          onChange={(e) => setMetin(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
            if (e.key === 'Escape') onVazgec?.();
          }}
          rows={1}
          maxLength={YORUM_EN_FAZLA}
          placeholder={yerTutucu}
          className={`block min-h-10 w-full resize-none rounded-2xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:bg-white ${ODAK_HALKASI}`}
        />
        <button
          type="submit"
          disabled={gonderiliyor || !metin.trim()}
          className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center rounded-full bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          {gonderiliyor ? '…' : 'Gönder'}
        </button>
      </div>
      {hata && <p role="alert" className="text-xs font-semibold text-rose-700">{hata}</p>}
    </form>
  );
};
