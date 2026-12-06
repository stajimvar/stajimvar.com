import React from 'react';
import { HuniKarti } from './HuniKarti';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import {
  fetchAdminOzet,
  fetchGunlukOlcum,
  fetchHaftalikOlcum,
  fetchYonetimTrafik,
  type AdminOzet,
  type GunlukOlcumSatiri,
  type HaftalikOlcumSatiri,
  type TrafikOzeti,
} from '../../lib/queries';
import { fetchKaynakSagligi, type KaynakSagligi } from '../../lib/queries/kaynak-sagligi';
import { DURUM_ETIKETI, durumSayilari } from '../../lib/kaynak-sagligi.mjs';
import { sayi, sure } from '../../lib/yonetim-bicim.mjs';
/* Tek tanım (20270215010000): Gmail ve hesap sayfası arama sayılmıyor. */
import { aramaMotoruMu } from '../../lib/arama-motoru.mjs';
import { BosDurum, CizgiGrafik, CubukGrafik, DagilimListesi, Iskelet } from './Grafikler';
import { TUR_RENGI, oturumAdi, useCanliOturumlar } from './useCanliOturumlar';
import { KmDugme, KmKart, KmRozet, KmSecici, KmStat, type KmTon } from './km';
import type { YonetimSayfaKimlik } from './YonetimKabuk';
import { donemOku } from './panel-tercihleri';

/**
 * KONTROL MERKEZİ (Control Center ana ekranı, 6 Aralık 2026)
 *
 * Üstte karşılama + trafik dönemi, altı sayı kutusu, ortada büyüme ve
 * başvuru grafikleri, trafik kaynakları ve huni; altta kritik uyarılar,
 * son hareketler, kaynak sağlığı ve yönetici yapılacakları.
 *
 * BÜTÜN SAYILAR GERÇEK
 * --------------------
 * Ürün sayıları `fetchAdminOzet`, ziyaretçi trafiği `fetchYonetimTrafik`,
 * kaynak sağlığı `yonetim_kaynak_sagligi`, canlı akış `yonetim_canli`
 * ile veritabanından geliyor. Panelde bir dönem trafik sayıları üretilmiş
 * demo veriyle gösteriliyordu ve telefonda paneli açan kişi onları
 * gerçek sandı. Gösterilecek gerçek sayı yoksa sayı da yok: o kutunun
 * yerinde `—` ya da "henüz veri yok" yazıyor.
 *
 * DÖNEM SEÇİCİ yalnız ziyaretçi trafiğini değiştiriyor (RPC'nin bildiği
 * üç dönem). Öğrenci/ilan/başvuru kutuları TOPLAM sayı; seçici onları
 * değiştiriyormuş gibi görünmesin diye seçicinin etiketi "Trafik".
 */

type Donem = 'bugun' | 'yedi' | 'otuz';
const DONEM_ADI: Record<Donem, string> = { bugun: 'bugün', yedi: 'son 7 gün', otuz: 'son 30 gün' };


const Kart: React.FC<{ baslik: string; aciklama?: React.ReactNode; sag?: React.ReactNode; children: React.ReactNode; className?: string }> = (p) => (
  <KmKart {...p} />
);

const GUN_ADI = new Intl.DateTimeFormat('tr-TR', { weekday: 'short', timeZone: 'UTC' });
/** '2026-12-06' → 'Cmt 06.12' (tarih zaten İstanbul günü; UTC ile biçimleniyor ki kaymasın). */
function gunEtiketi(t: string): string {
  return `${GUN_ADI.format(new Date(`${t}T00:00:00Z`))} ${t.slice(8, 10)}.${t.slice(5, 7)}`;
}

