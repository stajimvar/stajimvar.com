import React from 'react';
import { createPortal } from 'react-dom';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { useModalErisim } from '../../lib/modal-erisim';
import { EN_COK_YETENEK, yetenekCevir } from '../../lib/profil-vitrini.mjs';

/**
 * HAKKINDA KUTUSUNDAKİ YETENEKLER (28 Aralık 2026, kullanıcı onayı)
 *
 * Yetenekler CV'de kişiye özel duruyor; profile yalnız öğrencinin kendi
 * seçtikleri çıkıyor. Hiçbir yetenek kendiliğinden seçilmiyor ve öneri olarak
 * da işaretli gelmiyor: seçim, başkalarına açma kararının kendisi.
 */

const METIN_DUGMESI = `inline-flex min-h-11 cursor-pointer items-center text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`;

/** Ziyaretçi ile sahibin ortak görünümü; düğme yok. */
export const YetenekEtiketleri: React.FC<{ yetenekler: string[] }> = ({ yetenekler }) => (
  <ul className="flex flex-wrap gap-2">
    {yetenekler.map((ad) => (
      /* Yetenek adı serbest metin ve bir cümle kadar uzun olabiliyor: kutuyu taşırmıyor, tamamı `title`da. */
      <li key={ad} title={ad} className="max-w-full truncate rounded-full bg-gray-100 px-3 py-1.5 text-[13px] font-medium text-gray-800">
        {ad}
      </li>
    ))}
  </ul>
);

export const ZiyaretciYetenekleri: React.FC<{ yetenekler: string[] }> = ({ yetenekler }) => (
  <>
    <h3 className="mb-2.5 text-sm font-bold text-gray-900">Yetenekler</h3>
    <YetenekEtiketleri yetenekler={yetenekler} />
  </>
);

/** Kendi profilinde: etiketler, "Düzenle" ve seçim penceresi. */
export const SahipYetenekleri: React.FC<{
  /** Profilde görünenler; `null` okunamadı demek. */
  secilenler: string[] | null;
  /** CV'deki yetenek adları. */
  cvdekiler: string[];
  onKaydet: (yetenekler: string[]) => Promise<void>;
  /** CV düzenlemenin yetenek bölümü. */
  onCvyeEkle: () => void;
}> = ({ secilenler, cvdekiler, onKaydet, onCvyeEkle }) => {
  const [acik, setAcik] = React.useState(false);
  const kapat = React.useCallback(() => setAcik(false), []);
  return (
    <>
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-gray-900">Yetenekler</h3>
        {secilenler !== null && secilenler.length > 0 && (
          <button type="button" onClick={() => setAcik(true)} aria-label="Görünen yetenekleri düzenle" className={METIN_DUGMESI}>
            Düzenle
          </button>
        )}
      </div>
      {secilenler === null ? (
        /* "Seçmedin" demek yanlış olurdu: seçim duruyor, yalnız okunamadı. */
        <p className="text-sm text-gray-600">Yeteneklerin şu anda alınamadı. Seçimin değişmedi.</p>
      ) : secilenler.length > 0 ? (
        <YetenekEtiketleri yetenekler={secilenler} />
      ) : cvdekiler.length > 0 ? (
        <>
          <p className="text-sm text-gray-600">CV’ndeki yeteneklerden istediklerini profilinde göster.</p>
          <button type="button" onClick={() => setAcik(true)} className={METIN_DUGMESI}>
            Yetenek seç
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-gray-600">CV’nde henüz yetenek yok. Eklersen burada gösterebilirsin.</p>
          <button type="button" onClick={onCvyeEkle} className={METIN_DUGMESI}>
            CV’ne yetenek ekle
          </button>
        </>
      )}
      {acik && secilenler !== null && (
        <YetenekSecimi secilenler={secilenler} cvdekiler={cvdekiler} onKaydet={onKaydet} onKapat={kapat} />
      )}
    </>
  );
};

