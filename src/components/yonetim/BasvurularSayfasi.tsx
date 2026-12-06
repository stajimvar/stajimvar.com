import React from 'react';
import { fetchPanelBasvurulari, type PanelBasvurusu, type PanelBasvuruListesi } from '../../lib/queries';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, Iskelet } from './Grafikler';
import { KM_GIRDI, KmAlan, KmBant, KmKart, KmRozet, KmSayfaBasligi, KmTablo, type KmSutun, type KmTon } from './km';

/**
 * BAŞVURULAR
 *
 * NEDEN 189 İLAN VARKEN 6 BAŞVURU VAR
 * -----------------------------------
 * Başvuru kaydı yalnız site içinde alınan başvurularda oluşuyor. Kariyer
 * sayfasına yönlendirilen ilanda öğrenci şirketin kendi formunu
 * dolduruyor ve bizde bir iz kalmıyor. Ölçüldü: yayındaki 189 ilanın
 * HİÇBİRİ site içi başvuru almıyor, hepsi yönlendirme.
 *
 * Bu yüzden düşük başvuru sayısı bir arıza değil, ürünün bugünkü hâli.
 * Ekranda yazıyor — yazmasaydı panel bozuk sanılırdı.
 */

const DURUM_ADI: Record<string, string> = {
  submitted: 'gönderildi',
  under_review: 'inceleniyor',
  technical_assessment: 'teknik değerlendirme',
  interview_scheduled: 'görüşme planlandı',
  offer_extended: 'teklif verildi',
  offer_accepted: 'teklif kabul edildi',
  offer_declined: 'teklif reddedildi',
  rejected: 'reddedildi',
  withdrawn: 'geri çekildi',
};

const DURUM_TONU: Record<string, KmTon> = {
  submitted: 'vurgu',
  under_review: 'vurgu',
  interview_scheduled: 'uyari',
  offer_accepted: 'iyi',
  offer_extended: 'iyi',
  rejected: 'notr',
  withdrawn: 'notr',
};

function tarihYaz(deger: string | null): string {
  if (!deger) return '—';
  return new Date(deger).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const BasvurularSayfasi: React.FC = () => {
  const [durum, setDurum] = React.useState<string | null>(null);
  const [veri, setVeri] = React.useState<PanelBasvuruListesi | null>(null);
  const [asama, setAsama] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');

  React.useEffect(() => {
    let iptal = false;
    setAsama('yukleniyor');
    fetchPanelBasvurulari({ durum })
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
  }, [durum]);

  const satirlar = veri?.satirlar ?? [];
  const sayimlar = veri?.durumSayimlari ?? {};
  const durumlar = Object.keys(sayimlar).sort();
  const toplam = durumlar.reduce((a, d) => a + Number(sayimlar[d] ?? 0), 0);

  const sutunlar: KmSutun<PanelBasvurusu>[] = [
    { baslik: 'Öğrenci', ana: true, hucre: (b) => <span className="font-semibold">{b.ogrenci ?? 'öğrenci bilinmiyor'}</span> },
    { baslik: 'Durum', ust: true, hucre: (b) => <KmRozet ton={DURUM_TONU[b.durum] ?? 'notr'}>{DURUM_ADI[b.durum] ?? b.durum}</KmRozet> },
    { baslik: 'İlan', genis: true, hucre: (b) => b.ilan ?? 'ilan silinmiş' },
    { baslik: 'Şirket', hucre: (b) => b.sirket ?? '—' },
    { baslik: 'Tarih', hucre: (b) => <span className="whitespace-nowrap tabular-nums">{tarihYaz(b.basvurdu)}</span> },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Başvurular"
        aciklama={asama === 'hazir' ? `${sayi(toplam)} site içi başvuru` : 'Site içinde alınan başvurular'}
      />

      <KmKart govdeSinifi="">
        <div className="flex flex-wrap items-end gap-3 border-b border-[var(--km-kenar)] p-4 sm:px-5">
          <KmAlan etiket="Durum" className="w-full sm:w-64">
            <select value={durum ?? ''} onChange={(e) => setDurum(e.target.value || null)} className={KM_GIRDI}>
              <option value="">Tümü ({sayi(toplam)})</option>
              {durumlar.map((d) => (
                <option key={d} value={d}>{DURUM_ADI[d] ?? d} ({sayi(sayimlar[d])})</option>
              ))}
            </select>
          </KmAlan>
        </div>

        {asama === 'yukleniyor' && <div className="p-4"><Iskelet yukseklik="h-40" /></div>}

        {asama === 'hata' && <div className="p-4"><KmBant ton="kritik" rol="alert">Başvuru listesi yüklenemedi</KmBant></div>}

        {asama === 'hazir' &&
          (satirlar.length ? (
            <KmTablo satirlar={satirlar} sutunlar={sutunlar} anahtar={(b) => b.id} minGenislik={720} etiket="Başvurular" />
          ) : (
            <div className="p-4"><BosDurum mesaj={durum ? 'Bu durumda başvuru yok' : 'Henüz başvuru yok'} /></div>
          ))}
      </KmKart>

      {asama === 'hazir' && (
        <p className="text-xs leading-relaxed text-[var(--km-ikincil)]">
          Başvuru kaydı yalnız site içinde alınan başvurularda oluşuyor. Elle eklenen ve
          taramadan gelen ilan şirketin kariyer sayfasına yönlendiriyor; öğrenci orada
          şirketin kendi formunu dolduruyor ve bizde iz kalmıyor. Buradaki sayının
          düşük olması bir arıza değil.
        </p>
      )}
    </div>
  );
};
