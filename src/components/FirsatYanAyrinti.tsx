import React from 'react';
import { ArrowRight, Banknote, Bookmark, Calendar, Check, ChevronRight, MapPin, Share2 } from 'lucide-react';
import { ListingLogo } from './ListingLogo';
import type { Opportunity } from '../lib/opportunities';
import type { ilanSecimiKur } from '../lib/ilan-secimi.mjs';
import { metninBasi } from '../lib/ilan-secimi.mjs';
import { ilaniPaylas } from '../lib/ilan-paylas';
import { sonBasvuruDurumu, sonGunMetni } from '../lib/ilan-kart-etiketleri.mjs';
import { istanbulBugun } from '../lib/istanbul-bugun.mjs';
import { opportunityAmount } from '../lib/firsat-degerlendirme.mjs';
import { firsatKategorisi, firsatRozetleri } from '../lib/firsat-kategori.mjs';
import { aciklamaDuzMetni } from '../lib/firsat-aciklama.mjs';
import { turkiyeGeneliMi } from '../lib/burs-kesif.mjs';
import { tarihMetni } from '../lib/tarih.mjs';
import { sonKontrolMetni } from '../lib/zaman';
import { ODAK_HALKASI } from '../lib/renk-token';

/**
 * FIRSATLAR: KOMPAKT KART VE SAĞDA SEÇİLİ FIRSAT (29 Aralık 2026, kullanıcı
 * isteği: "burs, program ve yarışmalar sayfalarında ilanlar sayfası gibi
 * olsun").
 *
 * /staj-ilanlari'ndaki düzenin (IlanYanAyrinti) fırsat karşılığı: aynı
 * ölçüler, aynı seçim deposu (lib/ilan-secimi), aynı kart dili. Yalnız 1280
 * px ve üstünde çiziliyor; altında 28 Aralık'ta onaylanan satır kartı
 * (OpportunitiesPage `Card`) duruyor ve satır fırsatın sayfasını açıyor.
 *
 * Kutu fırsat sayfasının YERİNE geçmiyor: resmî kaynak bağlantısı, başvuru
 * hazırlığı ve tam açıklama orada. Kutudaki bilgiler kaydın kendisinden;
 * boş alanın kutusu çizilmiyor, varsayılan uydurulmuyor.
 */
type SecimDeposu = ReturnType<typeof ilanSecimiKur>;
type Uygunluk = { durum: string; not: string | null; kesin: boolean } | null;

/** Yeni sekme, yeni pencere ve orta tuş tarayıcıya bırakılıyor. */
const duzTik = (e: React.MouseEvent) =>
  e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

const kucult = (metin: string) => String(metin ?? '').toLocaleLowerCase('tr-TR');

/* OpportunitiesPage `konumMetni` ile aynı kural: yalnız veriden, "Türkiye" varsayılmıyor. */
function firsatKonumu(item: Opportunity): string | null {
  const yerler = item.cities.length ? item.cities : item.countries;
  const temiz = yerler.map((yer) => String(yer ?? '').trim()).filter(Boolean);
  if (!temiz.length) return null;
  return temiz.length > 2 ? `${temiz.slice(0, 2).join(', ')} +${temiz.length - 2}` : temiz.join(', ');
}

/* Kurum adı başlıkta tamamen geçiyorsa kartta ikinci kez yazılmıyor (satır kartıyla aynı). */
function kurumAdi(item: Opportunity): string | null {
  return kucult(item.title).includes(kucult(item.organizationName).trim()) ? null : item.organizationName;
}

/* Açıklama başlığında tekil ad: "Burs hakkında". */
const TEKIL_AD: Record<string, string> = {
  burslar: 'Burs',
  programlar: 'Program',
  yarismalar: 'Yarışma',
  'kariyer-etkinlikleri': 'Etkinlik',
};

const HAP = 'inline-flex max-w-full items-center rounded-full px-2.5 py-0.5 text-[13px] font-medium leading-5';

interface KompaktFirsatKartiProps {
  item: Opportunity;
  secim: SecimDeposu;
  onSec: (id: string) => void;
  kayitli: boolean;
  /** Verilmezse kaydet düğmesi çizilmiyor (arşiv, şirket hesabı). */
  onKaydet?: (item: Opportunity) => void;
  girisGerekli: boolean;
  arsivde: boolean;
  fit: Uygunluk;
}

