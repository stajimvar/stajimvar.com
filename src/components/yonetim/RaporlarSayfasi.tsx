import React from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { fetchHaftalikOlcum, fetchYonetimTrafik } from '../../lib/queries';
import { fetchKaynakSagligi } from '../../lib/queries/kaynak-sagligi';
import { fetchIlanKalitesi } from '../../lib/queries/ilan-kalitesi';
import { fetchOtomasyonlar, fetchSeo } from '../../lib/queries/sistem';
import { DURUM_ETIKETI, basariOrani, csv } from '../../lib/kaynak-sagligi.mjs';
import { KURAL } from '../../lib/ilan-kalitesi.mjs';
import { KmBant, KmDugme, KmKart, KmSayfaBasligi } from './km';
import { dosyaIndir } from './sistem-ortak';

/**
 * RAPORLAR — /yonetim/raporlar (6 Aralık 2026)
 *
 * Panelin gerçek uçlarından CSV dışa aktarma (Excel için BOM'lu). Rapor
 * tıklanınca o an sunucudan okunuyor; dosya tarayıcıda oluşuyor, hiçbir
 * yere gönderilmiyor. Kişisel veri (öğrenci adı, e-postası) içeren rapor
 * bilerek yok: yönetici ekranında görmek ile dosya olarak dolaştırmak
 * farklı risk.
 */

type Sutun = { baslik: string; deger: (r: any) => unknown }; // eslint-disable-line @typescript-eslint/no-explicit-any

interface Rapor {
  kimlik: string;
  ad: string;
  aciklama: string;
  uret: () => Promise<{ satirlar: unknown[]; sutunlar: Sutun[] }>;
}

const bugun = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

const RAPORLAR: Rapor[] = [
  {
    kimlik: 'haftalik-olcum',
    ad: 'Haftalık ölçüm (son 8 hafta)',
    aciklama: 'Yeni öğrenci, dış ve kurucu başvuru, yönlendirme, dış işveren ilanı.',
    uret: async () => ({
      satirlar: await fetchHaftalikOlcum(),
      sutunlar: [
        { baslik: 'Hafta (Pazartesi)', deger: (r) => r.hafta },
        { baslik: 'Yeni öğrenci', deger: (r) => r.yeniOgrenci },
        { baslik: 'Dış başvuru', deger: (r) => r.basvuruDis },
        { baslik: 'Kurucuya başvuru', deger: (r) => r.basvuruKurucu },
        { baslik: 'Yönlendirme', deger: (r) => r.yonlendirme },
        { baslik: 'Dış işveren ilanı', deger: (r) => r.disIsverenIlan },
      ],
    }),
  },
  {
    kimlik: 'trafik-gunluk',
    ad: 'Trafik — günlük (30 gün)',
    aciklama: 'Gün gün tekil ziyaretçi ve sayfa görüntüleme.',
    uret: async () => ({
      satirlar: (await fetchYonetimTrafik('otuz')).gunler,
      sutunlar: [
        { baslik: 'Tarih', deger: (r) => r.tarih },
        { baslik: 'Tekil ziyaretçi', deger: (r) => r.tekil },
        { baslik: 'Sayfa görüntüleme', deger: (r) => r.goruntuleme },
      ],
    }),
  },
  {
    kimlik: 'trafik-kaynak',
    ad: 'Trafik kaynakları (30 gün)',
    aciklama: 'Oturum başına yönlendiren alan adı.',
    uret: async () => ({
      satirlar: (await fetchYonetimTrafik('otuz')).kaynaklar,
      sutunlar: [{ baslik: 'Kaynak', deger: (r) => r.ad }, { baslik: 'Oturum', deger: (r) => r.adet }],
    }),
  },
  {
    kimlik: 'seo',
    ad: 'SEO — aramadan gelen oturum (90 gün)',
    aciklama: 'Gün gün arama motorundan gelen ve toplam oturum.',
    uret: async () => ({
      satirlar: (await fetchSeo(90)).gunluk,
      sutunlar: [
        { baslik: 'Tarih', deger: (r) => r.tarih },
        { baslik: 'Aramadan oturum', deger: (r) => r.organik },
        { baslik: 'Toplam oturum', deger: (r) => r.toplam },
      ],
    }),
  },
  {
    kimlik: 'kaynak-sagligi',
    ad: 'Kaynak sağlığı',
    aciklama: 'Her kaynağın durumu, başarı oranı, ardışık hata ve yayındaki ilanı.',
    uret: async () => ({
      satirlar: await fetchKaynakSagligi(),
      sutunlar: [
        { baslik: 'Kaynak', deger: (r) => r.ad },
        { baslik: 'Slug', deger: (r) => r.slug },
        { baslik: 'Tür', deger: (r) => r.adapter },
        { baslik: 'Durum', deger: (r) => DURUM_ETIKETI[r.durum as keyof typeof DURUM_ETIKETI] ?? r.durum },
        { baslik: '7 gün başarı %', deger: (r) => basariOrani(r.basarili_7g, r.kosu_7g) ?? '' },
        { baslik: 'Ardışık hata', deger: (r) => r.ardisik },
        { baslik: 'Son başarılı', deger: (r) => r.son_basari_at ?? '' },
        { baslik: 'Yayında ilan', deger: (r) => r.yayinda_ilan },
      ],
    }),
  },
  {
    kimlik: 'ilan-kalitesi',
    ad: 'İlan kalitesi',
    aciklama: 'Kalite sorunu olan yayındaki ilanlar ve sorunları.',
    uret: async () => ({
      satirlar: (await fetchIlanKalitesi()).ilanlar,
      sutunlar: [
        { baslik: 'İlan', deger: (r) => r.baslik },
        { baslik: 'Şirket', deger: (r) => r.sirket ?? '' },
        { baslik: 'Sorunlar', deger: (r) => (r.sorunlar as string[]).map((s) => KURAL[s]?.etiket ?? s).join('; ') },
        { baslik: 'Son tarih', deger: (r) => r.sonTarih ?? '' },
        { baslik: 'Son doğrulama', deger: (r) => r.dogrulandi ?? '' },
        { baslik: 'Kaynak adresi', deger: (r) => r.adres ?? '' },
      ],
    }),
  },
  {
    kimlik: 'otomasyonlar',
    ad: 'Otomasyon durumu',
    aciklama: 'Zamanlanmış işlerin son izi ve son 24 saatteki koşusu.',
    uret: async () => ({
      satirlar: await fetchOtomasyonlar(),
      sutunlar: [
        { baslik: 'İş', deger: (r) => r.ad },
        { baslik: 'Durum', deger: (r) => r.durum },
        { baslik: 'Son çalışma', deger: (r) => r.son ?? '' },
        { baslik: 'Beklenen aralık (saat)', deger: (r) => r.aralikSaat },
        { baslik: '24 saatte koşu', deger: (r) => r.kosu24s ?? '' },
        { baslik: '24 saatte hata', deger: (r) => r.basarisiz24s ?? '' },
      ],
    }),
  },
];

