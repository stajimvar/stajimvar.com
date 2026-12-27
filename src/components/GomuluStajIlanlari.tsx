import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { CompanyLogo } from './CompanyLogo';
import { listingSlug } from '../lib/slug';
import { calismaEtiketi, ilanKonumEtiketi } from '../lib/sehir';
import { gomuluParametreleri, gomuluSecim, SITE_ADRESI } from '../lib/gomulu-ilanlar.mjs';
import type { BolumIlanSatiri } from '../lib/queries';

/*
  GÖMÜLEBİLİR STAJ İLANLARI (27 Aralık 2026) — /gomulu/staj-ilanlari

  Başka sitelerin (kariyer merkezleri, bölüm sayfaları) <iframe> ile
  ekleyebileceği sade liste: üst çubuk, alt bilgi, reklam yok. Seçim
  lib/gomulu-ilanlar.mjs'te; bölüm verilirse bölüm sayfasının seçimiyle aynı.
  Her bağlantı yeni sekmede açılıyor (gömen sitenin sayfası kalıyor).
  Dizine girmiyor: public/_headers'ta X-Robots-Tag: noindex.
*/
type Durum = { tur: 'yukleniyor' } | { tur: 'hazir'; baslik: string; ilanlar: BolumIlanSatiri[]; tumu: string } | { tur: 'hata' };

export const GomuluStajIlanlari: React.FC = () => {
  const [durum, setDurum] = useState<Durum>({ tur: 'yukleniyor' });

  useEffect(() => {
    document.title = 'Güncel staj ilanları | StajımVar';
    const { bolum, adet } = gomuluParametreleri(window.location.search);
    let iptal = false;
    void (async () => {
      try {
        const { fetchBolumIlanVerisi } = await import('../lib/queries');
        const { ilanlar, sektorler } = await fetchBolumIlanVerisi();
        if (iptal) return;
        const s = gomuluSecim({ bolum, adet, ilanlar, sektorler });
        setDurum({ tur: 'hazir', baslik: s.baslik, ilanlar: s.ilanlar as BolumIlanSatiri[], tumu: s.tumu });
      } catch {
        if (!iptal) setDurum({ tur: 'hata' });
      }
    })();
    return () => {
      iptal = true;
    };
  }, []);

  const tumIlanlar = (adres: string, metin: string) => (
    <a href={adres} target="_blank" rel="noopener" className="text-sm font-bold text-blue-700 hover:underline">
      {metin}
    </a>
  );

  return (
    <main className="min-h-screen bg-white p-3 text-gray-900">
      <div className="mx-auto max-w-xl space-y-3">
        <h1 className="text-lg font-extrabold tracking-tight">
          {durum.tur === 'hazir' ? durum.baslik : 'Güncel staj ilanları'}
        </h1>
        {durum.tur === 'yukleniyor' && <p className="text-sm text-gray-600">İlanlar yükleniyor…</p>}
        {durum.tur === 'hata' && <p>{tumIlanlar(`${SITE_ADRESI}/staj-ilanlari`, 'Güncel staj ilanlarını StajımVar’da gör →')}</p>}
        {durum.tur === 'hazir' && durum.ilanlar.length === 0 && (
          <p className="text-sm text-gray-600">
            Şu an bu alanda açık ilan yok. {tumIlanlar(`${SITE_ADRESI}/staj-ilanlari`, 'Tüm staj ilanları →')}
          </p>
        )}
        {durum.tur === 'hazir' && durum.ilanlar.length > 0 && (
          <>
            <ul className="space-y-2">
              {durum.ilanlar.map((ilan) => {
                const sirket = ilan.companies?.name ?? '';
                const konum = [ilan.city ? ilanKonumEtiketi(ilan) : '', ilan.work_type ? calismaEtiketi(ilan.work_type) : '']
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <li key={ilan.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 p-3">
                    <CompanyLogo name={sirket} logoUrl={ilan.companies?.logo_url ?? ''} className="!h-12 !w-12 !rounded-lg !p-1 !text-base" />
                    <div className="min-w-0 flex-1">
                      <a
                        href={`${SITE_ADRESI}/ilan/${listingSlug(ilan)}`}
                        target="_blank"
                        rel="noopener"
                        className="break-words text-sm font-semibold leading-5 text-slate-900 hover:text-blue-700"
                      >
                        {ilan.title}
                      </a>
                      <p className="break-words text-xs leading-5 text-gray-600">
                        {sirket}
                        {konum && (
                          <>
                            {' '}
                            <MapPin aria-hidden className="inline h-3 w-3 text-gray-400" /> {konum}
                          </>
                        )}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="flex flex-wrap items-center justify-between gap-2">
              {tumIlanlar(durum.tumu, 'Tüm ilanlar →')}
              <a href={SITE_ADRESI} target="_blank" rel="noopener" className="text-xs font-semibold text-gray-500 hover:underline">
                StajımVar
              </a>
            </p>
          </>
        )}
      </div>
    </main>
  );
};
