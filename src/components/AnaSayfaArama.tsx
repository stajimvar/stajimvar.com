import React from 'react';
import { BOLUM_ADLARI } from '../data/bolum-adlari.mjs';
import { ARAMA_ALANLARI, donemSecenekleriSayactan, ilSecenekleri } from '../lib/anasayfa-arama.mjs';
import { sayaclariDuzenle, sayaclariGetir, sayacSatiri } from '../lib/site-sayaclari.mjs';
import { supabase } from '../lib/supabase';
import { DONEM_YOK } from '../lib/staj-turu.mjs';

/*
  ANA SAYFA ARAMASI — REACT KARŞILIĞI (30 Kasım 2026)

  Ön render'daki form (lib/anasayfa-arama.mjs `aramaFormuHtml`) ile aynı
  alanlar, aynı adlar, aynı sıra: bölüm, şehir, zorunlu/gönüllü, dönem.
  Gönderim düz GET; liste parametreleri adresten okuyor. JavaScript
  açılınca form yer değiştirmesin diye ön render'daki ölçüler korunuyor
  (index.html `.sv-arama`).

  Sayaç satırı tek sayaçtan (lib/site-sayaclari `sayacSatiri`); metin yoksa
  satır çizilmiyor.
*/

/* Hafif liste (data/bolum-adlari.mjs): bölüm metinleri ana pakete girmesin. */
const BOLUM_SECENEKLERI = [...(BOLUM_ADLARI as Array<[string, string]>)].sort((a, b) => a[1].localeCompare(b[1], 'tr'));

const ETIKET = 'flex min-w-0 flex-col gap-1 text-xs font-bold text-gray-600';
const SECIM =
  'min-h-11 w-full rounded-[10px] border border-gray-300 bg-white px-2 text-sm font-normal text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600';

export const AnaSayfaArama: React.FC<{
  sayacMetni: string | null;
  iller: Array<{ il: string; adet: number }>;
  donemler: Array<{ deger: string; adet: number }>;
}> = ({ sayacMetni, iller, donemler }) => (
  <div className="mb-4">
    {sayacMetni && (
      <p className="mb-2.5 text-[13px] font-semibold leading-snug text-gray-700" data-sayac>
        {sayacMetni}
      </p>
    )}
    <form
      method="get"
      action="/staj-ilanlari"
      role="search"
      aria-label="Staj ilanı ara"
      className="grid grid-cols-2 gap-2 rounded-2xl border border-gray-200 bg-white p-3"
    >
      <label className={ETIKET}>
        <span>Bölüm</span>
        <select name={ARAMA_ALANLARI.bolum} className={SECIM} defaultValue="">
          <option value="">Tüm bölümler</option>
          {BOLUM_SECENEKLERI.map(([slug, ad]) => (
            <option key={slug} value={slug}>
              {ad}
            </option>
          ))}
        </select>
      </label>
      <label className={ETIKET}>
        <span>Şehir</span>
        <select name={ARAMA_ALANLARI.sehir} className={SECIM} defaultValue="">
          <option value="">Tüm şehirler</option>
          {ilSecenekleri(iller).ilanli.map((x) => (
            <option key={x.il} value={x.il}>
              {`${x.il} (${x.adet})`}
            </option>
          ))}
          {/* 81 il: ilanı olmayan il de seçilebiliyor; sonuç "açık ilan yok" diyor. */}
          {ilSecenekleri(iller).ilansiz.length > 0 && (
            <optgroup label="İlanı olmayan iller">
              {ilSecenekleri(iller).ilansiz.map((il) => (
                <option key={il} value={il}>
                  {il}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
      <fieldset className={`${ETIKET} m-0 border-0 p-0`}>
        <legend className="mb-1 p-0">Staj</legend>
        <div className="flex flex-wrap items-center gap-x-3">
          <label className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-gray-900">
            <input type="checkbox" name={ARAMA_ALANLARI.zorunlu} value="1" className="h-4 w-4" /> Zorunlu
          </label>
          <label className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-gray-900">
            <input type="checkbox" name={ARAMA_ALANLARI.gonullu} value="1" className="h-4 w-4" /> Gönüllü
          </label>
        </div>
      </fieldset>
      {donemler.length ? (
        <label className={ETIKET}>
          <span>Dönem</span>
          <select name={ARAMA_ALANLARI.donem} className={SECIM} defaultValue="">
            <option value="">Tüm dönemler</option>
            {donemler.map((d) => (
              <option key={d.deger} value={d.deger}>
                {`${d.deger} (${d.adet})`}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p className={ETIKET}>
          <span>Dönem</span>
          <span className="text-[13px] font-semibold text-gray-500">{DONEM_YOK}</span>
        </p>
      )}
      <button
        type="submit"
        className="col-span-2 min-h-11 cursor-pointer rounded-xl bg-blue-600 text-[15px] font-extrabold text-white hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        İlan ara
      </button>
    </form>
  </div>
);

/**
 * Ana sayfadaki kutu: tek sayacı (`ilan_sayaclari`) kendisi çekiyor. Gelene
 * kadar katalogun AYNI tanımlı sayıları (Türkiye kataloğu: açık ilan,
 * kontrol edilen bağlantı, son kontrol) yedek olarak kullanılıyor; şehir
 * ve dönem seçenekleri yalnız tek sayaçtan.
 */
export const AnaSayfaAramaKutusu: React.FC<{
  yedek: { turkiye: number | null; kontrolEdilenTurkiye: number | null; sonKontrolTurkiye: string | null } | null;
}> = ({ yedek }) => {
  const [sayaclar, setSayaclar] = React.useState<ReturnType<typeof sayaclariDuzenle> | null>(null);
  React.useEffect(() => {
    let iptal = false;
    sayaclariGetir(supabase)
      .then((s) => !iptal && setSayaclar(s))
      .catch(() => {
        /* Sayaç yoksa yedek satır; şehir seçeneği yok — sayı uydurulmuyor. */
      });
    return () => {
      iptal = true;
    };
  }, []);
  const satirKaynagi = sayaclar ?? (yedek ? { ...sayaclariDuzenle(null), ...yedek } : null);
  return (
    <AnaSayfaArama
      sayacMetni={satirKaynagi ? sayacSatiri(satirKaynagi) : null}
      iller={sayaclar?.iller ?? []}
      donemler={sayaclar ? donemSecenekleriSayactan(sayaclar.donemler) : []}
    />
  );
};
