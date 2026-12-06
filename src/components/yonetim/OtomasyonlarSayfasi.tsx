import React from 'react';
import { RefreshCw } from 'lucide-react';
import { fetchOtomasyonlar, type Otomasyon, type OtomasyonDurumu } from '../../lib/queries/sistem';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { Iskelet } from './Grafikler';
import { KmBant, KmDugme, KmKart, KmRozet, KmSayfaBasligi, KmStat, KmTablo, type KmSutun, type KmTon } from './km';
import { aralikMetni, once, tarihSaat } from './sistem-ortak';

/**
 * OTOMASYONLAR — /yonetim/otomasyonlar (20270215010000)
 *
 * Zamanlanmış işlerin VERİTABANINDAKİ son izi: koşu satırı ya da kontrol
 * damgası. GitHub Actions koşu durumuna panelden erişim yok (anahtar
 * tarayıcıya konmaz). İzi olmayan iş listede yok; olduğundan farklı bir
 * durum gösterilmiyor. Gecikme: son iz, beklenen aralığın 1,5 katı +1
 * saatten eskiyse.
 */

const DURUM: Record<OtomasyonDurumu, { etiket: string; ton: KmTon }> = {
  zamaninda: { etiket: 'Zamanında', ton: 'iyi' },
  gecikmis: { etiket: 'Gecikmiş', ton: 'kritik' },
  iz_yok: { etiket: 'İz yok', ton: 'notr' },
};

const SIRA: OtomasyonDurumu[] = ['gecikmis', 'iz_yok', 'zamaninda'];

export const OtomasyonlarSayfasi: React.FC = () => {
  const [veri, setVeri] = React.useState<Otomasyon[] | null>(null);
  const [hata, setHata] = React.useState(false);

  const yukle = React.useCallback(() => {
    setHata(false);
    setVeri(null);
    fetchOtomasyonlar().then(setVeri).catch(() => setHata(true));
  }, []);
  React.useEffect(yukle, [yukle]);

  const sirali = veri ? [...veri].sort((a, b) => SIRA.indexOf(a.durum) - SIRA.indexOf(b.durum) || a.ad.localeCompare(b.ad, 'tr')) : [];
  const say = (d: OtomasyonDurumu) => (veri ?? []).filter((x) => x.durum === d).length;

  const sutunlar: KmSutun<Otomasyon>[] = [
    {
      baslik: 'İş', ana: true,
      hucre: (o) => (
        <span className="block min-w-0">
          <span className="block font-semibold text-[var(--km-metin)]">{o.ad}</span>
          <span className="block text-xs font-normal text-[var(--km-ikincil)]">{o.aciklama}</span>
        </span>
      ),
    },
    { baslik: 'Durum', ust: true, hucre: (o) => <KmRozet ton={DURUM[o.durum].ton}>{DURUM[o.durum].etiket}</KmRozet> },
    {
      baslik: 'Son çalışma',
      hucre: (o) => (
        <span className="whitespace-nowrap">
          {once(o.son)}
          {o.son && <span className="block text-[11px] text-[var(--km-soluk)]">{tarihSaat(o.son)}</span>}
        </span>
      ),
    },
    { baslik: 'Takvim', hucre: (o) => aralikMetni(Number(o.aralikSaat)) },
    { baslik: '24 saatte koşu', sag: true, hucre: (o) => (o.kosu24s === null ? '—' : sayi(o.kosu24s)) },
    {
      baslik: 'Hata', sag: true,
      hucre: (o) =>
        o.basarisiz24s === null ? '—' : (
          <span className={o.basarisiz24s > 0 ? 'font-semibold text-[var(--km-uyari)]' : ''}>{sayi(o.basarisiz24s)}</span>
        ),
    },
    { baslik: 'İşlenen (24 sa)', sag: true, hucre: (o) => (o.islenen24s === null ? '—' : sayi(o.islenen24s)) },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Otomasyonlar"
        aciklama="Zamanlanmış işlerin veritabanına bıraktığı son iz. İşler GitHub Actions'ta çalışıyor; buradan başlatılmıyor."
        sag={<KmDugme varyant="ikincil" kucuk ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme>}
      />

      {hata ? (
        <KmBant ton="kritik" rol="alert">Otomasyon durumu alınamadı.</KmBant>
      ) : !veri ? (
        <Iskelet yukseklik="h-40" />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <KmStat etiket="Zamanında" deger={sayi(say('zamaninda'))} ton={say('zamaninda') ? 'iyi' : 'notr'} alt="son iz beklenen aralıkta" />
            <KmStat etiket="Gecikmiş" deger={sayi(say('gecikmis'))} ton={say('gecikmis') ? 'kritik' : 'notr'} alt="son iz beklenenden eski" />
            <KmStat etiket="İz yok" deger={sayi(say('iz_yok'))} alt="hiç kayıt bırakmamış" />
          </div>

          <KmKart govdeSinifi="">
            <KmTablo satirlar={sirali} sutunlar={sutunlar} anahtar={(o) => o.kimlik} minGenislik={860} etiket="Zamanlanmış işler" />
          </KmKart>

          <p className="text-xs leading-relaxed text-[var(--km-ikincil)]">
            Gecikme eşiği: beklenen aralığın 1,5 katı artı 1 saat. GitHub'ın zamanlanmış işleri yoğunlukta birkaç dakika ile
            bir saat arası geç başlayabiliyor. Şirket talebi e-postası, ilan bildirim kuyruğu ve canlıya alma koşusu veritabanında
            "son çalışma" izi bırakmadığı için listede yok; durumları GitHub Actions sayfasında.
          </p>
        </>
      )}
    </div>
  );
};
