import React from 'react';
import { ArrowRight, Briefcase, CircleCheck, FileText, Search } from 'lucide-react';
import { BOLUMLER } from '../data/bolumler';
import type { Rehber } from '../data/rehberler';
import { useOkunanSayisi } from '../lib/okunan-rehberler';
import { profilBolumu } from '../lib/rehber-arama.mjs';
import { ODAK_HALKASI } from '../lib/renk-token';
import { asamalaraAyir, asamayiSakla, kayitliAsama } from '../lib/staj-asamalari.mjs';
import type { StudentProfile } from '../types';
import { icTiklama, RehberYolKarti, YolculukIzgarasi } from './RehberYolculugu';

/*
  "STAJIN NERESİNDESİN?" (29 Aralık 2026, kullanıcı onaylı görsel)

  Gerçek sekme listesi: ok tuşları, Home ve End aşama değiştiriyor. Seçili
  olmayan aşamaların kartları da DOM'da (`hidden`): bağlantılar kaybolmuyor,
  geçişte yeni bir şey yüklenmiyor. Veri ve sıra lib/staj-asamalari.
*/

type AsamaId = ReturnType<typeof kayitliAsama>;

const SIMGELER: Record<AsamaId, typeof Search> = {
  yer: Search,
  evrak: FileText,
  stajda: Briefcase,
  bitti: CircleCheck,
};

const depo = () => (typeof window === 'undefined' ? null : window.localStorage);

/** Alt satır, hedefin GERÇEKTEN yaptığı iş; araç değişirse burası da değişmeli. */
function kisayolBul(asama: AsamaId, ogrenci: StudentProfile | null, sirketHesabi: boolean) {
  if (asama === 'evrak') {
    return {
      yol: '/araclar/staj-ucreti-hesaplama',
      baslik: 'Staj ücretini hesapla',
      alt: 'İşyerinin çalışan sayısına göre yasal alt sınır',
    };
  }
  if (asama === 'stajda') {
    return {
      yol: '/araclar/staj-gunu-hesaplama',
      baslik: 'Staj bitiş tarihini bul',
      alt: 'Başlangıcı ve iş günü sayısını gir',
    };
  }
  if (asama === 'bitti') {
    /* Şirket hesabında özgeçmiş yok; `/cv` onu şirket profiline atıyor. */
    return sirketHesabi
      ? null
      : { yol: '/cv', baslik: 'Stajını CV’ne ekle', alt: 'Profilindeki bilgilerden özgeçmişini hazırla' };
  }
  const bolum = profilBolumu(ogrenci?.department, BOLUMLER) as { slug: string; ad: string } | null;
  return {
    yol: bolum ? `/bolum/${bolum.slug}` : '/bolumler',
    baslik: 'Bölümünde staj nerede yapılır?',
    alt: bolum ? bolum.ad : `${BOLUMLER.length} bölümden kendininkini seç`,
  };
}

