import React from 'react';
import { ArrowRight, BadgeCheck, Bookmark, Calendar, Check, ChevronRight, Clock, Eye, MapPin, Share2 } from 'lucide-react';
import type { InternshipListing } from '../types';
import { ListingLogo } from './ListingLogo';
import { ilanBellegi } from '../lib/ilan-ayrinti';
import { ilanOneki } from '../lib/ilan-bellek';
import { useBakildi } from '../lib/bakilan-ilanlar-kancasi';
import { benzerIlanlar } from '../lib/benzer-ilanlar.mjs';
import { metninBasi, type ilanSecimiKur } from '../lib/ilan-secimi.mjs';
import { ilaniPaylas } from '../lib/ilan-paylas';
import { ILAN_TIPI_ETIKETI } from '../lib/ilan-hedefi.mjs';
import { sonBasvuruDurumu, sonGunMetni } from '../lib/ilan-kart-etiketleri.mjs';
import { sonGunUyarisi } from '../lib/kariyer-takvimi.mjs';
import { istanbulBugun } from '../lib/istanbul-bugun.mjs';
import { editorOzeti } from '../lib/ilan-editor-ozeti.mjs';
import { aciklanmisCalisma } from '../lib/karar-seridi.mjs';
import { basvuruKapanisNedeni } from '../lib/basvuru-devam.mjs';
import { basvuruYolu } from '../lib/basvuru-yolu.mjs';
import { calismaEtiketi, ilanKonumEtiketi } from '../lib/sehir';
import { ulkeAdi } from '../lib/ulke-adi';
import { ulkeRozetiGerekli } from '../lib/ulke-rozeti.mjs';
import { COGRAFYA, ilanCografyasi } from '../lib/ilan-cografyasi.mjs';
import { listingSlug } from '../lib/slug';
import { sonKontrolMetni } from '../lib/zaman';
import { ODAK_HALKASI } from '../lib/renk-token';

/**
 * İLANLAR: KOMPAKT KART VE SAĞDA SEÇİLİ İLAN (27 Aralık 2026, kullanıcının
 * onayladığı önizleme). Yalnız /staj-ilanlari'nın liste görünümünde ve
 * 1280 px üstünde çiziliyor; altında karta basınca ilanın sayfası açılıyor.
 *
 * Kutu ilan sayfasının YERİNE geçmiyor: başvuru orada. Adres değişmediği
 * için ilk ilanın kendiliğinden seçilmesi ziyaret sayacına da yazılmıyor
 * (lib/izleme yalnız adrese bakıyor).
 */
type SecimDeposu = ReturnType<typeof ilanSecimiKur>;

