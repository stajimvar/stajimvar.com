import React from 'react';
import { ChevronDown, Plus, Search, X } from 'lucide-react';
import { ODAK_HALKASI } from '../../lib/renk-token';

/**
 * ETİKET SEÇİCİ — hazır seçeneklerden tek dokunuşla çoklu seçim.
 *
 * NEDEN VAR
 * ---------
 * Öğrenci yeteneklerini ve ilgi alanlarını tek tek yazmak zorundaydı.
 * Yazmak hem yavaş hem tutarsız ("excel", "Excel", "MS Excel"); hazır
 * listeden seçmek ikisini de çözüyor. Listede olmayanı yine ekleyebiliyor.
 *
 * KAYIT ÇAĞIRANDA
 * ---------------
 * Bileşen durum tutmuyor: seçili olanları çağıran veriyor, değişikliği
 * çağırana bildiriyor. Profil ekranında her dokunuş anında kaydediliyor
 * (mevcut yetenek ekleme davranışıyla aynı).
 *
 * SEÇİLENLER ÜSTTE, ÖNERİLER TEK TEK AÇILIYOR (22 Aralık 2026)
 * -----------------------------------------------------------
 * Bütün gruplar açıkken Yetenekler bölümü 1534x695 ekranda 1342 px'te
 * bitiyordu. Artık seçilenlerin hepsi üstte ve oradan kaldırılıyor; öneri
 * gruplarından aynı anda biri açık ve yalnız seçilmemişleri gösteriyor.
 * Arama kapalı grupların içinde de arıyor.
 *
 * TEKRAR ENGELİ
 * -------------
 * Karşılaştırma Türkçe küçük harfle: "İletişim" ile "iletişim" aynı.
 * Seçilmiş bir etiket önerilerden çıkıyor; aynısını ikinci kez eklemek
 * mümkün değil.
 */

export interface EtiketGrubu {
  baslik: string;
  ogeler: string[];
}

/* Bundan çok seçim varken ilk öneri grubu kapalı başlıyor: seçimler zaten birkaç satır. */
const ACIK_BASLAMA_SINIRI = 6;

const anahtar = (s: string) => s.trim().toLocaleLowerCase('tr-TR');