export const RaporlarSayfasi: React.FC = () => {
  const [mesgul, setMesgul] = React.useState<string | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [bilgi, setBilgi] = React.useState<string | null>(null);

  const indir = async (r: Rapor) => {
    setMesgul(r.kimlik);
    setHata(null);
    setBilgi(null);
    try {
      const { satirlar, sutunlar } = await r.uret();
      dosyaIndir(`stajimvar-${r.kimlik}-${bugun()}.csv`, csv(satirlar, sutunlar));
      setBilgi(`${r.ad}: ${satirlar.length} satır indirildi.`);
    } catch {
      setHata(`${r.ad} oluşturulamadı.`);
    }
    setMesgul(null);
  };

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Raporlar"
        aciklama="Panelin gerçek verisinden CSV. Dosya tarayıcıda oluşuyor; hiçbir yere gönderilmiyor."
      />
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {bilgi && <KmBant ton="iyi" rol="status">{bilgi}</KmBant>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {RAPORLAR.map((r) => (
          <KmKart key={r.kimlik}>
            <div className="flex h-full flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--km-vurgu-zemin)] text-[var(--km-vurgu)]">
                  <FileSpreadsheet aria-hidden className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--km-metin)]">{r.ad}</p>
                  <p className="mt-0.5 text-xs text-[var(--km-ikincil)]">{r.aciklama}</p>
                </div>
              </div>
              <KmDugme varyant="ikincil" kucuk ikon={Download} disabled={mesgul === r.kimlik} onClick={() => void indir(r)} className="mt-auto self-start">
                {mesgul === r.kimlik ? 'Hazırlanıyor…' : 'CSV indir'}
              </KmDugme>
            </div>
          </KmKart>
        ))}
      </div>

      <p className="text-xs leading-relaxed text-[var(--km-ikincil)]">
        Öğrenci adı ve e-postası gibi kişisel veri içeren rapor bilerek yok: ekranda görmek ile dosya olarak dolaştırmak
        farklı risk. Öğrenci listesi Öğrenciler ekranında.
      </p>
    </div>
  );
};