/** Yeni sekme, yeni pencere ve orta tuş tarayıcıya bırakılıyor. */
const duzTik = (e: React.MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/* InternshipCard'daki konum kuralı; konumu yazmayan ilanda boş, kutusu da çizilmiyor. */
function konumMetni(ilan: InternshipListing): string {
  const ulke = ilanCografyasi(ilan) === COGRAFYA.YURTDISI ? ulkeRozetiGerekli(ilan.countryCode) : null;
  const parcalar = [ilan.city || ilan.il ? ilanKonumEtiketi(ilan) : null, ulke ? ulkeAdi(ulke) : null].filter(Boolean);
  return [...new Set(parcalar)].join(', ');
}

const HAP = 'inline-flex max-w-full items-center rounded-full px-2.5 py-0.5 text-[13px] font-medium leading-5';

/* Ana sayfa kartındaki işaretin aynısı. Ad kısalıyor, işaret kısalmıyor; 16 px, 20 px'lik satırın içinde: sonradan gelince kart uzamıyor. */
const SirketAdi: React.FC<{ ad: string; onayli: boolean; className: string }> = ({ ad, onayli, className }) => (
  <p className={`flex items-center gap-1 leading-5 text-slate-600 ${className}`}>
    <span className="truncate">{ad}</span>
    {onayli && (
      <span role="img" aria-label="Onaylı şirket" title="Onaylı şirket" className="shrink-0">
        <BadgeCheck className="h-4 w-4 fill-blue-600 text-white" aria-hidden />
      </span>
    )}
  </p>
);

interface KompaktIlanKartiProps {
  ilan: InternshipListing;
  secim: SecimDeposu;
  onSec: (id: string) => void;
  kayitli: boolean;
  onKaydet: (id: string) => void;
  girisGerekli: boolean;
  basvuruldu: boolean;
  /** Yalnız `companies.verified`; bilinmiyorsa `false` ve işaret yok. */
  onayli: boolean;
}

/* `memo`: seçim depodan geliyor, liste çizilmeden yalnız iki kart yenileniyor. Props'lar bu yüzden sabit başvuru. */
export const KompaktIlanKarti = React.memo<KompaktIlanKartiProps>(function KompaktIlanKarti({
  ilan,
  secim,
  onSec,
  kayitli,
  onKaydet,
  girisGerekli,
  basvuruldu,
  onayli,
}) {
  const seciliMi = () => secim.oku() === ilan.id;
  const secili = React.useSyncExternalStore(secim.abone, seciliMi, seciliMi);
  /*
    BAKTIN: açık olan kart soluk değil, başvurulan da değil ("Başvurdun" daha
    çok şey söylüyor). Solukluk saydamlık değil, ton: yazı okunur kalıyor.
  */
  const bakildi = useBakildi(ilan.id) && !secili && !basvuruldu;
  const konum = konumMetni(ilan);
  /* "Staj" yazılmıyor: listenin çoğu o, ayırt etmiyor. */
  const tur = ilan.ilanTipi && ilan.ilanTipi !== 'staj' ? ILAN_TIPI_ETIKETI[ilan.ilanTipi] : null;
  const son = sonBasvuruDurumu(ilan.applicationDeadline);
  const kayitMetni = girisGerekli
    ? 'Kaydetmek için giriş yap'
    : kayitli
      ? 'Kayıtlardan çıkar'
      : 'Daha sonra bakmak için kaydet';
  const notrHap = `${HAP} ${secili || bakildi ? 'bg-white' : 'bg-slate-100'} text-slate-700`;
  return (
    <div
      id={`internship-card-${ilan.id}`}
      className={`group relative flex min-w-0 items-start gap-3 rounded-2xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-blue-600 ${
        secili ? 'border-blue-600 bg-blue-50' : bakildi ? 'border-gray-200 bg-slate-50 hover:border-gray-300' : 'border-gray-200 bg-white hover:border-gray-300'
      }`}
    >
      <ListingLogo name={ilan.companyName} logoUrl={ilan.companyLogo || undefined} className={`!rounded-[14px] !p-1 ${bakildi ? 'opacity-60' : ''}`} />
      <div className="min-w-0 flex-1">
        <h3 className={`line-clamp-2 break-words pr-9 text-[15px] font-semibold leading-5 ${bakildi ? 'text-slate-600' : 'text-slate-900'}`}>
          <a
            href={`/ilan/${listingSlug(ilan)}`}
            aria-current={secili ? 'true' : undefined}
            onClick={(e) => {
              if (!duzTik(e)) return;
              e.preventDefault();
              onSec(ilan.id);
            }}
            className={`outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-blue-700 ${secili ? 'text-blue-700' : ''}`}
          >
            {ilan.title}
          </a>
        </h3>
        <SirketAdi ad={ilan.companyName} onayli={onayli} className="mt-0.5 pr-9 text-[13px]" />
        {(konum || tur || son || basvuruldu || bakildi) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {konum && (
              <span className={notrHap}>
                <span className="truncate">{konum}</span>
              </span>
            )}
            {tur && <span className={notrHap}>{tur}</span>}
            {son && (
              <span className={son.yakin ? `${HAP} bg-rose-50 text-rose-700` : son.kalanMetni ? `${HAP} bg-blue-100 text-blue-800` : notrHap}>
                {!son.bugun && <span className="sr-only">Son başvuru {son.metin} </span>}
                {son.kalanMetni ?? <span aria-hidden>{son.metin}</span>}
              </span>
            )}
            {basvuruldu && (
              <span className={`${HAP} gap-1 bg-emerald-100 text-emerald-800`}>
                <Check aria-hidden className="h-3.5 w-3.5" /> Başvurdun
              </span>
            )}
            {bakildi && (
              <span className={`${HAP} gap-1 bg-slate-200 text-slate-700`}>
                <Eye aria-hidden className="h-3.5 w-3.5" /> Baktın
              </span>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => onKaydet(ilan.id)}
        aria-pressed={girisGerekli ? undefined : kayitli}
        aria-label={kayitMetni}
        title={kayitMetni}
        className={`absolute right-0.5 top-0.5 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg ${
          kayitli ? 'text-blue-600' : 'text-slate-500 hover:text-blue-600'
        } ${ODAK_HALKASI}`}
      >
        <Bookmark aria-hidden className={`h-5 w-5 ${kayitli ? 'fill-blue-600' : ''}`} strokeWidth={1.75} />
      </button>
    </div>
  );
});

interface IlanYanAyrintiProps {
  secim: SecimDeposu;
  /** Listedeki satır; ayrıntı gelene kadar üst kısım bununla çiziliyor. */
  bul: (id: string) => InternshipListing | undefined;
  onIlanaGit: (ilan: InternshipListing) => void;
  kayitlilar: ReadonlySet<string>;
  onKaydet: (id: string) => void;
  girisGerekli: boolean;
  onayliMi: (satir: InternshipListing) => boolean;
  /** Benzer ilanların seçildiği ilanlar: sayfanın elindeki satırlar, yeni sorgu yok. */
  adaylar: readonly InternshipListing[];
  /** Benzer ilan aynı kutuda açılıyor; listede olmasa da. */
  onSec: (id: string) => void;
}

export const IlanYanAyrinti: React.FC<IlanYanAyrintiProps> = ({ secim, bul, kayitlilar, onayliMi, ...kalan }) => {
  const id = React.useSyncExternalStore(secim.abone, secim.oku, secim.oku);
  /* Benzerden açılıp geri dönülen ilan listede olmayabilir; satırı bellekte. */
  const satir = id ? (bul(id) ?? ilanBellegi.oku(ilanOneki(id))?.ilan) : undefined;
  /* Basılan bağlantı kutuyla birlikte sökülüyor; odak yeni ilanın başlığına geçiyor. */
  const benzerdenGelen = React.useRef<string | null>(null);
  if (!satir) return null;
  /* `key`: seçim değişince kutu baştan kuruluyor; iç kaydırma başa dönüyor, eski ilanın geç yanıtı yazılamıyor. */
  return (
    <SeciliIlan
      key={satir.id}
      satir={satir}
      kayitli={kayitlilar.has(satir.id)}
      onayli={onayliMi(satir)}
      {...kalan}
      odaklan={benzerdenGelen.current === satir.id}
      onSec={(yeni) => {
        benzerdenGelen.current = yeni;
        kalan.onSec(yeni);
      }}
    />
  );
};

const BASLIK = 'text-base font-bold text-slate-900';

const BilgiKutusu: React.FC<{ Ikon: typeof MapPin; etiket: string; acil?: boolean; children: React.ReactNode }> = ({
  Ikon,
  etiket,
  acil = false,
  children,
}) => (
  <div className={`min-w-0 flex-1 basis-32 rounded-xl border px-3 py-2.5 ${acil ? 'border-rose-200 bg-rose-50' : 'border-gray-200 bg-white'}`}>
    <dt className={`flex items-center gap-1.5 text-xs font-medium ${acil ? 'text-rose-700' : 'text-slate-600'}`}>
      <Ikon aria-hidden className={`h-4 w-4 shrink-0 ${acil ? '' : 'text-blue-600'}`} /> {etiket}
    </dt>
    <dd className={`mt-1 break-words text-sm font-bold ${acil ? 'text-rose-700' : 'text-slate-900'}`}>{children}</dd>
  </div>
);

const SeciliIlan: React.FC<
  Omit<IlanYanAyrintiProps, 'secim' | 'bul' | 'kayitlilar' | 'onayliMi'> & { satir: InternshipListing; kayitli: boolean; onayli: boolean; odaklan: boolean }
> = ({ satir, kayitli, onayli, onIlanaGit, onKaydet, girisGerekli, adaylar, onSec, odaklan }) => {
  const baslikRef = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => {
    if (odaklan) baslikRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const benzerler = React.useMemo(() => benzerIlanlar(satir, adaylar), [satir, adaylar]);
  const [{ ilan, durum }, setAyrinti] = React.useState<{
    ilan: InternshipListing;
    durum: 'yukleniyor' | 'tam' | 'yok' | 'hata';
  }>(() => {
    const bilinen = ilanBellegi.oku(ilanOneki(satir.id));
    return bilinen?.tam ? { ilan: bilinen.ilan, durum: 'tam' } : { ilan: satir, durum: 'yukleniyor' };
  });
  React.useEffect(() => {
    let iptal = false;
    ilanBellegi
      .ayrinti(ilanOneki(satir.id))
      .then((gelen) => {
        if (!iptal) setAyrinti((o) => (gelen ? { ilan: gelen, durum: 'tam' } : { ilan: o.ilan, durum: 'yok' }));
      })
      .catch(() => {
        /* Elde tam satır varsa arkadaki tazeleme düştü diye silinmiyor. */
        if (!iptal) setAyrinti((o) => (o.durum === 'tam' ? o : { ilan: o.ilan, durum: 'hata' }));
      });
    return () => {
      iptal = true;
    };
  }, [satir.id]);

  const [kopyalandi, setKopyalandi] = React.useState(false);
  React.useEffect(() => {
    if (!kopyalandi) return;
    const z = window.setTimeout(() => setKopyalandi(false), 2500);
    return () => window.clearTimeout(z);
  }, [kopyalandi]);

  const adres = `/ilan/${listingSlug(ilan)}`;
  const ilanaGit = (e: React.MouseEvent) => {
    if (!duzTik(e)) return;
    e.preventDefault();
    onIlanaGit(ilan);
  };

  const bugun = istanbulBugun();
  /* Site içi başvurusu kapanmış ilanda "başvur" denmiyor (ilan sayfasıyla aynı kural). */
  const kapali = basvuruYolu(ilan).anaEylem === 'platform-ici' && Boolean(basvuruKapanisNedeni(ilan, bugun));
  const konum = [konumMetni(ilan), calismaEtiketi(aciklanmisCalisma(ilan))].filter(Boolean).join(' · ');
  const sure = ilan.duration?.trim();
  const son = sonBasvuruDurumu(ilan.applicationDeadline);
  const uyari = ilan.applicationDeadline
    ? sonGunUyarisi({ tarih: ilan.applicationDeadline.slice(0, 10), tur: 'Staj' }, bugun)
    : null;
  const sonMetni = [sonGunMetni(ilan.applicationDeadline, bugun), uyari ?? son?.kalanMetni].filter(Boolean).join(' · ');
  const beceriler = ilan.requiredSkills.length > 0 ? [...new Set([...ilan.requiredSkills, ...ilan.preferredSkills])] : [];
  const editor = durum === 'tam' ? editorOzeti(ilan) : null;
  const metin = durum === 'tam' && !editor ? metninBasi(ilan.description) : '';
  /* ListingPage `ceviriMi` ile aynı: şirketin kendi girdiği ve dili Türkçe işaretli ilan çeviri değil. */
  const ceviri = ilan.applicationMethod !== 'internal' && ilan.originalLanguage !== 'tr';
  const kontrol = sonKontrolMetni(ilan.lastSeenAt)?.replace('Son kontrol: ', '');
  /* 1280 px'te kutu 498 px: dar boşluk ve 13 px yazı olmadan "Paylaş" alt satıra düşüyordu. */
  const ikincil = `inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 text-[13px] 2xl:gap-2 2xl:px-3.5 2xl:text-sm font-semibold text-slate-800 hover:bg-gray-50 ${ODAK_HALKASI}`;

  return (
    <section
      aria-label="Seçili ilan"
      data-yan-ayrinti
      className="flex h-[calc(100vh-104px)] max-h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      <div className="shrink-0 border-b border-gray-100 p-4 2xl:p-5">
        <div className="flex items-center gap-4">
          <ListingLogo name={ilan.companyName} logoUrl={ilan.companyLogo || undefined} className="!h-16 !w-16 !rounded-2xl" />
          <div className="min-w-0">
            <SirketAdi ad={ilan.companyName} onayli={onayli} className="text-sm font-medium" />
            <h2 ref={baslikRef} tabIndex={-1} className="mt-0.5 outline-none line-clamp-3 break-words text-xl font-extrabold leading-7 tracking-tight text-slate-950">{ilan.title}</h2>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5 2xl:gap-2">
          <a
            href={adres}
            onClick={ilanaGit}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700 ${ODAK_HALKASI}`}
          >
            {kapali || durum === 'yok' ? 'İlanın tamamını gör' : 'İlanın tamamını gör ve başvur'}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => onKaydet(ilan.id)}
            aria-pressed={girisGerekli ? undefined : kayitli}
            title={girisGerekli ? 'Kaydetmek için giriş yap' : undefined}
            className={ikincil}
          >
            <Bookmark aria-hidden className={`h-4 w-4 ${kayitli ? 'fill-blue-600 text-blue-600' : ''}`} />
            {kayitli ? 'Kaydedildi' : 'Kaydet'}
          </button>
          <button
            type="button"
            onClick={() => void ilaniPaylas(ilan, `${window.location.origin}${adres}`).then((oldu) => oldu && setKopyalandi(true))}
            className={ikincil}
          >
            {kopyalandi ? <Check aria-hidden className="h-4 w-4 text-emerald-600" /> : <Share2 aria-hidden className="h-4 w-4" />}
            <span aria-live="polite">{kopyalandi ? 'Kopyalandı' : 'Paylaş'}</span>
          </button>
        </div>
      </div>

      {/* `tabIndex`: kayan alan klavyeyle de kaydırılabilsin. */}
      <div tabIndex={0} role="group" aria-label="İlan ayrıntısı" className="relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600">
        {(konum || sure || sonMetni) && (
          <dl className="flex flex-wrap gap-2">
            {konum && <BilgiKutusu Ikon={MapPin} etiket="Konum">{konum}</BilgiKutusu>}
            {sure && <BilgiKutusu Ikon={Clock} etiket="Süre">{sure}</BilgiKutusu>}
            {sonMetni && <BilgiKutusu Ikon={Calendar} etiket="Son başvuru" acil={Boolean(uyari)}>{sonMetni}</BilgiKutusu>}
          </dl>
        )}

        {beceriler.length > 0 && (
          <div>
            <h3 className={BASLIK}>Aranan şartlar</h3>
            <ul className="mt-2 space-y-1.5">
              {beceriler.map((b) => (
                <li key={b} className="flex items-start gap-2 text-sm leading-6 text-slate-700">
                  <Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="min-w-0 break-words">{b}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-600">İlan metninden otomatik çıkarıldı; eksik olabilir.</p>
          </div>
        )}

        {durum === 'yukleniyor' && (
          <div role="status">
            <span className="sr-only">İlan metni yükleniyor</span>
            <div aria-hidden className="animate-pulse space-y-3">
              <div className="h-5 w-36 rounded bg-gray-100" />
              <div className="h-4 rounded bg-gray-100" />
              <div className="h-4 rounded bg-gray-100" />
              <div className="h-4 w-2/3 rounded bg-gray-100" />
            </div>
          </div>
        )}
        {durum === 'yok' && <p role="status" className="text-sm text-slate-700">Bu ilan artık yayında değil.</p>}
        {durum === 'hata' && (
          <p role="alert" className="text-sm leading-6 text-slate-700">
            İlanın ayrıntısı yüklenemedi.{' '}
            <a href={adres} onClick={ilanaGit} className={`rounded-sm font-semibold text-blue-700 hover:underline ${ODAK_HALKASI}`}>
              İlanın sayfasını aç
            </a>
          </p>
        )}

        {editor && (
          <div>
            <h3 className={BASLIK}>StajımVar özeti</h3>
            <div className="mt-2 space-y-2 text-sm leading-6 text-slate-700">
              {editor.paragraflar.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            {/* EDITOR_OZETI_NOTU'nun kısası; tamamı ilan sayfasında. */}
            <p className="mt-2 text-xs leading-5 text-slate-600">
              Bu özeti StajımVar editörü yazdı; şirketin ilan metni değildir.
            </p>
          </div>
        )}
        {metin && (
          <div>
            <h3 className={BASLIK}>Şirketin ilan metninden</h3>
            {ceviri && <p className="mt-1 text-xs text-slate-600">Otomatik Türkçe çeviri; şirketin resmî ilanı esas alınır.</p>}
            <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-700">{metin}</p>
          </div>
        )}

        {/* Metin gelmeden çizilmiyor: gelince aşağı itilirdi. */}
        {durum !== 'yukleniyor' && benzerler.length > 0 && (
          <section aria-labelledby="benzer-ilanlar" className="border-t border-gray-100 pt-5">
            <h3 id="benzer-ilanlar" className={BASLIK}>Benzer ilanlar</h3>
            <ul className="-mx-2 mt-1">
              {benzerler.map((b) => (
                <li key={b.id}>
                  <a
                    href={`/ilan/${listingSlug(b)}`}
                    onClick={(e) => {
                      if (!duzTik(e)) return;
                      e.preventDefault();
                      onSec(b.id);
                    }}
                    className={`group flex min-h-11 items-center gap-3 rounded-xl p-2 hover:bg-gray-50 ${ODAK_HALKASI}`}
                  >
                    <ListingLogo name={b.companyName} logoUrl={b.companyLogo || undefined} className="!h-12 !w-12 !rounded-xl !p-1" />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 break-words text-sm font-semibold leading-5 text-slate-900 group-hover:text-blue-700">{b.title}</span>
                      <span className="block truncate text-[13px] leading-5 text-slate-600">
                        {[b.companyName, konumMetni(b)].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-slate-500" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {kontrol && <p className="shrink-0 border-t border-gray-100 px-5 py-3 text-xs text-slate-600">Son kaynak kontrolü: {kontrol}</p>}
    </section>
  );
};
