import React from 'react';
import { fetchPanelSirketleri, type PanelSirketi, type PanelSirketListesi } from '../../lib/queries';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, Iskelet } from './Grafikler';
import { KM_GIRDI, KmAlan, KmBant, KmDugme, KmKart, KmRozet, KmSayfaBasligi, KmTablo, type KmSutun } from './km';

/**
 * ŞİRKETLER
 *
 * Sahiplenilmiş / sahipsiz ayrımı ve şirket başına yayındaki ilan sayısı.
 *
 * ALAN ADI EŞLEŞMESİ OTOMATİK ONAY DEĞİL
 * --------------------------------------
 * Bir kişinin e-posta alan adının şirketinkiyle eşleşmesi bir ipucu,
 * kanıt değil: ortak alan adları ve eski çalışanlar var. Sahiplenme
 * kararı onay kuyruğunda elle veriliyor; bu sayfa yalnız durumu
 * gösteriyor.
 */

const SAYFA = 50;

function tarihYaz(deger: string | null): string {
  if (!deger) return '—';
  return new Date(deger).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const SirketlerSayfasi: React.FC = () => {
  const [sahiplenme, setSahiplenme] = React.useState<string | null>(null);
  const [arama, setArama] = React.useState('');
  const [sorgu, setSorgu] = React.useState('');
  const [ofset, setOfset] = React.useState(0);
  const [veri, setVeri] = React.useState<PanelSirketListesi | null>(null);
  const [asama, setAsama] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');

  React.useEffect(() => {
    const z = window.setTimeout(() => {
      setSorgu(arama.trim());
      setOfset(0);
    }, 500);
    return () => window.clearTimeout(z);
  }, [arama]);

  React.useEffect(() => {
    let iptal = false;
    setAsama('yukleniyor');
    fetchPanelSirketleri({ sahiplenme, arama: sorgu || null, limit: SAYFA, ofset })
      .then((d) => {
        if (iptal) return;
        setVeri(d);
        setAsama('hazir');
      })
      .catch(() => {
        if (!iptal) setAsama('hata');
      });
    return () => {
      iptal = true;
    };
  }, [sahiplenme, sorgu, ofset]);

  const satirlar = veri?.satirlar ?? [];
  const toplam = veri?.toplam ?? 0;
  const hepsi = (veri?.sahiplenmisToplam ?? 0) + (veri?.sahipsizToplam ?? 0);

  const sutunlar: KmSutun<PanelSirketi>[] = [
    { baslik: 'Şirket', ana: true, hucre: (s) => <span className="font-semibold">{s.ad}</span> },
    {
      baslik: 'Durum', ust: true,
      hucre: (s) => (s.sahiplenildi ? <KmRozet ton="iyi">sahiplenildi</KmRozet> : <KmRozet>sahipsiz</KmRozet>),
    },
    { baslik: 'Sahiplenme tarihi', hucre: (s) => <span className="whitespace-nowrap tabular-nums">{tarihYaz(s.sahiplenildi)}</span> },
    { baslik: 'Yayında ilan', sag: true, hucre: (s) => <span className="font-semibold">{sayi(s.yayinda)}</span> },
    { baslik: 'Taslak', sag: true, hucre: (s) => sayi(s.taslak) },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Şirketler"
        aciklama={
          veri
            ? `${sayi(hepsi)} şirket · ${sayi(veri.sahiplenmisToplam)} sahiplenilmiş, ${sayi(veri.sahipsizToplam)} sahipsiz`
            : 'Şirket kayıtları ve sahiplenme durumu'
        }
      />

      <KmKart govdeSinifi="">
        <div className="grid grid-cols-1 items-end gap-3 border-b border-[var(--km-kenar)] p-4 sm:flex sm:flex-wrap sm:px-5">
          <KmAlan etiket="Ara" className="sm:w-72">
            <input
              type="search"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Şirket ara"
              aria-label="Şirket ara"
              className={KM_GIRDI}
            />
          </KmAlan>
          <KmAlan etiket="Sahiplenme" className="sm:w-56">
            <select
              value={sahiplenme ?? ''}
              onChange={(e) => { setSahiplenme(e.target.value || null); setOfset(0); }}
              className={KM_GIRDI}
            >
              <option value="">Tümü{veri ? ` (${sayi(hepsi)})` : ''}</option>
              <option value="sahiplenmis">Sahiplenilmiş{veri ? ` (${sayi(veri.sahiplenmisToplam)})` : ''}</option>
              <option value="sahipsiz">Sahipsiz{veri ? ` (${sayi(veri.sahipsizToplam)})` : ''}</option>
            </select>
          </KmAlan>
          {asama === 'hazir' && (
            <span className="pb-2.5 text-xs text-[var(--km-soluk)] sm:ml-auto">
              {sayi(toplam)} şirket
              {toplam > SAYFA ? ` · ${sayi(ofset + 1)}–${sayi(Math.min(ofset + SAYFA, toplam))} arası` : ''}
            </span>
          )}
        </div>

        {asama === 'yukleniyor' && <div className="p-4"><Iskelet yukseklik="h-40" /></div>}

        {asama === 'hata' && <div className="p-4"><KmBant ton="kritik" rol="alert">Şirket listesi yüklenemedi</KmBant></div>}

        {asama === 'hazir' &&
          (satirlar.length ? (
            <KmTablo satirlar={satirlar} sutunlar={sutunlar} anahtar={(s) => s.id} minGenislik={620} etiket="Şirketler" />
          ) : (
            <div className="p-4"><BosDurum mesaj={sorgu ? 'Bu aramayla şirket yok' : 'Şirket yok'} /></div>
          ))}

        {asama === 'hazir' && toplam > SAYFA && (
          <div className="flex items-center justify-between gap-2 border-t border-[var(--km-kenar)] p-3 sm:px-5">
            <KmDugme varyant="ikincil" kucuk disabled={ofset === 0} onClick={() => setOfset(Math.max(ofset - SAYFA, 0))}>
              Önceki
            </KmDugme>
            <span className="text-xs tabular-nums text-[var(--km-soluk)]">
              {sayi(ofset + 1)}–{sayi(Math.min(ofset + SAYFA, toplam))} / {sayi(toplam)}
            </span>
            <KmDugme varyant="ikincil" kucuk disabled={ofset + SAYFA >= toplam} onClick={() => setOfset(ofset + SAYFA)}>
              Sonraki
            </KmDugme>
          </div>
        )}
      </KmKart>
    </div>
  );
};
