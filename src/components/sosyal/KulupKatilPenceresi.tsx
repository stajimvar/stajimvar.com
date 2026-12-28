import React from 'react';
import { ODAK_HALKASI } from '../../lib/renk-token';
import { KULUP_KURALLARI } from '../../lib/kulup-kurallari.mjs';
import { HAP, HAP_BIRINCIL } from './ProfilKimlikKalibi';

/**
 * KULÜBE KATILMA ONAYI (28 Aralık 2026, kullanıcı kararı)
 *
 * Katılmanın dört girişi var (kulüp sayfası, masaüstü ve telefon kulüp
 * listesi, Topluluk'taki Kulüpler kartı); dördü de bu pencereden
 * geçiyor. Biri doğrudan katsaydı kural onayı o girişten atlanırdı.
 *
 * KUTU İŞARETSİZ AÇILIYOR ve işaretlenmeden istek gitmiyor. Kabulün
 * saklandığı bir alan yok, bu yüzden ekran "kabulün kaydedildi" demiyor.
 */
export const KulupKatilPenceresi: React.FC<{
  kulupAdi: string;
  islemde: boolean;
  hata: string | null;
  onKatil: () => void;
  onKapat: () => void;
}> = ({ kulupAdi, islemde, hata, onKatil, onKapat }) => {
  const [kabul, setKabul] = React.useState(false);
  const kutuRef = React.useRef<HTMLInputElement>(null);
  const pencereRef = React.useRef<HTMLFormElement>(null);
  const kimlik = React.useId();

  /* Kapanınca odak açan düğmeye dönüyor; katılınca o düğme kalkmış olabilir. */
  React.useEffect(() => {
    const onceki = document.activeElement as HTMLElement | null;
    kutuRef.current?.focus();
    return () => {
      if (onceki?.isConnected) onceki.focus();
    };
  }, []);

  React.useEffect(() => {
    const tus = (olay: KeyboardEvent) => {
      if (olay.key === 'Escape' && !islemde) onKapat();
      if (olay.key !== 'Tab') return;
      /* Odak pencerede kalıyor: arkadaki sayfa görünüyor ama kullanılamıyor. */
      const odaklar = [...(pencereRef.current?.querySelectorAll<HTMLElement>('input, button:not(:disabled)') ?? [])];
      if (!odaklar.length) return;
      const ilk = odaklar[0];
      const son = odaklar[odaklar.length - 1];
      if (olay.shiftKey && document.activeElement === ilk) {
        olay.preventDefault();
        son.focus();
      } else if (!olay.shiftKey && document.activeElement === son) {
        olay.preventDefault();
        ilk.focus();
      }
    };
    document.addEventListener('keydown', tus);
    return () => document.removeEventListener('keydown', tus);
  }, [islemde, onKapat]);

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-slate-950/45 sm:items-center sm:p-4">
      <form
        ref={pencereRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${kimlik}-baslik`}
        aria-busy={islemde}
        onSubmit={(olay) => {
          olay.preventDefault();
          if (kabul && !islemde) onKatil();
        }}
        className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-2xl"
      >
        <div className="space-y-1">
          <h2 id={`${kimlik}-baslik`} className="text-lg font-extrabold text-gray-900">
            Kulübe katıl
          </h2>
          <p className="text-sm text-gray-600">{kulupAdi}</p>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-gray-800">
          {KULUP_KURALLARI.map((kural) => (
            <li key={kural}>{kural}</li>
          ))}
        </ul>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-gray-200 px-3 py-2 text-[15px] font-semibold text-gray-900 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600">
          <input
            ref={kutuRef}
            type="checkbox"
            checked={kabul}
            disabled={islemde}
            onChange={(olay) => setKabul(olay.target.checked)}
            className="h-5 w-5 shrink-0 accent-blue-600"
          />
          Kulüp kurallarını okudum, kabul ediyorum.
        </label>
        {hata && (
          <p role="alert" className="text-sm font-semibold text-rose-700">
            {hata}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onKapat} disabled={islemde} className={HAP}>
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={!kabul || islemde}
            className={`${HAP_BIRINCIL} disabled:cursor-default disabled:opacity-40`}
          >
            {islemde ? 'Katılıyor…' : 'Katıl'}
          </button>
        </div>
      </form>
    </div>
  );
};

/** Kural listesi: kulüp sayfasının sağ sütunu. */
export const KulupKurallari: React.FC<{ onGit: (olay: React.MouseEvent<HTMLAnchorElement>) => void }> = ({ onGit }) => (
  <section aria-labelledby="kulup-kurallari-baslik" className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
    <h2 id="kulup-kurallari-baslik" className="text-lg font-extrabold text-gray-900">
      Kulüp kuralları
    </h2>
    <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-gray-700">
      {KULUP_KURALLARI.map((kural) => (
        <li key={kural}>{kural}</li>
      ))}
    </ul>
    <a href="/topluluklar#kulup-kurallari" onClick={onGit} className={`mt-1 inline-flex min-h-11 items-center text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}>
      Bütün kuralları oku
    </a>
  </section>
);
