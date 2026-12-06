import React from 'react';
import { fetchSeo, type SeoOzeti } from '../../lib/queries/sistem';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, CizgiGrafik, DagilimListesi, Iskelet } from './Grafikler';
import { KmBant, KmKart, KmSayfaBasligi, KmSecici, KmStat } from './km';
import { once } from './sistem-ortak';

/**
 * SEO MERKEZİ — /yonetim/seo (20270215010000)
 *
 * Sitenin KENDİ ölçümünden: arama motorundan gelen oturum, giriş
 * sayfaları, rehber bölümünün aramadan aldığı giriş ve ilan adreslerinin
 * arama motorlarına bildirimi. Arama sorguları, gösterim ve sıralama
 * Search Console'da; o veri bu panele gelmiyor ve burada tahmin edilmiyor.
 */

type Donem = '7' | '30' | '90';

export const SeoSayfasi: React.FC = () => {
  const [donem, setDonem] = React.useState<Donem>('30');
  const [veri, setVeri] = React.useState<SeoOzeti | null>(null);
  const [hata, setHata] = React.useState(false);

  React.useEffect(() => {
    let iptal = false;
    setVeri(null);
    setHata(false);
    fetchSeo(Number(donem)).then((v) => { if (!iptal) setVeri(v); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [donem]);

  const oran = veri && veri.toplamOturum > 0 ? Math.round((veri.organikOturum / veri.toplamOturum) * 100) : null;

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="SEO merkezi"
        aciklama="Arama motorlarından gelen ziyaret, sitenin kendi ölçümünden. Sorgu, gösterim ve sıralama Search Console'da."
        sag={
          <KmSecici<Donem>
            etiket="Dönem"
            deger={donem}
            sec={setDonem}
            secenekler={[{ deger: '7', etiket: '7 gün' }, { deger: '30', etiket: '30 gün' }, { deger: '90', etiket: '90 gün' }]}
          />
        }
      />

      {hata ? (
        <KmBant ton="kritik" rol="alert">SEO özeti alınamadı.</KmBant>
      ) : !veri ? (
        <Iskelet yukseklik="h-40" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KmStat etiket="Aramadan gelen oturum" deger={sayi(veri.organikOturum)} alt={`son ${veri.gun} gün`} ton="vurgu" />
            <KmStat etiket="Tüm oturumların" deger={oran === null ? '—' : `%${oran}`} alt={`${sayi(veri.toplamOturum)} oturumdan`} />
            <KmStat etiket="Rehbere aramadan giriş" deger={sayi(veri.rehber.organikGiris)} alt={`rehberde ${sayi(veri.rehber.bakis)} sayfa bakışı`} />
            <KmStat
              etiket="Bildirilen ilan adresi"
              deger={sayi(veri.bildirim.acik + veri.bildirim.kapali)}
              alt={`${sayi(veri.bildirim.acik)} açık · ${sayi(veri.bildirim.kapali)} kapanan · son ${once(veri.bildirim.son)}`}
              ton={veri.bildirim.hatali > 0 ? 'uyari' : 'notr'}
            />
          </div>

          <KmKart baslik="Aramadan gelen oturum" aciklama={`Son ${veri.gun} gün, gün gün`}>
            {veri.organikOturum > 0 ? (
              <CizgiGrafik
                veri={veri.gunluk.map((g) => ({ etiket: `${g.tarih.slice(8, 10)}.${g.tarih.slice(5, 7)}`, deger: g.organik }))}
                baslik={`Son ${veri.gun} günde aramadan gelen oturum`}
              />
            ) : (
              <BosDurum mesaj="Bu dönemde aramadan gelen oturum yok" />
            )}
          </KmKart>

          <div className="grid gap-4 lg:grid-cols-2">
            <KmKart baslik="Giriş sayfaları" aciklama="Aramadan gelen oturumun ilk açtığı sayfa">
              {veri.girisSayfalari.length ? (
                <DagilimListesi veri={veri.girisSayfalari} toplam={veri.organikOturum} sinir={15} />
              ) : (
                <BosDurum mesaj="Henüz veri yok" />
              )}
            </KmKart>
            <KmKart baslik="Arama motorları" aciklama="Oturum başına yönlendiren">
              {veri.motorlar.length ? (
                <DagilimListesi veri={veri.motorlar} toplam={veri.organikOturum} sinir={8} />
              ) : (
                <BosDurum mesaj="Henüz veri yok" />
              )}
            </KmKart>
          </div>

          {veri.bildirim.hatali > 0 && (
            <KmBant ton="uyari">
              {sayi(veri.bildirim.hatali)} ilan adresinin arama motoru bildiriminde son denemede hata var; bildirim işi bir sonraki
              koşuda yeniden deniyor.
            </KmBant>
          )}

          <p className="text-xs leading-relaxed text-[var(--km-ikincil)]">
            Arama motoru: Google, Bing, Yandex, DuckDuckGo, Yahoo arama ve benzerleri ile Google arama uygulaması. Gmail
            uygulaması, Google hesap sayfası ve Gemini arama sayılmıyor. Botlar ve yönetim paneli ölçüme girmiyor. Ölçüm
            22 Eylül 2026'da başladı.
          </p>
        </>
      )}
    </div>
  );
};
