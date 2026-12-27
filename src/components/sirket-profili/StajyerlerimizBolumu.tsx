import React from 'react';
import { ArrowRight, GraduationCap } from 'lucide-react';
import { deneyimleriGetir } from '../../lib/sirket-deneyimleri';
import { stajyerIzleri } from '../../lib/stajyerlerimiz.mjs';

/**
 * "STAJYERLERİMİZ NE YAPIYOR" — Hakkında sekmesi (27 Aralık 2026)
 *
 * Kaynak ve kurallar src/lib/stajyerlerimiz.mjs başında. Bölüm yalnız
 * Hakkında açıkken yükleniyor (çağıran yalnız o zaman çiziyor); yüklenirken,
 * hata olursa ya da stajyer deneyimi yoksa HİÇBİR ŞEY çizilmiyor: boş bir
 * başlık ziyaretçiye bilgi vermiyor.
 */

const LACIVERT = 'text-[#0B1B3F]';
const KART = 'rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
const ODAK = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';

type Izler = ReturnType<typeof stajyerIzleri>;

export const StajyerlerimizBolumu: React.FC<{
  companyId: string;
  onTumDeneyimler: () => void;
}> = ({ companyId, onTumDeneyimler }) => {
  const [veri, setVeri] = React.useState<Izler | null>(null);

  React.useEffect(() => {
    let iptal = false;
    if (!companyId) return;
    deneyimleriGetir(companyId)
      .then((s) => { if (!iptal) setVeri(stajyerIzleri(s.deneyimler)); })
      .catch(() => { /* Bölüm sessizce çizilmiyor; Deneyimler sekmesi hatayı kendisi söylüyor. */ });
    return () => { iptal = true; };
  }, [companyId]);

  if (!veri || veri.toplam === 0) return null;

  return (
    <section className={`${KART} p-5 sm:p-6`} aria-labelledby="stajyerlerimiz-baslik">
      <h2 id="stajyerlerimiz-baslik" className={`flex items-center gap-2 text-lg font-extrabold ${LACIVERT}`}>
        <GraduationCap aria-hidden className="h-5 w-5 text-blue-700" />
        Stajyerlerimiz ne yapıyor
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Bu şirkette staj yapan öğrencilerin isimsiz ve onaylı deneyimlerinden.
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {veri.izler.map((iz) => (
          <li key={iz.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-sm font-bold text-slate-900">{iz.pozisyon ?? 'Stajyer'}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-500">
              {iz.durum}{iz.yil ? ` · ${iz.yil}` : ''}
            </p>
            <p className={`mt-2 text-[15px] font-bold ${LACIVERT}`}>{iz.baslik}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{iz.ozet}</p>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onTumDeneyimler}
        className={`mt-4 inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline ${ODAK}`}
      >
        {veri.toplam > veri.izler.length ? `${veri.toplam} deneyimin tümünü oku` : 'Deneyimlerin tamamını oku'}
        <ArrowRight aria-hidden className="h-4 w-4" />
      </button>
    </section>
  );
};
