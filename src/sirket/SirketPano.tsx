import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Eye,
  FilePen,
  Inbox,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';
import { ODAK_HALKASI } from '../lib/renk-token';
import { ilanTakvimi, kalanMetni, takvimParcalari, yapilacaklar } from '../lib/sirket-pano.mjs';
import { uzatilmisTarih } from '../lib/ilan-uzatma.mjs';
import { tarihMetni } from '../lib/tarih.mjs';
import { oranMetni } from '../lib/ilan-istatistik.mjs';

/**
 * ŞİRKET PANOSU PARÇALARI — ÖĞRENCİ ANA SAYFASININ İŞVEREN KARŞILIĞI
 * (30 Aralık 2026, kullanıcı isteği: "öğrenci hesabından esinlenerek şirket
 * hesaplarının arayüzünü değiştir geliştir")
 *
 * Öğrencinin masaüstü ana sayfası (AnaSayfaVitrini): solda mavi vitrin,
 * altında renkli sayılı kategori kartları; sağda "Senin için" ve "Kariyer
 * Takvimi". Şirketin İlanlar ekranı aynı iskelete oturuyor:
 *
 *   SirketKarsilama     mavi karşılama kartı (vitrinin yerinde), sayfanın h1'i
 *   SirketOzetKartlari  renkli sayaç kartları (kategori kartlarının dili)
 *   SirketYapilacaklar  "Senin için"in karşılığı: elini bekleyen işler
 *   IlanTakvimi         "Kariyer Takvimi"nin karşılığı: ilanlarının son günleri
 *
 * YALNIZ GENİŞ EKRAN (lg ve üstü). Telefon görünümü değişmedi; çağıran
 * bu parçaları `hidden lg:*` sarmalayıcıda çiziyor.
 *
 * Her sayı gerçek veriden (sirket-pano.mjs, sirket-ozeti.mjs); sayısı
 * bilinmeyen kart çizilmiyor, uydurma yok.
 */

export const PANO_KART = 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm';