function selamla(): string {
  const saat = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Europe/Istanbul' }).format(new Date()));
  if (saat < 6) return 'İyi geceler';
  if (saat < 12) return 'Günaydın';
  if (saat < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

const Satir: React.FC<{ ton: KmTon; metin: React.ReactNode; alt?: React.ReactNode; git?: () => void; eylem?: string }> = ({
  ton, metin, alt, git, eylem = 'Aç',
}) => (
  <li className="flex items-start gap-3 py-2.5">
    <span
      aria-hidden
      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
        ton === 'kritik' ? 'bg-[var(--km-kritik)]' : ton === 'uyari' ? 'bg-[var(--km-uyari)]' : ton === 'iyi' ? 'bg-[var(--km-iyi)]' : 'bg-[var(--km-vurgu)]'
      }`}
    />
    <div className="min-w-0 flex-1">
      <p className="text-[13px] font-medium text-[var(--km-metin)]">{metin}</p>
      {alt && <p className="mt-0.5 text-xs text-[var(--km-ikincil)]">{alt}</p>}
    </div>
    {git && (
      <KmDugme varyant="hayalet" kucuk onClick={git} className="-my-1.5 shrink-0 !px-2">
        {eylem}
        <ArrowRight aria-hidden className="h-3.5 w-3.5" />
      </KmDugme>
    )}
  </li>
);

export const OzetSayfasi: React.FC<{
  onNavigate: (yol: string) => void;
  git: (k: YonetimSayfaKimlik) => void;
}> = ({ onNavigate, git }) => {
  const [ozet, setOzet] = React.useState<AdminOzet | null>(null);
  const [durum, setDurum] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  const { oturumlar, olaylar, bugunGiren, bugunCikan, sayfaBakisi } = useCanliOturumlar();
  /* Açılış dönemi Ayarlar'dan (yalnız bu tarayıcıda). */
  const [donem, setDonem] = React.useState<Donem>(donemOku);
  const [trafik, setTrafik] = React.useState<TrafikOzeti | null>(null);
  const [trafikDurum, setTrafikDurum] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  const [haftalik, setHaftalik] = React.useState<HaftalikOlcumSatiri[] | null>(null);
  const [haftalikHata, setHaftalikHata] = React.useState(false);
  const [gunlukDonem, setGunlukDonem] = React.useState<'14' | '30'>('14');
  const [gunluk, setGunluk] = React.useState<GunlukOlcumSatiri[] | null>(null);
  const [gunlukHata, setGunlukHata] = React.useState(false);

  React.useEffect(() => {
    let iptal = false;
    setGunluk(null);
    setGunlukHata(false);
    fetchGunlukOlcum(Number(gunlukDonem))
      .then((g) => { if (!iptal) setGunluk(g); })
      .catch(() => { if (!iptal) setGunlukHata(true); });
    return () => { iptal = true; };
  }, [gunlukDonem]);

  const gunlukToplam = (gunluk ?? []).reduce(
    (a, g) => ({
      yeniOgrenci: a.yeniOgrenci + g.yeniOgrenci,
      basvuruDis: a.basvuruDis + g.basvuruDis,
      basvuruKurucu: a.basvuruKurucu + g.basvuruKurucu,
      yonlendirme: a.yonlendirme + g.yonlendirme,
      disIsverenIlan: a.disIsverenIlan + g.disIsverenIlan,
    }),
    { yeniOgrenci: 0, basvuruDis: 0, basvuruKurucu: 0, yonlendirme: 0, disIsverenIlan: 0 },
  );
  const [kaynaklar, setKaynaklar] = React.useState<KaynakSagligi[] | null>(null);
  const [kaynakHata, setKaynakHata] = React.useState(false);

  React.useEffect(() => {
    let iptal = false;
    fetchHaftalikOlcum()
      .then((h) => { if (!iptal) setHaftalik(h); })
      .catch(() => { if (!iptal) setHaftalikHata(true); });
    fetchKaynakSagligi()
      .then((k) => { if (!iptal) setKaynaklar(k); })
      .catch(() => { if (!iptal) setKaynakHata(true); });
    return () => { iptal = true; };
  }, []);

  React.useEffect(() => {
    let iptal = false;
    setTrafikDurum('yukleniyor');
    fetchYonetimTrafik(donem)
      .then((t) => { if (!iptal) { setTrafik(t); setTrafikDurum('hazir'); } })
      .catch(() => { if (!iptal) { setTrafik(null); setTrafikDurum('hata'); } });
    return () => { iptal = true; };
  }, [donem]);

  const yukle = React.useCallback(() => {
    setDurum('yukleniyor');
    fetchAdminOzet()
      .then((o) => { setOzet(o); setDurum('hazir'); })
      .catch(() => setDurum('hata'));
  }, []);

  React.useEffect(yukle, [yukle]);

  const taramaYasi = ozet?.sonTarama
    ? Math.round((Date.now() - new Date(ozet.sonTarama.zaman).getTime()) / 60000)
    : null;

  /* ---- türetilmiş sayılar (hepsi yukarıdaki gerçek veriden) ---- */
  const aramaTrafigi = trafik
    ? trafik.kaynaklar.filter((k) => aramaMotoruMu(k.ad)).reduce((a, k) => a + k.adet, 0)
    : null;
  const sayac = kaynaklar ? durumSayilari(kaynaklar) : null;
  const sorunluKaynak = sayac ? sayac.hatali + sayac.erisilemiyor : 0;
  const kritikYayinda = (kaynaklar ?? []).filter(
    (k) => (k.durum === 'hatali' || k.durum === 'erisilemiyor') && Number(k.yayinda_ilan) > 0,
  );
  const sonYediKayit = ozet ? ozet.sonKayitlar.reduce((a, g) => a + g.sayi, 0) : 0;

  /*
    KRİTİK UYARILAR: sistemin durumu. YAPILACAKLAR: yöneticinin karar
    vereceği kuyruklar. Sıfır olan satır hiç çizilmiyor — "0 onay
    bekliyor" yazan bir satır, gerçekten bekleyeni gözden kaçırtır.
  */
  const uyarilar = [
    ozet?.sonTarama && ozet.sonTarama.durum !== 'ok' && {
      ton: 'kritik' as KmTon,
      metin: `Son tarama "${ozet.sonTarama.durum}" döndü`,
      git: () => git('tarama'),
    },
    taramaYasi !== null && taramaYasi > 180 && {
      ton: 'uyari' as KmTon,
      metin: `Son taramadan beri ${sure(taramaYasi * 60)} geçti`,
      git: () => git('tarama'),
    },
    kritikYayinda.length > 0 && {
      ton: 'kritik' as KmTon,
      metin: `${sayi(kritikYayinda.length)} sorunlu kaynağın yayında ilanı var`,
      alt: kritikYayinda.slice(0, 4).map((k) => `${k.ad} (${sayi(k.yayinda_ilan)})`).join(' · '),
      git: () => git('tarama'),
    },
    sayac && sayac.hatali > 0 && {
      ton: 'uyari' as KmTon,
      metin: `${sayi(sayac.hatali)} kaynak kalıcı hata veriyor`,
      alt: 'Art arda 6+ başarısız tarama; adres değişmiş ya da kaldırılmış olabilir.',
      git: () => git('tarama'),
    },
  ].filter(Boolean) as { ton: KmTon; metin: string; alt?: string; git: () => void }[];

  const yapilacaklar = ozet
    ? ([
        ozet.taslakToplam > 0 && {
          metin: `${sayi(ozet.taslakToplam)} ilan onay bekliyor`,
          alt: `${sayi(ozet.taslakNative)} şirketin açtığı · ${sayi(ozet.taslakTaranan)} taramadan`,
          git: () => git('onay'),
          eylem: 'İncele',
        },
        ozet.bekleyenTalep > 0 && {
          metin: `${sayi(ozet.bekleyenTalep)} şirket sahiplenme talebi bekliyor`,
          git: () => git('sirketler'),
          eylem: 'İncele',
        },
        (kaynaklar ?? []).some((k) => k.manuel_istendi_at) && {
          metin: `${sayi((kaynaklar ?? []).filter((k) => k.manuel_istendi_at).length)} kaynak için elle tarama istendi`,
          alt: 'Bir sonraki saatlik koşuda taranacak.',
          git: () => git('tarama'),
          eylem: 'Gör',
        },
      ].filter(Boolean) as { metin: string; alt?: string; git: () => void; eylem: string }[])
    : [];

  const bugun = new Intl.DateTimeFormat('tr-TR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul',
  }).format(new Date());

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* ---- karşılama ---- */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium capitalize text-[var(--km-soluk)]">{bugun}</p>
          <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-[var(--km-metin)] sm:text-2xl">{selamla()}</h2>
          <button
            type="button"
            onClick={() => git('canli')}
            className="mt-1.5 inline-flex min-h-9 cursor-pointer items-center gap-2 text-[13px] text-[var(--km-ikincil)] hover:text-[var(--km-metin)]"
          >
            <span className="relative flex h-2 w-2" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--km-iyi)] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--km-iyi)]" />
            </span>
            <span>
              <b className="font-semibold tabular-nums text-[var(--km-metin)]">{sayi(oturumlar.length)}</b> kişi şu an sitede ·
              bugün {sayi(bugunGiren)} giriş, {sayi(bugunCikan)} çıkış, {sayi(sayfaBakisi)} sayfa bakışı
            </span>
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <KmSecici<Donem>
            etiket="Trafik dönemi"
            deger={donem}
            sec={setDonem}
            secenekler={[
              { deger: 'bugun', etiket: 'Bugün' },
              { deger: 'yedi', etiket: '7 gün' },
              { deger: 'otuz', etiket: '30 gün' },
            ]}
          />
          <KmDugme varyant="ikincil" kucuk ikon={RefreshCw} onClick={yukle} aria-label="Sayıları yenile">
            <span className="hidden sm:inline">Yenile</span>
          </KmDugme>
        </div>
      </div>

      {durum === 'hata' && (
        <KmKart>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[var(--km-kritik)]">Ürün özeti yüklenemedi</p>
              <p className="text-sm text-[var(--km-ikincil)]">Canlı trafik çalışmaya devam ediyor; bu bölüm veritabanından geliyor.</p>
            </div>
            <KmDugme varyant="birincil" onClick={yukle}>Tekrar dene</KmDugme>
          </div>
        </KmKart>
      )}

      {/* ---- sayı kutuları ---- */}
      <section aria-label="Temel sayılar" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {durum === 'yukleniyor' && !ozet ? (
          Array.from({ length: 6 }, (_, i) => <Iskelet key={i} yukseklik="h-[118px]" />)
        ) : (
          <>
            <KmStat
              etiket="Öğrenci"
              ikon={GraduationCap}
              deger={ozet ? sayi(ozet.ogrenci) : '—'}
              alt={ozet ? `son 7 günde ${sayi(sonYediKayit)} yeni kayıt` : undefined}
              onClick={() => git('ogrenciler')}
            />
            {/*
              TEK BİR "YAYINDAKİ İLAN" SAYISI YANILTIYOR: elle eklenen ve
              taranan ilan kariyer sayfasına yönlendiriyor, başvurusu site
              içinde toplanmıyor. Toplam ile şirketin açtığı (native) ilan
              bu yüzden ayrı yazıyor.
            */}
            <KmStat
              etiket="Yayındaki ilan"
              ikon={FileText}
              deger={ozet ? sayi(ozet.ilanYayinToplam) : '—'}
              alt={ozet ? `${sayi(ozet.ilanNative)} şirketin açtığı ilan` : undefined}
              onClick={() => git('ilanlar')}
            />
            <KmStat
              etiket="Başvuru"
              ikon={Send}
              deger={ozet ? sayi(ozet.basvuru) : '—'}
              alt={ozet ? (ozet.basvuruEkip ? `site içi; ekip hesabının ${ozet.basvuruEkip} denemesi hariç` : 'site içinde alınan') : undefined}
              onClick={() => git('basvurular')}
            />
            <KmStat
              etiket="Şirket"
              ikon={Building2}
              deger={ozet ? sayi(ozet.sirket) : '—'}
              alt={ozet ? `${sayi(ozet.sahiplenmis)} sahiplenilmiş` : undefined}
              onClick={() => git('sirketler')}
            />
            <KmStat
              etiket="Aramadan gelen"
              ikon={Search}
              deger={trafikDurum === 'hazir' ? sayi(aramaTrafigi) : '—'}
              alt={
                trafikDurum === 'hata'
                  ? 'trafik alınamadı'
                  : trafik && trafik.tekil > 0
                    ? `${DONEM_ADI[donem]} · ziyaretin %${Math.round(((aramaTrafigi ?? 0) / trafik.tekil) * 100)}'i`
                    : DONEM_ADI[donem]
              }
              onClick={() => git('trafik')}
            />
            <KmStat
              etiket="Sistem sağlığı"
              ikon={Activity}
              ton={!sayac ? 'notr' : sorunluKaynak > 0 ? (kritikYayinda.length ? 'kritik' : 'uyari') : 'iyi'}
              deger={sayac && kaynaklar ? `${sayi(sayac.saglikli)}/${sayi(kaynaklar.length)}` : '—'}
              alt={kaynakHata ? 'kaynak sağlığı alınamadı' : sayac ? `sağlıklı kaynak · ${sayi(sorunluKaynak)} sorunlu` : undefined}
              onClick={() => git('tarama')}
            />
          </>
        )}
      </section>

      {/* ---- grafikler ---- */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Kart
          baslik="Ziyaretçi"
          aciklama={trafik ? `${DONEM_ADI[donem]} · ${sayi(trafik.tekil)} tekil ziyaret, ${sayi(trafik.goruntuleme)} sayfa bakışı` : DONEM_ADI[donem]}
          className="lg:col-span-2"
        >
          {trafikDurum === 'yukleniyor' ? (
            <Iskelet yukseklik="h-52" />
          ) : trafik && trafik.tekil > 0 ? (
            donem === 'bugun' ? (
              <DagilimListesi veri={trafik.sayfalar} toplam={trafik.goruntuleme} sinir={6} />
            ) : (
              <CizgiGrafik
                veri={trafik.gunler.map((g) => ({ etiket: g.etiket, deger: g.tekil }))}
                baslik={`${DONEM_ADI[donem]} günlük tekil ziyaretçi`}
              />
            )
          ) : (
            <BosDurum mesaj={trafikDurum === 'hata' ? 'Trafik alınamadı' : 'Bu dönemde ziyaret kaydı yok'} />
          )}
          {donem === 'bugun' && trafik && trafik.tekil > 0 && (
            <p className="mt-3 text-xs text-[var(--km-soluk)]">Tek günde eğilim çizilmiyor; bugün en çok bakılan sayfalar.</p>
          )}
        </Kart>

        <Kart baslik="Trafik kaynakları" aciklama={`${DONEM_ADI[donem]} · ziyaret başına ilk yönlendiren`}>
          {trafikDurum === 'yukleniyor' ? (
            <Iskelet yukseklik="h-52" />
          ) : trafik && trafik.kaynaklar.length ? (
            <DagilimListesi veri={trafik.kaynaklar} toplam={trafik.tekil} sinir={7} />
          ) : (
            <BosDurum mesaj="Henüz ziyaret yok" />
          )}
        </Kart>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Kart baslik="Öğrenci kayıtları" aciklama="Son 7 gün, gün gün">
          {!ozet ? (
            <Iskelet />
          ) : ozet.sonKayitlar.some((g) => g.sayi > 0) ? (
            <CubukGrafik
              veri={ozet.sonKayitlar.map((g) => ({ etiket: `${g.tarih.slice(8, 10)}.${g.tarih.slice(5, 7)}`, deger: g.sayi }))}
              baslik="Son 7 günün öğrenci kaydı"
              birincilEtiket="Kayıt"
            />
          ) : (
            <BosDurum mesaj="Bu hafta kayıt yok" />
          )}
        </Kart>
        <Kart
          baslik="Başvuru ve yönlendirme"
          aciklama={
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Son 8 hafta</span>
              <span className="inline-flex items-center gap-1"><span aria-hidden className="h-2 w-2 rounded-sm bg-[var(--km-grafik-1)]" />site içi başvuru</span>
              <span className="inline-flex items-center gap-1"><span aria-hidden className="h-2 w-2 rounded-sm bg-blue-200" />kariyer sayfasına yönlendirme</span>
            </span>
          }
        >
          {haftalikHata ? (
            <BosDurum mesaj="Haftalık ölçüm alınamadı" />
          ) : !haftalik ? (
            <Iskelet />
          ) : (
            <CubukGrafik
              veri={[...haftalik].reverse().map((h) => ({
                etiket: `${h.hafta.slice(8, 10)}.${h.hafta.slice(5, 7)}`,
                deger: h.basvuruDis + h.basvuruKurucu,
                ikincil: h.yonlendirme,
              }))}
              baslik="Son 8 haftanın site içi başvurusu ve yönlendirmesi"
              birincilEtiket="Site içi başvuru"
              ikincilEtiket="Yönlendirme"
            />
          )}
        </Kart>
      </div>

      {/* Huni (20270210010000): öğrenci ve işveren adımları, dönem karşılaştırmalı. */}
      <HuniKarti />

      {/* ---- alt sıra: uyarılar, yapılacaklar, kaynak sağlığı, hareket ---- */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Kart
          baslik="Kritik uyarılar"
          sag={uyarilar.length > 0 ? <KmRozet ton="kritik">{uyarilar.length}</KmRozet> : undefined}
        >
          {!ozet && !kaynaklar ? (
            <Iskelet yukseklik="h-24" />
          ) : uyarilar.length ? (
            <ul className="-my-2.5 divide-y divide-[var(--km-kenar)]">
              {uyarilar.map((u) => <Satir key={u.metin} {...u} eylem="Gör" />)}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm text-[var(--km-iyi)]">
              <CheckCircle2 aria-hidden className="h-4 w-4" />
              Şu an kritik uyarı yok.
            </p>
          )}
        </Kart>

        <Kart
          baslik="Yönetici yapılacakları"
          sag={yapilacaklar.length > 0 ? <KmRozet ton="uyari">{yapilacaklar.length}</KmRozet> : undefined}
        >
          {!ozet ? (
            <Iskelet yukseklik="h-24" />
          ) : yapilacaklar.length ? (
            <ul className="-my-2.5 divide-y divide-[var(--km-kenar)]">
              {yapilacaklar.map((y) => <Satir key={y.metin} ton="vurgu" {...y} />)}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm text-[var(--km-iyi)]">
              <ClipboardCheck aria-hidden className="h-4 w-4" />
              Bekleyen onay ya da talep yok.
            </p>
          )}
        </Kart>

        <Kart
          baslik="Kaynak sağlığı"
          aciklama={
            ozet?.sonTarama
              ? `Son tarama ${taramaYasi !== null ? `${sure(taramaYasi * 60)} önce` : ''} · ${sayi(ozet.sonTarama.bulunan)} ilan bulundu`
              : undefined
          }
          sag={<KmDugme varyant="hayalet" kucuk onClick={() => git('tarama')}>Tümü<ArrowRight aria-hidden className="h-3.5 w-3.5" /></KmDugme>}
        >
          {kaynakHata ? (
            <BosDurum mesaj="Kaynak sağlığı alınamadı" />
          ) : !kaynaklar || !sayac ? (
            <Iskelet yukseklik="h-24" />
          ) : (
            <>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--km-yuzey-2)]" aria-hidden>
                {(['saglikli', 'uyarili', 'erisilemiyor', 'hatali', 'duraklatildi', 'yetersiz_veri'] as const).map((d) =>
                  sayac[d] > 0 ? (
                    <span
                      key={d}
                      style={{ width: `${(sayac[d] / kaynaklar.length) * 100}%` }}
                      className={
                        d === 'saglikli' ? 'bg-[var(--km-iyi)]' : d === 'uyarili' ? 'bg-[var(--km-uyari)]' : d === 'hatali' || d === 'erisilemiyor' ? 'bg-[var(--km-kritik)]' : 'bg-[var(--km-kenar-guclu)]'
                      }
                    />
                  ) : null,
                )}
              </div>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
                {(['saglikli', 'uyarili', 'hatali', 'erisilemiyor', 'duraklatildi', 'yetersiz_veri'] as const).map((d) => (
                  <li key={d} className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="text-[var(--km-ikincil)]">{DURUM_ETIKETI[d]}</span>
                    <span className="font-semibold tabular-nums text-[var(--km-metin)]">{sayi(sayac[d])}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Kart>

        <Kart
          baslik="Son hareketler"
          aciklama="Sitede şu an olan; 15 saniyede bir yenilenir"
          sag={<KmDugme varyant="hayalet" kucuk onClick={() => git('canli')}>Canlı<ArrowRight aria-hidden className="h-3.5 w-3.5" /></KmDugme>}
        >
          {olaylar.length ? (
            <ul className="-my-1 divide-y divide-[var(--km-kenar)]">
              {olaylar.slice(0, 7).map((o) => (
                <li key={o.oturum.kimlik + o.an + o.tur} className="flex items-center gap-2.5 py-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${TUR_RENGI[o.oturum.tur].nokta}`} aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--km-metin)]">
                    {oturumAdi(o.oturum)} <span className="text-[var(--km-ikincil)]">— {o.oturum.sayfaAdi}</span>
                  </span>
                  <span className="shrink-0 text-[11px] tabular-nums text-[var(--km-soluk)]">
                    {new Date(o.an).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <BosDurum mesaj="Şu an sitede hareket yok" />
          )}
        </Kart>
      </div>

      {/*
        GÜNLÜK SEYİR (6 Aralık 2026, eskiden haftalık): karar için izlenecek
        sayılar gün gün; tanımlar haftalık ölçümle aynı (20270216010000).
        Telefonda okunuyor: tablo kartın içinde yatay kayıyor, sütun anlamı
        altta düz metinle yazıyor (hover yok). En üstte dönem toplamı.
      */}
      <Kart
        baslik={`Günlük seyir (son ${gunlukDonem} gün)`}
        sag={
          <KmSecici<'14' | '30'>
            etiket="Günlük seyir dönemi"
            deger={gunlukDonem}
            sec={setGunlukDonem}
            secenekler={[{ deger: '14', etiket: '14 gün' }, { deger: '30', etiket: '30 gün' }]}
          />
        }
      >
            {gunlukHata ? (
              <BosDurum mesaj="Günlük ölçüm alınamadı" />
            ) : !gunluk ? (
              <Iskelet />
            ) : (
              <>
                <div className="-mx-4 overflow-x-auto sm:-mx-5">
                  <table className="km-tablo min-w-[520px]" data-gunluk-olcum>
                    <thead>
                      <tr>
                        <th className="!pl-4 sm:!pl-5">Gün</th>
                        <th className="text-right">Öğrenci</th>
                        <th className="text-right">Dış başvuru</th>
                        <th className="text-right">Kurucuya</th>
                        <th className="text-right">Yönlendirme</th>
                        <th className="!pr-4 text-right sm:!pr-5">Dış işveren</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="bg-[var(--km-yuzey-2)]">
                        <td className="!pl-4 font-semibold sm:!pl-5">Toplam</td>
                        <td className="text-right font-semibold">{sayi(gunlukToplam.yeniOgrenci)}</td>
                        <td className={`text-right font-semibold ${gunlukToplam.basvuruDis > 0 ? 'text-[var(--km-iyi)]' : ''}`}>{sayi(gunlukToplam.basvuruDis)}</td>
                        <td className="text-right font-semibold text-[var(--km-ikincil)]">{sayi(gunlukToplam.basvuruKurucu)}</td>
                        <td className="text-right font-semibold">{sayi(gunlukToplam.yonlendirme)}</td>
                        <td className="!pr-4 text-right font-semibold sm:!pr-5">{sayi(gunlukToplam.disIsverenIlan)}</td>
                      </tr>
                      {gunluk.map((h) => (
                        <tr key={h.tarih}>
                          <td className="!pl-4 font-medium whitespace-nowrap sm:!pl-5">
                            {gunEtiketi(h.tarih)}
                          </td>
                          <td className="text-right">{sayi(h.yeniOgrenci)}</td>
                          <td className={`text-right ${h.basvuruDis > 0 ? 'font-semibold text-[var(--km-iyi)]' : ''}`}>{sayi(h.basvuruDis)}</td>
                          <td className="text-right text-[var(--km-ikincil)]">{sayi(h.basvuruKurucu)}</td>
                          <td className="text-right">{sayi(h.yonlendirme)}</td>
                          <td className={`!pr-4 text-right sm:!pr-5 ${h.disIsverenIlan > 0 ? 'font-semibold text-[var(--km-iyi)]' : ''}`}>{sayi(h.disIsverenIlan)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[var(--km-ikincil)]">
                  Gün İstanbul saatiyle. Dış başvuru: site içinden, kurucu şirketleri (StajımVar, Modilce,
                  Ogulsize, Modmere) dışındaki ilana. Kurucuya: bu dört şirketin ilanına. Yönlendirme:
                  kariyer sayfasına gönderilen başvuru kaydı. Dış işveren: o gün site içinden ilan açan
                  kurucu dışı şirket. Ekip hesaplarının başvuruları sayılmıyor. Marka dışı Google
                  tıklaması Search Console'da.
                </p>
              </>
            )}
      </Kart>


      <div className="grid gap-4 lg:grid-cols-2">
        {/*
          Sayfa listesi BAKIŞ sayıyor, şehir listesi KİŞİ: yüzdeler bu
          yüzden farklı toplamlara bölünüyor.
        */}
        <Kart baslik="En çok bakılan sayfalar" aciklama={DONEM_ADI[donem]}>
          {trafik && trafik.sayfalar.length ? (
            <DagilimListesi veri={trafik.sayfalar} toplam={trafik.goruntuleme} sinir={6} />
          ) : (
            <BosDurum mesaj="Henüz sayfa bakışı yok" />
          )}
        </Kart>
        <Kart baslik="Şehirler" aciklama={DONEM_ADI[donem]}>
          {trafik && trafik.sehirler.length ? (
            <DagilimListesi veri={trafik.sehirler} toplam={trafik.tekil} sinir={6} />
          ) : (
            <BosDurum mesaj="Henüz ziyaretçi yok" />
          )}
        </Kart>
      </div>

      {ozet && (
        <p className="text-xs leading-relaxed text-[var(--km-soluk)]">
          Yayındaki {sayi(ozet.ilanYayinToplam)} ilanın {sayi(ozet.ilanElle)} tanesi elle eklendi,{' '}
          {sayi(ozet.ilanTaranan)} tanesi taramadan geldi, {sayi(ozet.ilanNative)} tanesini şirket kendi açtı.
          İlk iki grup kariyer sayfasına yönlendirdiği için başvuru sayısına katkı vermiyor; “başvuru” yalnız
          site içinde alınan başvuruyu sayıyor.{' '}
          <button type="button" onClick={() => onNavigate('/')} className="cursor-pointer font-medium text-[var(--km-vurgu)] hover:underline">
            Siteye dön
          </button>
        </p>
      )}
    </div>
  );
};
