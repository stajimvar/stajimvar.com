import React from 'react';
import { ChevronDown, Clock, Compass, FileText, Link2, UserCheck, UserPlus, Users } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { bellegeYaz, bellektenOku } from '../../lib/oturum-bellegi.mjs';
import {
  alanPaylasimSayilari,
  alanUyeleri,
  iliskiliAlanlar,
  profilinMeslekiAlani,
  type AlanKaynagi,
  istekAtilabilenler,
  type AlanUyesi,
  type IliskiliAlan,
  type MeslekiAlan,
} from '../../lib/queries/mesleki-alan';
import { KisiListesi } from './KullaniciArama';
import { AlanTamamlamaKarti, MeslekiAlanSecici } from './AlanTamamlamaKarti';
import { ProfilFotografi } from './ProfilFotografi';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import {
  SosyalHata,
  baglantiDurumu,
  baglantiEngeli,
  baglantiKur,
  type BaglantiBilgisi,
  type BaglantiEngeli,
} from '../../lib/queries/sosyal';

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
  /** 'bolum': bölümden; 'secim': ortak program öğrencisinin seçtiği alan (B-2). */
  kaynak: AlanKaynagi | null;
  iliskiler: IliskiliAlan[];
  uyeler: Map<string, AlanUyesi[]>;
  paylasim: { toplam: number; son30: number } | null;
  /** Sayı ayrı geliyor: "henüz okunmadı" ile "alınamadı" farklı. */
  paylasimDurumu: AlanDurumu;
  /** İlişkili alanlar ve üyeleri okundu mu (kart onları beklemiyor). */
  iliskiHazir: boolean;
  oneriAyni: AlanUyesi[];
  oneriIliskili: (AlanUyesi & { alanAdi: string })[];
  /** Öneriler okundu mu: okunmadan "kimse yok" denmiyor. */
  oneriHazir: boolean;
}

const BOS: MeslekiAlanVerisi = {
  durum: 'yukleniyor',
  alan: null,
  kaynak: null,
  iliskiler: [],
  uyeler: new Map(),
  paylasim: null,
  paylasimDurumu: 'yukleniyor',
  iliskiHazir: false,
  oneriAyni: [],
  oneriIliskili: [],
  oneriHazir: false,
};

/**
 * Kullanıcının alanı ve çevresi. `haric`: öneriden çıkarılacak kişiler
 * (kendin, bağlantıların, bekleyen isteklerin). `bolumId` undefined iken
 * (profil henüz okunmadı) istek atılmıyor.
 *
 * İKİ ETKİ (22 Aralık 2026): alan bilgisi `haric`i beklemiyor, yalnız öneri
 * bekliyor. Tek etkiyken bağlantı listesi gelmeden alan kartı çizilmiyor,
 * liste değişince bütün alan verisi baştan okunuyordu.
 *
 * TAZELEMEDE İSKELET YOK (28 Aralık 2026): elde veri varsa (oturum belleği ya
 * da önceki okuma) ekranda duruyor, yenisi hepsi okununca tek seferde yazılıyor.
 */
interface AlanBellegi {
  veri: MeslekiAlanVerisi;
  haricAnahtari: string | null;
}

