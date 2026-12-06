import React from 'react';

/**
 * CONTROL CENTER TASARIM BİLEŞENLERİ (6 Aralık 2026)
 *
 * Panelin bütün modülleri aynı kart, sayı kutusu, rozet, düğme, sekme
 * ve sayfa başlığını buradan alıyor. Renkler `src/index.css` içindeki
 * `.km` belirteçlerinden geliyor; açık/koyu tema yalnız belirteçleri
 * değiştiriyor, bileşenler tema bilmiyor.
 *
 * Bileşenler sayı ÜRETMİYOR: neyi gösterecekleri çağıranın verdiği
 * gerçek veriden geliyor. Değer yoksa `—` ya da boş durum yazılıyor.
 */

type Ikon = React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;

export type KmTon = 'notr' | 'vurgu' | 'iyi' | 'uyari' | 'kritik';

const TON_ROZET: Record<KmTon, string> = {
  notr: 'bg-[var(--km-yuzey-2)] text-[var(--km-ikincil)] ring-[var(--km-kenar)]',
  vurgu: 'bg-[var(--km-vurgu-zemin)] text-[var(--km-vurgu)] ring-transparent',
  iyi: 'bg-[var(--km-iyi-zemin)] text-[var(--km-iyi)] ring-transparent',
  uyari: 'bg-[var(--km-uyari-zemin)] text-[var(--km-uyari)] ring-transparent',
  kritik: 'bg-[var(--km-kritik-zemin)] text-[var(--km-kritik)] ring-transparent',
};

const TON_METIN: Record<KmTon, string> = {
  notr: 'text-[var(--km-metin)]',
  vurgu: 'text-[var(--km-vurgu)]',
  iyi: 'text-[var(--km-iyi)]',
  uyari: 'text-[var(--km-uyari)]',
  kritik: 'text-[var(--km-kritik)]',
};

export const KmRozet: React.FC<{ ton?: KmTon; children: React.ReactNode; className?: string }> = ({
  ton = 'notr',
  children,
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${TON_ROZET[ton]} ${className}`}
  >
    {children}
  </span>
);

export const KmKart: React.FC<{
  baslik?: React.ReactNode;
  aciklama?: React.ReactNode;
  sag?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  govdeSinifi?: string;
  id?: string;
}> = ({ baslik, aciklama, sag, children, className = '', govdeSinifi = 'p-4 sm:p-5', id }) => (
  <section
    id={id}
    className={`min-w-0 rounded-xl border border-[var(--km-kenar)] bg-[var(--km-yuzey)] shadow-[var(--km-golge)] ${className}`}
  >
    {(baslik || sag) && (
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--km-kenar)] px-4 py-3 sm:px-5">
        <div className="min-w-0">
          {baslik && <h2 className="text-sm font-semibold text-[var(--km-metin)]">{baslik}</h2>}
          {aciklama && <p className="mt-0.5 text-xs text-[var(--km-ikincil)]">{aciklama}</p>}
        </div>
        {sag && <div className="flex shrink-0 items-center gap-2">{sag}</div>}
      </header>
    )}
    <div className={govdeSinifi}>{children}</div>
  </section>
);

/**
 * Sayı kutusu. `alt` satırı değerin NEYİ saydığını söylüyor; telefonda
 * hover olmadığı için açıklama görünür metin, ipucu değil.
 */
export const KmStat: React.FC<{
  etiket: string;
  deger: React.ReactNode;
  alt?: React.ReactNode;
  ikon?: Ikon;
  ton?: KmTon;
  onClick?: () => void;
}> = ({ etiket, deger, alt, ikon: I, ton = 'notr', onClick }) => {
  const govde = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--km-ikincil)]">{etiket}</p>
        {I && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TON_ROZET[ton === 'notr' ? 'vurgu' : ton]}`}>
            <I aria-hidden className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className={`mt-2 text-2xl font-semibold tabular-nums tracking-tight sm:text-[28px] ${TON_METIN[ton]}`}>{deger}</p>
      {alt && <p className="mt-1 text-xs leading-snug text-[var(--km-soluk)]">{alt}</p>}
    </>
  );
  const sinif =
    'min-w-0 rounded-xl border border-[var(--km-kenar)] bg-[var(--km-yuzey)] p-4 text-left shadow-[var(--km-golge)]';
  return onClick ? (
    <button type="button" onClick={onClick} className={`${sinif} cursor-pointer transition-colors hover:border-[var(--km-kenar-guclu)]`}>
      {govde}
    </button>
  ) : (
    <div className={sinif}>{govde}</div>
  );
};

type DugmeVaryant = 'birincil' | 'ikincil' | 'hayalet' | 'tehlike';

