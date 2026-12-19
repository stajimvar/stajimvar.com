import React from 'react';
import { fetchPanelOgrencileri, panelAdDuzelt, panelOkulBolumSifirla, type PanelOgrencisi, type PanelOgrenciListesi } from '../../lib/queries';
import { okulVerisiniYukle } from '../../lib/useOkulBolumleri';
import { okulBolumUyumu } from '../../lib/okul-bolumleri.mjs';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, Iskelet } from './Grafikler';
import { KM_GIRDI, KmBant, KmDugme, KmKart, KmRozet, KmSayfaBasligi, KmTablo, type KmSutun } from './km';

/**
 * ÖĞRENCİLER
 *
 * KİŞİSEL VERİ EKRANDA, AMA GEREKTİĞİ KADAR
 * -----------------------------------------
 * Ad ve e-posta yalnız yöneticiye dönüyor; `student_profiles` tablosu
 * istemciye hiç açık değil ve liste sunucudaki bir RPC'den geliyor.
 *
 * "SON GÖRÜLME" BOŞSA "HİÇ GİRMEDİ" DEMEK DEĞİL
 * ---------------------------------------------
 * Bu alan ziyaret ölçümünden geliyor ve ölçüm 22 Eylül 2026'da
 * kuruldu. Ondan önceki ziyaretler kayıtlı değil. Boş hücreye "hiç
 * girmemiş" demek, ölçemediğimiz şeyi yokmuş gibi göstermek olurdu;
 * bu yüzden ekranda ayrıca yazıyor.
 *
 * "TEKLİFE AÇIK" NEDEN SİNYAL DEĞİL
 * ---------------------------------
 * Alan varsayılan olarak açık geliyor, yani 22 öğrencinin 22'si açık
 * görünüyor. Sütun duruyor ama tek başına bir şey anlatmadığı ekranda
 * yazıyor: yanıltıcı bir "hepsi teklife açık" okuması engelleniyor.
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

export const OgrencilerSayfasi: React.FC = () => {
  const [arama, setArama] = React.useState('');
  const [sorgu, setSorgu] = React.useState('');
  const [ofset, setOfset] = React.useState(0);
  const [veri, setVeri] = React.useState<PanelOgrenciListesi | null>(null);
  const [asama, setAsama] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  const [tazele, setTazele] = React.useState(0);
  /* Okul–bölüm uyumu (20 Aralık 2026): YÖK Atlas listesi istemcide; yalnız uyuşmayanları süzer. */
  const [okulVerisi, setOkulVerisi] = React.useState<Awaited<ReturnType<typeof okulVerisiniYukle>>>(null);
  const [yalnizUyumsuz, setYalnizUyumsuz] = React.useState(false);
  React.useEffect(() => {
    void okulVerisiniYukle().then(setOkulVerisi);
  }, []);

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
    fetchPanelOgrencileri({ arama: sorgu || null, limit: yalnizUyumsuz ? 200 : SAYFA, ofset: yalnizUyumsuz ? 0 : ofset })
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
  }, [sorgu, ofset, tazele, yalnizUyumsuz]);

  const uyumsuzMu = (o: PanelOgrencisi) => okulBolumUyumu(okulVerisi, o.okul, o.bolum) === 'uyumsuz';
  const satirlar = (veri?.satirlar ?? []).filter((o) => !yalnizUyumsuz || uyumsuzMu(o));
  const okulBolumSifirla = async (o: PanelOgrencisi) => {
    if (!window.confirm(`${o.ad ?? 'Bu öğrenci'}: okul ve bölüm silinsin mi? Öğrenci siteye girince yeniden sorulacak.`)) return;
    try {
      await panelOkulBolumSifirla(o.id);
      setTazele((n) => n + 1);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Okul ve bölüm sıfırlanamadı.');
    }
  };
  const toplam = veri?.toplam ?? 0;
  const onaysiz = veri?.onaysiz ?? 0;
  const uygunsuzSayisi = veri?.uygunsuzAd ?? 0;
  const adDuzelt = async (o: PanelOgrencisi) => {
    const yeni = window.prompt(`${o.ad ?? 'Bu hesap'} için yeni ad (ör. Ad Soyad):`, '');
    if (!yeni || !yeni.trim()) return;
    try {
      await panelAdDuzelt(o.id, yeni.trim());
      setTazele((n) => n + 1);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'Ad düzeltilemedi.');
    }
  };
  const teklifeAcik = satirlar.filter((o) => o.teklifeAcik).length;
  const hepsiAcik = satirlar.length > 0 && teklifeAcik === satirlar.length;

  const sutunlar: KmSutun<PanelOgrencisi>[] = [
    {
      baslik: 'Öğrenci', ana: true,
      hucre: (o) => (
        <span className="block min-w-0">
          <span className="block font-semibold text-[var(--km-metin)]">{o.ad ?? 'ad girilmemiş'}</span>
          {o.eposta && <span className="block truncate text-xs font-normal text-[var(--km-ikincil)]">{o.eposta}</span>}
          {o.uygunsuzAd && (
            <span className="mt-1 flex flex-wrap items-center gap-2">
              <KmRozet ton="kritik">Uygunsuz ad</KmRozet>
              <KmDugme varyant="ikincil" kucuk onClick={() => void adDuzelt(o)}>Adı düzelt</KmDugme>
            </span>
          )}
        </span>
      ),
    },
    {
      baslik: 'Başvuru', ust: true, sag: true,
      hucre: (o) => (o.basvuru > 0 ? <KmRozet ton="vurgu">{sayi(o.basvuru)} başvuru</KmRozet> : <span className="text-[var(--km-soluk)]">—</span>),
    },
    { baslik: 'Okul', hucre: (o) => o.okul || '—' },
    {
      baslik: 'Bölüm',
      hucre: (o) => (
        <span className="block">
          {o.bolum || '—'}
          {uyumsuzMu(o) && (
            <span className="mt-1 flex flex-wrap items-center gap-2">
              <KmRozet ton="uyari">Okulda bu bölüm yok</KmRozet>
              <KmDugme varyant="ikincil" kucuk onClick={() => void okulBolumSifirla(o)}>Okul/bölümü sıfırla</KmDugme>
            </span>
          )}
        </span>
      ),
    },
    { baslik: 'Şehir', hucre: (o) => o.sehir || '—' },
    { baslik: 'Son görülme', hucre: (o) => <span className="whitespace-nowrap tabular-nums">{tarihYaz(o.sonGorulme)}</span> },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Öğrenciler"
        aciklama={asama === 'hazir' ? `${sayi(toplam)} öğrenci${toplam > SAYFA ? ` · ${sayi(ofset + 1)}–${sayi(Math.min(ofset + SAYFA, toplam))} arası` : ''}${onaysiz > 0 ? ` · ${sayi(onaysiz)} hesap e-postasını onaylamadı (listede yok)` : ''}${uygunsuzSayisi > 0 ? ` · ${sayi(uygunsuzSayisi)} uygunsuz ad (listenin başında)` : ''}` : 'Kayıtlı öğrenciler'}
      />

      <KmKart govdeSinifi="">
        <div className="border-b border-[var(--km-kenar)] p-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-3">
          <label className="block w-full md:max-w-md">
            <span className="sr-only">Ad, e-posta, okul ya da bölüm ara</span>
            <input
              type="search"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Ad, e-posta, okul ya da bölüm ara"
              className={KM_GIRDI}
            />
          </label>
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--km-metin)]">
            <input type="checkbox" checked={yalnizUyumsuz} onChange={(e) => setYalnizUyumsuz(e.target.checked)} />
            Yalnız okul–bölüm uyuşmayanlar
          </label>
          </div>
        </div>

        {asama === 'yukleniyor' && <div className="p-4"><Iskelet yukseklik="h-40" /></div>}

        {asama === 'hata' && <div className="p-4"><KmBant ton="kritik" rol="alert">Öğrenci listesi yüklenemedi</KmBant></div>}

        {asama === 'hazir' &&
          (satirlar.length ? (
            <KmTablo satirlar={satirlar} sutunlar={sutunlar} anahtar={(o) => o.id} minGenislik={760} etiket="Öğrenciler" />
          ) : (
            <div className="p-4"><BosDurum mesaj={sorgu ? 'Bu aramayla öğrenci yok' : 'Kayıtlı öğrenci yok'} /></div>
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

      {asama === 'hazir' && satirlar.length > 0 && (
        <div className="space-y-1.5 text-xs leading-relaxed text-[var(--km-ikincil)]">
          {hepsiAcik && (
            /*
              "Teklife açık" alanı varsayılan olarak açık geliyor.
              Sütunu göstermek yanlış değil ama "herkes teklife açık"
              diye okunması yanlış olur.
            */
            <p>
              Listedeki öğrencilerin hepsi “teklife açık” görünüyor: bu alan
              kayıt sırasında varsayılan olarak açık geliyor, öğrencinin
              bilinçli bir seçimi değil.
            </p>
          )}
          <p>
            “Son görülme” ziyaret ölçümünden geliyor ve ölçüm 22 Eylül 2026’da
            kuruldu. Boş olması öğrencinin siteye hiç girmediği anlamına
            gelmiyor; o tarihten önceki ziyaretler kayıtlı değil.
          </p>
        </div>
      )}
    </div>
  );
};