export function useMeslekiAlan(
  kullaniciId: string | null,
  bolumId: string | null | undefined,
  haric: Set<string> | null,
  /** B-2: alan seçildiğinde bölüm değişmiyor; yeniden okumak için artan sayı. */
  yenile = 0,
): MeslekiAlanVerisi {
  const [bellek] = React.useState(() => bellektenOku(kullaniciId, 'alan') as AlanBellegi | undefined);
  const [veri, setVeri] = React.useState<MeslekiAlanVerisi>(bellek?.veri ?? BOS);
  const sonVeri = React.useRef(veri);
  sonVeri.current = veri;
  /* Eldeki önerilerin girdisi; aynıysa her aday sunucuya yeniden sorulmuyor. */
  const oneriGirdisi = React.useRef(bellek ? { uyeler: bellek.veri.uyeler, haric: bellek.haricAnahtari } : null);
  const haricAnahtari = haric ? [...haric].sort().join(',') : null;

  React.useEffect(() => {
    if (!kullaniciId || bolumId === undefined) return;
    let iptal = false;
    const eskiAlan = sonVeri.current.durum === 'hazir' ? sonVeri.current.alan : undefined;
    let biriken: Partial<MeslekiAlanVerisi> | null = eskiAlan === undefined ? null : {};
    const yaz = (yeni: Partial<MeslekiAlanVerisi>) => {
      if (iptal) return;
      if (biriken) biriken = { ...biriken, ...yeni };
      else setVeri((v) => ({ ...v, ...yeni }));
    };
    if (!biriken) setVeri(BOS);
    (async () => {
      try {
        const bulunan = await profilinMeslekiAlani(kullaniciId, bolumId);
        if (iptal) return;
        const alan = bulunan?.alan ?? null;
        if (!alan) {
          setVeri({ ...BOS, durum: 'hazir' });
          return;
        }
        /* İki kol birbirini beklemiyor: kendi alanın (kart) ve ilişkili alanlar (Keşfet, öneri). */
        const kendiAlani = alanUyeleri([alan.id]).then((kendi) => {
          const benimkiler = kendi.get(alan.id) ?? [];
          yaz({ durum: 'hazir', alan, kaynak: bulunan?.kaynak ?? null, uyeler: kendi });
          void alanPaylasimSayilari(benimkiler.map((u) => u.profilId))
            .then((paylasim) => yaz({ paylasim, paylasimDurumu: 'hazir' }))
            .catch(() => yaz({ paylasimDurumu: 'hata' }));
          return kendi;
        });
        const iliskili = iliskiliAlanlar(alan.id).then(async (iliskiler) => ({
          iliskiler,
          uyeler: await alanUyeleri(iliskiler.map((i) => i.id)),
        }));
        const [kendi, { iliskiler, uyeler }] = await Promise.all([kendiAlani, iliskili]);
        yaz({ iliskiler, uyeler: new Map([...uyeler, ...kendi]), iliskiHazir: true });
        if (biriken && !iptal) {
          const hepsi = biriken;
          biriken = null;
          /* Alan değiştiyse eski alanın önerisi ve sayısı kalmıyor. */
          setVeri((v) => ({ ...(eskiAlan?.id === alan.id ? v : BOS), ...hepsi }));
        }
      } catch {
        if (iptal) return;
        iptal = true;
        /* Tazeleme düştüyse eldeki gerçek veri duruyor. */
        if (eskiAlan === undefined) setVeri({ ...BOS, durum: 'hata' });
      }
    })();
    return () => {
      iptal = true;
    };
  }, [kullaniciId, bolumId, yenile]);

  const { alan, iliskiler, uyeler, iliskiHazir } = veri;
  React.useEffect(() => {
    if (!alan || !iliskiHazir || haric === null) return;
    const girdi = oneriGirdisi.current;
    if (girdi?.uyeler === uyeler && girdi.haric === haricAnahtari && sonVeri.current.oneriHazir) return;
    let iptal = false;
    /* Yenisi gelene kadar eldeki öneriler kalıyor; artık önerilmeyecek kişi hemen çıkıyor. */
    const cikar = <T extends AlanUyesi>(l: T[]) => (l.some((k) => haric.has(k.profilId)) ? l.filter((k) => !haric.has(k.profilId)) : l);
    setVeri((v) => (v.oneriHazir ? { ...v, oneriAyni: cikar(v.oneriAyni), oneriIliskili: cikar(v.oneriIliskili) } : v));
    const iliskiliAdaylar = iliskiler.flatMap((i) => (uyeler.get(i.id) ?? []).map((u) => ({ ...u, alanAdi: i.ad })));
    /* Her aday sunucu kuralına soruluyor; iki liste yan yana. */
    void Promise.all([
      istekAtilabilenler(uyeler.get(alan.id) ?? [], haric, 5),
      istekAtilabilenler(iliskiliAdaylar, haric, 5),
    ]).then(([oneriAyni, secilen]) => {
      if (iptal) return;
      oneriGirdisi.current = { uyeler, haric: haricAnahtari };
      setVeri((v) => ({
        ...v,
        oneriAyni,
        oneriIliskili: secilen.map((s) => ({ ...s, alanAdi: (s as AlanUyesi & { alanAdi: string }).alanAdi })),
        oneriHazir: true,
      }));
    });
    return () => {
      iptal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alan, iliskiler, uyeler, iliskiHazir, haricAnahtari]);

  /* Yarım okunan veri saklanmıyor. */
  React.useEffect(() => {
    if (veri === bellek?.veri || veri.durum !== 'hazir' || (veri.alan && !veri.oneriHazir)) return;
    bellegeYaz(kullaniciId, 'alan', { veri, haricAnahtari: oneriGirdisi.current?.haric ?? null } satisfies AlanBellegi);
  }, [kullaniciId, veri, bellek]);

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
  /** B-2: alan tamamlama kartı için. Verilmezse eski bilgilendirme kartı. */
  kullaniciId?: string | null;
  bolumId?: string | null;
  onAlanDegisti?: () => void;
}> = ({ veri, bolumVar, onNavigate, kullaniciId = null, bolumId = null, onAlanDegisti }) => {
  const [degistiriliyor, setDegistiriliyor] = React.useState(false);
  if (veri.durum === 'yukleniyor') {
    /* Yalnız telefon ve tablette çiziliyor (Üyeler, Keşfet); boy oradaki kartın boyu. */
    return <div aria-busy="true" className="h-[340px] animate-pulse rounded-2xl bg-blue-50/70 sm:h-[250px]" />;
  }
  if (veri.durum === 'hata') {
    return (
      <div role="alert" className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
        Mesleki alan bilgin şu anda alınamadı. Akış etkilenmedi.
      </div>
    );
  }
  if (!veri.alan && kullaniciId && onAlanDegisti) {
    /* B-2: zorunlu değil, kapatılabilir; kapatılırsa hiçbir şey çizilmiyor. */
    return <AlanTamamlamaKarti kullaniciId={kullaniciId} bolumId={bolumId} onTamamlandi={onAlanDegisti} />;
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
      {veri.kaynak === 'secim' && (
        <div className="mt-2 space-y-2">
          <p className="text-xs text-slate-600">
            Bölümün ortak bir program; bu alanı sen seçtin. Değişiklik 30 günde bir yapılabilir.
            {!degistiriliyor && onAlanDegisti && (
              <button
                type="button"
                onClick={() => setDegistiriliyor(true)}
                className={`ml-2 cursor-pointer rounded font-bold text-blue-700 underline-offset-2 hover:underline ${ODAK_HALKASI}`}
              >
                Alanımı değiştir
              </button>
            )}
          </p>
          {degistiriliyor && onAlanDegisti && (
            <div className="rounded-xl bg-white p-3 ring-1 ring-blue-100">
              <MeslekiAlanSecici
                mevcutSlug={veri.alan.slug}
                onKaydedildi={() => {
                  setDegistiriliyor(false);
                  onAlanDegisti();
                }}
                onVazgec={() => setDegistiriliyor(false)}
              />
            </div>
          )}
        </div>
      )}
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Istatistik ikon={<Users className="h-4 w-4" />} deger={sayiBicimi.format(uyeSayisi)} etiket="öğrenci (yayında profil)" />
        <Istatistik
          ikon={<FileText className="h-4 w-4" />}
          deger={veri.paylasim ? sayiBicimi.format(veri.paylasim.toplam) : veri.paylasimDurumu === 'yukleniyor' ? '…' : '—'}
          etiket={
            veri.paylasim
              ? `paylaşım · son 30 gün ${sayiBicimi.format(veri.paylasim.son30)}`
              : veri.paylasimDurumu === 'yukleniyor'
                ? 'paylaşım'
                : 'paylaşım sayısı alınamadı'
          }
        />
        <Istatistik ikon={<Link2 className="h-4 w-4" />} deger={veri.iliskiHazir ? sayiBicimi.format(veri.iliskiler.length) : '…'} etiket="ilişkili alan" />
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

/** Kişi listesi okunurken; ekran boyu, alt bilgi görünüp geri itilmesin. */
const ListeIskeleti: React.FC = () => (
  <div aria-busy="true" className="min-h-dvh">
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <span className="block h-5 w-44 animate-pulse rounded bg-gray-100" />
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="mt-3 flex items-center gap-3">
          <span className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-gray-100" />
          <span className="h-4 w-40 animate-pulse rounded bg-gray-100" />
        </span>
      ))}
    </div>
  </div>
);

