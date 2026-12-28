import React from 'react';
import { ChevronDown, ChevronRight, Search, Sparkles } from 'lucide-react';
import type { IlanBolgesi, SeritSirketi } from './SirketSeridi';
import { SIRALAMA_SECENEKLERI, VARSAYILAN_SIRALAMA } from '../lib/ilan-siralama.mjs';
import { UCLU, adSatirlari, sirketUclusu } from '../lib/sirket-uclusu.mjs';
import { ODAK_HALKASI } from '../lib/renk-token';

/**
 * /staj-ilanlari'nın TELEFON üst bölümü (25 Aralık 2026, kullanıcının
 * gönderdiği tasarım). Yalnız `sm` altında; tablet ve masaüstü eski düzende.
 *
 * Kendi arama, süzgeç ya da sıralama mantığı YOK: hepsi çağırandan geliyor ve
 * tablet şeridiyle (SirketSeridi) aynı durumu kullanıyor.
 */

export const MobilIlanGirisi: React.FC<{
  arama: string;
  onArama: (deger: string) => void;
}> = ({ arama, onArama }) => (
  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#dde9fe] to-[#e9f1fe] p-3.5 sm:hidden">
    {/* Görsel tasarım dosyasından kırpıldı, kenarları dosyada saydam (kaynak.json · ilanlar-laptop). */}
    <picture>
      <source type="image/avif" srcSet="/anasayfa-gorselleri/ilanlar-laptop-272.avif" />
      <img
        src="/anasayfa-gorselleri/ilanlar-laptop-272.webp"
        width={272}
        height={166}
        alt=""
        decoding="async"
        className="pointer-events-none absolute right-1 top-1.5 h-auto w-[8.5rem] max-[23.6875rem]:w-[7.25rem]"
      />
    </picture>
    {/*
      Görünen başlık her bölgede aynı. Sayfanın gerçek h1'i (bölgeye göre
      değişen, ön render'daki metin) hemen üstte ve ekran okuyucuda; ikisi
      art arda okunmasın diye bu satır `aria-hidden`.
    */}
    <p aria-hidden className="relative text-[22px] font-extrabold leading-7 tracking-tight text-slate-900">
      Staj İlanları
    </p>
    <p className="relative mt-1 min-h-10 max-w-[60%] text-[13px] leading-5 text-slate-600">
      Staj, part-time ve yeni mezun programlarını keşfet.
    </p>
    <form
      role="search"
      className="relative mt-3"
      onSubmit={(e) => {
        /* Liste yazdıkça süzülüyor; "Ara" tuşu yalnız klavyeyi kapatıyor. */
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur();
      }}
    >
      <label htmlFor="ilan-arama-telefon" className="sr-only">
        Pozisyon, şirket veya anahtar kelime ara
      </label>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
      {/* Yazı 16 px: iOS daha küçüğünde odaklanınca sayfayı yakınlaştırıyor. */}
      <input
        id="ilan-arama-telefon"
        type="search"
        value={arama}
        onChange={(e) => onArama(e.target.value)}
        placeholder="Pozisyon, şirket veya anahtar kelime ara"
        autoComplete="off"
        enterKeyHint="search"
        className="h-12 w-full rounded-xl border border-blue-100 bg-white pl-10 pr-2 text-base text-slate-900 placeholder:text-[13px] placeholder:text-slate-500 focus:border-blue-600 focus:outline-none"
      />
    </form>
  </div>
);

const BOLGELER: Array<{ id: IlanBolgesi; etiket: string }> = [
  { id: 'tumu', etiket: 'Tümü' },
  { id: 'turkiye', etiket: 'Türkiye' },
  { id: 'yurtdisi', etiket: 'Yurtdışı' },
];

const hapSinifi = (secili: boolean) =>
  `inline-flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-full border font-semibold transition-colors ${ODAK_HALKASI} ${
    secili ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-200 bg-white text-slate-800'
  }`;

