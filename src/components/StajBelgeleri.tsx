import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, FileText } from 'lucide-react';
import { SayfaKabugu } from './SayfaKabugu';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import VERI from '../data/staj-belgeleri.json';
import {
  BELGELER_BASLIGI,
  BELGELER_H1,
  BELGELER_OZETI,
  BELGELER_UYARISI,
  BELGELER_YOLU,
  belgeMetni,
  docxYolu,
  tabloSatirlari,
} from '../lib/staj-belgeleri.mjs';

/*
  STAJ BELGELERİ ŞABLONLARI (27 Aralık 2026) — /staj-belgeleri

  Veri data/staj-belgeleri.json; metin ve HTML lib/staj-belgeleri.mjs.
  Ön render aynı işlevi çağırıyor; Word dosyaları aynı JSON'dan
  (scripts/staj-belgeleri-docx.py).
*/

type Belge = {
  slug: string;
  baslik: string;
  kim: string;
  ne: string;
  metin?: string[];
  tablo?: { sutunlar: string[]; satirlar?: string[][]; bosSatir?: number };
  ipuclari?: string[];
  rehber?: { yol: string; etiket: string };
};

const BELGELER = (VERI as { belgeler: Belge[] }).belgeler;
const BAG = 'font-semibold text-blue-700 hover:underline';

const KopyalaDugmesi: React.FC<{ metin: string }> = ({ metin }) => {
  const [oldu, setOldu] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(metin).then(() => {
          setOldu(true);
          setTimeout(() => setOldu(false), 2000);
        });
      }}
      className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
    >
      {oldu ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      {oldu ? 'Kopyalandı' : 'Metni kopyala'}
    </button>
  );
};

export const StajBelgeleriSayfasi: React.FC<{ onBack: () => void; onNavigate?: (p: string) => void }> = ({
  onBack,
  onNavigate,
}) => {
  useEffect(() => sayfaMetaAyarla({ baslik: BELGELER_BASLIGI, aciklama: BELGELER_OZETI, yol: BELGELER_YOLU }), []);

  const ic = (yol: string, metin: string) => (
    <a
      href={yol}
      onClick={(e) => {
        if (!onNavigate || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        onNavigate(yol);
      }}
      className={BAG}
    >
      {metin}
    </a>
  );

  return (
    <SayfaKabugu onBack={onBack} icerikGenisligi="max-w-3xl">
      <article className="space-y-8">
        <header className="space-y-3">
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            <FileText className="h-8 w-8 shrink-0 text-blue-600" aria-hidden />
            {BELGELER_H1}
          </h1>
          <p className="text-base leading-relaxed text-gray-600 sm:text-lg">{BELGELER_OZETI}</p>
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{BELGELER_UYARISI}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {BELGELER.map((b) => (
              <li key={b.slug}>
                <a href={`#${b.slug}`} className={BAG}>
                  {b.baslik}
                </a>
              </li>
            ))}
          </ul>
        </header>

        {BELGELER.map((b) => (
          <section key={b.slug} id={b.slug} className="scroll-mt-20 space-y-3 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 className="text-xl font-extrabold text-gray-900">{b.baslik}</h2>
            <p className="text-sm text-gray-700">
              <strong className="font-semibold text-gray-900">Kim doldurur:</strong> {b.kim}
            </p>
            <p className="text-sm text-gray-700">{b.ne}</p>
            {b.metin && b.metin.length > 0 && (
              <pre className="whitespace-pre-wrap break-words rounded-xl bg-gray-50 p-4 font-sans text-sm leading-relaxed text-gray-800">
                {belgeMetni(b)}
              </pre>
            )}
            {b.tablo && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      {b.tablo.sutunlar.map((s) => (
                        <th key={s} className="border border-gray-300 bg-gray-50 px-2 py-1.5 text-left font-semibold text-gray-900">
                          {s}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tabloSatirlari(b.tablo).map((r: string[], i: number) => (
                      <tr key={i}>
                        {r.map((h: string, j: number) => (
                          <td key={j} className="h-8 border border-gray-300 px-2 py-1.5 text-gray-800">
                            {h}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {b.ipuclari && b.ipuclari.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
                {b.ipuclari.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            )}
            <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
              <a
                href={docxYolu(b.slug)}
                download
                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
              >
                <Download className="h-4 w-4" aria-hidden /> Word olarak indir
              </a>
              {b.metin && b.metin.length > 0 && <KopyalaDugmesi metin={belgeMetni(b)} />}
              {b.rehber && ic(b.rehber.yol, b.rehber.etiket)}
            </p>
          </section>
        ))}
      </article>
    </SayfaKabugu>
  );
};
