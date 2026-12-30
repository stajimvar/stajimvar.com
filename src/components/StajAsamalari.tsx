import { UYE_GIRISI_ACIK } from '../lib/acik-site.mjs';
import React from 'react';
import { ArrowRight, Briefcase, CircleCheck, FileText, Search } from 'lucide-react';
import { BOLUMLER } from '../data/bolumler';
import type { Rehber } from '../data/rehberler';
import { useOkunanSayisi } from '../lib/okunan-rehberler';
import { profilBolumu } from '../lib/rehber-arama.mjs';
import { ODAK_HALKASI } from '../lib/renk-token';
import { asamalaraAyir, asamayiSakla, kayitliAsama } from '../lib/staj-asamalari.mjs';
import type { StudentProfile } from '../types';
import { MaviAlan } from './RehberMasaustu';
import { icTiklama, RehberYolKarti, YolculukIzgarasi } from './RehberYolculugu';

/*
  "STAJIN NERESİNDESİN?" (29 Aralık 2026, kullanıcı onaylı görsel)

  Gerçek sekme listesi: ok tuşları, Home ve End aşama değiştiriyor. Seçili
  olmayan aşamaların kartları da DOM'da (`hidden`): bağlantılar kaybolmuyor,
  geçişte yeni bir şey yüklenmiyor. Veri ve sıra lib/staj-asamalari.
*/

export type AsamaId = ReturnType<typeof kayitliAsama>;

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
    return sirketHesabi || (!UYE_GIRISI_ACIK && !ogrenci)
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

/** Numara sıra zorunluluğu değil: yalnız seçili adım dolu, öncekiler "bitti" gibi boyanmıyor. */
const AdimBilgisi: React.FC<{ rehberler: Rehber[] }> = ({ rehberler }) => {
  const okunan = useOkunanSayisi(rehberler.map((r) => r.slug));
  return (
    <span className="block text-[13px] leading-[18px] tabular-nums text-gray-700">
      {okunan > 0 ? `${okunan}/${rehberler.length} okundu` : `${rehberler.length} rehber`}
    </span>
  );
};

export const StajAsamalari: React.FC<{
  rehberler: Rehber[];
  onNavigate: (yol: string) => void;
  ogrenci: StudentProfile | null;
  sirketHesabi: boolean;
  /** Bilgisayar düzeni: mavi alanda numaralı adımlar. */
  genis: boolean;
  kartOzellikleri: (r: Rehber) => React.ComponentProps<typeof RehberYolKarti>;
  /** Açık aşama; liste kısaysa sayfa altına ona göre öneri koyuyor. */
  onAsama?: (id: AsamaId) => void;
}> = ({ rehberler, onNavigate, ogrenci, sirketHesabi, genis, kartOzellikleri, onAsama }) => {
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
  /* Çizimden önce: öneri listesi eski aşamayla bir kare görünmesin. */
  React.useLayoutEffect(() => onAsama?.(aktif.id), [onAsama, aktif.id]);
  const okunan = useOkunanSayisi(aktif.rehberler.map((r) => r.slug));
  const kisayol = kisayolBul(secili, ogrenci, sirketHesabi);

  const sekmeOzellikleri = (id: AsamaId, i: number) => ({
    ref: (el: HTMLButtonElement | null) => {
      dugmeler.current[i] = el;
    },
    type: 'button' as const,
    role: 'tab',
    id: `staj-asama-${id}`,
    'aria-selected': id === aktif.id,
    'aria-controls': `staj-asama-${id}-liste`,
    tabIndex: id === aktif.id ? 0 : -1,
    onClick: () => sec(id),
    onKeyDown: (e: React.KeyboardEvent) => tus(e, i),
  });

  return (
    <section
      aria-labelledby="staj-asamasi"
      className={genis ? 'flex flex-auto flex-col gap-4' : 'space-y-3'}
      /* Uzama satır sayısına göre: iki kartlık aşamanın tek satırı payın yarısını almasın. */
      style={genis ? { flexGrow: Math.ceil(adet / 2) } : undefined}
    >
      {genis ? (
        <MaviAlan
          baslikId="staj-asamasi"
          baslik="Stajın neresindesin?"
          alt="Seç, sana gereken rehberler sırayla gelsin."
          kisayol={kisayol}
          onNavigate={onNavigate}
        >
          <div role="tablist" aria-labelledby="staj-asamasi" className="mt-3 flex">
            {asamalar.map((a, i) => {
              const acik = a.id === aktif.id;
              return (
                <button
                  key={a.id}
                  {...sekmeOzellikleri(a.id, i)}
                  className={`group min-w-0 flex-1 cursor-pointer rounded-xl text-left ${ODAK_HALKASI}`}
                >
                  <span aria-hidden className="flex items-center">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold transition-colors ${
                        acik
                          ? 'border-blue-700 bg-blue-700 text-white'
                          : 'border-blue-200 bg-white text-blue-700 group-hover:border-blue-700'
                      }`}
                    >
                      {i + 1}
                    </span>
                    {i < asamalar.length - 1 && <span className="h-0.5 flex-1 bg-blue-200" />}
                  </span>
                  <span
                    className={`mt-1.5 block text-[15px] leading-5 ${
                      acik ? 'font-extrabold text-blue-700' : 'font-semibold text-gray-900 group-hover:text-blue-700'
                    }`}
                  >
                    {a.ad}
                  </span>
                  <AdimBilgisi rehberler={a.rehberler} />
                </button>
              );
            })}
          </div>
        </MaviAlan>
      ) : (
      <div className="space-y-3">
        <div className="space-y-3">
          <h2 id="staj-asamasi" className="text-lg font-extrabold text-gray-900">
            Stajın neresindesin?
          </h2>
          <div
            role="tablist"
            aria-labelledby="staj-asamasi"
            className="flex gap-0.5 rounded-2xl bg-slate-200/70 p-1 sm:gap-1"
          >
            {asamalar.map((a, i) => {
              const Simge = SIMGELER[a.id];
              const acik = a.id === aktif.id;
              /* Sekme eni metnine göre: eşit dörde bölünce 375 pikselde "Yer arıyorum" iki satıra iniyordu. */
              return (
                <button
                  key={a.id}
                  {...sekmeOzellikleri(a.id, i)}
                  className={`flex min-h-13 flex-auto cursor-pointer flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-xl text-[13px] font-bold leading-[18px] transition-colors sm:min-h-11 sm:flex-row sm:gap-1.5 sm:text-sm ${ODAK_HALKASI} ${
                    acik ? 'bg-blue-700 text-white' : 'text-gray-700 hover:bg-white/70'
                  }`}
                >
                  <Simge aria-hidden className="h-4.5 w-4.5 shrink-0" />
                  <span>{a.ad}</span>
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
              className={`flex min-h-14 items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-2 transition-colors hover:border-blue-300 sm:w-1/2 ${ODAK_HALKASI}`}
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
      )}

      {asamalar.map((a) => (
        <div
          key={a.id}
          role="tabpanel"
          id={`staj-asama-${a.id}-liste`}
          aria-labelledby={`staj-asama-${a.id}`}
          hidden={a.id !== aktif.id}
          className={genis && a.id === aktif.id ? 'flex flex-1 flex-col' : undefined}
        >
          <YolculukIzgarasi gerilen={genis}>
            {a.rehberler.map((r) => (
              <RehberYolKarti key={r.slug} {...kartOzellikleri(r)} />
            ))}
          </YolculukIzgarasi>
        </div>
      ))}
    </section>
  );
};
