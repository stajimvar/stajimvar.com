import React from 'react';
import { ChevronDown, Compass, FileText, Link2, Users } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  alanPaylasimSayilari,
  alanUyeleri,
  bolumunMeslekiAlani,
  iliskiliAlanlar,
  istekAtilabilenler,
  type AlanUyesi,
  type IliskiliAlan,
  type MeslekiAlan,
} from '../../lib/queries/mesleki-alan';
import { KisiListesi } from './KullaniciArama';

/**
 * MESLEKİ ALAN PARÇALARI — Topluluk'un 45 alanlı görünümü (Faz C, 8 Aralık 2026)
 *
 * Her sayı veritabanından: üye = yayındaki öğrenci profili (görebildiğin
 * kadarı), paylaşım = görebildiğin yayındaki paylaşım (sunucu sayıyor),
 * ilişkili alan = 84 ilişkiden bu alana düşenler. Veri gelmezse sayı
 * yerine "alınamadı" yazıyor; tahmin ya da örnek sayı yok.
 */

export type AlanDurumu = 'yukleniyor' | 'hazir' | 'hata';

export interface MeslekiAlanVerisi {
  durum: AlanDurumu;
  alan: MeslekiAlan | null;
  iliskiler: IliskiliAlan[];
  uyeler: Map<string, AlanUyesi[]>;
  paylasim: { toplam: number; son30: number } | null;
  oneriAyni: AlanUyesi[];
  oneriIliskili: (AlanUyesi & { alanAdi: string })[];
}

const BOS: MeslekiAlanVerisi = {
  durum: 'yukleniyor',
  alan: null,
  iliskiler: [],
  uyeler: new Map(),
  paylasim: null,
  oneriAyni: [],
  oneriIliskili: [],
};

/**
 * Kullanıcının alanı ve çevresi. `haric`: öneriden çıkarılacak kişiler
 * (kendin, bağlantıların, bekleyen isteklerin). `bolumId` undefined iken
 * (profil henüz okunmadı) istek atılmıyor.
 */
