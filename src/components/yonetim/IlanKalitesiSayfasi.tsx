import React from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { fetchIlanKalitesi, type IlanKalitesi, type KaliteIlani } from '../../lib/queries/ilan-kalitesi';
import { KURAL, KURALLAR, ilanlariSuz, kuralTonu } from '../../lib/ilan-kalitesi.mjs';
import { ilanYolu } from '../../lib/seo/metin.mjs';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, Iskelet } from './Grafikler';
import { KM_GIRDI, KmAlan, KmBant, KmDugme, KmKart, KmRozet, KmSayfaBasligi, KmTablo, type KmSutun, type KmTon } from './km';

/**
 * İLAN KALİTE KONTROLÜ — /yonetim/kalite (20270213010000)
 *
 * Yayındaki ilanların kalite sorunları; kurallar ve sayım sunucuda
 * (`yonetim_ilan_kalitesi`). Bu ekran hiçbir ilanı DEĞİŞTİRMİYOR:
 * kapatma ve düzeltme kararı yöneticinin, İlanlar ekranından ya da
 * şirketle. Telefonda tablo kart listesine dönüyor (KmTablo).
 */

const GUN = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Istanbul' });
const tarih = (x: string | null) => (x ? GUN.format(new Date(x)) : '—');

const KAYNAK_ADI: Record<string, string> = {
  manual: 'elle', scraped: 'taranan', employer_posted: 'şirket açtı', internal: 'site içi',
};

const DERECE_TONU: Record<string, KmTon> = { kritik: 'kritik', uyari: 'uyari', bilgi: 'notr' };