const YetenekSecimi: React.FC<{
  secilenler: string[];
  cvdekiler: string[];
  onKaydet: (yetenekler: string[]) => Promise<void>;
  onKapat: () => void;
}> = ({ secilenler, cvdekiler, onKaydet, onKapat }) => {
  const [secim, setSecim] = React.useState(() => secilenler.filter((y) => cvdekiler.includes(y)));
  const [kaydediliyor, setKaydediliyor] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  /*
    Kayıt sürerken kapanmıyor: kapansaydı sunucunun reddi hiçbir yerde
    yazmaz, seçim sessizce eski hâline dönerdi. Ref: kapatma fonksiyonunun
    kimliği değişirse `useModalErisim` odağı başa alıyor.
  */
  const suruyor = React.useRef(false);
  const kapat = React.useCallback(() => {
    if (!suruyor.current) onKapat();
  }, [onKapat]);
  const kutuRef = useModalErisim<HTMLDivElement>(true, kapat);
  const doldu = secim.length >= EN_COK_YETENEK;

  const kaydet = async () => {
    if (suruyor.current) return;
    suruyor.current = true;
    setHata(null);
    setKaydediliyor(true);
    try {
      await onKaydet(secim);
      onKapat();
    } catch (sorun) {
      /* Pencere açık kalıyor: kullanıcının seçimi kaybolmuyor, yeniden deneyebiliyor. */
      setHata(sorun instanceof Error ? sorun.message : 'Yeteneklerin kaydedilemedi.');
      suruyor.current = false;
      setKaydediliyor(false);
    }
  };

  /* Gövdeye portal: kart bir genişlikte gizlenen sütunun içinde; pencere onunla birlikte kaybolmasın. */
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 sm:items-center sm:p-4">
      <div
        ref={kutuRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="yetenek-secim-basligi"
        tabIndex={-1}
        className="flex max-h-[85dvh] w-full flex-col rounded-t-2xl bg-white sm:max-w-md sm:rounded-2xl"
      >
        <div className="space-y-1.5 border-b border-gray-100 p-5 pb-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="yetenek-secim-basligi" className="text-lg font-extrabold text-gray-900">
              Profilinde görünecek yetenekler
            </h2>
            <span aria-live="polite" className="shrink-0 text-sm font-bold tabular-nums text-gray-700">
              {secim.length}/{EN_COK_YETENEK}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-gray-700">Seçtiklerin, profilini görebilen üyelere görünür.</p>
          {doldu && (
            <p role="status" className="text-sm font-semibold text-gray-900">
              En çok {EN_COK_YETENEK} yetenek seçebilirsin. Başka birini eklemek için önce birini kaldır.
            </p>
          )}
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
          {cvdekiler.map((ad) => {
            const secili = secim.includes(ad);
            const kapali = !secili && doldu;
            return (
              <li key={ad}>
                <label
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-2 py-2 text-[15px] ${
                    kapali ? 'cursor-not-allowed text-gray-500' : 'cursor-pointer text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={secili}
                    disabled={kapali || kaydediliyor}
                    onChange={() => setSecim((o) => yetenekCevir(o, ad))}
                    className={`h-5 w-5 shrink-0 accent-blue-600 ${ODAK_HALKASI}`}
                  />
                  <span className="min-w-0 break-words">{ad}</span>
                </label>
              </li>
            );
          })}
        </ul>
        <div className="space-y-3 border-t border-gray-100 p-5 pt-4">
          {hata && (
            <p role="alert" className="text-sm font-semibold text-rose-700">
              {hata}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={kapat}
              className={`min-h-11 flex-1 cursor-pointer rounded-xl border border-gray-300 text-sm font-bold text-gray-900 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={() => void kaydet()}
              aria-disabled={kaydediliyor}
              className={`min-h-11 flex-1 cursor-pointer rounded-xl bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
            >
              {kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};