function git(onNavigate: (yol: string) => void, yol: string) {
  return (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
}

/* ------------------------------------------------------------------ */
/* Karşılama                                                           */
/* ------------------------------------------------------------------ */

export const SirketKarsilama: React.FC<{
  sirketAdi: string | null;
  ilanSayisi: number;
  yeniBasvuru: number;
  /** Başvuru kartlarını görebilen kademe mi (doğrulanmış şirket). */
  kartAcik: boolean;
  toplamBasvuru: number;
  onNavigate: (yol: string) => void;
}> = ({ sirketAdi, ilanSayisi, yeniBasvuru, kartAcik, toplamBasvuru, onNavigate }) => {
  const cumle =
    ilanSayisi === 0
      ? 'İlk staj ilanını oluştur; başvurular doğrudan bu panele düşsün.'
      : yeniBasvuru > 0
        ? `${yeniBasvuru} yeni başvuru incelenmeyi bekliyor.`
        : 'İlanlarını, başvurularını ve son başvuru günlerini tek ekranda yönet.';
  return (
    <section
      aria-labelledby="sirket-karsilama-baslik"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1E40AF] via-[#2563EB] to-[#4F46E5] p-6 text-white shadow-sm xl:p-7"
    >
      {/* Süs: yumuşak daireler ve sağda üst üste iki mini kart. Ekran okuyucuya kapalı. */}
      <span aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10" />
      <span aria-hidden className="pointer-events-none absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-white/5" />
      <div aria-hidden className="pointer-events-none absolute right-8 top-1/2 hidden -translate-y-1/2 xl:block">
        <div className="w-56 rotate-3 rounded-2xl bg-white/95 p-3 text-slate-900 shadow-xl">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-700">
              <Briefcase className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block h-2.5 w-28 rounded bg-slate-200" />
              <span className="mt-1.5 block h-2 w-16 rounded bg-slate-100" />
            </span>
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            <span className="h-6 w-6 rounded-full bg-amber-200 ring-2 ring-white" />
            <span className="-ml-2.5 h-6 w-6 rounded-full bg-emerald-200 ring-2 ring-white" />
            <span className="-ml-2.5 h-6 w-6 rounded-full bg-violet-200 ring-2 ring-white" />
            <span className="ml-auto rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">Yeni başvuru</span>
          </div>
        </div>
        <div className="-mt-3 ml-10 w-48 -rotate-2 rounded-2xl bg-white/90 p-3 shadow-xl">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-rose-50 text-rose-600">
              <CalendarClock className="h-4 w-4" />
            </span>
            <span className="block h-2.5 w-24 rounded bg-slate-200" />
          </div>
        </div>
      </div>

      <div className="relative max-w-xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold ring-1 ring-white/25">
          <Building2 className="h-3.5 w-3.5" aria-hidden />
          {sirketAdi ? `${sirketAdi} · İşveren paneli` : 'İşveren paneli'}
        </span>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 id="sirket-karsilama-baslik" className="text-3xl font-extrabold tracking-tight xl:text-4xl">
            İlanlarım
          </h1>
          {ilanSayisi > 0 && (
            <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-bold ring-1 ring-white/30">
              {ilanSayisi} ilan
            </span>
          )}
        </div>
        <p className="mt-2 text-[15px] leading-relaxed text-blue-50">{cumle}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('/sirket/ilan/yeni')}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-white px-4 text-sm font-extrabold text-blue-700 shadow-sm transition hover:bg-blue-50 ${ODAK_HALKASI}`}
          >
            <Plus className="h-4 w-4" aria-hidden />
            {ilanSayisi === 0 ? 'İlk ilanını oluştur' : 'İlan oluştur'}
          </button>
          {kartAcik && toplamBasvuru > 0 ? (
            <button
              type="button"
              onClick={() => onNavigate('/sirket/basvuranlar')}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-white/60 px-4 text-sm font-bold text-white transition hover:bg-white/10 ${ODAK_HALKASI}`}
            >
              <Users className="h-4 w-4" aria-hidden />
              Başvuruları incele
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/sirket/adaylar')}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-white/60 px-4 text-sm font-bold text-white transition hover:bg-white/10 ${ODAK_HALKASI}`}
            >
              <Users className="h-4 w-4" aria-hidden />
              Adayları keşfet
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Renkli sayaç kartları                                               */
/* ------------------------------------------------------------------ */

type OzetKarti = {
  anahtar: string;
  etiket: string;
  deger: string;
  birim: string;
  ikon: React.ComponentType<{ className?: string }>;
  kutu: string;
  renk: string;
  yol?: string;
};

export const SirketOzetKartlari: React.FC<{
  ozet: {
    yayinda: number;
    basvuru: number;
    sonYediGun: number | null;
    donusum: number | null;
    enCok: { id: string; baslik: string; basvuru: number } | null;
  };
  /** Kart görülemiyorsa null: yeni başvuru sayısı bilinmiyor, kart çizilmiyor. */
  yeniBasvuru: number | null;
  onNavigate: (yol: string) => void;
}> = ({ ozet, yeniBasvuru, onNavigate }) => {
  const kartlar: OzetKarti[] = [
    { anahtar: 'yayinda', etiket: 'Yayındaki ilan', deger: String(ozet.yayinda), birim: 'ilan', ikon: Briefcase, kutu: 'border-blue-200 bg-blue-50 hover:border-blue-300', renk: 'text-blue-700' },
    { anahtar: 'basvuru', etiket: 'Toplam başvuru', deger: String(ozet.basvuru), birim: 'başvuru', ikon: Users, kutu: 'border-emerald-200 bg-emerald-50 hover:border-emerald-300', renk: 'text-emerald-700', yol: '/sirket/basvuranlar' },
    ...(yeniBasvuru !== null
      ? [{ anahtar: 'yeni', etiket: 'Yeni başvuru', deger: String(yeniBasvuru), birim: 'bekliyor', ikon: Inbox, kutu: 'border-amber-200 bg-amber-50 hover:border-amber-300', renk: 'text-amber-700', yol: '/sirket/basvuranlar' }]
      : []),
    ...(ozet.sonYediGun !== null
      ? [{ anahtar: 'ziyaret', etiket: 'Son 7 gün', deger: String(ozet.sonYediGun), birim: 'ziyaret', ikon: Eye, kutu: 'border-violet-200 bg-violet-50 hover:border-violet-300', renk: 'text-violet-700' }]
      : []),
    ...(ozet.donusum !== null
      ? [{ anahtar: 'donusum', etiket: 'Dönüşüm', deger: oranMetni(ozet.donusum), birim: 'başvuru/ziyaret', ikon: TrendingUp, kutu: 'border-cyan-200 bg-cyan-50 hover:border-cyan-300', renk: 'text-cyan-700' }]
      : []),
  ];
  return (
    <div className="space-y-2">
      <section aria-label="İlan özeti" className={`grid gap-3 ${kartlar.length >= 5 ? 'grid-cols-3 xl:grid-cols-5' : kartlar.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {kartlar.map(({ anahtar, etiket, deger, birim, ikon: Ikon, kutu, renk, yol }) => {
          const ic = (
            <>
              <span className={`grid h-[42px] w-[42px] shrink-0 place-items-center rounded-lg bg-white ${renk}`}>
                <Ikon className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-bold leading-snug text-slate-900">{etiket}</span>
                <span className="flex items-baseline gap-1 whitespace-nowrap text-[11px] text-slate-600">
                  <span className={`text-lg font-extrabold leading-6 tabular-nums ${renk}`}>{deger}</span> {birim}
                  {yol && <ArrowRight className={`h-3.5 w-3.5 shrink-0 self-center transition group-hover:translate-x-0.5 ${renk}`} aria-hidden />}
                </span>
              </span>
            </>
          );
          const sinif = `group flex items-center gap-2.5 rounded-xl border px-2.5 py-2.5 shadow-sm transition ${kutu}`;
          return yol ? (
            <a key={anahtar} href={yol} onClick={git(onNavigate, yol)} className={`${sinif} hover:shadow-md ${ODAK_HALKASI}`}>
              {ic}
            </a>
          ) : (
            <div key={anahtar} className={sinif}>
              {ic}
            </div>
          );
        })}
      </section>
      {ozet.enCok && (
        <p className="flex min-w-0 items-center gap-1.5 px-1 text-sm text-slate-600">
          <Trophy className="h-4 w-4 shrink-0 text-amber-600" aria-hidden />
          En çok başvuru alan:
          <a
            href={`/sirket/basvuranlar?ilan=${encodeURIComponent(ozet.enCok.id)}`}
            onClick={git(onNavigate, `/sirket/basvuranlar?ilan=${encodeURIComponent(ozet.enCok.id)}`)}
            className={`min-w-0 truncate font-bold text-slate-900 underline-offset-2 hover:underline ${ODAK_HALKASI}`}
          >
            {ozet.enCok.baslik} ({ozet.enCok.basvuru})
          </a>
        </p>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Yapılacaklar ("Senin için"in karşılığı)                             */
/* ------------------------------------------------------------------ */

const YAPILACAK_GORUNUMU: Record<string, { ikon: React.ComponentType<{ className?: string }>; kutu: string; alt: string }> = {
  basvuru: { ikon: Inbox, kutu: 'bg-amber-50 text-amber-700', alt: 'text-amber-700' },
  duzeltme: { ikon: AlertCircle, kutu: 'bg-rose-50 text-rose-600', alt: 'text-rose-700' },
  bitiyor: { ikon: CalendarClock, kutu: 'bg-rose-50 text-rose-600', alt: 'text-rose-700' },
  taslak: { ikon: FilePen, kutu: 'bg-slate-100 text-slate-600', alt: 'text-slate-600' },
  profil: { ikon: Building2, kutu: 'bg-blue-50 text-blue-700', alt: 'text-slate-600' },
  dogrulama: { ikon: ShieldCheck, kutu: 'bg-blue-50 text-blue-700', alt: 'text-slate-600' },
};

export const SirketYapilacaklar: React.FC<{
  ilanlar: Record<string, unknown>[];
  /** Kart görülemiyorsa null. */
  basvurular: { ilanId: string | null; durum: string }[] | null;
  eksikler: string[];
  dogrulandi: boolean;
  simdi?: Date;
  onNavigate: (yol: string) => void;
}> = ({ ilanlar, basvurular, eksikler, dogrulandi, simdi, onNavigate }) => {
  const satirlar = yapilacaklar({ ilanlar, basvurular, eksikler, dogrulandi, simdi }).slice(0, 5);
  return (
    <section aria-labelledby="sirket-yapilacaklar" className={PANO_KART}>
      <h2 id="sirket-yapilacaklar" className="flex items-center gap-2 text-base font-bold text-slate-900">
        <Sparkles className="h-4.5 w-4.5 text-blue-600" aria-hidden />
        Yapılacaklar
      </h2>
      {satirlar.length === 0 ? (
        <p className="mt-3 flex items-center gap-3 rounded-lg py-2 text-sm text-slate-700">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" aria-hidden />
          </span>
          Her şey yolunda; bekleyen bir işin yok.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100">
          {satirlar.map((s) => {
            const { ikon: Ikon, kutu, alt } = YAPILACAK_GORUNUMU[s.tur] ?? YAPILACAK_GORUNUMU.profil;
            return (
              <li key={s.anahtar}>
                <a
                  href={s.yol}
                  onClick={git(onNavigate, s.yol)}
                  className={`-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-50 ${ODAK_HALKASI}`}
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${kutu}`}>
                    <Ikon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-900">{s.baslik}</span>
                    <span className={`mt-0.5 block truncate text-[13px] leading-4 ${alt}`}>{s.alt}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* İlan Takvimi ("Kariyer Takvimi"nin karşılığı)                       */
/* ------------------------------------------------------------------ */

/**
 * Yayındaki ilanların yaklaşan son başvuru günleri. Son günü yakın (3
 * gün ve altı) satır öğrenci takvimindeki gibi kırmızı; yanında tek
 * dokunuşla "30 gün uzat" (kartın taşma menüsündeki aynı işlem:
 * `onSonBasvuruUzat`, verilmezse düğme yok). İlan yoksa kutu çizilmiyor.
 */
export const IlanTakvimi: React.FC<{
  ilanlar: Record<string, unknown>[];
  simdi?: Date;
  onNavigate: (yol: string) => void;
  onSonBasvuruUzat?: (id: string, tarih: string) => Promise<void>;
}> = ({ ilanlar, simdi, onNavigate, onSonBasvuruUzat }) => {
  const satirlar = ilanTakvimi(ilanlar, simdi).slice(0, 6);
  const [islem, setIslem] = React.useState<string | null>(null);
  const [sonuc, setSonuc] = React.useState<{ metin: string; hata: boolean } | null>(null);
  if (satirlar.length === 0) return null;
  return (
    <section aria-labelledby="sirket-ilan-takvimi" className={PANO_KART}>
      <h2 id="sirket-ilan-takvimi" className="flex items-center gap-2 text-base font-bold text-slate-900">
        <CalendarClock className="h-4.5 w-4.5 text-rose-600" aria-hidden />
        İlan Takvimi
      </h2>
      <p className="mt-0.5 text-xs text-slate-500">Yayındaki ilanlarının son başvuru günleri</p>
      <ul className="mt-3 flex flex-col gap-1">
        {satirlar.map((s) => {
          const p = takvimParcalari(s.tarih);
          const yeniTarih = onSonBasvuruUzat ? uzatilmisTarih(s.tarih, simdi) : null;
          return (
            <li key={s.id} className={`-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 ${s.acil ? 'bg-rose-50' : ''}`}>
              {p && (
                <span className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl ${s.acil ? 'bg-rose-600 text-white' : 'bg-blue-50 text-blue-700'}`}>
                  <span className="text-base font-extrabold leading-none">{p.gun}</span>
                  <span className="mt-0.5 text-[10px] font-semibold uppercase">{p.ay}</span>
                </span>
              )}
              <span className="min-w-0 flex-1">
                <a
                  href={`/sirket/ilan/${s.id}/duzenle`}
                  onClick={git(onNavigate, `/sirket/ilan/${s.id}/duzenle`)}
                  className={`line-clamp-2 text-sm font-semibold text-slate-900 hover:text-blue-700 ${ODAK_HALKASI}`}
                >
                  {s.baslik}
                </a>
                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                  <span className={s.acil ? 'font-bold text-rose-700' : ''}>{kalanMetni(s.kalan)}</span>
                  <span aria-hidden>·</span>
                  <span>{s.basvuru} başvuru</span>
                </span>
              </span>
              {s.acil && yeniTarih && onSonBasvuruUzat && (
                <button
                  type="button"
                  disabled={islem !== null}
                  aria-busy={islem === s.id}
                  title={`Son başvuruyu ${tarihMetni(yeniTarih)} yap`}
                  onClick={async () => {
                    setIslem(s.id);
                    setSonuc(null);
                    try {
                      await onSonBasvuruUzat(s.id, yeniTarih);
                      setSonuc({ metin: `“${s.baslik}” için son başvuru ${tarihMetni(yeniTarih)} oldu.`, hata: false });
                    } catch (h) {
                      setSonuc({ metin: h instanceof Error ? h.message : 'Son başvuru uzatılamadı.', hata: true });
                    } finally {
                      setIslem(null);
                    }
                  }}
                  className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50 ${ODAK_HALKASI}`}
                >
                  <CalendarPlus className="h-3.5 w-3.5" aria-hidden />
                  {islem === s.id ? 'Uzatılıyor…' : '30 gün uzat'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {sonuc && (
        <p role={sonuc.hata ? 'alert' : 'status'} className={`mt-2 text-xs font-semibold ${sonuc.hata ? 'text-rose-700' : 'text-emerald-700'}`}>
          {sonuc.metin}
        </p>
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Sayfa başlığı (Başvurular, Adaylar, Rehber)                          */
/* ------------------------------------------------------------------ */

/**
 * Öğrenci tarafındaki "Kariyerini Geliştir" kartlarının açık mavi
 * degradesi, simge kutusu ve büyük başlık. YALNIZ GENİŞ EKRANDA kutu:
 * telefonda sınıflar `lg:` önekli, başlık eskisi gibi düz duruyor.
 */
export const SirketSayfaBasligi: React.FC<{
  ikon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  /** Sağdaki eylemler (ör. İlan oluştur). */
  eylemler?: React.ReactNode;
}> = ({ ikon: Ikon, children, eylemler }) => (
  <div className="lg:relative lg:flex lg:items-center lg:gap-4 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-blue-100 lg:bg-gradient-to-br lg:from-blue-50 lg:via-white lg:to-indigo-50 lg:px-5 lg:py-4 lg:shadow-sm">
    <span aria-hidden className="hidden h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-blue-700 shadow-sm ring-1 ring-blue-100 lg:grid">
      <Ikon className="h-6 w-6" />
    </span>
    <div className="min-w-0 lg:flex-1">{children}</div>
    {eylemler && <div className="hidden shrink-0 lg:block">{eylemler}</div>}
  </div>
);