export function useMeslekiAlan(
  kullaniciId: string | null,
  bolumId: string | null | undefined,
  haric: Set<string> | null,
): MeslekiAlanVerisi {
  const [veri, setVeri] = React.useState<MeslekiAlanVerisi>(BOS);
  const haricAnahtari = haric ? [...haric].sort().join(',') : null;

  React.useEffect(() => {
    if (!kullaniciId || bolumId === undefined || haric === null) return;
    let iptal = false;
    setVeri(BOS);
    (async () => {
      try {
        const alan = await bolumunMeslekiAlani(bolumId);
        if (!alan) {
          if (!iptal) setVeri({ ...BOS, durum: 'hazir' });
          return;
        }
        const iliskiler = await iliskiliAlanlar(alan.id);
        const uyeler = await alanUyeleri([alan.id, ...iliskiler.map((i) => i.id)]);
        const benimkiler = uyeler.get(alan.id) ?? [];
        const paylasim = await alanPaylasimSayilari(benimkiler.map((u) => u.profilId)).catch(() => null);
        if (iptal) return;
        setVeri({ durum: 'hazir', alan, iliskiler, uyeler, paylasim, oneriAyni: [], oneriIliskili: [] });

        /* Öneriler sonradan: her aday sunucu kuralına soruluyor. */
        const oneriAyni = await istekAtilabilenler(benimkiler, haric, 5);
        const alanAdi = new Map(iliskiler.map((i) => [i.id, i.ad]));
        const iliskiliAdaylar = iliskiler.flatMap((i) => (uyeler.get(i.id) ?? []).map((u) => ({ ...u, alanAdi: alanAdi.get(i.id) ?? '' })));
        const secilen = await istekAtilabilenler(iliskiliAdaylar, haric, 5);
        if (iptal) return;
        setVeri((v) => ({
          ...v,
          oneriAyni,
          oneriIliskili: secilen.map((s) => ({ ...s, alanAdi: (s as AlanUyesi & { alanAdi: string }).alanAdi })),
        }));
      } catch {
        if (!iptal) setVeri({ ...BOS, durum: 'hata' });
      }
    })();
    return () => {
      iptal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kullaniciId, bolumId, haricAnahtari]);

  return veri;
}

function gitme(onNavigate: (yol: string) => void, yol: string) {
  return (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
}

const sayiBicimi = new Intl.NumberFormat('tr-TR');

const Istatistik: React.FC<{ ikon: React.ReactNode; deger: string; etiket: string }> = ({ ikon, deger, etiket }) => (
  <div className="flex min-w-0 items-center gap-2.5 rounded-xl bg-white/70 px-3 py-2.5 ring-1 ring-blue-100">
    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600/10 text-blue-700">
      {ikon}
    </span>
    <span className="min-w-0">
      <span className="block text-base font-extrabold leading-5 text-slate-900">{deger}</span>
      <span className="block truncate text-[11px] font-semibold text-slate-600">{etiket}</span>
    </span>
  </div>
);

/**
 * Orta sütunun başı: kullanıcının mesleki alanı ve gerçek sayılar.
 * Telefonda Alanım / Keşfet bağlantıları da burada (sol menü yalnız geniş ekranda).
 */
export const MeslekiAlanKarti: React.FC<{
  veri: MeslekiAlanVerisi;
  bolumVar: boolean;
  onNavigate: (yol: string) => void;
}> = ({ veri, bolumVar, onNavigate }) => {
  if (veri.durum === 'yukleniyor') {
    return <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-blue-50/70" />;
  }
  if (veri.durum === 'hata') {
    return (
      <div role="alert" className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
        Mesleki alan bilgin şu anda alınamadı. Akış etkilenmedi.
      </div>
    );
  }
  if (!veri.alan) {
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <h2 className="text-base font-extrabold text-slate-900">Mesleki alanın henüz belirlenmedi</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-700">
          {bolumVar
            ? 'Bölümün henüz bir mesleki alana bağlı değil. Bu sürede akışında kendi paylaşımların, takip ettiğin şirketler ve StajımVar duyuruları görünür.'
            : 'Mesleki alanın bölümünden belirlenir. Profilinde bölümünü seçtiğinde alanındaki öğrencilerle buluşursun.'}
        </p>
        {!bolumVar && (
          <a
            href="/cv"
            onClick={gitme(onNavigate, '/cv')}
            className={`mt-3 inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
          >
            Bölümümü seç
          </a>
        )}
      </section>
    );
  }
  const uyeSayisi = veri.uyeler.get(veri.alan.id)?.length ?? 0;
  return (
    <section
      aria-labelledby="mesleki-alan-baslik"
      className="overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-blue-50/60 p-4 sm:p-5"
    >
      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Mesleki alanın</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id="mesleki-alan-baslik" className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
          {veri.alan.ad}
        </h2>
        <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
          {veri.alan.ustKategoriAdi}
        </span>
      </div>
      {veri.alan.kapsam && <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{veri.alan.kapsam}</p>}
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Istatistik ikon={<Users className="h-4 w-4" />} deger={sayiBicimi.format(uyeSayisi)} etiket="öğrenci (yayında profil)" />
        <Istatistik
          ikon={<FileText className="h-4 w-4" />}
          deger={veri.paylasim ? sayiBicimi.format(veri.paylasim.toplam) : '—'}
          etiket={veri.paylasim ? `paylaşım · son 30 gün ${sayiBicimi.format(veri.paylasim.son30)}` : 'paylaşım sayısı alınamadı'}
        />
        <Istatistik ikon={<Link2 className="h-4 w-4" />} deger={sayiBicimi.format(veri.iliskiler.length)} etiket="ilişkili alan" />
      </div>
      <div className="mt-3 flex gap-2 lg:hidden">
        <a
          href="/agim/alanim"
          onClick={gitme(onNavigate, '/agim/alanim')}
          className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-blue-200 bg-white px-3 text-sm font-bold text-blue-700 ${ODAK_HALKASI}`}
        >
          Alanım
        </a>
        <a
          href="/agim/kesfet"
          onClick={gitme(onNavigate, '/agim/kesfet')}
          className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-blue-200 bg-white px-3 text-sm font-bold text-blue-700 ${ODAK_HALKASI}`}
        >
          Keşfet
        </a>
      </div>
    </section>
  );
};

/** Alanım: alanındaki yayındaki öğrenciler (tamamı). */
export const AlanimUyeleri: React.FC<{ veri: MeslekiAlanVerisi; benId: string; onNavigate: (yol: string) => void }> = ({
  veri,
  benId,
  onNavigate,
}) => {
  if (veri.durum !== 'hazir' || !veri.alan) return null;
  const uyeler = (veri.uyeler.get(veri.alan.id) ?? []).filter((u) => u.profilId !== benId);
  return (
    <section aria-labelledby="alanim-uyeler" className="rounded-2xl border border-gray-200 bg-white p-4">
      <h2 id="alanim-uyeler" className="text-sm font-extrabold text-gray-900">
        Alanındaki öğrenciler
        <span className="ml-1.5 font-semibold text-gray-500">{sayiBicimi.format(uyeler.length)}</span>
      </h2>
      {uyeler.length === 0 ? (
        <p className="mt-2 text-sm text-gray-600">Alanında senden başka yayında profili olan öğrenci henüz yok.</p>
      ) : (
        <div className="-mx-2 mt-2">
          <KisiListesi kisiler={uyeler} onNavigate={onNavigate} />
        </div>
      )}
    </section>
  );
};

/** Keşfet: 84 ilişkiden bu alana düşen ilişkili alanlar ve üyeleri. */
export const IliskiliAlanlarKesfi: React.FC<{ veri: MeslekiAlanVerisi; onNavigate: (yol: string) => void }> = ({
  veri,
  onNavigate,
}) => {
  const [acik, setAcik] = React.useState<string | null>(null);
  if (veri.durum !== 'hazir' || !veri.alan) return null;
  return (
    <section aria-labelledby="kesfet-baslik" className="space-y-3">
      <div className="px-4 sm:px-0">
        <h2 id="kesfet-baslik" className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Compass aria-hidden className="h-5 w-5 text-blue-600" />
          İlişkili alanlar
        </h2>
        <p className="mt-0.5 text-sm text-slate-600">
          {veri.alan.ad} ile birlikte çalışan {sayiBicimi.format(veri.iliskiler.length)} alan. Bu alanlardaki öğrencilerle
          tanışabilirsin; paylaşımları akışına karışmaz.
        </p>
      </div>
      {veri.iliskiler.length === 0 ? (
        <p className="px-4 text-sm text-gray-600 sm:px-0">Bu alan için tanımlı ilişkili alan yok.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 px-4 sm:px-0 md:grid-cols-2">
          {veri.iliskiler.map((i) => {
            const uyeler = veri.uyeler.get(i.id) ?? [];
            const acikMi = acik === i.id;
            return (
              <li key={i.id} className="rounded-2xl border border-gray-200 bg-white p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">{i.ustKategoriAdi}</p>
                <h3 className="mt-0.5 text-sm font-extrabold text-slate-900">{i.ad}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{i.gerekce}</p>
                <button
                  type="button"
                  disabled={uyeler.length === 0}
                  aria-expanded={acikMi}
                  onClick={() => setAcik(acikMi ? null : i.id)}
                  className={`mt-3 inline-flex min-h-11 w-full items-center justify-between rounded-xl border border-gray-200 px-3 text-sm font-bold text-gray-800 enabled:cursor-pointer enabled:hover:bg-gray-50 disabled:text-gray-500 ${ODAK_HALKASI}`}
                >
                  {uyeler.length === 0 ? 'Yayında öğrenci yok' : `${sayiBicimi.format(uyeler.length)} öğrenci`}
                  {uyeler.length > 0 && (
                    <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${acikMi ? 'rotate-180' : ''}`} />
                  )}
                </button>
                {acikMi && (
                  <div className="-mx-2 mt-2">
                    <KisiListesi kisiler={uyeler} onNavigate={onNavigate} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

/** Sağ sütun: aynı alandan ve ilişkili alanlardan istek atılabilen kişiler. */
export const AlanOnerileri: React.FC<{ veri: MeslekiAlanVerisi; onNavigate: (yol: string) => void }> = ({
  veri,
  onNavigate,
}) => {
  if (veri.durum !== 'hazir' || !veri.alan) return null;
  return (
    <>
      {veri.oneriAyni.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="oneri-ayni">
          <h2 id="oneri-ayni" className="text-sm font-extrabold text-gray-900">
            Alanından kişiler
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">{veri.alan.ad}</p>
          <div className="-mx-2 mt-2">
            <KisiListesi kisiler={veri.oneriAyni} onNavigate={onNavigate} />
          </div>
        </section>
      )}
      {veri.oneriIliskili.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="oneri-iliskili">
          <h2 id="oneri-iliskili" className="text-sm font-extrabold text-gray-900">
            İlişkili alanlardan
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">Bağlantı isteği gönderebileceğin kişiler</p>
          <div className="-mx-2 mt-2">
            <KisiListesi
              kisiler={veri.oneriIliskili.map((k) => ({ ...k, bolumEtiketi: k.alanAdi || k.bolumEtiketi }))}
              onNavigate={onNavigate}
            />
          </div>
        </section>
      )}
    </>
  );
};
