import React, { useEffect } from 'react';
import { BarChart3 } from 'lucide-react';
import { SayfaKabugu } from './SayfaKabugu';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import { tarihMetni } from '../lib/tarih.mjs';
import { SEZON_2027 } from '../data/stajSezonu2027';
import {
  RAPOR_BASLIGI,
  RAPOR_H1,
  RAPOR_KAYNAKLARI,
  RAPOR_YOLU,
  RAPOR_YONTEMI,
  anaBulgular,
  kapanisAciklamasi,
  raporOzetCumlesi,
  takvimBulgulari,
  ucretAciklamasi,
  ucretBulgusu,
  ucretSatirlari,
} from '../lib/staj-sezonu.mjs';

/*
  2027 STAJ SEZONU RAPORU (26 Aralık 2026) — /staj-sezonu-2027

  Veri dondurulmuş (data/stajSezonu2027.ts); metin lib/staj-sezonu.mjs'ten.
  Ön render aynı işlevleri çağırıyor, arama motorunun okuduğu metin bu
  bileşenin çizdiğiyle aynı.
*/

const icBaglanti =
  (onNavigate: ((p: string) => void) | undefined, yol: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate(yol);
  };

const baglantiSinifi = 'font-semibold text-blue-700 hover:underline';

export const StajSezonuRaporuSayfasi: React.FC<{ onBack: () => void; onNavigate?: (p: string) => void }> = ({
  onBack,
  onNavigate,
}) => {
  const t = takvimBulgulari(SEZON_2027);
  const u = ucretBulgusu();
  const ozet = raporOzetCumlesi(SEZON_2027);
  const enCok = Math.max(...t.ayDagilimi.map((a: { adet: number }) => a.adet));

  useEffect(() => sayfaMetaAyarla({ baslik: RAPOR_BASLIGI, aciklama: ozet, yol: RAPOR_YOLU }), [ozet]);

  const ic = (yol: string, metin: string) => (
    <a href={yol} onClick={icBaglanti(onNavigate, yol)} className={baglantiSinifi}>
      {metin}
    </a>
  );

  return (
    <SayfaKabugu onBack={onBack} icerikGenisligi="max-w-3xl">
      <article className="space-y-8">
        <header className="space-y-3">
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            <BarChart3 className="h-8 w-8 shrink-0 text-blue-600" aria-hidden />
            {RAPOR_H1}
          </h1>
          <p className="text-base leading-relaxed text-gray-600 sm:text-lg">{ozet}</p>
          <p className="text-sm text-gray-500">
            Rapor tarihi: {tarihMetni(t.tarih)}. Sayılar bu güne sabit; güncel başvuru durumu{' '}
            {ic('/staj-takvimi', 'staj takviminde')}.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-gray-900">Öne çıkanlar</h2>
          <ul className="list-disc space-y-2 pl-5 text-gray-800">
            {anaBulgular(SEZON_2027).map((b: string) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-gray-900">Başvurular hangi ayda kapanıyor?</h2>
          <p className="text-sm text-gray-600">{kapanisAciklamasi(t)}</p>
          <ul className="space-y-1.5">
            {t.ayDagilimi.map((a: { ay: string; adet: number }) => (
              <li key={a.ay} className="flex items-center gap-3 text-sm">
                <span className="w-16 shrink-0 font-semibold text-gray-900">{a.ay}:</span>
                <span
                  className="h-3 rounded bg-blue-500"
                  style={{ width: `${(a.adet / enCok) * 60}%` }}
                  aria-hidden
                />
                <span className="text-gray-700">{a.adet} program</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-gray-900">Ocak ayında kapanan başvurular</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-gray-800">
            {t.ocaktaKapanan.map((o: { isveren: string; program: string; kapanis: string }) => (
              <li key={o.program}>
                {o.isveren}: {o.program} (son başvuru {tarihMetni(o.kapanis)})
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-gray-900">Zorunlu stajda en düşük ücret</h2>
          <p className="text-gray-700">{ucretAciklamasi()}</p>
          <ul className="list-disc space-y-1.5 pl-5 text-gray-800">
            {ucretSatirlari().map((s: { etiket: string; yeni: string; eski: string }) => (
              <li key={s.etiket}>
                {s.etiket}: {s.yeni} ({u.oncekiYil}: {s.eski})
              </li>
            ))}
          </ul>
          <p>{ic('/araclar/staj-ucreti-hesaplama', 'Staj ücreti hesaplama')}</p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-gray-900">Yöntem</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-gray-700">
            {RAPOR_YONTEMI.map((y: string) => (
              <li key={y}>{y}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-gray-900">Kaynaklar</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {RAPOR_KAYNAKLARI.map((k: { etiket: string; adres: string }) => (
              <li key={k.adres}>
                {k.adres.startsWith('/') ? (
                  ic(k.adres, k.etiket)
                ) : (
                  <a href={k.adres} target="_blank" rel="noopener" className={baglantiSinifi}>
                    {k.etiket}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      </article>
    </SayfaKabugu>
  );
};
