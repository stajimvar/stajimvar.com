import React, { useEffect, useMemo } from 'react';
import { CalendarClock, ExternalLink } from 'lucide-react';
import { SayfaKabugu } from './SayfaKabugu';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import { tarihMetni } from '../lib/tarih.mjs';
import { STAJ_TAKVIMI, type TakvimKaydi } from '../data/basvuruTakvimi';
import { bugunIso, kayitSatirlari, sonKontrol, takvimGruplari, takvimOzeti } from '../lib/basvuru-takvimi.mjs';

/*
  2027 STAJ BAŞVURU TAKVİMİ (26 Aralık 2026) — /staj-takvimi

  (Staj GÜNÜ takvimi ayrı bir şey: components/StajTakvimi.tsx.)

  Veri: data/basvuruTakvimi.ts (her tarih kaynağına bağlı). Durum, gruplama
  ve metin lib/basvuru-takvimi.mjs'ten; ön render aynı işlevleri çağırıyor,
  yani arama motorunun okuduğu metin bu bileşenin çizdiğiyle aynı.
*/

export const TAKVIM_BASLIGI = 'Staj takvimi 2027: yaz stajı başvuru tarihleri | StajımVar';

const DURUM_RENGI: Record<string, string> = {
  acik: 'bg-green-50 text-green-800 border-green-200',
  yakinda: 'bg-blue-50 text-blue-800 border-blue-200',
  kapandi: 'bg-gray-100 text-gray-600 border-gray-200',
  duyurulmadi: 'bg-amber-50 text-amber-800 border-amber-200',
};

const icBaglanti =
  (onNavigate: ((p: string) => void) | undefined, yol: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate(yol);
  };

const Kart: React.FC<{ kayit: TakvimKaydi; bugun: string; onNavigate?: (p: string) => void }> = ({
  kayit,
  bugun,
  onNavigate,
}) => {
  const { durum, durumEtiketi, satirlar } = kayitSatirlari(kayit, bugun);
  return (
    <li className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="min-w-0 break-words text-base font-extrabold text-gray-900">
          {kayit.isveren}: {kayit.program}
        </h3>
        <p className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[13px] leading-[18px] font-bold ${DURUM_RENGI[durum]}`}>
          {durumEtiketi}
        </p>
      </div>
      <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-gray-700">
        {satirlar.map((s: { etiket: string; metin: string; kaynak?: string }) => (
          <li key={s.etiket}>
            <span className="font-semibold text-gray-900">{s.etiket}:</span> {s.metin}
            {s.kaynak && (
              <>
                {' ('}
                <a href={s.kaynak} target="_blank" rel="noopener" className="font-semibold text-blue-700 hover:underline">
                  kaynak
                </a>
                {')'}
              </>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <a
          href={kayit.programUrl}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
        >
          Program sayfası <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </a>
        {kayit.sirketSlug && (
          <a
            href={`/sirket/${kayit.sirketSlug}`}
            onClick={icBaglanti(onNavigate, `/sirket/${kayit.sirketSlug}`)}
            className="font-semibold text-blue-700 hover:underline"
          >
            {kayit.isveren} staj ilanları
          </a>
        )}
      </p>
    </li>
  );
};

export const BasvuruTakvimiSayfasi: React.FC<{ onBack: () => void; onNavigate?: (p: string) => void }> = ({
  onBack,
  onNavigate,
}) => {
  const bugun = bugunIso();
  const gruplar = useMemo(() => takvimGruplari(STAJ_TAKVIMI, bugun), [bugun]);
  const ozet = takvimOzeti(STAJ_TAKVIMI, bugun);
  const kontrol = sonKontrol(STAJ_TAKVIMI);

  useEffect(() => sayfaMetaAyarla({ baslik: TAKVIM_BASLIGI, aciklama: ozet, yol: '/staj-takvimi' }), [ozet]);

  return (
    <SayfaKabugu onBack={onBack} icerikGenisligi="max-w-4xl">
      <div className="space-y-6">
        <div className="max-w-2xl space-y-3">
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            <CalendarClock className="h-8 w-8 shrink-0 text-blue-600" aria-hidden />
            Staj takvimi 2027
          </h1>
          <p className="text-base leading-relaxed text-gray-600 sm:text-lg">{ozet}</p>
          <p className="text-sm text-gray-500">
            Son kontrol: {tarihMetni(kontrol)}. Durum, son başvuru gününe göre kendiliğinden güncelleniyor.
          </p>
        </div>

        {gruplar.map((g: { anahtar: string; baslik: string; aciklama: string; kayitlar: TakvimKaydi[] }) => (
          <section key={g.anahtar} className="space-y-3">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">{g.baslik}</h2>
              <p className="text-sm text-gray-600">{g.aciklama}</p>
            </div>
            <ul className="space-y-3">
              {g.kayitlar.map((k) => (
                <Kart key={k.slug} kayit={k} bugun={bugun} onNavigate={onNavigate} />
              ))}
            </ul>
          </section>
        ))}

        <p className="text-sm text-gray-600">
          Takvim, şirketlerin kendi sayfalarından ve başvuru aldıkları program sayfalarından derleniyor. Bir tarih
          değiştiyse{' '}
          <a href="/iletisim" onClick={icBaglanti(onNavigate, '/iletisim')} className="font-semibold text-blue-700 hover:underline">
            bize yaz
          </a>
          .
        </p>
        <p className="text-sm text-gray-600">
          Başvuruların hangi ayda kapandığının özeti:{' '}
          <a
            href="/staj-sezonu-2027"
            onClick={icBaglanti(onNavigate, '/staj-sezonu-2027')}
            className="font-semibold text-blue-700 hover:underline"
          >
            2027 staj sezonu raporu
          </a>
          .
        </p>
      </div>
    </SayfaKabugu>
  );
};
