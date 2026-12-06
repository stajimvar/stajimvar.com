import React from 'react';
import { ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react';
import { fetchAdminOzet, fetchOnayKuyrugu, type AdminOzet, type OnayKuyrugu } from '../../lib/queries';
import { fetchKaynakSagligi, type KaynakSagligi } from '../../lib/queries/kaynak-sagligi';
import { fetchIlanKalitesi, type IlanKalitesi } from '../../lib/queries/ilan-kalitesi';
import { fetchOtomasyonlar, type Otomasyon } from '../../lib/queries/sistem';
import { yonetimDeneyimleri } from '../../lib/sirket-deneyimleri';
import { bekleyenSirketTalepleri } from '../../lib/isveren-baslangic';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { Iskelet } from './Grafikler';
import { KmDugme, KmKart, KmRozet, KmSayfaBasligi, KmStat, type KmTon } from './km';
import { useCanliOturumlar } from './useCanliOturumlar';
import type { YonetimSayfaKimlik } from './YonetimKabuk';
import { once } from './sistem-ortak';

/**
 * GÜNLÜK OPERASYON — /yonetim/gunluk (6 Aralık 2026)
 *
 * Bugün yapılacak işin tek listesi: karar bekleyen kuyruklar, sistemde
 * dikkat isteyenler ve bugünün sayıları. Her satır mevcut bir uçtan
 * (onay kuyruğu, deneyimler, şirket talepleri, kaynak sağlığı, ilan
 * kalitesi, otomasyonlar, özet) geliyor; burada yeni bir kural yok.
 * Bir uç okunamazsa o satır "alınamadı" yazıyor, sıfır göstermiyor.
 */

type Durum<T> = { veri: T | null; hata: boolean };
const bos = <T,>(): Durum<T> => ({ veri: null, hata: false });

function useUc<T>(getir: () => Promise<T>, surum: number): Durum<T> {
  const [d, setD] = React.useState<Durum<T>>(bos);
  React.useEffect(() => {
    let iptal = false;
    setD(bos());
    getir().then((veri) => { if (!iptal) setD({ veri, hata: false }); }).catch(() => { if (!iptal) setD({ veri: null, hata: true }); });
    return () => { iptal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surum]);
  return d;
}

interface Is {
  anahtar: string;
  metin: string;
  adet: number | null;
  hata: boolean;
  ton: KmTon;
  git: () => void;
  alt?: string;
}

const IsSatiri: React.FC<{ is: Is }> = ({ is }) => (
  <li className="flex items-center gap-3 py-3">
    <span
      aria-hidden
      className={`flex h-8 min-w-8 shrink-0 items-center justify-center rounded-lg px-2 text-sm font-semibold tabular-nums ${
        is.hata
          ? 'bg-[var(--km-yuzey-2)] text-[var(--km-soluk)]'
          : is.adet
            ? is.ton === 'kritik'
              ? 'bg-[var(--km-kritik-zemin)] text-[var(--km-kritik)]'
              : is.ton === 'uyari'
                ? 'bg-[var(--km-uyari-zemin)] text-[var(--km-uyari)]'
                : 'bg-[var(--km-vurgu-zemin)] text-[var(--km-vurgu)]'
            : 'bg-[var(--km-iyi-zemin)] text-[var(--km-iyi)]'
      }`}
    >
      {is.hata ? '?' : is.adet === null ? '…' : sayi(is.adet)}
    </span>
    <div className="min-w-0 flex-1">
      <p className={`text-[13px] font-medium ${is.adet ? 'text-[var(--km-metin)]' : 'text-[var(--km-ikincil)]'}`}>{is.metin}</p>
      {(is.hata || is.alt) && (
        <p className="mt-0.5 text-xs text-[var(--km-soluk)]">{is.hata ? 'Bu sayı alınamadı.' : is.alt}</p>
      )}
    </div>
    <KmDugme varyant="hayalet" kucuk onClick={is.git} className="shrink-0 !px-2" aria-label={`${is.metin}: aç`}>
      Aç <ArrowRight aria-hidden className="h-3.5 w-3.5" />
    </KmDugme>
  </li>
);

export const GunlukOperasyonSayfasi: React.FC<{ git: (k: YonetimSayfaKimlik) => void }> = ({ git }) => {
  const [surum, setSurum] = React.useState(0);
  const ozet = useUc<AdminOzet>(fetchAdminOzet, surum);
  const kuyruk = useUc<OnayKuyrugu>(fetchOnayKuyrugu, surum);
  const deneyim = useUc(yonetimDeneyimleri, surum);
  const talepler = useUc(bekleyenSirketTalepleri, surum);
  const kaynak = useUc<KaynakSagligi[]>(fetchKaynakSagligi, surum);
  const kalite = useUc<IlanKalitesi>(fetchIlanKalitesi, surum);
  const otomasyon = useUc<Otomasyon[]>(fetchOtomasyonlar, surum);
  const { oturumlar, bugunGiren } = useCanliOturumlar();

  const k = kuyruk.veri;
  const kararlar: Is[] = [
    { anahtar: 'ilan', metin: 'Onay bekleyen ilan', adet: k ? k.ilanlar.length : null, hata: kuyruk.hata, ton: 'uyari', git: () => git('onay') },
    { anahtar: 'degisiklik', metin: 'İncelemedeki ilan değişikliği', adet: k ? k.degisiklikler.length : null, hata: kuyruk.hata, ton: 'uyari', git: () => git('onay') },
    { anahtar: 'dogrulama', metin: 'Şirket doğrulama talebi', adet: k ? k.dogrulamalar.length : null, hata: kuyruk.hata, ton: 'uyari', git: () => git('onay') },
    { anahtar: 'sahiplenme', metin: 'Şirket sahiplenme talebi', adet: k ? k.sahiplenmeler.length : null, hata: kuyruk.hata, ton: 'uyari', git: () => git('onay') },
    { anahtar: 'yeni', metin: 'Yeni şirket talebi', adet: talepler.veri ? talepler.veri.length : null, hata: talepler.hata, ton: 'uyari', git: () => git('onay') },
    { anahtar: 'bolum', metin: 'Bölüm talebi', adet: k ? k.bolumler.length : null, hata: kuyruk.hata, ton: 'vurgu', git: () => git('onay') },
    { anahtar: 'deneyim', metin: 'Çalışan deneyimi ya da şikâyet', adet: deneyim.veri ? deneyim.veri.length : null, hata: deneyim.hata, ton: 'vurgu', git: () => git('onay') },
  ];

  const kritikKaynak = kaynak.veri ? kaynak.veri.filter((x) => x.durum === 'hatali' || x.durum === 'erisilemiyor') : null;
  const istenen = kaynak.veri ? kaynak.veri.filter((x) => x.manuel_istendi_at).length : null;
  const gecikmis = otomasyon.veri ? otomasyon.veri.filter((x) => x.durum === 'gecikmis') : null;
  const kaliteKritik = kalite.veri ? (kalite.veri.kurallar.son_tarih_gecti ?? 0) + (kalite.veri.kurallar.basvuru_yolu_yok ?? 0) : null;
  const kontrolBekleyen = k ? k.kontrolBekleyenler.length : null;

  const sistem: Is[] = [
    {
      anahtar: 'otomasyon', metin: 'Gecikmiş otomasyon', adet: gecikmis ? gecikmis.length : null, hata: otomasyon.hata, ton: 'kritik',
      git: () => git('otomasyonlar'), alt: gecikmis && gecikmis.length ? gecikmis.map((g) => `${g.ad} (${once(g.son)})`).join(' · ') : undefined,
    },
    {
      anahtar: 'kaynak', metin: 'Sorunlu kaynak (hatalı ya da erişilemiyor)', adet: kritikKaynak ? kritikKaynak.length : null, hata: kaynak.hata, ton: 'uyari',
      git: () => git('tarama'), alt: kritikKaynak && kritikKaynak.length ? kritikKaynak.slice(0, 4).map((x) => x.ad).join(' · ') : undefined,
    },
    { anahtar: 'istek', metin: 'Elle tarama istenen kaynak', adet: istenen, hata: kaynak.hata, ton: 'vurgu', git: () => git('tarama'), alt: istenen ? 'Bir sonraki saatlik koşuda taranacak.' : undefined },
    { anahtar: 'kalite', metin: 'Kritik kalite sorunu olan ilan', adet: kaliteKritik, hata: kalite.hata, ton: 'kritik', git: () => git('kalite'), alt: 'Son tarihi geçmiş ya da başvuru adresi olmayan yayındaki ilan.' },
    { anahtar: 'kontrol', metin: 'Otomatik kontrolü tamamlanamayan ilan', adet: kontrolBekleyen, hata: kuyruk.hata, ton: 'uyari', git: () => git('onay') },
  ];

  const bekleyenKarar = kararlar.reduce((a, x) => a + (x.adet ?? 0), 0);
  const sistemSorunu = sistem.filter((x) => x.ton !== 'vurgu').reduce((a, x) => a + (x.adet ?? 0), 0);
  const bugunKayit = ozet.veri ? ozet.veri.sonKayitlar[ozet.veri.sonKayitlar.length - 1]?.sayi ?? 0 : null;
  const yukleniyor = !k && !kuyruk.hata;

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Günlük operasyon"
        aciklama="Bugün karar bekleyen işler ve sistemde dikkat isteyenler. Sayısı sıfır olan satır yeşil."
        sag={<KmDugme varyant="ikincil" kucuk ikon={RefreshCw} onClick={() => setSurum((s) => s + 1)}>Yenile</KmDugme>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KmStat etiket="Karar bekleyen" deger={yukleniyor ? '—' : sayi(bekleyenKarar)} ton={bekleyenKarar ? 'uyari' : 'iyi'} alt="onay, talep ve deneyim" />
        <KmStat etiket="Sistem sorunu" deger={sayi(sistemSorunu)} ton={sistemSorunu ? 'kritik' : 'iyi'} alt="otomasyon, kaynak, kalite" />
        <KmStat etiket="Bugün yeni öğrenci" deger={bugunKayit === null ? '—' : sayi(bugunKayit)} alt="İstanbul saatiyle bugün" />
        <KmStat etiket="Şu an sitede" deger={sayi(oturumlar.length)} alt={`bugün ${sayi(bugunGiren)} giriş`} onClick={() => git('canli')} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <KmKart baslik="Karar bekleyenler" sag={bekleyenKarar ? <KmRozet ton="uyari">{sayi(bekleyenKarar)}</KmRozet> : undefined}>
          {yukleniyor ? (
            <Iskelet yukseklik="h-40" />
          ) : (
            <ul className="-my-3 divide-y divide-[var(--km-kenar)]">{kararlar.map((i) => <IsSatiri key={i.anahtar} is={i} />)}</ul>
          )}
        </KmKart>
        <KmKart baslik="Sistemde dikkat isteyenler" sag={sistemSorunu ? <KmRozet ton="kritik">{sayi(sistemSorunu)}</KmRozet> : undefined}>
          <ul className="-my-3 divide-y divide-[var(--km-kenar)]">{sistem.map((i) => <IsSatiri key={i.anahtar} is={i} />)}</ul>
        </KmKart>
      </div>

      {!yukleniyor && bekleyenKarar === 0 && sistemSorunu === 0 && (
        <p className="flex items-center gap-2 text-sm text-[var(--km-iyi)]">
          <CheckCircle2 aria-hidden className="h-4 w-4" /> Bugün bekleyen iş yok.
        </p>
      )}
    </div>
  );
};