export const EtiketSecici: React.FC<{
  /** Kimlik önekleri (arama kutusu, etiketler) — sayfada tekil olmalı. */
  kimlik: string;
  gruplar: EtiketGrubu[];
  secili: string[];
  onSec: (ad: string) => void;
  onKaldir: (ad: string) => void;
  aramaYeri: string;
  /** Başlık ve ipucu; geniş ekranda arama kutusuyla aynı satırda. */
  baslik: React.ReactNode;
  /** Seçim azken ilk öneri grubu açık başlasın mı. */
  ilkGrupAcik?: boolean;
  /** Kaydediliyorken dokunuşlar kilitlenir: iki kayıt birbirinin üstüne yazmasın. */
  kilitli?: boolean;
}> = ({ kimlik, gruplar, secili, onSec, onKaldir, aramaYeri, baslik, ilkGrupAcik = false, kilitli = false }) => {
  const [sorgu, setSorgu] = React.useState('');
  const [acikGrup, setAcikGrup] = React.useState<string | null>(() =>
    ilkGrupAcik && secili.length <= ACIK_BASLAMA_SINIRI ? (gruplar[0]?.baslik ?? null) : null,
  );
  const seciliAnahtarlar = React.useMemo(() => new Set(secili.map(anahtar)), [secili]);
  const sorguAnahtari = anahtar(sorgu);

  const tumOgeler = React.useMemo(() => gruplar.flatMap((g) => g.ogeler), [gruplar]);

  const goruntulenen = gruplar
    .map((g) => ({
      ...g,
      secilen: g.ogeler.filter((o) => seciliAnahtarlar.has(anahtar(o))).length,
      ogeler: g.ogeler.filter((o) => !seciliAnahtarlar.has(anahtar(o)) && (!sorguAnahtari || anahtar(o).includes(sorguAnahtari))),
    }))
    .filter((g) => !sorguAnahtari || g.ogeler.length > 0);

  const listedeVar = tumOgeler.some((o) => anahtar(o) === sorguAnahtari) || seciliAnahtarlar.has(sorguAnahtari);
  const ozelEklenebilir = Boolean(sorguAnahtari) && !listedeVar && sorgu.trim().length <= 60;

  const dokun = (ad: string) => {
    if (kilitli) return;
    if (seciliAnahtarlar.has(anahtar(ad))) {
      /* Kaldırırken kayıttaki ASIL yazımı gönder (büyük/küçük harf farkı olabilir). */
      onKaldir(secili.find((s) => anahtar(s) === anahtar(ad)) ?? ad);
    } else {
      onSec(ad);
    }
  };

  const ozelEkle = () => {
    if (!ozelEklenebilir || kilitli) return;
    onSec(sorgu.trim());
    setSorgu('');
  };

  const cip = `inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-left text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-60 lg:min-h-8 lg:px-3 ${ODAK_HALKASI}`;

  /* Dokunulan etiket listeden çıkıyor; klavyede odak kaybolmasın diye komşusuna geçiyor. */
  const dokunVeOdakla = (e: React.MouseEvent<HTMLButtonElement>, ad: string) => {
    if (e.detail === 0) {
      const komsu = e.currentTarget.nextElementSibling ?? e.currentTarget.previousElementSibling;
      ((komsu as HTMLElement | null) ?? document.getElementById(`${kimlik}-ara`))?.focus();
    }
    dokun(ad);
  };

  const oneriler = (ogeler: string[]) =>
    ogeler.length === 0 ? (
      <p className="text-sm text-gray-600">Bu gruptakilerin hepsi seçili.</p>
    ) : (
      <div className="flex flex-wrap gap-1.5">
        {ogeler.map((ad) => (
          <button
            key={ad}
            type="button"
            onClick={(e) => dokunVeOdakla(e, ad)}
            disabled={kilitli}
            className={`${cip} border-gray-200 bg-white text-gray-800 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900`}
          >
            <Plus aria-hidden className="h-3.5 w-3.5 shrink-0 text-gray-500" />
            {ad}
          </button>
        ))}
      </div>
    );

  return (
    <div className="space-y-2">
      <div className="space-y-2 lg:flex lg:items-center lg:gap-3 lg:space-y-0">
        <div className="min-w-0 flex-1">{baslik}</div>
        <div className="relative lg:w-60 lg:shrink-0">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            id={`${kimlik}-ara`}
            type="search"
            value={sorgu}
            onChange={(e) => setSorgu(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                ozelEkle();
              }
            }}
            placeholder={aramaYeri}
            aria-label={aramaYeri}
            className={`w-full min-h-11 rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-base text-gray-900 placeholder:text-gray-500 sm:text-sm lg:min-h-10 ${ODAK_HALKASI}`}
          />
        </div>
      </div>

      {ozelEklenebilir && (
        <button
          type="button"
          onClick={ozelEkle}
          disabled={kilitli}
          className={`${cip} border-dashed border-blue-400 bg-blue-50 text-blue-700 hover:bg-blue-100`}
        >
          <Plus aria-hidden className="h-4 w-4" />“{sorgu.trim()}” ekle
        </button>
      )}

      {secili.length > 0 && (
        <div role="group" aria-label="Seçtiklerin" className="flex flex-wrap gap-1.5">
          {secili.map((ad) => (
            <button
              key={ad}
              type="button"
              aria-label={`${ad} kaldır`}
              onClick={(e) => dokunVeOdakla(e, ad)}
              disabled={kilitli}
              className={`${cip} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`}
            >
              {ad}
              <X aria-hidden className="h-3.5 w-3.5 shrink-0" />
            </button>
          ))}
        </div>
      )}

      {sorguAnahtari ? (
        goruntulenen.map((g) => (
          <div key={g.baslik}>
            <p className="mb-1 text-xs font-semibold text-gray-600">{g.baslik}</p>
            {oneriler(g.ogeler)}
          </div>
        ))
      ) : (
        /* `dense`: açılan grup tam satır; ardındaki başlıklar yanındaki boş göze doluyor. */
        <div className={`grid grid-flow-row-dense gap-1.5 ${gruplar.length > 1 ? 'grid-cols-2 lg:grid-cols-3 min-[87.5rem]:grid-cols-4' : ''}`}>
          {goruntulenen.map((g, i) => {
            const acik = acikGrup === g.baslik;
            return (
              <React.Fragment key={g.baslik}>
                <button
                  type="button"
                  aria-expanded={acik}
                  aria-controls={acik ? `${kimlik}-grup-${i}` : undefined}
                  onClick={() => setAcikGrup(acik ? null : g.baslik)}
                  className={`flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1 text-left text-sm font-semibold leading-tight lg:min-h-9 lg:px-2.5 lg:text-[13px] ${ODAK_HALKASI} ${
                    acik ? 'border-blue-200 bg-blue-50 text-blue-800' : 'border-gray-200 bg-white text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    {g.baslik}
                    {g.secilen > 0 && (
                      <span className="ml-1.5 inline-block rounded-full bg-blue-100 px-1.5 text-xs font-bold leading-4 text-blue-800">
                        {g.secilen}
                        <span className="sr-only"> seçili</span>
                      </span>
                    )}
                  </span>
                  <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 text-gray-600 transition-transform ${acik ? 'rotate-180' : ''}`} />
                </button>
                {acik && (
                  <div id={`${kimlik}-grup-${i}`} className="col-span-full py-0.5">
                    {oneriler(g.ogeler)}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {sorguAnahtari && goruntulenen.length === 0 && !ozelEklenebilir && (
        <p className="text-sm text-gray-600">Bu zaten seçili.</p>
      )}
    </div>
  );
};