const UcluLogosu: React.FC<{ ad: string; logo?: string }> = ({ ad, logo }) => {
  const [kirik, setKirik] = React.useState(false);
  return (
    <span aria-hidden className="flex h-[22px] w-[22px] shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-white text-xs font-bold text-slate-600">
      {logo && !kirik ? (
        <img src={logo} alt="" className="h-full w-full object-contain p-0.5" onError={() => setKirik(true)} />
      ) : (
        ad.trim().charAt(0).toLocaleUpperCase('tr-TR')
      )}
    </span>
  );
};

export const MobilIlanSeridi: React.FC<{
  bolge: IlanBolgesi | null;
  onBolge: (bolge: IlanBolgesi) => void;
  /** Yalnız girişli öğrencide; SirketSeridi ile aynı kural. */
  uygun?: { acik: boolean; onDegis: () => void };
  sirketler: SeritSirketi[];
  /** İlanlar bekleniyor: şirket satırının yeri ayrılıyor, gelince liste aşağı kaymasın. */
  bekliyor?: boolean;
  secili: string[];
  onSec: (ad: string) => void;
  /** Süzülmüş kesin toplam; henüz bilinmiyorsa `null`. Hiç ölçülemiyorsa `undefined`: satırda sayı yok. */
  sayi: number | null | undefined;
  siralama: string;
  onSiralama: (deger: string) => void;
  /** "En yeni" seçiliyken listeye gerçekte uygulanan sıranın adı. */
  varsayilanAdi: string;
}> = ({ bolge, onBolge, uygun, sirketler, bekliyor = false, secili, onSec, sayi, siralama, onSiralama, varsayilanAdi }) => {
  const [baslangic, setBaslangic] = React.useState(0);
  /*
    ÜÇ MÜ İKİ Mİ — ölçülerek: üç hap yan yana durunca adlardan biri
    kesiliyorsa o sayfada iki hap çiziliyor. Boyamadan önce karar veriliyor,
    üçlü görünüp ikiye düşmüyor.
  */
  const satirRef = React.useRef<HTMLUListElement>(null);
  const [olcum, setOlcum] = React.useState(0);
  React.useEffect(() => {
    const yenile = () => setOlcum((o) => o + 1);
    window.addEventListener('resize', yenile);
    document.fonts?.ready.then(yenile);
    return () => window.removeEventListener('resize', yenile);
  }, []);
  const anahtar = `${olcum}|${sirketUclusu(sirketler, secili, baslangic).gorunen.map((s) => s.ad).join('|')}`;
  const [ikili, setIkili] = React.useState<string | null>(null);
  const { gorunen, sonraki, okVar } = sirketUclusu(sirketler, secili, baslangic, ikili === anahtar ? UCLU - 1 : UCLU);
  React.useLayoutEffect(() => {
    if (ikili === anahtar) return;
    const adlar = [...(satirRef.current?.querySelectorAll<HTMLElement>('[data-ad-satiri]') ?? [])];
    if (adlar.some((e) => e.scrollWidth > e.clientWidth)) setIkili(anahtar);
  }, [anahtar, ikili]);
  const siralamaAdi = (s: (typeof SIRALAMA_SECENEKLERI)[number]) => (s.deger === VARSAYILAN_SIRALAMA ? varsayilanAdi : s.kisa);
  const secenek = SIRALAMA_SECENEKLERI.find((s) => s.deger === siralama) ?? SIRALAMA_SECENEKLERI[0];

  return (
    <div className="space-y-2 pb-2.5 pt-1 sm:hidden">
      {/* Genişlik yazıya göre dağılıyor; dört hap 360 pikselde de kaymadan sığıyor. */}
      <ul aria-label="Bölge" className="flex gap-1.5">
        {BOLGELER.map((b) => {
          const aktif = bolge === b.id && (b.id !== 'tumu' || secili.length === 0);
          return (
            <li key={b.id} className="flex flex-auto">
              <button type="button" aria-pressed={aktif} onClick={() => onBolge(b.id)} className={`${hapSinifi(aktif)} w-full px-2 text-[13px]`}>
                {b.etiket}
              </button>
            </li>
          );
        })}
        {uygun && (
          <li className="flex flex-auto">
            <button
              type="button"
              aria-pressed={uygun.acik}
              aria-label="Senin İçin: profiline uygun ilanlar"
              onClick={uygun.onDegis}
              className={`${hapSinifi(uygun.acik)} w-full gap-1 whitespace-nowrap px-2 text-[13px]`}
            >
              <Sparkles aria-hidden className={`h-4 w-4 shrink-0 ${uygun.acik ? 'text-white' : 'text-blue-600'}`} />
              Senin İçin
            </button>
          </li>
        )}
      </ul>

      {gorunen.length === 0 && bekliyor && (
        <div aria-hidden className="flex gap-1">
          {[0, 1, 2].map((n) => (
            <span key={n} className="h-11 flex-1 rounded-full border border-gray-200 bg-white" />
          ))}
        </div>
      )}
      {gorunen.length > 0 && (
        <div className="flex items-center gap-1.5">
          <ul ref={satirRef} aria-label="Şirket" className="flex min-w-0 flex-1 gap-1">
            {gorunen.map((s) => {
              const aktif = secili.includes(s.ad);
              return (
                <li key={s.ad} className="flex min-w-0 flex-auto">
                  <button
                    type="button"
                    aria-pressed={aktif}
                    aria-label={`${s.ad}, ${s.adet} ilan`}
                    title={s.ad}
                    onClick={() => onSec(s.ad)}
                    className={`${hapSinifi(aktif)} w-full gap-1 px-1`}
                  >
                    <UcluLogosu key={s.logo ?? ''} ad={s.ad} logo={s.logo} />
                    <span className="min-w-0 text-left text-[11px] leading-[14px] tracking-tight">
                      {adSatirlari(s.ad).map((satir) => (
                        <span key={satir} data-ad-satiri className="block truncate">
                          {satir}
                        </span>
                      ))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {okVar && (
            <button
              type="button"
              aria-label="Sonraki şirketler"
              onClick={() => setBaslangic(sonraki)}
              className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-slate-700 ${ODAK_HALKASI}`}
            >
              <ChevronRight aria-hidden className="h-5 w-5" />
            </button>
          )}
        </div>
      )}

      <div className="flex min-h-11 items-center justify-between gap-2">
        <p role="status" className="min-w-0 text-[13px] leading-5 text-slate-600">
          {sayi === null ? (
            'İlan sayısı yükleniyor…'
          ) : sayi === undefined ? null : (
            <>
              <span className="font-bold text-slate-900">{sayi.toLocaleString('tr-TR')}</span> ilan listeleniyor
            </>
          )}
        </p>
        {/*
          Yerel seçim kutusu hapın üstünde saydam: telefonun kendi seçicisi
          açılıyor, görünen yazı ise seçeneğin kısa adı.
        */}
        <div className="relative shrink-0 rounded-full border border-gray-200 bg-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600">
          <span aria-hidden className="flex h-11 items-center gap-1 whitespace-nowrap pl-3.5 pr-2.5 text-[13px] text-slate-600">
            Sıralama: <span className="font-bold text-slate-900">{siralamaAdi(secenek)}</span>
            <ChevronDown className="h-4 w-4 text-slate-500" />
          </span>
          <label htmlFor="ilan-siralama-telefon" className="sr-only">
            İlanları sırala
          </label>
          <select
            id="ilan-siralama-telefon"
            value={secenek.deger}
            onChange={(e) => onSiralama(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0"
          >
            {SIRALAMA_SECENEKLERI.map((s) => (
              <option key={s.deger} value={s.deger}>
                {s.deger === VARSAYILAN_SIRALAMA ? varsayilanAdi : s.etiket}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
