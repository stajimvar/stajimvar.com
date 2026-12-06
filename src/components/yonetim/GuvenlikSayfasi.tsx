import React from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { fetchGuvenlik, type GuvenlikOzeti } from '../../lib/queries/sistem';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { Iskelet } from './Grafikler';
import { KmBant, KmDugme, KmKart, KmSayfaBasligi, KmStat, KmTablo, type KmSutun } from './km';
import { tarihSaat } from './sistem-ortak';

/**
 * GÜVENLİK — /yonetim/guvenlik (20270215010000)
 *
 * Veritabanından OKUNABİLEN güvenlik durumu: satır güvenliği (RLS) kapalı
 * tablo, RLS açık ama politikası olmayan tablo (istemciye tamamen kapalı,
 * çoğu zaman bilerek), anonim kullanıcının çalıştırabildiği yetkili
 * (security definer) işlevler, yönetici sayısı ve son yönetici işlemleri.
 *
 * Supabase Auth ayarları (sızdırılmış parola koruması, oturum süresi)
 * veritabanından okunmuyor; ekranda bunu söylüyor, tahmin etmiyor.
 */

type Islem = GuvenlikOzeti['sonIslemler'][number];

const ISLEM_ADI: Record<string, string> = {
  kaynak_duraklat: 'kaynak duraklatıldı',
  kaynak_devam: 'kaynak devam ettirildi',
  kaynak_tarama_iste: 'tarama istendi',
  kaynak_istegi_iptal: 'tarama isteği iptal',
};

export const GuvenlikSayfasi: React.FC = () => {
  const [veri, setVeri] = React.useState<GuvenlikOzeti | null>(null);
  const [hata, setHata] = React.useState(false);

  const yukle = React.useCallback(() => {
    setHata(false);
    setVeri(null);
    fetchGuvenlik().then(setVeri).catch(() => setHata(true));
  }, []);
  React.useEffect(yukle, [yukle]);

  const sutunlar: KmSutun<Islem>[] = [
    { baslik: 'İşlem', ana: true, hucre: (i) => ISLEM_ADI[i.islem] ?? i.islem.replace(/_/g, ' ') },
    { baslik: 'Zaman', ust: true, hucre: (i) => <span className="whitespace-nowrap text-xs tabular-nums text-[var(--km-ikincil)]">{tarihSaat(i.tarih)}</span> },
    { baslik: 'Yönetici', hucre: (i) => i.yonetici },
    { baslik: 'Hedef', hucre: (i) => i.hedefTur ?? '—' },
    { baslik: 'Not', genis: true, hucre: (i) => i.not ?? '—' },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Güvenlik"
        aciklama="Veritabanı erişim kuralları ve yönetici işlemleri. Salt okuma; buradan hiçbir ayar değişmiyor."
        sag={<KmDugme varyant="ikincil" kucuk ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme>}
      />

      {hata ? (
        <KmBant ton="kritik" rol="alert">Güvenlik özeti alınamadı.</KmBant>
      ) : !veri ? (
        <Iskelet yukseklik="h-40" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KmStat
              etiket="RLS kapalı tablo"
              deger={sayi(veri.rlsKapali.length)}
              ton={veri.rlsKapali.length ? 'kritik' : 'iyi'}
              alt={`${sayi(veri.tabloSayisi)} tablodan`}
            />
            <KmStat etiket="Politikasız RLS" deger={sayi(veri.politikasizRls.length)} alt="istemciye tamamen kapalı tablo" />
            <KmStat etiket="Anonime açık yetkili işlev" deger={sayi(veri.anonimYetkili.length)} alt="giriş yapmadan çalıştırılabilen" />
            <KmStat etiket="Yönetici hesabı" deger={sayi(veri.yoneticiSayisi)} alt="rolü yönetici olan hesap" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <KmKart baslik="Satır güvenliği (RLS)" aciklama="Herkese açık şemadaki tablolar">
              {veri.rlsKapali.length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-[var(--km-iyi)]">
                  <CheckCircle2 aria-hidden className="h-4 w-4" />
                  Bütün tablolarda satır güvenliği açık.
                </p>
              ) : (
                <KmBant ton="kritik">RLS kapalı: {veri.rlsKapali.join(', ')}</KmBant>
              )}
              {veri.politikasizRls.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs font-medium text-[var(--km-ikincil)]">
                    RLS açık, politikası yok ({sayi(veri.politikasizRls.length)}): istemci bu tabloları hiç okuyamıyor; erişim
                    yalnız yetkili işlevlerden. Çoğu bilerek böyle.
                  </p>
                  <p className="mt-1.5 break-words font-mono text-[11px] leading-relaxed text-[var(--km-soluk)]">{veri.politikasizRls.join(' · ')}</p>
                </div>
              )}
            </KmKart>

            <KmKart baslik="Anonime açık yetkili işlevler" aciklama="Giriş yapmamış ziyaretçinin çağırabildiği security definer işlevler">
              <p className="text-xs text-[var(--km-ikincil)]">
                Herkese açık sayfaların ihtiyacı olan işlevler (sayaçlar, şirket deneyimleri, rehber okuma) burada olmalı. Yönetim
                verisi döndüren bir işlev görürseniz bu bir açıktır.
              </p>
              <ul className="mt-2 grid gap-x-4 gap-y-1 font-mono text-[11px] text-[var(--km-metin)] sm:grid-cols-2">
                {veri.anonimYetkili.map((f) => (
                  <li key={f} className={`break-all ${f.startsWith('yonetim_') ? 'font-semibold text-[var(--km-kritik)]' : ''}`}>{f}</li>
                ))}
              </ul>
            </KmKart>
          </div>

          <KmKart baslik="Son yönetici işlemleri" aciklama="Kayda geçen son 30 işlem" govdeSinifi="">
            {veri.sonIslemler.length === 0 ? (
              <p className="p-4 text-sm text-[var(--km-ikincil)] sm:px-5">Henüz kayıtlı yönetici işlemi yok.</p>
            ) : (
              <KmTablo satirlar={veri.sonIslemler} sutunlar={sutunlar} anahtar={(i, n) => `${i.tarih}-${n}`} minGenislik={720} etiket="Yönetici işlemleri" />
            )}
          </KmKart>

          <KmBant>
            Supabase Auth ayarları (sızdırılmış parola koruması, oturum süresi, e-posta doğrulama) veritabanından okunmuyor; o
            ayarlar Supabase panelinde.
          </KmBant>
        </>
      )}
    </div>
  );
};
