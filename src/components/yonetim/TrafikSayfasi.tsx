import React from 'react';
import { fetchYonetimTrafik, type TrafikOzeti } from '../../lib/queries';
import { sayi, sure, yuzde } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, CubukGrafik, DagilimListesi, Huni, Iskelet } from './Grafikler';
import { KmBant, KmKart, KmSayfaBasligi, KmSecici, KmStat } from './km';

/**
 * TRAFİK — GERÇEK VERİ
 *
 * Dönem seçimi (bugün / 7 gün / 30 gün) ve dört temel ölçü; altında
 * kaynak, şehir, cihaz, sayfa dağılımları ve huni. Hepsi ziyaretçilerin
 * bıraktığı gerçek olaylardan geliyor.
 *
 * HENÜZ VERİ YOKKEN
 * -----------------
 * Ölçüm yeni kurulduğu için ilk günlerde sayılar küçük, hatta sıfır
 * olacak. Bu ekran onu gizlemiyor: sıfır, uydurulmuş bir sayıdan
 * dürüsttür. Hiç oturum yoksa kutular yerine "henüz veri yok" yazıyor,
 * çünkü sıfırlarla dolu bir tablo bozuk bir ekran gibi okunuyor.
 *
 * ORTALAMA OTURUM SÜRESİ NEDEN VAR
 * --------------------------------
 * Tekil ziyaretçi tek başına "ilgi" anlatmıyor: arama sonucundan gelip
 * iki saniyede çıkan da tekil sayılıyor. Süre ve tek sayfada çıkan
 * oranı, gelen kişinin kalıp kalmadığını söylüyor.
 */

const DONEMLER = [
  { kimlik: 'bugun' as const, etiket: 'Bugün' },
  { kimlik: 'yedi' as const, etiket: '7 gün' },
  { kimlik: 'otuz' as const, etiket: '30 gün' },
];

const Olcu: React.FC<{ deger: string; etiket: string; not?: string }> = ({ deger, etiket, not }) => (
  <KmStat etiket={etiket} deger={deger} alt={not} />
);

const Kart: React.FC<{ baslik: string; aciklama?: string; children: React.ReactNode }> = ({ baslik, aciklama, children }) => (
  <KmKart baslik={baslik} aciklama={aciklama}>{children}</KmKart>
);

export const TrafikSayfasi: React.FC = () => {
  const [donem, setDonem] = React.useState<'bugun' | 'yedi' | 'otuz'>('yedi');
  const [ozet, setOzet] = React.useState<TrafikOzeti | null>(null);
  const [durum, setDurum] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');

  React.useEffect(() => {
    let iptal = false;
    setDurum('yukleniyor');
    fetchYonetimTrafik(donem)
      .then((t) => {
        if (iptal) return;
        setOzet(t);
        setDurum('hazir');
      })
      .catch(() => {
        if (!iptal) setDurum('hata');
      });
    return () => {
      iptal = true;
    };
  }, [donem]);

  const bosVeri = durum === 'hazir' && ozet !== null && ozet.tekil === 0;

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Analitik"
        aciklama="Ziyaretçi trafiği, kaynaklar ve ziyaretten başvuruya huni. Botlar ve yönetim paneli sayılmıyor."
        sag={
          <KmSecici<'bugun' | 'yedi' | 'otuz'>
            etiket="Dönem"
            deger={donem}
            sec={setDonem}
            secenekler={DONEMLER.map((d) => ({ deger: d.kimlik, etiket: d.etiket }))}
          />
        }
      />

      {durum === 'yukleniyor' && <Iskelet yukseklik="h-40" />}

      {durum === 'hata' && (
        <KmBant ton="kritik" rol="alert">
          <p className="font-semibold">Trafik özeti yüklenemedi</p>
          <p className="mt-0.5 font-normal">
            Sayılar okunamadı. Sıfır göstermek yerine bunu yazıyoruz: ölçememek ile
            ölçüp bir şey bulamamak aynı şey değil.
          </p>
        </KmBant>
      )}

      {bosVeri && (
        <KmKart>
          <div className="py-4 text-center">
            <p className="font-semibold text-[var(--km-metin)]">Bu dönemde henüz ziyaret kaydı yok</p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[var(--km-ikincil)]">
              Ziyaretçi ölçümü yeni kuruldu; sayılar siteye giriş oldukça birikiyor.
              Buraya uydurma bir sayı yazmıyoruz.
            </p>
          </div>
        </KmKart>
      )}

      {durum === 'hazir' && ozet && !bosVeri && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Olcu deger={sayi(ozet.tekil)} etiket="Tekil ziyaretçi" />
            <Olcu deger={sayi(ozet.goruntuleme)} etiket="Sayfa görüntüleme" />
            <Olcu
              deger={yuzde(ozet.bounce)}
              etiket="Tek sayfada çıkan"
              not="Girip hiçbir yere tıklamadan ayrılan"
            />
            <Olcu
              deger={sure(ozet.ortalamaOturum)}
              etiket="Ortalama oturum"
              not="Tek sayfalık ziyaretler ortalamaya girmiyor"
            />
          </div>

          <KmKart
            baslik="Günlük trafik"
            aciklama={
              <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1"><span aria-hidden className="h-2 w-2 rounded-sm bg-[var(--km-grafik-1)]" />Tekil ziyaretçi</span>
                <span className="inline-flex items-center gap-1"><span aria-hidden className="h-2 w-2 rounded-sm bg-blue-200" />Sayfa görüntüleme</span>
              </span>
            }
          >
            <CubukGrafik
              veri={ozet.gunler.map((g) => ({
                etiket: g.etiket,
                deger: g.tekil,
                ikincil: g.goruntuleme,
              }))}
              baslik="Günlük tekil ziyaretçi ve sayfa görüntüleme"
              birincilEtiket="Tekil"
              ikincilEtiket="Görüntüleme"
            />
          </KmKart>

          <div className="grid gap-4 lg:grid-cols-2">
            <Kart baslik="Nereden geldiler" aciklama="Ziyaret başına ilk yönlendiren alan adı">
              <DagilimListesi veri={ozet.kaynaklar} toplam={ozet.tekil} />
            </Kart>
            <Kart baslik="Şehirler">
              <DagilimListesi veri={ozet.sehirler} toplam={ozet.tekil} />
            </Kart>
            <Kart baslik="Cihaz">
              <DagilimListesi veri={ozet.cihazlar} toplam={ozet.tekil} sinir={3} />
            </Kart>
            {/*
              Sayfa listesi BAKIŞ sayıyor, kişi değil: aynı kişi bir sayfaya
              iki kez bakmışsa iki bakış. Yüzdeler bu yüzden görüntülemeye
              bölünüyor; tekile bölmek yanlış tabana oturturdu.
            */}
            <Kart baslik="En çok bakılan sayfalar" aciklama="Bakış sayısı">
              <DagilimListesi veri={ozet.sayfalar} toplam={ozet.goruntuleme} />
            </Kart>
          </div>

          <Kart baslik="Ziyaretten başvuruya">
            {ozet.huni.some((a) => a.adet > 0) ? (
              <Huni adimlar={ozet.huni} />
            ) : (
              <BosDurum mesaj="Bu dönemde huni adımlarında hareket yok" />
            )}
          </Kart>
        </>
      )}
    </div>
  );
};
