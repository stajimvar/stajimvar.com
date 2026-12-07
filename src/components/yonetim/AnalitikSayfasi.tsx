import React from 'react';
import {
  ArrowDownRight, ArrowUpRight, Clock, Download, Eye, FileText, Info, Layers, LogOut, MapPin, MousePointerClick,
  Route, Share2, SquareArrowOutUpRight, TrendingUp, Users,
} from 'lucide-react';
import { fetchYonetimAnalitik, type Analitik, type AnalitikDonem, type AnalitikIlan } from '../../lib/queries/analitik';
import {
  KAYNAK, analitikCsv, degisim, degisimYazisi, huniAdimlari, kaynakAdi, kaynaklariTamamla, oran, yuzdeYaz,
} from '../../lib/analitik.mjs';
import { sayi, sure } from '../../lib/yonetim-bicim.mjs';
import { KM_GIRDI, KmBant, KmBos, KmDugme, KmIskelet, KmKart, KmSayfaBasligi, KmTablo, type KmSutun } from './km';

/**
 * ANALİTİK — /yonetim/trafik (20270223010000)
 *
 * Kaynaklara göre ziyaret ve başvuru performansı, ziyaret → ilan →
 * başvuru tıklaması → resmî sayfaya yönlendirme hunisi, en çok
 * görüntülenen 10 ilan, şehir analizi, eğilim ve önceki dönemle
 * karşılaştırma. Bütün sayılar `yonetim_analitik` ucundan.
 *
 * DÜRÜSTLÜK KURALLARI
 * -------------------
 * - "Yönlendirme" şirketin resmî başvuru sayfasına gönderilme; başvurunun
 *   TAMAMLANDIĞI anlamına gelmiyor ve öyle yazılmıyor. Tamamlanan site
 *   içi başvuru ayrı bir sayı (applications tablosu).
 * - Önceki dönem ölçüm başlangıcından önceye düşüyorsa değişim yazılmıyor
 *   ("karşılaştırma yok"), sıfırla kıyaslanmış sahte bir artış gösterilmiyor.
 * - Ziyaret = tekil oturum (sekme ömrü). Aynı kişi farklı günlerde ayrı sayılır.
 *
 * TELEFON
 * -------
 * Panel çoğunlukla telefonda okunuyor: grafiklerin değerleri görünür
 * metin olarak da yazıyor, hiçbir bilgi yalnız fareyle üstüne gelince çıkmıyor.
 */

const DONEMLER: { deger: AnalitikDonem; ad: string }[] = [
  { deger: 'bugun', ad: 'Bugün' },
  { deger: 'yedi', ad: 'Son 7 gün' },
  { deger: 'otuz', ad: 'Son 30 gün' },
  { deger: 'doksan', ad: 'Son 90 gün' },
];

const TARIH = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });

type Ikon = React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;

