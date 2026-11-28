import React, { useEffect, useMemo, useState } from 'react';
import { stajBitisi, bugununTarihi } from '../lib/staj-gunu.mjs';

/*
  GÖMÜLEBİLİR STAJ GÜNÜ HESAPLAYICI (28 Kasım 2026) — /gomulu/staj-gunu-hesaplama

  Başka sitelerin (kariyer merkezleri, bölüm sayfaları, bloglar) kendi
  sayfalarına <iframe> ile ekleyebileceği sade sürüm: üst çubuk, alt bilgi,
  reklam yok. Hesap ana araçla AYNI işlevden (lib/staj-gunu).

  Bu adres başka sitenin çerçevesine gömülebiliyor (public/_headers'ta
  /gomulu/* için X-Frame-Options ve frame-ancestors istisnası) ve dizine
  girmiyor (X-Robots-Tag: noindex) — içerik ana araçla aynı, ikinci kopya
  arama sonucuna çıkmasın. Ekleme kodu ana aracın sayfasında
  (StajGunuHesaplama → "Bu aracı sitene ekle").

  Alttaki StajımVar bağlantısı yeni sekmede açılıyor: gömen sitenin
  sayfasından ziyaretçiyi çekip almıyor.
*/
export const GomuluStajGunu: React.FC = () => {
  const [baslangic, setBaslangic] = useState(() => bugununTarihi());
  const [gunSayisi, setGunSayisi] = useState('20');
  const [cumartesi, setCumartesi] = useState(false);

  useEffect(() => {
    document.title = 'Staj günü hesaplama | StajımVar';
  }, []);

  const sonuc = useMemo(
    () => stajBitisi({ baslangic, gunSayisi, cumartesi, ekTatil: 0 }),
    [baslangic, gunSayisi, cumartesi],
  );

  const girdi =
    'w-full min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-base text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20';

  return (
    <main className="min-h-screen bg-white p-4 text-gray-900">
      <div className="mx-auto max-w-md space-y-4">
        <h1 className="text-xl font-extrabold tracking-tight">Staj günü hesaplama</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Okullar stajı iş günü olarak sayar. Başlangıç tarihini gir, stajın hangi gün biteceğini gör. Pazar ve sabit
          tarihli resmî tatiller düşülür; dinî bayramlar bu hızlı hesapta yok.
        </p>

        <label className="block">
          <span className="mb-1 block text-sm font-bold text-gray-700">Başlangıç tarihi</span>
          <input type="date" value={baslangic} onChange={(e) => setBaslangic(e.target.value)} className={girdi} />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-bold text-gray-700">Kaç iş günü?</span>
          <input
            inputMode="numeric"
            value={gunSayisi}
            onChange={(e) => setGunSayisi(e.target.value.replace(/\D/g, ''))}
            className={girdi}
          />
        </label>

        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={cumartesi}
            onChange={(e) => setCumartesi(e.target.checked)}
            className="h-5 w-5 cursor-pointer rounded-md border-gray-300 text-blue-600"
          />
          <span className="text-sm font-semibold text-gray-700">Cumartesi de çalışılıyor</span>
        </label>

        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4" aria-live="polite">
          <p className="text-xs font-bold uppercase tracking-wide text-blue-800">Staj bitiş günü</p>
          <p className="mt-1 text-lg font-extrabold text-gray-900">
            {sonuc
              ? sonuc.bitis.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })
              : 'Tarih ve gün sayısını gir'}
          </p>
          {sonuc && (
            <p className="mt-0.5 text-sm text-gray-600">
              Toplam {sonuc.toplamTakvim} takvim günü · {sonuc.atlanan} gün çalışılmıyor
            </p>
          )}
        </div>

        <p className="text-xs text-gray-500">
          Hesaplama:{' '}
          <a
            href="https://stajimvar.com/araclar/staj-gunu-hesaplama"
            target="_blank"
            rel="noopener"
            className="font-bold text-blue-700 hover:underline"
          >
            StajımVar staj günü hesaplama
          </a>
          . Kesin süre için okulunun staj yönergesine bak.
        </p>
      </div>
    </main>
  );
};