/** Alanım: alanındaki yayındaki öğrenciler (tamamı). */
export const AlanimUyeleri: React.FC<{ veri: MeslekiAlanVerisi; benId: string; onNavigate: (yol: string) => void }> = ({
  veri,
  benId,
  onNavigate,
}) => {
  /* Aşağı itecek bir şey yok: liste gelene kadar altına başka bölüm çizilmiyor. */
  if (veri.durum === 'yukleniyor') return <ListeIskeleti />;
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

/**
 * KEŞFET BAĞLANTI DÜĞMESİ — dar satır için.
 *
 * Durum ve kural SUNUCUDAN (`baglantiDurumu`, `baglantiEngeli`); ekran
 * yalnız yansıtıyor. Kural "istek kapalı" diyorsa düğme çizilmiyor, kısa
 * bir cümle çiziliyor. Kural bilinmiyorsa (null) düğme çiziliyor; kural
 * çiğneniyorsa sunucu isteği reddediyor ve cümlesi yazılıyor.
 */
const KesfetBaglantiDugmesi: React.FC<{ bakanId: string; hedefId: string; onNavigate: (yol: string) => void }> = ({
  bakanId,
  hedefId,
  onNavigate,
}) => {
  const [bilgi, setBilgi] = React.useState<BaglantiBilgisi | null>(null);
  const [engel, setEngel] = React.useState<BaglantiEngeli | null>(null);
  const [durum, setDurum] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  const [islemde, setIslemde] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);

  React.useEffect(() => {
    let iptal = false;
    Promise.all([baglantiDurumu(hedefId), baglantiEngeli(hedefId).catch(() => null)])
      .then(([b, e]) => {
        if (iptal) return;
        setBilgi(b);
        setEngel(e);
        setDurum('hazir');
      })
      .catch(() => {
        if (!iptal) setDurum('hata');
      });
    return () => {
      iptal = true;
    };
  }, [hedefId]);

  const kur = async () => {
    setIslemde(true);
    setHata(null);
    try {
      await baglantiKur(bakanId, hedefId);
      setBilgi({ durum: 'bekliyor', benMiGonderdim: true, yenidenDenemeAni: null });
    } catch (sorun) {
      setHata(sorun instanceof SosyalHata ? sorun.message : 'İstek gönderilemedi.');
    } finally {
      setIslemde(false);
    }
  };

  const ETIKET = 'inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold';
  if (durum === 'yukleniyor') {
    return <span aria-hidden className="h-9 w-24 shrink-0 animate-pulse rounded-full bg-gray-100" />;
  }
  if (durum === 'hata') return <span className="shrink-0 text-xs text-gray-500">Durum alınamadı</span>;
  const d = bilgi?.durum ?? 'yok';
  if (d === 'kabul') {
    return (
      <span className={`${ETIKET} bg-emerald-50 text-emerald-800`}>
        <UserCheck aria-hidden className="h-3.5 w-3.5" />
        Bağlantın
      </span>
    );
  }
  if (d === 'bekliyor' && bilgi?.benMiGonderdim) {
    return (
      <span className={`${ETIKET} bg-gray-100 text-gray-700`}>
        <Clock aria-hidden className="h-3.5 w-3.5" />
        İstek gönderildi
      </span>
    );
  }
  if (d === 'bekliyor') {
    return (
      <a
        href="/agim/baglantilar"
        onClick={gitme(onNavigate, '/agim/baglantilar')}
        className={`${ETIKET} bg-blue-50 text-blue-800 hover:bg-blue-100 ${ODAK_HALKASI}`}
      >
        Sana istek gönderdi
      </a>
    );
  }
  if (d === 'red') return <span className="shrink-0 text-xs text-gray-500">Şu an istek gönderilemiyor</span>;
  if (engel && engel !== 'yok') {
    return <span className="max-w-[9rem] shrink-0 text-right text-xs text-gray-500">Bağlantı isteği şu an kapalı</span>;
  }
  return (
    <span className="flex shrink-0 flex-col items-end gap-0.5">
      <button
        type="button"
        disabled={islemde}
        onClick={() => void kur()}
        className={`${ETIKET} cursor-pointer bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 ${ODAK_HALKASI}`}
      >
        <UserPlus aria-hidden className="h-3.5 w-3.5" />
        {islemde ? 'Gönderiliyor…' : 'Bağlan'}
      </button>
      {hata && (
        <span role="alert" className="max-w-[10rem] text-right text-[11px] font-semibold text-rose-700">
          {hata}
        </span>
      )}
    </span>
  );
};