const DUGME: Record<DugmeVaryant, string> = {
  birincil: 'bg-[var(--km-vurgu)] text-[var(--km-vurgu-metin)] hover:bg-[var(--km-vurgu-koyu)] border border-transparent',
  ikincil:
    'bg-[var(--km-yuzey)] text-[var(--km-metin)] border border-[var(--km-kenar-guclu)] hover:bg-[var(--km-yuzey-2)]',
  hayalet: 'bg-transparent text-[var(--km-ikincil)] border border-transparent hover:bg-[var(--km-yuzey-2)] hover:text-[var(--km-metin)]',
  tehlike: 'bg-[var(--km-kritik-zemin)] text-[var(--km-kritik)] border border-transparent hover:brightness-95',
};

export const KmDugme: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { varyant?: DugmeVaryant; ikon?: Ikon; kucuk?: boolean }
> = ({ varyant = 'ikincil', ikon: I, kucuk, className = '', children, type = 'button', ...geri }) => (
  <button
    type={type}
    {...geri}
    className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
      kucuk ? 'lg:min-h-9 lg:px-3 lg:text-[13px]' : ''
    } ${DUGME[varyant]} ${className}`}
  >
    {I && <I aria-hidden className="h-4 w-4 shrink-0" />}
    {children}
  </button>
);

export const KmSayfaBasligi: React.FC<{
  baslik: string;
  aciklama?: React.ReactNode;
  sag?: React.ReactNode;
}> = ({ baslik, aciklama, sag }) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      <h2 className="text-xl font-semibold tracking-tight text-[var(--km-metin)] sm:text-2xl">{baslik}</h2>
      {aciklama && <p className="mt-1 text-sm text-[var(--km-ikincil)]">{aciklama}</p>}
    </div>
    {sag && <div className="flex flex-wrap items-center gap-2">{sag}</div>}
  </div>
);

/** Bölümlü seçici (dönem, sekme). Tek satır; dar ekranda kendi içinde kayar. */
export function KmSecici<T extends string>({
  secenekler,
  deger,
  sec,
  etiket,
}: {
  secenekler: { deger: T; etiket: string }[];
  deger: T;
  sec: (d: T) => void;
  etiket: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={etiket}
      className="inline-flex max-w-full overflow-x-auto rounded-lg border border-[var(--km-kenar)] bg-[var(--km-yuzey-2)] p-0.5"
    >
      {secenekler.map((s) => {
        const secili = s.deger === deger;
        return (
          <button
            key={s.deger}
            type="button"
            role="tab"
            aria-selected={secili}
            onClick={() => sec(s.deger)}
            className={`min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-md px-3 text-[13px] font-semibold transition-colors ${
              secili
                ? 'bg-[var(--km-yuzey)] text-[var(--km-metin)] shadow-[var(--km-golge)]'
                : 'text-[var(--km-ikincil)] hover:text-[var(--km-metin)]'
            }`}
          >
            {s.etiket}
          </button>
        );
      })}
    </div>
  );
}

export const KmBos: React.FC<{ mesaj: string; ikon?: Ikon }> = ({ mesaj, ikon: I }) => (
  <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--km-kenar)] bg-[var(--km-yuzey-2)] p-4 text-center">
    {I && <I aria-hidden className="h-5 w-5 text-[var(--km-soluk)]" />}
    <p className="text-sm text-[var(--km-ikincil)]">{mesaj}</p>
  </div>
);

export const KmIskelet: React.FC<{ yukseklik?: string }> = ({ yukseklik = 'h-32' }) => (
  <div className={`${yukseklik} animate-pulse rounded-lg bg-[var(--km-yuzey-2)]`} role="status" aria-label="Yükleniyor" />
);

/* ------------------------------------------------------------------ */
/*  MODÜL PARÇALARI — tablo, süzgeç alanı, uyarı bandı, geri bağlantısı */
/* ------------------------------------------------------------------ */

/** Girdi ve açılır liste için ortak sınıf: aynı yükseklik, aynı kenar. */
export const KM_GIRDI =
  'block min-h-11 w-full rounded-lg border border-[var(--km-kenar-guclu)] bg-[var(--km-yuzey)] px-3 text-sm text-[var(--km-metin)] placeholder:text-[var(--km-soluk)] focus:border-[var(--km-vurgu)] focus:outline-none focus:ring-2 focus:ring-[var(--km-vurgu-zemin)] lg:min-h-9 lg:text-[13px]';

export const KmAlan: React.FC<{ etiket: string; children: React.ReactNode; className?: string }> = ({ etiket, children, className = '' }) => (
  <label className={`block min-w-0 ${className}`}>
    <span className="mb-1 block text-xs font-medium text-[var(--km-ikincil)]">{etiket}</span>
    {children}
  </label>
);

const BANT: Record<KmTon, string> = {
  notr: 'bg-[var(--km-yuzey-2)] text-[var(--km-ikincil)] border-[var(--km-kenar)]',
  vurgu: 'bg-[var(--km-vurgu-zemin)] text-[var(--km-vurgu)] border-transparent',
  iyi: 'bg-[var(--km-iyi-zemin)] text-[var(--km-iyi)] border-transparent',
  uyari: 'bg-[var(--km-uyari-zemin)] text-[var(--km-uyari)] border-transparent',
  kritik: 'bg-[var(--km-kritik-zemin)] text-[var(--km-kritik)] border-transparent',
};

export const KmBant: React.FC<{ ton?: KmTon; children: React.ReactNode; rol?: 'status' | 'alert'; ikon?: Ikon }> = ({
  ton = 'notr', children, rol, ikon: I,
}) => (
  <div role={rol} className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-[13px] font-medium ${BANT[ton]}`}>
    {I && <I aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />}
    <div className="min-w-0">{children}</div>
  </div>
);