/* `memo`: seçim depodan geliyor; liste çizilmeden yalnız eski ve yeni seçili kart yenileniyor. */
export const KompaktFirsatKarti = React.memo<KompaktFirsatKartiProps>(function KompaktFirsatKarti({
  item,
  secim,
  onSec,
  kayitli,
  onKaydet,
  girisGerekli,
  arsivde,
  fit,
}) {
  const seciliMi = () => secim.oku() === item.id;
  const secili = React.useSyncExternalStore(secim.abone, seciliMi, seciliMi);
  const konum = firsatKonumu(item);
  const kurum = kurumAdi(item);
  /* Son başvuru İlanlar kartındaki hapla aynı: yakınsa kırmızı, 30 gün içindeyse "N gün kaldı", değilse tarih. */
  const son = arsivde ? null : sonBasvuruDurumu(item.applicationDeadline);
  const kapanis = arsivde && item.applicationDeadline ? tarihMetni(item.applicationDeadline) : null;
  const tutar = opportunityAmount(item);
  const uygun = (firsatRozetleri(item, { fit }) as { id: string; etiket: string }[]).find((r) => r.id === 'uygun');
  const kayitMetni = girisGerekli
    ? 'Kaydetmek için giriş yap'
    : kayitli
      ? 'Kayıtlardan çıkar'
      : 'Daha sonra bakmak için kaydet';
  const notrHap = `${HAP} ${secili ? 'bg-white' : 'bg-slate-100'} text-slate-700`;
  return (
    <div
      /* İlanlar kartıyla aynı kimlik öneki: kanca geri dönüşte kartın yerini bununla buluyor. */
      id={`internship-card-${item.id}`}
      className={`group relative flex min-w-0 items-start gap-3 rounded-2xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-blue-600 ${
        secili ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white hover:border-gray-300'
      }`}
    >
      <ListingLogo name={item.organizationName} logoUrl={item.organizationLogoUrl} className="!rounded-[14px] !p-1" />
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-2 break-words pr-9 text-[15px] font-semibold leading-5 text-slate-900">
          <a
            href={`/firsatlar/${item.slug}`}
            aria-current={secili ? 'true' : undefined}
            onClick={(e) => {
              if (!duzTik(e)) return;
              e.preventDefault();
              onSec(item.id);
            }}
            className={`outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-blue-700 ${secili ? 'text-blue-700' : ''}`}
          >
            {item.title}
          </a>
        </h3>
        {kurum && <p className="mt-0.5 truncate pr-9 text-[13px] leading-5 text-slate-600">{kurum}</p>}
        {(konum || son || kapanis || tutar.kartSatiri || uygun) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {konum && (
              <span className={notrHap}>
                <span className="truncate">{konum}</span>
              </span>
            )}
            {son && (
              <span className={son.yakin ? `${HAP} bg-rose-50 text-rose-700` : son.kalanMetni ? `${HAP} bg-blue-100 text-blue-800` : notrHap}>
                {!son.bugun && <span className="sr-only">Son başvuru {son.metin} </span>}
                {son.kalanMetni ?? <span aria-hidden>{son.metin}</span>}
              </span>
            )}
            {kapanis && <span className={notrHap}>Kapandı: {kapanis}</span>}
            {tutar.kartSatiri && (
              <span className={notrHap}>
                <span className="truncate">{tutar.kartSatiri}</span>
              </span>
            )}
            {uygun && <span className={`${HAP} bg-emerald-100 text-emerald-800`}>{uygun.etiket}</span>}
          </div>
        )}
      </div>
      {onKaydet && (
        <button
          type="button"
          onClick={() => onKaydet(item)}
          aria-pressed={girisGerekli ? undefined : kayitli}
          aria-label={kayitMetni}
          title={kayitMetni}
          className={`absolute right-0.5 top-0.5 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg ${
            kayitli ? 'text-blue-600' : 'text-slate-500 hover:text-blue-600'
          } ${ODAK_HALKASI}`}
        >
          <Bookmark aria-hidden className={`h-5 w-5 ${kayitli ? 'fill-blue-600' : ''}`} strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
});

interface FirsatYanAyrintiProps {
  secim: SecimDeposu;
  bul: (id: string) => Opportunity | undefined;
  onFirsataGit: (item: Opportunity) => void;
  kayitliMi: (id: string) => boolean;
  onKaydet?: (item: Opportunity) => void;
  girisGerekli: boolean;
  arsivde: boolean;
  /** Benzer fırsatların seçildiği kayıtlar: sayfanın elindeki liste, yeni sorgu yok. */
  adaylar: readonly Opportunity[];
  onSec: (id: string) => void;
}

export const FirsatYanAyrinti: React.FC<FirsatYanAyrintiProps> = ({ secim, bul, kayitliMi, ...kalan }) => {
  const id = React.useSyncExternalStore(secim.abone, secim.oku, secim.oku);
  const item = id ? bul(id) : undefined;
  const benzerdenGelen = React.useRef<string | null>(null);
  if (!item) return null;
  /* `key`: seçim değişince kutu baştan kuruluyor; iç kaydırma başa dönüyor. */
  return (
    <SeciliFirsat
      key={item.id}
      item={item}
      kayitli={kayitliMi(item.id)}
      {...kalan}
      odaklan={benzerdenGelen.current === item.id}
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

/* Aynı kategoriden, son başvurusu en yakın üç kayıt. Sayfanın elindeki listeden; ağ yok. */
function benzerFirsatlar(item: Opportunity, adaylar: readonly Opportunity[]): Opportunity[] {
  const kategori = firsatKategorisi(item.opportunityType);
  return adaylar.filter((a) => a.id !== item.id && firsatKategorisi(a.opportunityType) === kategori).slice(0, 3);
}

const SeciliFirsat: React.FC<
  Omit<FirsatYanAyrintiProps, 'secim' | 'bul' | 'kayitliMi'> & { item: Opportunity; kayitli: boolean; odaklan: boolean }
> = ({ item, kayitli, onFirsataGit, onKaydet, girisGerekli, arsivde, adaylar, onSec, odaklan }) => {
  const baslikRef = React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => {
    if (odaklan) baslikRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const benzerler = React.useMemo(() => benzerFirsatlar(item, adaylar), [item, adaylar]);

  const [kopyalandi, setKopyalandi] = React.useState(false);
  React.useEffect(() => {
    if (!kopyalandi) return;
    const z = window.setTimeout(() => setKopyalandi(false), 2500);
    return () => window.clearTimeout(z);
  }, [kopyalandi]);

  const adres = `/firsatlar/${item.slug}`;
  const firsataGit = (e: React.MouseEvent) => {
    if (!duzTik(e)) return;
    e.preventDefault();
    onFirsataGit(item);
  };

  const bugun = istanbulBugun();
  const son = arsivde ? null : sonBasvuruDurumu(item.applicationDeadline);
  const sonMetni = item.applicationDeadline
    ? [sonGunMetni(item.applicationDeadline, bugun), arsivde ? 'Kapandı' : son?.kalanMetni].filter(Boolean).join(' · ')
    : '';
  const yer = [...item.cities, ...item.countries].map((y) => String(y ?? '').trim()).filter(Boolean);
  /* "Türkiye geneli" yalnız doğrulanmışsa (fırsat sayfasıyla aynı kural); bilinmiyorsa kutu yok. */
  const konum = yer.length ? [...new Set(yer)].join(', ') : turkiyeGeneliMi(item) ? 'Türkiye geneli' : '';
  const tutar = opportunityAmount(item);
  const tur = TEKIL_AD[firsatKategorisi(item.opportunityType)];
  const seviyeVeBolum = [...item.educationLevels, ...item.eligibleDepartments, ...item.eligibleClassYears];
  const aciklama = metninBasi(item.shortDescription?.trim() || aciklamaDuzMetni(item.description ?? ''));
  const sonKontrol = [item.sourceCheckedAt, item.lastCheckedAt].filter(Boolean).sort().pop();
  const kontrol = sonKontrolMetni(sonKontrol)?.replace('Son kontrol: ', '');
  const ikincil = `inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 text-[13px] 2xl:gap-2 2xl:px-3.5 2xl:text-sm font-semibold text-slate-800 hover:bg-gray-50 ${ODAK_HALKASI}`;

  return (
    <section
      aria-label="Seçili fırsat"
      data-yan-ayrinti
      className="flex h-[calc(100vh-104px)] max-h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
    >
      <div className="shrink-0 border-b border-gray-100 p-4 2xl:p-5">
        <div className="flex items-center gap-4">
          <ListingLogo name={item.organizationName} logoUrl={item.organizationLogoUrl} className="!h-16 !w-16 !rounded-2xl" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium leading-5 text-slate-600">{item.organizationName}</p>
            <h2 ref={baslikRef} tabIndex={-1} className="mt-0.5 line-clamp-3 break-words text-xl font-extrabold leading-7 tracking-tight text-slate-950 outline-none">
              {item.title}
            </h2>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5 2xl:gap-2">
          {/* Başvuru kurumun kendi sayfasında; yol fırsat sayfasından geçiyor (resmî kaynak, hazırlık listesi). */}
          <a
            href={adres}
            onClick={firsataGit}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-3 text-sm font-bold text-white hover:bg-blue-700 ${ODAK_HALKASI}`}
          >
            {arsivde ? 'Fırsatın tamamını gör' : 'Fırsatın tamamını gör ve başvur'}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </a>
          {onKaydet && (
            <button
              type="button"
              onClick={() => onKaydet(item)}
              aria-pressed={girisGerekli ? undefined : kayitli}
              title={girisGerekli ? 'Kaydetmek için giriş yap' : undefined}
              className={ikincil}
            >
              <Bookmark aria-hidden className={`h-4 w-4 ${kayitli ? 'fill-blue-600 text-blue-600' : ''}`} />
              {kayitli ? 'Kaydedildi' : 'Kaydet'}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              void ilaniPaylas({ title: item.title, companyName: item.organizationName }, `${window.location.origin}${adres}`, 'fırsatına').then(
                (oldu) => oldu && setKopyalandi(true),
              )
            }
            className={ikincil}
          >
            {kopyalandi ? <Check aria-hidden className="h-4 w-4 text-emerald-600" /> : <Share2 aria-hidden className="h-4 w-4" />}
            <span aria-live="polite">{kopyalandi ? 'Kopyalandı' : 'Paylaş'}</span>
          </button>
        </div>
      </div>

      <div
        tabIndex={0}
        role="group"
        aria-label="Fırsat ayrıntısı"
        className="relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600"
      >
        <dl className="flex flex-wrap gap-2">
          {sonMetni && (
            <BilgiKutusu Ikon={Calendar} etiket={arsivde ? 'Başvuru dönemi' : 'Son başvuru'} acil={Boolean(son?.yakin)}>
              {sonMetni}
            </BilgiKutusu>
          )}
          {!item.applicationDeadline && (
            <BilgiKutusu Ikon={Calendar} etiket="Son başvuru">Resmî kaynakta</BilgiKutusu>
          )}
          {konum && <BilgiKutusu Ikon={MapPin} etiket="Nerede">{konum}</BilgiKutusu>}
          {/* Tutar yalnız resmî kaynaktan doğrulanmışsa (opportunityAmount); değilse kutu yok. */}
          {!tutar.bilinmiyor && tutar.metin && <BilgiKutusu Ikon={Banknote} etiket="Tutar">{tutar.metin}</BilgiKutusu>}
        </dl>

        {aciklama && (
          <div>
            <h3 className={BASLIK}>{tur ? `${tur} hakkında` : 'Hakkında'}</h3>
            <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-slate-700">{aciklama}</p>
          </div>
        )}

        {(item.eligibility?.trim() || seviyeVeBolum.length > 0 || item.minimumGpa != null || item.languageRequirements.length > 0) && (
          <div>
            <h3 className={BASLIK}>Kimler başvurabilir?</h3>
            <ul className="mt-2 space-y-1.5">
              {[
                item.eligibility?.trim(),
                seviyeVeBolum.length ? seviyeVeBolum.join(', ') : null,
                item.minimumGpa != null ? `En düşük not ortalaması: ${item.minimumGpa}` : null,
                item.languageRequirements.length ? `Dil şartı: ${item.languageRequirements.join(', ')}` : null,
              ]
                .filter((x): x is string => Boolean(x))
                .map((satir) => (
                  <li key={satir} className="flex items-start gap-2 text-sm leading-6 text-slate-700">
                    <Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="min-w-0 break-words">{metninBasi(satir, 400)}</span>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {item.requiredDocuments.length > 0 && (
          <div>
            <h3 className={BASLIK}>Gerekli belgeler</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700">
              {item.requiredDocuments.map((b) => (
                <li key={b} className="break-words">{b}</li>
              ))}
            </ul>
          </div>
        )}

        <p className="text-xs leading-5 text-slate-600">
          Başvuru kurumun kendi sayfasında yapılıyor; resmî kaynak bağlantısı fırsatın sayfasında.
        </p>

        {benzerler.length > 0 && (
          <section aria-labelledby="benzer-firsatlar" className="border-t border-gray-100 pt-5">
            <h3 id="benzer-firsatlar" className={BASLIK}>Benzer fırsatlar</h3>
            <ul className="-mx-2 mt-1">
              {benzerler.map((b) => (
                <li key={b.id}>
                  <a
                    href={`/firsatlar/${b.slug}`}
                    onClick={(e) => {
                      if (!duzTik(e)) return;
                      e.preventDefault();
                      onSec(b.id);
                    }}
                    className={`group flex min-h-11 items-center gap-3 rounded-xl p-2 hover:bg-gray-50 ${ODAK_HALKASI}`}
                  >
                    <ListingLogo name={b.organizationName} logoUrl={b.organizationLogoUrl} className="!h-12 !w-12 !rounded-xl !p-1" />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 break-words text-sm font-semibold leading-5 text-slate-900 group-hover:text-blue-700">{b.title}</span>
                      <span className="block truncate text-[13px] leading-5 text-slate-600">
                        {[kurumAdi(b), sonBasvuruDurumu(b.applicationDeadline)?.kalanMetni].filter(Boolean).join(' · ')}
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