export const AnalitikSayfasi: React.FC<{ onNavigate?: (y: string) => void }> = ({ onNavigate }) => {
  const [donem, setDonem] = React.useState<AnalitikDonem>('yedi');
  const [karsilastir, setKarsilastir] = React.useState(true);
  const [veri, setVeri] = React.useState<Analitik | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);

  React.useEffect(() => {
    let iptal = false;
    setVeri(null);
    setHata(null);
    fetchYonetimAnalitik(donem)
      .then((v) => { if (!iptal) setVeri(v); })
      .catch((e: Error) => { if (!iptal) setHata(e.message); });
    return () => { iptal = true; };
  }, [donem]);

  const donemAdi = DONEMLER.find((d) => d.deger === donem)?.ad ?? '';
  const disaAktar = () => {
    if (!veri) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿', analitikCsv(veri, donemAdi)], { type: 'text/csv;charset=utf-8' }));
    a.download = `stajimvar-analitik-${donem}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Analitik"
        aciklama="Trafik, ilan performansı ve başvuru dönüşümlerinin genel görünümü."
        sag={
          <>
            <label className="sr-only" htmlFor="analitik-donem">Dönem</label>
            <select id="analitik-donem" className={KM_GIRDI} style={{ width: '10.5rem' }} value={donem} onChange={(e) => setDonem(e.target.value as AnalitikDonem)}>
              {DONEMLER.map((d) => <option key={d.deger} value={d.deger}>{d.ad}</option>)}
            </select>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-[var(--km-ikincil)]">
              <span>Önceki dönemle karşılaştır</span>
              <button
                type="button" role="switch" aria-checked={karsilastir} onClick={() => setKarsilastir((x) => !x)}
                className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${karsilastir ? 'bg-[var(--km-vurgu)]' : 'bg-[var(--km-kenar-guclu)]'}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${karsilastir ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </label>
            <KmDugme varyant="birincil" kucuk ikon={Download} onClick={disaAktar} disabled={!veri}>Dışa aktar</KmDugme>
          </>
        }
      />

      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {!veri && !hata && <KmIskelet yukseklik="h-96" />}
      {veri && <Govde v={veri} karsilastir={karsilastir} onNavigate={onNavigate} />}
    </div>
  );
};

/* ------------------------------------------------------------------ */

const Govde: React.FC<{ v: Analitik; karsilastir: boolean; onNavigate?: (y: string) => void }> = ({ v, karsilastir, onNavigate }) => {
  const s = v.simdi;
  const o = karsilastir ? v.onceki : null;
  const tiklamaKarsilas = karsilastir && v.oncekiTiklamaGecerli;
  const tikBas = v.tiklamaOlcumBaslangici ? new Date(v.tiklamaOlcumBaslangici) : null;
  const notlar: string[] = [];
  if (karsilastir && !v.karsilastirma) notlar.push('Önceki dönem ölçüm başlangıcından önceye düşüyor; bu dönem için karşılaştırma gösterilmiyor.');
  if (tikBas && new Date(v.baslangic) < tikBas) notlar.push(`Başvuru tıklaması ve yönlendirme ${TARIH.format(tikBas)} tarihinden beri ölçülüyor; daha önceki günlerde bu sayılar yok.`);
  else if (karsilastir && v.karsilastirma && !v.oncekiTiklamaGecerli) notlar.push('Başvuru tıklaması ve yönlendirme önceki dönemde henüz ölçülmüyordu; bu iki ölçü karşılaştırılmıyor.');
  if (new Date(v.baslangic) < new Date(v.botSuzgeciBaslangici)) notlar.push('Bot süzgeci 16 Kasım 2026’dan beri çalışıyor; daha eski günlerde süzülmemiş otomatik ziyaret kalmış olabilir.');

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi ikon={Users} etiket="Tekil ziyaret" deger={sayi(s.ziyaret)} d={o && degisim(s.ziyaret, o.ziyaret)} alt="Tekil oturum" />
        <Kpi ikon={Eye} etiket="Sayfa görüntüleme" deger={sayi(s.sayfaGoruntuleme)} d={o && degisim(s.sayfaGoruntuleme, o.sayfaGoruntuleme)} alt="Toplam olay" />
        <Kpi ikon={FileText} etiket="İlan görüntüleme" deger={sayi(s.ilanGoruntuleme)} d={o && degisim(s.ilanGoruntuleme, o.ilanGoruntuleme)} alt={`${sayi(s.ilanGorenZiyaret)} ziyarette`} />
        <Kpi ikon={MousePointerClick} etiket="Başvuru tıklaması" deger={sayi(s.basvuruTiklamasi)} d={tiklamaKarsilas && o ? degisim(s.basvuruTiklamasi, o.basvuruTiklamasi) : null} alt={`${sayi(s.tiklayanZiyaret)} ziyarette`} />
        <Kpi ikon={SquareArrowOutUpRight} etiket="Yönlendirme" ust="Resmî başvuru sayfası" deger={sayi(s.yonlendirme)} d={tiklamaKarsilas && o ? degisim(s.yonlendirme, o.yonlendirme) : null} alt={`${sayi(s.yonlendirilenZiyaret)} ziyarette`} />
      </div>

      {notlar.length > 0 && (
        <KmBant ton="notr" ikon={Info}>
          <ul className="space-y-0.5">{notlar.map((n) => <li key={n}>{n}</li>)}</ul>
        </KmBant>
      )}

      {s.ziyaret === 0 ? (
        <KmBos mesaj="Bu dönemde ziyaret yok. Botlar, yönetim paneli ve yönetici hesapları sayılmıyor." />
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-3">
            <KmKart baslik={<span className="flex items-center gap-2"><Route aria-hidden className="h-4 w-4 text-[var(--km-vurgu)]" />Dönüşüm hunisi</span>}
              aciklama="Ziyaret sayısı (tekil oturum) üzerinden">
              <Huni v={v} />
            </KmKart>
            <KmKart baslik={<span className="flex items-center gap-2"><Share2 aria-hidden className="h-4 w-4 text-[var(--km-vurgu)]" />Trafik kaynakları</span>}
              aciklama="Oturumun ilk girişindeki kaynak">
              <Kaynaklar v={v} />
            </KmKart>
            <KmKart baslik={<span className="flex items-center gap-2"><MapPin aria-hidden className="h-4 w-4 text-[var(--km-vurgu)]" />Şehir dağılımı</span>}
              aciklama="3’ten az ziyaretli şehirler “Diğer şehirler” altında">
              <Sehirler v={v} />
            </KmKart>
          </div>

          <div className="grid gap-4 xl:grid-cols-5 xl:items-start">
            <KmKart className="xl:col-span-2" baslik={<span className="flex items-center gap-2"><TrendingUp aria-hidden className="h-4 w-4 text-[var(--km-vurgu)]" />Ziyaret ve ilan görüntüleme eğilimi</span>}
              aciklama={v.donem === 'bugun' ? 'Saatlik' : 'Günlük'}>
              <Egilim v={v} />
            </KmKart>
            <KmKart className="xl:col-span-3" govdeSinifi="p-0"
              baslik={<span className="flex items-center gap-2"><FileText aria-hidden className="h-4 w-4 text-[var(--km-vurgu)]" />En çok görüntülenen ilanlar</span>}
              aciklama="İlk 10 · tıklama = başvuru tıklaması · site içi = gönderilen başvuru · dönüşüm = tıklayan / ilanı gören ziyaret">
              <Ilanlar ilanlar={v.ilanlar} onNavigate={onNavigate} />
            </KmKart>
          </div>

          <KaynakPerformansi v={v} />

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Kpi ikon={Clock} etiket="Ortalama oturum" deger={sure(s.ortalamaOturumSn)} d={o && degisim(s.ortalamaOturumSn, o.ortalamaOturumSn)} alt="Birden çok olaylı oturumlar" />
            <Kpi ikon={LogOut} etiket="Hemen çıkma oranı" deger={yuzdeYaz(s.hemenCikma)} d={o && degisim(s.hemenCikma, o.hemenCikma)} ters alt="Tek sayfa görüp çıkan" />
            <Kpi ikon={Layers} etiket="Ziyaret başına sayfa" deger={s.sayfaBasina === null ? '—' : Number(s.sayfaBasina).toLocaleString('tr-TR')} d={o && degisim(s.sayfaBasina, o.sayfaBasina)} />
            <Kpi ikon={TrendingUp} etiket="Genel dönüşüm" ust="Ziyaret → başvuru tıklaması" deger={yuzdeYaz(oran(s.tiklayanZiyaret, s.ziyaret))}
              d={tiklamaKarsilas && o ? degisim(oran(s.tiklayanZiyaret, s.ziyaret), oran(o.tiklayanZiyaret, o.ziyaret)) : null} />
          </div>

          <KmBant ton="notr">
            Site içi gönderilen başvuru (bu dönem): <strong>{sayi(s.siteIciBasvuru)}</strong> · site içi başvuru formunu açan ziyaret:{' '}
            <strong>{sayi(s.siteIciBaslatan)}</strong>. Yönlendirme, ziyaretçinin şirketin resmî başvuru sayfasına gönderildiğini
            gösterir; başvurunun orada tamamlandığı ölçülemiyor. Botlar, yönetim paneli ve yönetici hesaplarının ziyaretleri sayılmıyor.
          </KmBant>
        </>
      )}
    </>
  );
};

/* ------------------------------------------------------------------ */

const Kpi: React.FC<{
  ikon: Ikon; etiket: string; ust?: string; deger: string; alt?: string;
  d: ReturnType<typeof degisim> | null | false; ters?: boolean;
}> = ({ ikon: I, etiket, ust, deger, alt, d, ters }) => {
  const yazi = d ? degisimYazisi(d) : null;
  const artis = d && d.tur === 'yuzde' ? d.deger > 0.0005 : d && d.tur === 'yeni';
  const azalis = d && d.tur === 'yuzde' && d.deger < -0.0005;
  const iyi = ters ? azalis : artis;
  const kotu = ters ? artis : azalis;
  return (
    <div className="flex min-w-0 gap-3 rounded-xl border border-[var(--km-kenar)] bg-[var(--km-yuzey)] p-4 shadow-[var(--km-golge)]">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--km-vurgu-zemin)] text-[var(--km-vurgu)]">
        <I aria-hidden className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] font-semibold leading-tight text-[var(--km-metin)]">{etiket}</p>
        {ust && <p className="text-[11px] leading-tight text-[var(--km-ikincil)]">({ust})</p>}
        <p className="mt-1.5 text-2xl font-bold tabular-nums tracking-tight text-[var(--km-metin)] sm:text-[28px]">{deger}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs">
          {yazi && (
            <span className={`inline-flex items-center gap-0.5 font-semibold ${iyi ? 'text-[var(--km-iyi)]' : kotu ? 'text-[var(--km-kritik)]' : 'text-[var(--km-ikincil)]'}`}>
              {artis && <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />}
              {azalis && <ArrowDownRight aria-hidden className="h-3.5 w-3.5" />}
              {yazi}
            </span>
          )}
          {d === null && <span className="text-[var(--km-soluk)]">karşılaştırma yok</span>}
          {alt && <span className="text-[var(--km-soluk)]">{alt}</span>}
        </p>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const HUNI_RENK = ['#1D4ED8', '#2563EB', '#3B82F6', '#60A5FA'];

const Huni: React.FC<{ v: Analitik }> = ({ v }) => {
  const adimlar = huniAdimlari(v.simdi);
  return (
    <ol className="space-y-2" aria-label="Dönüşüm hunisi">
      {adimlar.map((a, i) => {
        const genislik = 100 - i * 14;
        return (
          <li key={a.anahtar} className="grid grid-cols-[minmax(0,44%)_1fr] items-center gap-3">
            <div className="flex justify-center">
              <div
                className="flex h-11 items-center justify-center text-sm font-bold text-white"
                style={{
                  width: `${genislik}%`, background: HUNI_RENK[i],
                  clipPath: 'polygon(0 0, 100% 0, 93% 100%, 7% 100%)', borderRadius: 6,
                }}
              >
                {sayi(a.adet)}
              </div>
            </div>
            <div className="flex min-w-0 items-center justify-between gap-2 border-b border-[var(--km-kenar)] pb-1.5 last:border-0">
              <div className="min-w-0">
                <p className="text-[13px] font-medium leading-tight text-[var(--km-metin)]">{a.ad}</p>
                <p className="text-lg font-bold tabular-nums leading-tight text-[var(--km-metin)]">{sayi(a.adet)}</p>
              </div>
              <span className="shrink-0 rounded-full bg-[var(--km-yuzey-2)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--km-ikincil)]">
                {i === 0 ? '%100' : yuzdeYaz(a.oncekine)}
              </span>
            </div>
          </li>
        );
      })}
      <li className="pt-1 text-[11px] leading-snug text-[var(--km-soluk)]">
        Yüzdeler bir önceki adıma göre. Yönlendirme, resmî başvuru sayfasına gönderilen ziyaret; başvurunun tamamlandığını göstermez.
      </li>
    </ol>
  );
};

/* ------------------------------------------------------------------ */

const Kaynaklar: React.FC<{ v: Analitik }> = ({ v }) => {
  const satirlar = kaynaklariTamamla(v.kaynaklar);
  const toplam = v.simdi.ziyaret;
  const [secili, setSecili] = React.useState<string | null>(null);
  const R = 52;
  const C = 2 * Math.PI * R;
  let bas = 0;
  const dilimler = satirlar.filter((k) => k.ziyaret > 0).map((k) => {
    const pay = toplam ? k.ziyaret / toplam : 0;
    const d = { grup: k.grup, bas, uzunluk: pay * C };
    bas += pay * C;
    return d;
  });
  const sec = satirlar.find((k) => k.grup === secili);

  return (
    <div className="space-y-3">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start xl:flex-col xl:items-center 2xl:flex-row 2xl:items-start">
        <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" role="img" aria-label="Trafik kaynakları dağılımı">
          <circle cx="70" cy="70" r={R} fill="none" stroke="var(--km-yuzey-2)" strokeWidth="20" />
          {dilimler.map((d) => (
            <circle key={d.grup} cx="70" cy="70" r={R} fill="none" stroke={KAYNAK[d.grup as keyof typeof KAYNAK]?.renk ?? '#94A3B8'}
              strokeWidth={secili === d.grup ? 24 : 20} strokeDasharray={`${Math.max(d.uzunluk - 1, 0)} ${C}`} strokeDashoffset={-d.bas}
              transform="rotate(-90 70 70)" className="cursor-pointer transition-all" onClick={() => setSecili(secili === d.grup ? null : d.grup)} />
          ))}
          <text x="70" y="68" textAnchor="middle" className="fill-[var(--km-metin)] text-[22px] font-bold">{sayi(sec ? sec.ziyaret : toplam)}</text>
          <text x="70" y="86" textAnchor="middle" className="fill-[var(--km-ikincil)] text-[10px]">{sec ? kaynakAdi(sec.grup) : 'Tekil ziyaret'}</text>
        </svg>
        <ul className="w-full min-w-0 space-y-1">
          {satirlar.map((k) => (
            <li key={k.grup}>
              <button type="button" onClick={() => setSecili(secili === k.grup ? null : k.grup)}
                className={`flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-1.5 text-left text-[13px] ${secili === k.grup ? 'bg-[var(--km-vurgu-zemin)]' : 'hover:bg-[var(--km-yuzey-2)]'}`}>
                <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: KAYNAK[k.grup as keyof typeof KAYNAK]?.renk ?? '#94A3B8' }} />
                <span className="min-w-0 flex-1 truncate text-[var(--km-metin)]">{kaynakAdi(k.grup)}</span>
                <span className="font-semibold tabular-nums">{sayi(k.ziyaret)}</span>
                <span className="w-12 text-right text-xs tabular-nums text-[var(--km-ikincil)]">{yuzdeYaz(oran(k.ziyaret, toplam))}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {sec && (
        <div className="rounded-lg bg-[var(--km-yuzey-2)] p-3 text-xs">
          <p className="mb-1 font-semibold text-[var(--km-metin)]">{kaynakAdi(sec.grup)}</p>
          <p className="text-[var(--km-ikincil)]">
            {sayi(sec.ilanGoren)} ilan gören · {sayi(sec.tiklayan)} başvuru tıklayan · {sayi(sec.yonlendirilen)} yönlendirilen · dönüşüm{' '}
            {yuzdeYaz(oran(sec.tiklayan, sec.ziyaret))}
          </p>
          {sec.alanlar.length > 0 && (
            <p className="mt-1 text-[var(--km-soluk)]">Gelen adresler: {sec.alanlar.map((a) => `${a.ad} (${a.ziyaret})`).join(', ')}</p>
          )}
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */

const Sehirler: React.FC<{ v: Analitik }> = ({ v }) => {
  const [tumu, setTumu] = React.useState(false);
  const toplam = v.simdi.ziyaret;
  const enBuyuk = Math.max(...v.sehirler.map((x) => x.ziyaret), 1);
  const gorunen = tumu ? v.sehirler : v.sehirler.slice(0, 6);
  const tr = v.ulkeler.find((u) => u.ad === 'Türkiye')?.ziyaret ?? 0;
  return (
    <div className="space-y-3">
      <ul className="space-y-2.5">
        {gorunen.map((c) => (
          <li key={c.ad} className="grid grid-cols-[minmax(0,7rem)_1fr_auto] items-center gap-3 text-[13px]">
            <span className={`truncate ${c.birlesik || c.ad === 'Bilinmiyor' ? 'text-[var(--km-ikincil)]' : 'text-[var(--km-metin)]'}`}>{c.ad}</span>
            <span className="h-1.5 overflow-hidden rounded-full bg-[var(--km-yuzey-2)]">
              <span className="block h-full rounded-full bg-[var(--km-vurgu)]" style={{ width: `${(c.ziyaret / enBuyuk) * 100}%` }} />
            </span>
            <span className="whitespace-nowrap text-right tabular-nums">
              <strong>{sayi(c.ziyaret)}</strong>
              <span className="ml-2 text-xs text-[var(--km-ikincil)]">{yuzdeYaz(oran(c.ziyaret, toplam))}</span>
              <span className="block text-[11px] text-[var(--km-soluk)]">{sayi(c.tiklayan)} tıklama · {yuzdeYaz(oran(c.tiklayan, c.ziyaret))}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--km-ikincil)]">
        <span>Türkiye’den: {yuzdeYaz(oran(tr, toplam))}</span>
        {v.sehirler.length > 6 && (
          <button type="button" onClick={() => setTumu((x) => !x)} className="min-h-9 cursor-pointer font-semibold text-[var(--km-vurgu)]">
            {tumu ? 'Daha az göster' : `Tümü (${v.sehirler.length})`}
          </button>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const Egilim: React.FC<{ v: Analitik }> = ({ v }) => {
  const veri = v.egilim;
  const [secili, setSecili] = React.useState<number | null>(null);
  if (!veri.length) return <KmBos mesaj="Veri yok" />;
  const G = 560; const Y = 220; const ust = 14; const alt = 26; const sol = 30;
  const enBuyuk = Math.max(...veri.map((n) => Math.max(n.ziyaret, n.ilanGoruntuleme)), 1);
  const olcek = Math.ceil(enBuyuk / 4) * 4 || 4;
  const x = (i: number) => (veri.length === 1 ? (G + sol) / 2 : sol + 8 + (i * (G - sol - 16)) / (veri.length - 1));
  const y = (d: number) => ust + (1 - d / olcek) * (Y - ust - alt);
  const yol = (k: 'ziyaret' | 'ilanGoruntuleme') => veri.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(n[k]).toFixed(1)}`).join(' ');
  const adim = Math.max(1, Math.ceil(veri.length / 7));
  const sec = secili !== null ? veri[secili] : veri[veri.length - 1];
  const topZ = veri.reduce((t, n) => t + n.ziyaret, 0);
  const topI = veri.reduce((t, n) => t + n.ilanGoruntuleme, 0);

  return (
    <figure className="space-y-2">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#1D4ED8]" />Tekil ziyaret <strong className="tabular-nums">{sayi(topZ)}</strong></span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#93C5FD]" />İlan görüntüleme <strong className="tabular-nums">{sayi(topI)}</strong></span>
      </div>
      <svg viewBox={`0 0 ${G} ${Y}`} className="h-52 w-full" role="img" aria-label="Ziyaret ve ilan görüntüleme eğilimi">
        {[0, 1, 2, 3, 4].map((k) => (
          <g key={k}>
            <line x1={sol} x2={G} y1={y((olcek / 4) * k)} y2={y((olcek / 4) * k)} stroke="var(--km-grafik-izgara)" />
            <text x={sol - 6} y={y((olcek / 4) * k) + 3} textAnchor="end" className="fill-[var(--km-soluk)] text-[10px]">{(olcek / 4) * k}</text>
          </g>
        ))}
        <path d={`${yol('ilanGoruntuleme')} L${x(veri.length - 1)},${Y - alt} L${x(0)},${Y - alt} Z`} fill="#93C5FD" opacity="0.18" />
        <path d={yol('ilanGoruntuleme')} fill="none" stroke="#93C5FD" strokeWidth="2.5" />
        <path d={yol('ziyaret')} fill="none" stroke="#1D4ED8" strokeWidth="2.5" />
        {veri.map((n, i) => (
          <g key={n.etiket + i}>
            {(i % adim === 0 || i === veri.length - 1) && (
              <text x={x(i)} y={Y - 8} textAnchor="middle" className="fill-[var(--km-soluk)] text-[10px]">{n.etiket}</text>
            )}
            <circle cx={x(i)} cy={y(n.ziyaret)} r={secili === i ? 5 : 3} fill="#1D4ED8" />
            <circle cx={x(i)} cy={y(n.ilanGoruntuleme)} r={secili === i ? 5 : 3} fill="#93C5FD" />
            <rect x={x(i) - (G / veri.length) / 2} y={0} width={G / veri.length} height={Y} fill="transparent"
              className="cursor-pointer" onClick={() => setSecili(i)} onMouseEnter={() => setSecili(i)}>
              <title>{`${n.etiket}: ${n.ziyaret} ziyaret, ${n.ilanGoruntuleme} ilan görüntüleme`}</title>
            </rect>
          </g>
        ))}
      </svg>
      <figcaption className="text-xs text-[var(--km-ikincil)]">
        <strong className="text-[var(--km-metin)]">{sec.etiket}</strong>: {sayi(sec.ziyaret)} ziyaret · {sayi(sec.ilanGoruntuleme)} ilan görüntüleme
        <span className="text-[var(--km-soluk)]"> (bir güne/saate dokununca değişir)</span>
      </figcaption>
    </figure>
  );
};