/** Panel içi bağlantı: yeni sekmede açılabilsin diye gerçek `<a>`. */
export const KmBaglanti: React.FC<{
  yol: string;
  onNavigate: (y: string) => void;
  children: React.ReactNode;
  className?: string;
}> = ({ yol, onNavigate, children, className = 'font-semibold text-[var(--km-vurgu)] hover:underline' }) => (
  <a
    href={yol}
    onClick={(e) => { if (e.metaKey || e.ctrlKey || e.button !== 0) return; e.preventDefault(); onNavigate(yol); }}
    className={className}
  >
    {children}
  </a>
);

export interface KmSutun<T> {
  baslik: string;
  hucre: (r: T) => React.ReactNode;
  /** Sayı sütunu: sağa yaslı. */
  sag?: boolean;
  /** Telefonda kartın başlığı olan sütun (bir tane). */
  ana?: boolean;
  /** Telefonda başlığın yanında duran sütun (ör. durum rozeti). */
  ust?: boolean;
  /** Telefonda tam genişlikte yazılan sütun (uzun metin). */
  genis?: boolean;
  sinif?: string;
}

/**
 * Ortak tablo. Masaüstünde (md ve üstü) sabit başlıklı tablo; telefonda
 * her satır bir KART: başlık sütunu üstte, diğer sütunlar "etiket: değer"
 * olarak altında. Yatay kaydırılan dar tablo telefonda okunmuyordu ve
 * panel çoğunlukla telefonda açılıyor; kartta hiçbir bilgi gizlenmiyor.
 */
export function KmTablo<T>({
  satirlar,
  sutunlar,
  anahtar,
  minGenislik = 640,
  etiket,
}: {
  satirlar: T[];
  sutunlar: KmSutun<T>[];
  anahtar: (r: T, i: number) => string;
  minGenislik?: number;
  etiket?: string;
}) {
  const ana = sutunlar.find((s) => s.ana) ?? sutunlar[0];
  const ust = sutunlar.filter((s) => s.ust);
  const diger = sutunlar.filter((s) => s !== ana && !s.ust);
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="km-tablo" style={{ minWidth: minGenislik }} aria-label={etiket}>
          <thead>
            <tr>
              {sutunlar.map((s) => (
                <th key={s.baslik} className={`${s.sag ? 'text-right' : ''} first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5`}>{s.baslik}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {satirlar.map((r, i) => (
              <tr key={anahtar(r, i)}>
                {sutunlar.map((s) => (
                  <td key={s.baslik} className={`${s.sag ? 'text-right' : ''} ${s.sinif ?? ''} first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5`}>{s.hucre(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-[var(--km-kenar)] md:hidden" aria-label={etiket}>
        {satirlar.map((r, i) => (
          <li key={anahtar(r, i)} className="px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 text-sm font-semibold text-[var(--km-metin)]">{ana.hucre(r)}</div>
              {ust.length > 0 && <div className="flex shrink-0 flex-col items-end gap-1">{ust.map((s) => <React.Fragment key={s.baslik}>{s.hucre(r)}</React.Fragment>)}</div>}
            </div>
            {diger.length > 0 && (
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[13px]">
                {diger.map((s) => (
                  <div key={s.baslik} className={`min-w-0 ${s.genis ? 'col-span-2' : ''}`}>
                    <dt className="text-[11px] text-[var(--km-soluk)]">{s.baslik}</dt>
                    <dd className="min-w-0 break-words tabular-nums text-[var(--km-metin)]">{s.hucre(r)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