const KesfetKisiSatiri: React.FC<{ kisi: AlanUyesi; bakanId: string; onNavigate: (yol: string) => void }> = ({
  kisi,
  bakanId,
  onNavigate,
}) => {
  const yol = profilYolu(kisi.kullaniciAdi);
  const ad = kisi.gorunenAd ?? `@${kisi.kullaniciAdi}`;
  const ikinci = [kisi.bolumEtiketi, kisi.sehir].filter(Boolean).join(' · ');
  return (
    <li className="flex items-center gap-3 py-2">
      <a href={yol} onClick={gitme(onNavigate, yol)} className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl ${ODAK_HALKASI}`}>
        <ProfilFotografi ad={ad} yol={kisi.avatarYolu} className="h-10 w-10 shrink-0 rounded-full text-sm" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold text-slate-900">{ad}</span>
          <span className="block truncate text-xs text-slate-500">{ikinci || `@${kisi.kullaniciAdi}`}</span>
        </span>
      </a>
      {kisi.profilId !== bakanId && <KesfetBaglantiDugmesi bakanId={bakanId} hedefId={kisi.profilId} onNavigate={onNavigate} />}
    </li>
  );
};

const ILK_GOSTERILEN = 3;

/**
 * KEŞFET — 84 ilişkiden bu alana düşen ilişkili alanlar (gerçek kayıtlar).
 *
 * Öğrencisi olan alanlar önce (öğrenci sayısına göre), kartlarda
 * öğrenciler ve bağlantı düğmesi. Öğrencisi olmayan alanlar en altta sade
 * bir listede: boş kart, düğme ya da tahmini sayı yok. Telefonda tek,
 * geniş ekranda iki sütun.
 */
export const IliskiliAlanlarKesfi: React.FC<{ veri: MeslekiAlanVerisi; benId: string; onNavigate: (yol: string) => void }> = ({
  veri,
  benId,
  onNavigate,
}) => {
  const [acik, setAcik] = React.useState<Set<string>>(new Set());
  if (veri.durum === 'yukleniyor' || (veri.durum === 'hazir' && veri.alan && !veri.iliskiHazir)) {
    return <div className="px-4 sm:px-0"><ListeIskeleti /></div>;
  }
  if (veri.durum !== 'hazir' || !veri.alan) return null;
  const benimAlan = veri.alan;
  const uyeleri = (id: string) => (veri.uyeler.get(id) ?? []).filter((u) => u.profilId !== benId);
  const dolu = veri.iliskiler
    .filter((i) => uyeleri(i.id).length > 0)
    .sort((a, b) => uyeleri(b.id).length - uyeleri(a.id).length || a.ad.localeCompare(b.ad, 'tr'));
  const bos = veri.iliskiler.filter((i) => uyeleri(i.id).length === 0);
  return (
    <section aria-labelledby="kesfet-baslik" className="space-y-4">
      <div className="px-4 sm:px-0">
        <h2 id="kesfet-baslik" className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Compass aria-hidden className="h-5 w-5 text-blue-600" />
          İlişkili alanlar
        </h2>
        <p className="mt-0.5 text-sm leading-relaxed text-slate-600">
          {benimAlan.ad} ile birlikte çalışan {sayiBicimi.format(veri.iliskiler.length)} alan
          {dolu.length > 0 ? `; ${sayiBicimi.format(dolu.length)} tanesinde yayında öğrenci var` : ''}. Bu alanların
          paylaşımları akışına karışmaz; burada tanışıp bağlantı kurabilirsin.
        </p>
      </div>

      {veri.iliskiler.length === 0 && (
        <p className="px-4 text-sm text-gray-600 sm:px-0">Bu alan için tanımlı ilişkili alan yok.</p>
      )}

      {dolu.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 px-4 sm:px-0 md:grid-cols-2">
          {dolu.map((i) => {
            const uyeler = uyeleri(i.id);
            const hepsi = acik.has(i.id);
            const gosterilen = hepsi ? uyeler : uyeler.slice(0, ILK_GOSTERILEN);
            return (
              <li key={i.id} className="flex flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700">{i.ustKategoriAdi}</p>
                    <h3 className="mt-0.5 text-base font-extrabold leading-snug text-slate-900">{i.ad}</h3>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                    {sayiBicimi.format(uyeler.length)} öğrenci
                  </span>
                </div>
                <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Neden ilişkili</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-slate-800">{i.gerekce}.</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {benimAlan.ad} ile {i.ad} bu noktada kesişir.
                  </p>
                </div>
                <ul className="mt-2 divide-y divide-gray-100">
                  {gosterilen.map((k) => (
                    <KesfetKisiSatiri key={k.profilId} kisi={k} bakanId={benId} onNavigate={onNavigate} />
                  ))}
                </ul>
                {uyeler.length > ILK_GOSTERILEN && (
                  <button
                    type="button"
                    aria-expanded={hepsi}
                    onClick={() =>
                      setAcik((s) => {
                        const y = new Set(s);
                        if (y.has(i.id)) y.delete(i.id);
                        else y.add(i.id);
                        return y;
                      })
                    }
                    className={`mt-1 inline-flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-xl text-sm font-bold text-blue-700 hover:bg-blue-50 ${ODAK_HALKASI}`}
                  >
                    {hepsi ? 'Daha az göster' : `Tümünü göster (${sayiBicimi.format(uyeler.length)})`}
                    <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${hepsi ? 'rotate-180' : ''}`} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {bos.length > 0 && (
        <div className="mx-4 rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-3 sm:mx-0">
          <h3 className="text-sm font-bold text-slate-800">Henüz yayında öğrencisi olmayan ilişkili alanlar</h3>
          <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-2 md:grid-cols-2">
            {bos.map((i) => (
              <li key={i.id} className="min-w-0">
                <span className="block text-sm font-semibold text-slate-700">{i.ad}</span>
                <span className="block text-xs text-slate-500">{i.gerekce}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

/** Sağ sütun: aynı alandan ve ilişkili alanlardan istek atılabilen kişiler. */
/**
 * TANIŞABİLECEĞİN KİŞİLER (19 Aralık 2026, kullanıcı isteği). Geniş ekranda
 * sağ sütunun ilk kartı: önce alanından, sonra ilişkili alanlardan bağlantı
 * isteği atılabilecek kişiler (sunucu kuralı `baglanti_engeli`, B-3:
 * aynı sektör ya da aynı/ilişkili mesleki alan). "Tümünü gör" Keşfet'e gidiyor.
 *
 *   · AD: "Tanıyor olabileceğin" değil — bu kişileri tanıdığın bilinmiyor,
 *     liste alana göre. "Tanışabileceğin" bunu dürüstçe söylüyor.
 *   · 28 Aralık 2026 (kullanıcı tasarımı): dört kişi, düğme "Bağlan". Sütun
 *     yapışkan ve üstünde haftanın sorusu var; kısa ekranda alta taşmasın.
 *   · Her satırda bağlantı düğmesi (baglantiKur); gönderilince satır
 *     "İstek gönderildi" olur. Sunucu reddederse cümlesi satırda.
 *   · Boşken de çiziliyor: Keşfet'in tek kapısı; uydurma kişi yok.
 */
export const TANIYOR_OLABILECEGIN_SINIRI = 4;
const PROFILDE_ONERI_SINIRI = 3;

type OneriKisisi = AlanUyesi & { altSatir: string };

/** Önce kendi alanından, sonra ilişkili alanlardan; alt satır kişinin alanı. */
function oneriKisileri(veri: MeslekiAlanVerisi): OneriKisisi[] {
  const alanAdi = veri.alan?.ad ?? '';
  return [
    ...veri.oneriAyni.map((k) => ({ ...k, altSatir: alanAdi })),
    ...veri.oneriIliskili.map((k) => ({ ...k, altSatir: k.alanAdi || k.bolumEtiketi || '' })),
  ];
}

/** "Bağlantı kur" — sağ sütun satırı ve telefon kartı aynı işlemi kullanıyor. */
function useBaglantiIstegi(benId: string, kisi: OneriKisisi, gonderilmisti = false, onGonderildi?: (id: string) => void) {
  const [durum, setDurum] = React.useState<'bos' | 'gonderiliyor' | 'gonderildi'>(gonderilmisti ? 'gonderildi' : 'bos');
  const [hataMetni, setHataMetni] = React.useState<string | null>(null);
  const gonder = async () => {
    setDurum('gonderiliyor');
    setHataMetni(null);
    try {
      await baglantiKur(benId, kisi.profilId);
      setDurum('gonderildi');
      onGonderildi?.(kisi.profilId);
    } catch (sorun) {
      setDurum('bos');
      setHataMetni(sorun instanceof SosyalHata ? sorun.message : 'İstek gönderilemedi.');
    }
  };
  return { durum, hataMetni, gonder };
}

const OneriSatiri: React.FC<{ kisi: OneriKisisi; benId: string; onNavigate: (yol: string) => void; profilde?: boolean }> = ({
  kisi,
  benId,
  onNavigate,
  profilde = false,
}) => {
  const { durum, hataMetni, gonder } = useBaglantiIstegi(benId, kisi);
  const yol = profilYolu(kisi.kullaniciAdi);
  const ad = kisi.gorunenAd ?? `@${kisi.kullaniciAdi}`;
  return (
    <li className="py-1.5">
      <div className="flex items-center gap-3">
        <a href={yol} onClick={gitme(onNavigate, yol)} className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl ${ODAK_HALKASI}`}>
          <ProfilFotografi ad={ad} yol={kisi.avatarYolu} className="h-11 w-11 shrink-0 rounded-full text-sm" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-gray-900">{ad}</span>
            <span className="block truncate text-[13px] text-gray-600">{kisi.altSatir}</span>
          </span>
        </a>
        {durum === 'gonderildi' ? (
          <span className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-gray-100 px-3 text-[13px] font-bold text-gray-600">
            <Clock aria-hidden className="h-3.5 w-3.5" /> İstek gönderildi
          </span>
        ) : (
          <button
            type="button"
            onClick={() => void gonder()}
            disabled={durum === 'gonderiliyor'}
            aria-label={`${ad} ile bağlantı kur`}
            className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-full border bg-blue-50 ${profilde ? 'border-blue-200 px-3 text-xs' : 'border-blue-50 px-4 text-sm'} font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-60 ${RENK_GECISI} ${ODAK_HALKASI}`}
          >
            {profilde && <UserPlus aria-hidden className="h-3.5 w-3.5" />}
            {durum === 'gonderiliyor' ? 'Gönderiliyor…' : 'Bağlan'}
          </button>
        )}
      </div>
      {hataMetni && <p role="alert" className="mt-1 pl-14 text-[13px] text-rose-700">{hataMetni}</p>}
    </li>
  );
};

export const TaniyorOlabilecegin: React.FC<{
  veri: MeslekiAlanVerisi;
  benId: string;
  onNavigate: (yol: string) => void;
  /**
   * Kendi profilinde sağ sütunun son kutusu (28 Aralık 2026): en çok üç
   * kişi, ölçüler o sütunun kartlarıyla aynı. Kimse yoksa ya da henüz
   * bilinmiyorsa kutu yok: profil Keşfet'in kapısı değil.
   */
  profilde?: boolean;
}> = ({ veri, benId, onNavigate, profilde = false }) => {
  const okunuyor = veri.durum === 'yukleniyor';
  if (okunuyor ? profilde : veri.durum !== 'hazir' || !veri.alan) return null;
  const kisiler = oneriKisileri(veri).slice(0, profilde ? PROFILDE_ONERI_SINIRI : TANIYOR_OLABILECEGIN_SINIRI);
  if (profilde && kisiler.length === 0) return null;
  return (
    <section
      className={profilde ? 'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm' : 'rounded-2xl border border-gray-200 bg-white p-4'}
      aria-labelledby="tanisabilecegin"
    >
      <div className={`flex justify-between gap-2 ${profilde ? 'items-start' : 'items-center'}`}>
        <div className="min-w-0">
          <h2 id="tanisabilecegin" className={`${profilde ? 'text-lg' : 'text-[17px]'} font-extrabold text-gray-900`}>
            {profilde ? 'Tanıyor olabileceğin kişiler' : 'Tanışabileceğin kişiler'}
          </h2>
          {profilde && <p className="mt-0.5 text-xs text-gray-500">Alanından ve ilişkili alanlardan</p>}
        </div>
        <a
          href="/agim/kesfet"
          onClick={gitme(onNavigate, '/agim/kesfet')}
          className={`inline-flex min-h-11 shrink-0 items-center ${profilde ? 'text-xs' : 'text-sm'} font-bold text-blue-700 hover:text-blue-800 ${ODAK_HALKASI}`}
        >
          {profilde ? 'Tümünü gör' : 'Tümü'}
        </a>
      </div>
      {kisiler.length > 0 ? (
        <ul className={profilde ? 'mt-2 divide-y divide-gray-100' : 'mt-1'}>
          {kisiler.map((k) => (
            <OneriSatiri key={k.profilId} kisi={k} benId={benId} onNavigate={onNavigate} profilde={profilde} />
          ))}
        </ul>
      ) : !veri.oneriHazir ? (
        /* Sorgu sürerken "kimse yok" denmiyor. */
        <ul aria-busy="true" className="mt-1">
          {Array.from({ length: TANIYOR_OLABILECEGIN_SINIRI }, (_, i) => (
            <li key={i} aria-hidden className="flex items-center gap-3 py-1.5">
              <span className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-gray-100" />
              <span className="h-4 w-28 animate-pulse rounded bg-gray-100" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm leading-relaxed text-gray-600">
          Şu an bağlantı isteği gönderebileceğin yeni kişi yok. İlişkili alanlara Keşfet’ten bakabilirsin.
        </p>
      )}
    </section>
  );
};

/* ------------------------------------------------ telefon öneri şeridi */

const SERIT_KARTI = 'flex w-52 shrink-0 snap-start flex-col items-center rounded-2xl border border-gray-200 bg-white p-4 text-center';

const OneriKarti: React.FC<{
  kisi: OneriKisisi;
  benId: string;
  onNavigate: (yol: string) => void;
  gonderilmisti: boolean;
  onGonderildi: (id: string) => void;
}> = ({ kisi, benId, onNavigate, gonderilmisti, onGonderildi }) => {
  const { durum, hataMetni, gonder } = useBaglantiIstegi(benId, kisi, gonderilmisti, onGonderildi);
  const yol = profilYolu(kisi.kullaniciAdi);
  const ad = kisi.gorunenAd ?? `@${kisi.kullaniciAdi}`;
  return (
    <li className={SERIT_KARTI}>
      <a href={yol} onClick={gitme(onNavigate, yol)} className={`flex w-full min-w-0 flex-col items-center rounded-xl ${ODAK_HALKASI}`}>
        <ProfilFotografi ad={ad} yol={kisi.avatarYolu} className="h-28 w-28 shrink-0 rounded-full text-3xl" />
        <span className="mt-3 block h-5 w-full truncate text-sm font-bold leading-5 text-gray-900">{ad}</span>
        <span className="block h-4 w-full truncate text-[13px] leading-4 text-gray-600">{kisi.altSatir}</span>
      </a>
      {durum === 'gonderildi' ? (
        <span className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-gray-100 text-sm font-bold text-gray-600">
          <Clock aria-hidden className="h-4 w-4" /> İstek gönderildi
        </span>
      ) : (
        <button
          type="button"
          onClick={() => void gonder()}
          disabled={durum === 'gonderiliyor'}
          aria-label={`${ad} ile bağlantı kur`}
          className={`mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          <UserPlus aria-hidden className="h-4 w-4" />
          {durum === 'gonderiliyor' ? 'Gönderiliyor…' : 'Bağlantı kur'}
        </button>
      )}
      {hataMetni && <p role="alert" className="mt-2 text-xs text-rose-700">{hataMetni}</p>}
    </li>
  );
};

/**
 * TANIŞABİLECEĞİN KİŞİLER — TELEFON ŞERİDİ (22 Aralık 2026, kullanıcı isteği)
 *
 * İki gönderi arasında yana kaydırılan profil kartları; kaydırmayı kullanıcı
 * özellikle istedi. Kişiler ve kural sağ sütundaki kartla aynı (en çok 5 + 5).
 * İskelet gerçek kartın ölçüsünde: öneri gelince alttaki gönderi kaymıyor.
 * Önerilecek kimse yoksa şerit hiç çizilmiyor; Keşfet üstteki alan kartında.
 */
export const OneriSeridi: React.FC<{
  veri: MeslekiAlanVerisi;
  benId: string;
  onNavigate: (yol: string) => void;
  /** Bu oturumda istek gönderilenler: süzgeç değişip şerit yeniden kurulunca düğme geri gelmesin. */
  gonderilenler: Set<string>;
  onGonderildi: (id: string) => void;
}> = ({ veri, benId, onNavigate, gonderilenler, onGonderildi }) => {
  const yukleniyor = veri.durum === 'yukleniyor' || (veri.durum === 'hazir' && veri.alan !== null && !veri.oneriHazir);
  const kisiler = yukleniyor ? [] : oneriKisileri(veri);
  if (!yukleniyor && kisiler.length === 0) return null;
  return (
    /* Zemin akışın açık grisi; beyaz olan yalnız kartlar, gönderilerle aynı hizada. */
    <section aria-labelledby="oneri-seridi">
      <div className="flex items-center justify-between gap-2 px-3.5">
        <h2 id="oneri-seridi" className="min-w-0 truncate text-base font-extrabold text-gray-900">
          Tanışabileceğin kişiler
        </h2>
        <a
          href="/agim/kesfet"
          onClick={gitme(onNavigate, '/agim/kesfet')}
          className={`inline-flex min-h-11 shrink-0 items-center rounded-lg text-sm font-bold text-blue-700 hover:text-blue-800 ${ODAK_HALKASI}`}
        >
          Tümünü gör
        </a>
      </div>
      <ul
        aria-busy={yukleniyor || undefined}
        className="flex snap-x snap-mandatory scroll-px-2.5 items-start gap-3 overflow-x-auto px-2.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {yukleniyor
          ? [0, 1, 2].map((i) => (
              <li key={i} aria-hidden className={`${SERIT_KARTI} animate-pulse`}>
                <span className="h-28 w-28 rounded-full bg-gray-100" />
                <span className="mt-3 h-9 w-28 rounded bg-gray-100" />
                <span className="mt-3 h-11 w-full rounded-xl bg-gray-100" />
              </li>
            ))
          : kisiler.map((k) => (
              <OneriKarti
                key={k.profilId}
                kisi={k}
                benId={benId}
                onNavigate={onNavigate}
                gonderilmisti={gonderilenler.has(k.profilId)}
                onGonderildi={onGonderildi}
              />
            ))}
      </ul>
    </section>
  );
};