export const IlanKalitesiSayfasi: React.FC<{ onNavigate?: (y: string) => void }> = ({ onNavigate }) => {
  const [veri, setVeri] = React.useState<IlanKalitesi | null>(null);
  const [hata, setHata] = React.useState(false);
  const [kural, setKural] = React.useState('');
  const [arama, setArama] = React.useState('');

  const yukle = React.useCallback(() => {
    setHata(false);
    setVeri(null);
    fetchIlanKalitesi().then(setVeri).catch(() => setHata(true));
  }, []);
  React.useEffect(yukle, [yukle]);

  const gorunen = veri ? ilanlariSuz(veri.ilanlar, { kural, arama }) : [];

  const sutunlar: KmSutun<KaliteIlani>[] = [
    {
      baslik: 'İlan', ana: true,
      hucre: (i) => {
        const yol = ilanYolu({ id: i.id, title: i.baslik });
        return (
          <span className="block min-w-0">
            <a
              href={yol}
              onClick={(e) => {
                if (!onNavigate || e.metaKey || e.ctrlKey || e.button !== 0) return;
                e.preventDefault();
                onNavigate(yol);
              }}
              className="font-semibold text-[var(--km-vurgu)] hover:underline"
            >
              {i.baslik}
            </a>
            <span className="block text-xs font-normal text-[var(--km-ikincil)]">
              {i.sirket ?? 'şirket bilinmiyor'} · {KAYNAK_ADI[i.kaynak] ?? i.kaynak}
            </span>
          </span>
        );
      },
    },
    {
      baslik: 'Sorunlar', genis: true,
      hucre: (i) => (
        <span className="flex flex-wrap gap-1">
          {i.sorunlar.map((s) => (
            <KmRozet key={s} ton={kuralTonu(s) as KmTon}>{KURAL[s]?.etiket ?? s}</KmRozet>
          ))}
        </span>
      ),
    },
    { baslik: 'Son tarih', hucre: (i) => <span className="whitespace-nowrap tabular-nums">{i.sonTarih ? tarih(i.sonTarih) : '—'}</span> },
    { baslik: 'Son doğrulama', hucre: (i) => <span className="whitespace-nowrap tabular-nums">{i.basvuruYolu === 'internal' ? 'site içi' : tarih(i.dogrulandi)}</span> },
    { baslik: 'Ardışık hata', sag: true, hucre: (i) => (i.ardisik > 0 ? sayi(i.ardisik) : '—') },
    {
      baslik: 'Kaynak',
      hucre: (i) =>
        i.adres ? (
          <a
            href={i.adres}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-semibold text-[var(--km-vurgu)] hover:underline"
          >
            Aç <ExternalLink aria-hidden className="h-3.5 w-3.5" />
          </a>
        ) : (
          <span className="text-[var(--km-soluk)]">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="İlan kalite kontrolü"
        aciklama={
          veri
            ? `Yayındaki ${sayi(veri.yayinda)} ilanın ${sayi(veri.sorunlu)} tanesinde en az bir sorun var. Bu ekran ilanları değiştirmez; karar sizin.`
            : 'Yayındaki ilanların kalite sorunları. Bu ekran ilanları değiştirmez; karar sizin.'
        }
        sag={<KmDugme varyant="ikincil" kucuk ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme>}
      />

      {hata ? (
        <KmBant ton="kritik" rol="alert">İlan kalitesi alınamadı.</KmBant>
      ) : !veri ? (
        <Iskelet yukseklik="h-40" />
      ) : (
        <>
          {/*
            Kural kutuları süzgeç: dokununca liste o kurala iniyor. Sayı ve
            açıklama görünür metin (telefonda hover yok).
          */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {KURALLAR.map((k) => {
              const adet = veri.kurallar[k.kod] ?? 0;
              const secili = kural === k.kod;
              return (
                <button
                  key={k.kod}
                  type="button"
                  aria-pressed={secili}
                  onClick={() => setKural(secili ? '' : k.kod)}
                  className={`min-w-0 cursor-pointer rounded-xl border bg-[var(--km-yuzey)] p-4 text-left shadow-[var(--km-golge)] transition-colors ${
                    secili ? 'border-[var(--km-vurgu)] ring-2 ring-[var(--km-vurgu-zemin)]' : 'border-[var(--km-kenar)] hover:border-[var(--km-kenar-guclu)]'
                  }`}
                >
                  <KmRozet ton={adet > 0 ? DERECE_TONU[k.derece] : 'notr'}>{k.etiket}</KmRozet>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--km-metin)]">{sayi(adet)}</p>
                  <p className="mt-0.5 text-xs leading-snug text-[var(--km-soluk)]">{k.aciklama}</p>
                </button>
              );
            })}
          </div>

          <KmKart govdeSinifi="">
            <div className="grid grid-cols-1 items-end gap-3 border-b border-[var(--km-kenar)] p-4 sm:flex sm:flex-wrap sm:px-5">
              <KmAlan etiket="Ara" className="sm:w-72">
                <input value={arama} onChange={(e) => setArama(e.target.value)} placeholder="İlan ya da şirket" className={KM_GIRDI} />
              </KmAlan>
              <KmAlan etiket="Kural" className="sm:w-56">
                <select value={kural} onChange={(e) => setKural(e.target.value)} className={KM_GIRDI}>
                  <option value="">Hepsi ({sayi(veri.sorunlu)})</option>
                  {KURALLAR.map((k) => (
                    <option key={k.kod} value={k.kod}>{k.etiket} ({sayi(veri.kurallar[k.kod] ?? 0)})</option>
                  ))}
                </select>
              </KmAlan>
              <span className="pb-2.5 text-xs text-[var(--km-soluk)] sm:ml-auto">{sayi(gorunen.length)} ilan</span>
            </div>
            {gorunen.length === 0 ? (
              <div className="p-4">
                <BosDurum mesaj={veri.sorunlu === 0 ? 'Yayındaki ilanlarda kalite sorunu yok' : 'Bu süzgece uyan ilan yok'} />
              </div>
            ) : (
              <KmTablo satirlar={gorunen} sutunlar={sutunlar} anahtar={(i) => i.id} minGenislik={900} etiket="Kalite sorunu olan ilanlar" />
            )}
          </KmKart>

          <p className="text-xs leading-relaxed text-[var(--km-ikincil)]">
            Sıralama önce kritik (son tarihi geçmiş, başvuru adresi yok), sonra uyarı (erişilemiyor, art arda hata,
            doğrulanmamış), sonra bilgi. Site içi başvurulu şirket ilanlarına adres ve doğrulama kuralları
            uygulanmıyor. Bağlantı durumu her gün çalışan bağlantı kontrolünden geliyor.
          </p>
        </>
      )}
    </div>
  );
};
