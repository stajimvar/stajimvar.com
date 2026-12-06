import React from 'react';
import { RefreshCw } from 'lucide-react';
import { fetchVeritabani, type VeritabaniOzeti } from '../../lib/queries/sistem';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { Iskelet } from './Grafikler';
import { KM_GIRDI, KmAlan, KmBant, KmDugme, KmKart, KmRozet, KmSayfaBasligi, KmStat, KmTablo, type KmSutun } from './km';
import { bayt } from './sistem-ortak';

/**
 * VERİTABANI — /yonetim/veritabani (20270215010000)
 *
 * Tablo boyutu, satır sayısı (Postgres istatistiği, yaklaşık), satır
 * güvenliği ve son uygulanan göç. Salt okuma; sorgu çalıştırma ya da
 * veri düzenleme yok — canlı veriye yazma göç PR'ından geçiyor.
 */

type Tablo = VeritabaniOzeti['tablolar'][number];

function gocTarihi(s: string | null): string {
  if (!s || !/^\d{14}$/.test(s)) return s ?? '—';
  return `${s.slice(6, 8)}.${s.slice(4, 6)}.${s.slice(0, 4)} (${s})`;
}

export const VeritabaniSayfasi: React.FC = () => {
  const [veri, setVeri] = React.useState<VeritabaniOzeti | null>(null);
  const [hata, setHata] = React.useState(false);
  const [arama, setArama] = React.useState('');

  const yukle = React.useCallback(() => {
    setHata(false);
    setVeri(null);
    fetchVeritabani().then(setVeri).catch(() => setHata(true));
  }, []);
  React.useEffect(yukle, [yukle]);

  const q = arama.trim().toLocaleLowerCase('tr');
  const tablolar = (veri?.tablolar ?? []).filter((t) => !q || t.ad.toLocaleLowerCase('tr').includes(q));

  const sutunlar: KmSutun<Tablo>[] = [
    { baslik: 'Tablo', ana: true, hucre: (t) => <span className="font-mono text-[13px]">{t.ad}</span> },
    { baslik: 'RLS', ust: true, hucre: (t) => (t.rls ? <KmRozet ton="iyi">açık</KmRozet> : <KmRozet ton="kritik">kapalı</KmRozet>) },
    { baslik: 'Satır (yaklaşık)', sag: true, hucre: (t) => sayi(t.satir) },
    { baslik: 'Boyut', sag: true, hucre: (t) => bayt(t.boyut) },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Veritabanı"
        aciklama="Tablo boyutları ve son göç. Salt okuma; canlı veriye yazma yalnız göç PR'ından."
        sag={<KmDugme varyant="ikincil" kucuk ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme>}
      />

      {hata ? (
        <KmBant ton="kritik" rol="alert">Veritabanı özeti alınamadı.</KmBant>
      ) : !veri ? (
        <Iskelet yukseklik="h-40" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <KmStat etiket="Toplam boyut" deger={bayt(veri.toplamBoyut)} alt="veritabanının tamamı" />
            <KmStat etiket="Tablo" deger={sayi(veri.tablolar.length)} alt="herkese açık şemada" />
            <KmStat etiket="Son göç" deger={<span className="text-base">{gocTarihi(veri.sonGoc)}</span>} alt="canlıya en son uygulanan" />
          </div>

          <KmKart govdeSinifi="">
            <div className="border-b border-[var(--km-kenar)] p-4 sm:px-5">
              <KmAlan etiket="Ara" className="sm:w-72">
                <input value={arama} onChange={(e) => setArama(e.target.value)} placeholder="Tablo adı" className={KM_GIRDI} />
              </KmAlan>
            </div>
            <KmTablo satirlar={tablolar} sutunlar={sutunlar} anahtar={(t) => t.ad} minGenislik={560} etiket="Tablolar" />
          </KmKart>

          <p className="text-xs leading-relaxed text-[var(--km-ikincil)]">
            Satır sayısı Postgres istatistiğinden; küçük tablolarda bir süre güncel olmayabilir. Boyut, dizinler dahil.
          </p>
        </>
      )}
    </div>
  );
};