export const StajAsamalari: React.FC<{
  rehberler: Rehber[];
  onNavigate: (yol: string) => void;
  ogrenci: StudentProfile | null;
  sirketHesabi: boolean;
  kartOzellikleri: (r: Rehber) => React.ComponentProps<typeof RehberYolKarti>;
}> = ({ rehberler, onNavigate, ogrenci, sirketHesabi, kartOzellikleri }) => {
  const asamalar = React.useMemo(() => asamalaraAyir(rehberler), [rehberler]);
  const [secili, setSecili] = React.useState<AsamaId>(() => kayitliAsama(depo));
  const dugmeler = React.useRef<(HTMLButtonElement | null)[]>([]);

  const sec = (id: AsamaId) => {
    setSecili(id);
    asamayiSakla(depo, id);
  };
  const tus = (e: React.KeyboardEvent, sira: number) => {
    const son = asamalar.length - 1;
    const hedef =
      e.key === 'ArrowRight' ? (sira === son ? 0 : sira + 1)
      : e.key === 'ArrowLeft' ? (sira === 0 ? son : sira - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? son
      : null;
    if (hedef === null) return;
    e.preventDefault();
    sec(asamalar[hedef].id);
    dugmeler.current[hedef]?.focus({ preventScroll: true });
  };

  const aktif = asamalar.find((a) => a.id === secili) ?? asamalar[0];
  const adet = aktif.rehberler.length;
  const okunan = useOkunanSayisi(aktif.rehberler.map((r) => r.slug));
  const kisayol = kisayolBul(secili, ogrenci, sirketHesabi);

  return (
    <section aria-labelledby="staj-asamasi" className="space-y-3 lg:space-y-4">
      {/* Geniş ekranda başlık, seçici, ilerleme ve kısayol tek blok; telefonda çerçevesiz. */}
      <div className="space-y-3 lg:space-y-4 lg:rounded-2xl lg:border lg:border-gray-200 lg:bg-white lg:p-4">
        <div className="space-y-3 lg:flex lg:items-center lg:gap-6 lg:space-y-0">
          <h2 id="staj-asamasi" className="text-lg font-extrabold text-gray-900 lg:shrink-0 lg:text-xl">
            Stajın neresindesin?
          </h2>
          <div
            role="tablist"
            aria-labelledby="staj-asamasi"
            className="flex gap-0.5 rounded-2xl bg-slate-200/70 p-1 sm:gap-1 lg:min-w-0 lg:flex-1"
          >
            {asamalar.map((a, i) => {
              const Simge = SIMGELER[a.id];
              const acik = a.id === aktif.id;
              /* Sekme eni metnine göre: eşit dörde bölünce 375 pikselde "Yer arıyorum" iki satıra iniyordu. */
              return (
                <button
                  key={a.id}
                  ref={(el) => {
                    dugmeler.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`staj-asama-${a.id}`}
                  aria-selected={acik}
                  aria-controls={`staj-asama-${a.id}-liste`}
                  tabIndex={acik ? 0 : -1}
                  onClick={() => sec(a.id)}
                  onKeyDown={(e) => tus(e, i)}
                  className={`flex min-h-13 flex-auto cursor-pointer flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-xl text-[13px] font-bold leading-[18px] transition-colors sm:min-h-11 sm:flex-row sm:gap-1.5 sm:text-sm xl:flex-1 ${ODAK_HALKASI} ${
                    acik ? 'bg-blue-700 text-white' : 'text-gray-700 hover:bg-white/70'
                  }`}
                >
                  <Simge aria-hidden className="h-4.5 w-4.5 shrink-0" />
                  <span>{a.ad}</span>
                  {/* Dar sekmede sayı sığmıyor; telefonda aynı sayı hemen alttaki satırda. */}
                  <span className={`hidden font-semibold tabular-nums lg:inline ${acik ? 'text-blue-100' : 'text-gray-600'}`}>
                    {a.rehberler.length} rehber
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 sm:flex sm:items-center sm:gap-6 sm:space-y-0">
          <div className="sm:min-w-0 sm:flex-1">
            <p className="flex items-baseline justify-between gap-3 text-sm text-gray-600">
              <span>
                <b className="font-bold text-gray-900">{adet} rehber</b>, sırayla oku
              </span>
              {okunan > 0 && <b className="font-bold tabular-nums text-blue-700">{okunan}/{adet} okundu</b>}
            </p>
            {okunan > 0 && (
              <div aria-hidden className="mt-1.5 h-1 overflow-hidden rounded-full bg-gray-200">
                <div className="h-full rounded-full bg-blue-700" style={{ width: `${(okunan / adet) * 100}%` }} />
              </div>
            )}
          </div>
          {kisayol && (
            <a
              href={kisayol.yol}
              onClick={icTiklama(onNavigate, kisayol.yol)}
              data-testid="staj-asama-kisayolu"
              className={`flex min-h-14 items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-2 transition-colors hover:border-blue-300 sm:w-1/2 lg:w-[400px] ${ODAK_HALKASI}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold leading-5 text-gray-900">{kisayol.baslik}</span>
                <span className="block text-[13px] leading-[18px] text-gray-600">{kisayol.alt}</span>
              </span>
              <ArrowRight aria-hidden className="h-4.5 w-4.5 shrink-0 text-blue-700" />
            </a>
          )}
        </div>
      </div>

      {asamalar.map((a) => (
        <div
          key={a.id}
          role="tabpanel"
          id={`staj-asama-${a.id}-liste`}
          aria-labelledby={`staj-asama-${a.id}`}
          hidden={a.id !== aktif.id}
        >
          <YolculukIzgarasi>
            {a.rehberler.map((r) => (
              <RehberYolKarti key={r.slug} {...kartOzellikleri(r)} />
            ))}
          </YolculukIzgarasi>
        </div>
      ))}
    </section>
  );
};
