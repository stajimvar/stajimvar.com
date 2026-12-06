import React from 'react';
import { Flag, Star } from 'lucide-react';
import { ILISKI_ETIKETI, SIKAYET_NEDENLERI, yonetimDeneyimKarari, yonetimDeneyimleri, type YonetimDeneyimi } from '../../lib/sirket-deneyimleri';

/**
 * DENEYİM ONAYLARI (20270212010000) — /yonetim onay sayfasının Deneyim sekmesi.
 *
 * Bekleyen deneyimler ve açık şikâyeti olan yayındaki deneyimler. Karar:
 * Yayınla ya da gerekçeyle reddet (gerekçe yazara görünür). Karar o
 * deneyimin şikâyetlerini de kapatır. Yazarın kimliği burada da yok:
 * onay içeriğe bakarak veriliyor.
 */
const NEDEN = new Map(SIKAYET_NEDENLERI);
const ODAK = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

export const DeneyimOnaylari: React.FC<{ onSayi?: (n: number) => void; onToast?: (m: string) => void }> = ({ onSayi, onToast }) => {
  const [liste, setListe] = React.useState<YonetimDeneyimi[] | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [islemde, setIslemde] = React.useState<string | null>(null);
  const [redAcik, setRedAcik] = React.useState<string | null>(null);
  const [gerekce, setGerekce] = React.useState('');

  React.useEffect(() => {
    yonetimDeneyimleri()
      .then((l) => { setListe(l); onSayi?.(l.length); })
      .catch((e) => setHata(e instanceof Error ? e.message : 'Yüklenemedi.'));
  }, [onSayi]);

  const karar = async (d: YonetimDeneyimi, k: 'yayinla' | 'reddet') => {
    setIslemde(d.id);
    setHata(null);
    try {
      await yonetimDeneyimKarari(d.id, d.guncel, k, k === 'reddet' ? gerekce : undefined);
      const yeni = (liste ?? []).filter((x) => x.id !== d.id);
      setListe(yeni);
      onSayi?.(yeni.length);
      onToast?.(k === 'yayinla' ? `"${d.baslik}" yayınlandı.` : `"${d.baslik}" reddedildi.`);
      setRedAcik(null);
      setGerekce('');
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Karar kaydedilemedi.');
    }
    setIslemde(null);
  };

  if (hata && !liste) return <p className="text-sm font-semibold text-rose-700">{hata}</p>;
  if (!liste) return <div className="h-40 animate-pulse rounded-2xl bg-gray-100" />;
  if (!liste.length) {
    return (
      <p className="rounded-2xl border border-dashed border-gray-200 bg-white px-4 py-6 text-center text-sm text-gray-600">
        İnceleme bekleyen deneyim ya da şikâyet yok
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {hata && <li><p role="alert" className="text-sm font-semibold text-rose-700">{hata}</p></li>}
      {liste.map((d) => (
        <li key={d.id} className="rounded-2xl border border-gray-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <a href={`/sirket/${d.sirketSlug}?sekme=deneyimler`} target="_blank" rel="noreferrer" className="text-sm font-bold text-blue-700 hover:underline">
              {d.sirket}
            </a>
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${d.durum === 'beklemede' ? 'bg-amber-50 text-amber-800' : 'bg-rose-50 text-rose-800'}`}>
              {d.durum === 'beklemede' ? 'Onay bekliyor' : `Yayında · ${d.sikayetler.length} şikâyet`}
            </span>
          </div>
          <p className="mt-2 flex items-center gap-1 text-sm text-gray-700">
            {[1, 2, 3, 4, 5].map((i) => <Star key={i} aria-hidden className={`h-4 w-4 ${i <= d.puan ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200'}`} />)}
            <span className="ml-1">{d.puan}/5 · {ILISKI_ETIKETI[d.iliski]}{d.pozisyon ? ` · ${d.pozisyon}` : ''}{d.yil ? ` · ${d.yil}` : ''}</span>
          </p>
          <p className="mt-2 break-words text-sm font-bold text-gray-900">{d.baslik}</p>
          <p className="mt-1 whitespace-pre-line break-words text-sm text-gray-700">{d.metin}</p>
          {d.surec && <p className="mt-2 whitespace-pre-line break-words rounded-xl bg-gray-50 p-2 text-sm text-gray-700"><b>Staj süreci:</b> {d.surec}</p>}
          {d.sikayetler.length > 0 && (
            <ul className="mt-2 space-y-1">
              {d.sikayetler.map((s, i) => (
                <li key={i} className="flex items-start gap-1.5 text-sm text-rose-800">
                  <Flag aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  {NEDEN.get(s.neden) ?? s.neden}{s.aciklama ? `: ${s.aciklama}` : ''}
                </li>
              ))}
            </ul>
          )}
          {redAcik === d.id ? (
            <div className="mt-3 space-y-2">
              <label className="block text-sm font-bold text-gray-800">
                Gerekçe (yazara görünür)
                <input value={gerekce} onChange={(e) => setGerekce(e.target.value)} maxLength={500} className={`mt-1 min-h-11 w-full rounded-xl border border-gray-300 px-3 text-sm ${ODAK}`} placeholder="Ör. Kişisel bilgi içeriyor" />
              </label>
              <div className="flex gap-2">
                <button type="button" disabled={islemde === d.id} onClick={() => void karar(d, 'reddet')} className={`min-h-11 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white disabled:opacity-50 ${ODAK}`}>
                  Reddet
                </button>
                <button type="button" onClick={() => { setRedAcik(null); setGerekce(''); }} className={`min-h-11 rounded-xl border border-gray-300 px-4 text-sm font-bold text-gray-700 ${ODAK}`}>
                  Vazgeç
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={islemde === d.id} onClick={() => void karar(d, 'yayinla')} className={`min-h-11 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 ${ODAK}`}>
                {d.durum === 'beklemede' ? 'Yayınla' : 'Yayında kalsın'}
              </button>
              <button type="button" onClick={() => setRedAcik(d.id)} className={`min-h-11 rounded-xl border border-gray-300 px-4 text-sm font-bold text-gray-800 ${ODAK}`}>
                {d.durum === 'beklemede' ? 'Reddet' : 'Yayından kaldır'}
              </button>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
};