/* ------------------------------------------------------------------ */

const Ilanlar: React.FC<{ ilanlar: AnalitikIlan[]; onNavigate?: (y: string) => void }> = ({ ilanlar, onNavigate }) => {
  if (!ilanlar.length) return <div className="p-4"><KmBos mesaj="Bu dönemde ilan görüntülemesi yok." /></div>;
  const sutunlar: KmSutun<AnalitikIlan>[] = [
    {
      baslik: 'İlan', ana: true,
      hucre: (i) => (
        <span className="block min-w-0">
          <a href={i.yol} onClick={(e) => { if (!onNavigate || e.metaKey || e.ctrlKey || e.button !== 0) return; e.preventDefault(); onNavigate(i.yol); }}
            className="font-semibold text-[var(--km-metin)] hover:text-[var(--km-vurgu)] hover:underline">{i.baslik}</a>
          <span className="block text-xs text-[var(--km-ikincil)]">{i.sirket ?? '—'}{i.disBasvuru === false ? ' · site içi başvuru' : i.disBasvuru ? ' · resmî sayfadan başvuru' : ''}</span>
        </span>
      ),
    },
    { baslik: 'Görüntüleme', sag: true, hucre: (i) => <span className="tabular-nums">{sayi(i.goruntuleme)}</span> },
    { baslik: 'Tıklama', sag: true, hucre: (i) => <span className="tabular-nums">{sayi(i.tiklama)}</span> },
    { baslik: 'Yönlendirme', sag: true, hucre: (i) => <span className="tabular-nums">{sayi(i.yonlendirme)}</span> },
    { baslik: 'Site içi', sag: true, hucre: (i) => <span className="tabular-nums">{i.disBasvuru ? '—' : sayi(i.siteIciBasvuru)}</span> },
    {
      baslik: 'Dönüşüm', sag: true, ust: true,
      hucre: (i) => {
        const o = oran(i.tiklayan, i.goren);
        return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${o ? 'bg-[var(--km-iyi-zemin)] text-[var(--km-iyi)]' : 'bg-[var(--km-yuzey-2)] text-[var(--km-ikincil)]'}`}>{yuzdeYaz(o)}</span>;
      },
    },
  ];
  return <KmTablo satirlar={ilanlar} sutunlar={sutunlar} anahtar={(i) => i.yol} minGenislik={600} etiket="En çok görüntülenen ilanlar" />;
};

/* ------------------------------------------------------------------ */

const KaynakPerformansi: React.FC<{ v: Analitik }> = ({ v }) => {
  const satirlar = kaynaklariTamamla(v.kaynaklar);
  type S = (typeof satirlar)[number];
  const sutunlar: KmSutun<S>[] = [
    {
      baslik: 'Kaynak', ana: true,
      hucre: (k) => (
        <span className="flex items-center gap-2 font-semibold">
          <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: KAYNAK[k.grup as keyof typeof KAYNAK]?.renk ?? '#94A3B8' }} />
          {kaynakAdi(k.grup)}
        </span>
      ),
    },
    { baslik: 'Ziyaret', sag: true, hucre: (k) => <span className="tabular-nums">{sayi(k.ziyaret)}</span> },
    { baslik: 'İlan gören', sag: true, hucre: (k) => <span className="tabular-nums">{sayi(k.ilanGoren)} <span className="text-xs text-[var(--km-soluk)]">{yuzdeYaz(oran(k.ilanGoren, k.ziyaret))}</span></span> },
    { baslik: 'Başvuru tıklayan', sag: true, hucre: (k) => <span className="tabular-nums">{sayi(k.tiklayan)}</span> },
    { baslik: 'Yönlendirilen', sag: true, hucre: (k) => <span className="tabular-nums">{sayi(k.yonlendirilen)}</span> },
    {
      baslik: 'Dönüşüm', sag: true, ust: true,
      hucre: (k) => <span className="rounded-full bg-[var(--km-vurgu-zemin)] px-2 py-0.5 text-xs font-semibold tabular-nums text-[var(--km-vurgu)]">{yuzdeYaz(oran(k.tiklayan, k.ziyaret))}</span>,
    },
  ];
  return (
    <KmKart govdeSinifi="p-0" baslik="Kaynaklara göre başvuru performansı" aciklama="Dönüşüm = başvuru tıklayan ziyaret / ziyaret">
      <KmTablo satirlar={satirlar} sutunlar={sutunlar} anahtar={(k) => k.grup} minGenislik={640} etiket="Kaynaklara göre performans" />
    </KmKart>
  );
};
