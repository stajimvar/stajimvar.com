import { CIHAZ_SAHIBI } from '../lib/cihaz-kayitlari.mjs';
import { yalnizSektorler } from '../lib/kulup-kategorileri.mjs';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Building2,
  CalendarDays,
  ChevronDown,
  Filter,
  Info,
  Laptop,
  MapPin,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import { SayfaKabugu } from './SayfaKabugu';
import { CompanyLogo } from './CompanyLogo';
import type { SadeIlan } from './SadeIlanKarti';
import { YanAyrintiliIlanlar } from './YanAyrintiliIlanlar';
import { supabase } from '../lib/supabase';
import { SAYFA_GENISLIGI } from '../lib/duzen';
import { KART_EYLEMI } from '../lib/kart-cta';
import { ODAK_HALKASI } from '../lib/renk-token';
import { listingSlug } from '../lib/slug';
import { calismaEtiketi, ilanKonumEtiketi } from '../lib/sehir';
import { aciklanmisCalisma } from '../lib/karar-seridi.mjs';
import { useKayitliIlanlar } from '../lib/kayitli-ilanlar';
import { useCokGenisEkran } from '../lib/ekran-genisligi';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import { ARSIV_SAYFA_BOYU, arsivSayfaNumaralari } from '../lib/seo/ilan-arsivi.mjs';
import { listeMetni, listeSecicisi, sehirIlanlari, sehirYolu } from '../lib/seo/sehir-ilanlari.mjs';
import { baslikYillari } from '../lib/seo/yaz-staji.mjs';
import { ilkVeriKullanildi, ilkVeriyiBekle } from '../lib/ilk-veri';
import {
  BOS_SUZGEC,
  siralamaSecenekleri,
  suzgecVarMi,
  yazIlanlariniSirala,
  yazIlanlariniSuz,
  yazSecenekleri,
} from '../lib/yaz-staji-suzgec.mjs';

const SLUG = 'yaz-staji';

/*
  Ortak SEHIR_ILAN_SECIMI'nden AYRI: süzgeç alanı, beyan kaynağı (origin) ve
  şirket onayı yalnız bu ekranda gerekiyor; kenar ve şehir sayfalarının
  sorgusu büyümesin. Hangi ilanın listeye girdiği yine ortak kural
  (sehirIlanlari + listeSecicisi).
*/
const YAZ_ILAN_SECIMI =
  'id,title,city,il,ilce,country_code,work_type,origin,alan_idleri,posted_at,created_at,updated_at,application_deadline,ilan_tipi,status,companies(name,logo_url,verified)';

interface YazIlani extends SadeIlan {
  origin: string | null;
  alan_idleri: string[] | null;
  companies: { name: string | null; logo_url: string | null; verified: boolean | null } | null;
}
interface Alan {
  id: string;
  ad: string;
}
interface Veri {
  ilanlar: YazIlani[];
  alanlar: Alan[];
}
interface Suzgec {
  calisma: readonly string[];
  sehir: string;
  alan: string;
}

async function veriGetir(): Promise<Veri> {
  const [ilan, alan] = await Promise.all([
    supabase.from('listings').select(YAZ_ILAN_SECIMI).eq('status', 'published'),
    /* `sectors` üretilmiş tiplerde yok; queries/index.ts ile aynı köprü. */
    (supabase as unknown as { from: (tablo: string) => any })
      .from('sectors')
      .select('id,ad,slug')
      .eq('aktif', true)
      .order('sira', { ascending: true }),
  ]);
  if (ilan.error) throw ilan.error;
  return {
    ilanlar: sehirIlanlari((ilan.data ?? []) as unknown[], listeSecicisi(SLUG)) as YazIlani[],
    /* Alan adları gelmezse liste yine açılıyor; yalnız o süzgeç çizilmiyor. */
    alanlar: alan.error ? [] : yalnizSektorler<Alan & { slug: string }>(alan.data),
  };
}

const SAYI_IKONLARI: LucideIcon[] = [Briefcase, Building2, CalendarDays];
const SECIM =
  `min-h-11 w-full cursor-pointer appearance-none rounded-xl border border-gray-300 bg-white pl-3 pr-10 text-base text-gray-900 sm:text-sm ${ODAK_HALKASI}`;

const Etiket: React.FC<{ Ikon: LucideIcon; children: React.ReactNode }> = ({ Ikon, children }) => (
  <li className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-sm text-slate-800">
    <Ikon aria-hidden className="h-4 w-4 shrink-0 text-blue-700" />
    <span className="min-w-0 break-words">{children}</span>
  </li>
);

const SecimKutusu: React.FC<{
  id: string;
  baslik: string;
  hepsi: string;
  deger: string;
  secenekler: { id: string; ad: string; adet: number }[];
  onSec: (deger: string) => void;
  not?: string;
}> = ({ id, baslik, hepsi, deger, secenekler, onSec, not }) => (
  <div className="border-t border-gray-200 pt-4">
    <label htmlFor={id} className="text-sm font-bold text-gray-900">{baslik}</label>
    <div className="relative mt-2">
      <select id={id} value={deger} onChange={(e) => onSec(e.target.value)} className={SECIM} aria-describedby={not ? `${id}-not` : undefined}>
        <option value="">{hepsi}</option>
        {secenekler.map((s) => (
          <option key={s.id} value={s.id}>{`${s.ad} (${s.adet})`}</option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-700" />
    </div>
    {not && <p id={`${id}-not`} className="mt-2 text-[13px] leading-5 text-gray-600">{not}</p>}
  </div>
);

/**
 * /staj-ilanlari/yaz-staji — kullanıcının tasarımı (25 Aralık 2026).
 *
 * Süzgeç ve sıralama sayfadaki 30 ilanı değil tüm listeyi işliyor; o yüzden
 * ikisinden biri seçiliyken sayfalama ekranda (düğme), seçim yokken ön
 * renderla aynı taranabilir adreslerde (bağlantı) yürüyor.
 */
export const YazStajiIlanlari: React.FC<{
  sayfa: number;
  ogrenciId: string | null;
  onGirisGerekli: () => void;
  onBack: () => void;
  onNavigate: (yol: string) => void;
}> = ({ sayfa, ogrenciId, onGirisGerekli, onBack, onNavigate }) => {
  /* İlk açılışta ön render veri gelene kadar ekranda kalıyor (lib/ilk-veri). */
  const ilk = ilkVeriyiBekle(`konu:${SLUG}`, veriGetir);
  const [veri, setVeri] = useState<Veri | null>(ilk?.deger ?? null);
  const [hata, setHata] = useState(Boolean(ilk?.hata));
  const ilkGeldi = useRef(Boolean(ilk));
  useEffect(() => {
    ilkVeriKullanildi();
    if (ilkGeldi.current) return;
    let iptal = false;
    veriGetir().then(
      (v) => !iptal && setVeri(v),
      () => !iptal && setHata(true),
    );
    return () => {
      iptal = true;
    };
  }, []);

  const { kayitlilar, kaydet } = useKayitliIlanlar(ogrenciId, onGirisGerekli);
  const cokGenis = useCokGenisEkran();

  const [suzgec, setSuzgec] = useState<Suzgec>(BOS_SUZGEC);
  const [sira, setSira] = useState('onerilen');
  const [secimSayfasi, setSecimSayfasi] = useState(1);
  const [panelAcik, setPanelAcik] = useState(false);
  const listeBasi = useRef<HTMLDivElement>(null);

  const ilanlar = veri?.ilanlar ?? null;
  const secenekler = useMemo(() => yazSecenekleri(veri?.ilanlar ?? [], veri?.alanlar ?? []), [veri]);
  const siralar = useMemo(() => siralamaSecenekleri(veri?.ilanlar ?? []), [veri]);
  const sonuc = useMemo(
    () => yazIlanlariniSirala(yazIlanlariniSuz(veri?.ilanlar ?? [], suzgec), sira) as YazIlani[],
    [veri, suzgec, sira],
  );

  const suzgecli = suzgecVarMi(suzgec);
  const ekrandaSayfala = suzgecli || sira !== 'onerilen';
  const adresSayfalari = ilanlar ? Math.max(1, Math.ceil(ilanlar.length / ARSIV_SAYFA_BOYU)) : 1;
  const gecerli = Boolean(ilanlar) && sayfa >= 1 && sayfa <= adresSayfalari;
  const toplamSayfa = Math.max(1, Math.ceil(sonuc.length / ARSIV_SAYFA_BOYU));
  const buSayfa = ekrandaSayfala ? Math.min(secimSayfasi, toplamSayfa) : sayfa;
  const bu = sonuc.slice((buSayfa - 1) * ARSIV_SAYFA_BOYU, buSayfa * ARSIV_SAYFA_BOYU);
  const metin = listeMetni(SLUG, { sayfa, toplamSayfa: adresSayfalari, liste: ilanlar ?? [] })!;

  useEffect(() => {
    if (!gecerli) return;
    return sayfaMetaAyarla({ baslik: metin.baslik, aciklama: metin.aciklama, yol: sehirYolu(SLUG, sayfa) });
  }, [sayfa, gecerli, metin.baslik, metin.aciklama]);

  const git = (e: React.MouseEvent<HTMLAnchorElement>, yol: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(yol);
  };
  const sec = (ek: Partial<Suzgec>) => {
    setSuzgec((s) => ({ ...s, ...ek }));
    setSecimSayfasi(1);
  };
  const temizle = () => sec(BOS_SUZGEC);
  const seciliAdet = suzgec.calisma.length + (suzgec.sehir ? 1 : 0) + (suzgec.alan ? 1 : 0);

  /* Tek sayfa düğmesi: seçim yokken gerçek adres, seçim varken ekran durumu. */
  const sayfaDugmesi = (k: number, icerik: React.ReactNode, anahtar?: string) => {
    const sinif = `inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg px-1 text-blue-700 hover:underline ${ODAK_HALKASI}`;
    return ekrandaSayfala ? (
      <button
        key={anahtar}
        type="button"
        className={sinif}
        onClick={() => {
          setSecimSayfasi(k);
          listeBasi.current?.scrollIntoView({ block: 'start' });
        }}
      >
        {icerik}
      </button>
    ) : (
      <a key={anahtar} href={sehirYolu(SLUG, k)} onClick={(e) => git(e, sehirYolu(SLUG, k))} className={sinif}>
        {icerik}
      </a>
    );
  };

  const listeAlti = (
    <>
      {toplamSayfa > 1 && (
        <nav aria-label="Sayfalar" className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold">
          {buSayfa > 1 && sayfaDugmesi(buSayfa - 1, '← Önceki sayfa', 'once')}
          {arsivSayfaNumaralari(buSayfa, toplamSayfa).map((k, i) =>
            k === null ? (
              <span key={`b-${i}`} aria-hidden="true" className="text-gray-500">…</span>
            ) : k === buSayfa ? (
              <span key={k} aria-current="page" className="inline-flex min-h-11 min-w-11 items-center justify-center text-gray-900">{k}</span>
            ) : (
              sayfaDugmesi(k, k, String(k))
            ),
          )}
          {buSayfa < toplamSayfa && sayfaDugmesi(buSayfa + 1, 'Sonraki sayfa →', 'sonra')}
        </nav>
      )}
      <p className="mt-4">
        <a href="/staj-ilanlari" onClick={(e) => git(e, '/staj-ilanlari')} className={`inline-flex min-h-11 items-center rounded-lg text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}>
          Türkiye'deki tüm staj ilanları →
        </a>
      </p>
    </>
  );

  return (
    <SayfaKabugu icerikGenisligi={SAYFA_GENISLIGI} ustBosluk="pt-2 sm:pt-4">
      <div className="mb-2 flex min-h-11 flex-wrap items-center gap-x-6 text-sm sm:mb-3">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg font-semibold text-gray-700 hover:text-gray-900 ${ODAK_HALKASI}`}
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Geri
        </button>
        <nav aria-label="Sayfa yolu" className="flex items-center gap-1.5 text-gray-700">
          <a
            href="/staj-ilanlari"
            onClick={(e) => git(e, '/staj-ilanlari')}
            className={`inline-flex min-h-11 items-center rounded-lg hover:text-blue-700 ${ODAK_HALKASI}`}
          >
            Staj ilanları
          </a>
          <span aria-hidden>›</span>
          <span aria-current="page">{metin.kirinti}</span>
        </nav>
      </div>

      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-50 to-blue-100">
        <div className="relative z-10 p-5 sm:p-8 lg:w-[54%] lg:py-7 lg:pl-12 lg:pr-4">
          <p className="inline-flex items-center gap-2 rounded-xl bg-blue-100 px-3 py-1.5 text-sm font-bold text-slate-900">
            <Sun aria-hidden className="h-4 w-4 text-blue-600" />
            {metin.kirinti}
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl xl:text-5xl">
            {metin.h1On} <span className="text-blue-600">{metin.yil}</span>
          </h1>
          {gecerli && (
            <>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-700 sm:text-base">{metin.giris}</p>
              <ul className="mt-4 grid grid-cols-3 gap-2 sm:flex sm:gap-8">
                {metin.sayilar!.map(([sayi, ad], n) => {
                  const Ikon = SAYI_IKONLARI[n];
                  return (
                    <li key={ad} className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/70 text-blue-600 sm:h-11 sm:w-11">
                        <Ikon aria-hidden className="h-5 w-5 sm:h-6 sm:w-6" />
                      </span>
                      <span className="min-w-0 text-sm leading-5 text-slate-800">
                        <strong className="block text-lg leading-6 text-slate-900">{sayi}</strong> {ad}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
        {/*
          Fotoğraf tasarım görselinden kırpıldı (785x270). Geniş ekranda sağda,
          sol kenarı zemine eriyor; telefonda metnin ALTINDA kendi satırında.
          Erime maskeyle: zemin de gradyan olduğu için üstüne renk bindirmek
          fotoğrafın başladığı yerde dikey bir çizgi bırakıyordu (görüldü).
          Ölçü yazılı: görsel inince düzen kaymıyor.
        */}
        <div className="relative lg:absolute lg:inset-y-0 lg:right-0 lg:w-[46%] xl:w-[54%]">
          <picture>
            <source srcSet="/anasayfa-gorselleri/yaz-staji-ogrenciler-785.avif" type="image/avif" />
            <img
              src="/anasayfa-gorselleri/yaz-staji-ogrenciler-785.webp"
              alt=""
              width={785}
              height={270}
              decoding="async"
              className="block h-auto w-full lg:h-full lg:object-cover lg:object-[70%_30%] [mask-image:linear-gradient(to_bottom,transparent,black_35%)] lg:[mask-image:linear-gradient(to_right,transparent,black_40%)]"
            />
          </picture>
        </div>
      </header>

      {gecerli && metin.rehber && (
        <p className="mt-3 flex items-start gap-3 rounded-2xl bg-blue-50 px-4 py-3 text-sm leading-6 text-slate-800 sm:mt-4 sm:px-6 sm:text-base">
          <Info aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
          <span className="min-w-0">
            {metin.rehber.map(([once, bag, adres]) => (
              <React.Fragment key={once}>
                {once}
                {adres && (
                  <a href={adres} onClick={(e) => git(e, adres)} className={`rounded font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}>
                    {bag}
                  </a>
                )}
              </React.Fragment>
            ))}
          </span>
        </p>
      )}

      {hata && <p className="mt-5 text-sm text-gray-700" role="alert">İlanlar şu an yüklenemedi. Sayfayı yenilemeyi dene.</p>}
      {!hata && !ilanlar && <p className="mt-5 text-sm text-gray-600" role="status">Yükleniyor…</p>}
      {ilanlar && !gecerli && (
        <p className="mt-5 text-sm text-gray-700">
          Bu sayfa yok.{' '}
          <a href={sehirYolu(SLUG)} onClick={(e) => git(e, sehirYolu(SLUG))} className="font-bold text-blue-700">İlk sayfaya dön</a>
        </p>
      )}
      {gecerli && ilanlar!.length === 0 && <p className="mt-5 text-sm text-gray-700">{metin.bos}</p>}

      {gecerli && ilanlar!.length > 0 && (
        <div className="mt-4 grid items-start gap-4 sm:mt-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-4">
          <div className="min-w-0">
            <button
              type="button"
              aria-expanded={panelAcik}
              aria-controls="yaz-suzgec"
              onClick={() => setPanelAcik((a) => !a)}
              className={`flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 lg:hidden ${ODAK_HALKASI}`}
            >
              <Filter aria-hidden className="h-4 w-4 text-blue-600" />
              Filtreler{seciliAdet > 0 ? ` (${seciliAdet})` : ''}
              <ChevronDown aria-hidden className={`ml-auto h-4 w-4 transition-transform ${panelAcik ? 'rotate-180' : ''}`} />
            </button>
            <section
              id="yaz-suzgec"
              aria-label="Filtreler"
              className={`${panelAcik ? 'mt-2 block' : 'hidden'} space-y-4 rounded-2xl border border-gray-200 bg-white p-4 lg:mt-0 lg:block lg:p-5`}
            >
              {/* Telefonda başlığı açma düğmesi zaten söylüyor; satır yalnız Temizle için. */}
              <div className={`${suzgecli ? 'flex' : 'hidden lg:flex'} min-h-11 items-center justify-between gap-3`}>
                <h2 className="hidden items-center gap-2 text-lg font-bold text-gray-900 lg:flex">
                  <Filter aria-hidden className="h-5 w-5 text-blue-600" />
                  Filtreler
                </h2>
                {suzgecli && (
                  <button type="button" onClick={temizle} className={`ml-auto min-h-11 cursor-pointer rounded-lg px-2 text-sm font-semibold text-blue-700 hover:underline ${ODAK_HALKASI}`}>
                    Temizle
                  </button>
                )}
              </div>
              <fieldset className="border-gray-200 lg:border-t lg:pt-4">
                <legend className="float-left mb-1 w-full text-sm font-bold text-gray-900">Çalışma yeri</legend>
                <div className="clear-both">
                  {secenekler.calisma.map((c) => (
                    <label key={c.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-gray-800">
                      <input
                        type="checkbox"
                        checked={suzgec.calisma.includes(c.id)}
                        onChange={(e) =>
                          sec({ calisma: e.target.checked ? [...suzgec.calisma, c.id] : suzgec.calisma.filter((x) => x !== c.id) })
                        }
                        className={`h-5 w-5 shrink-0 cursor-pointer accent-blue-600 ${ODAK_HALKASI}`}
                      />
                      {c.ad} ({c.adet})
                    </label>
                  ))}
                </div>
              </fieldset>
              {secenekler.sehirler.length > 0 && (
                <SecimKutusu id="yaz-sehir" baslik="Şehir" hepsi="Tüm şehirler" deger={suzgec.sehir} secenekler={secenekler.sehirler} onSec={(sehir) => sec({ sehir })} />
              )}
              {secenekler.alanlar.length > 0 && (
                <SecimKutusu
                  id="yaz-alan"
                  baslik="Alan"
                  hepsi="Tüm alanlar"
                  deger={suzgec.alan}
                  secenekler={secenekler.alanlar}
                  onSec={(alan) => sec({ alan })}
                  /* Alanı boş ilan bir alan seçilince düşüyor; sessizce kaybolmasın. */
                  not={secenekler.alansiz > 0 ? `${secenekler.alansiz} ilanın alanı belli değil; alan seçince listede görünmezler.` : undefined}
                />
              )}
            </section>
          </div>

          <div ref={listeBasi} className="min-w-0 scroll-mt-24">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 className="text-sm font-normal text-gray-800 sm:text-base" aria-live="polite">
                <strong>{sonuc.length}</strong> ilan listeleniyor
              </h2>
              {siralar.length > 1 && (
                <div className={`relative inline-flex min-h-11 max-w-full items-center rounded-full border border-gray-300 bg-white pl-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600`}>
                  <label htmlFor="yaz-sira" className="shrink-0 text-sm text-gray-700">Sıralama:</label>
                  <select
                    id="yaz-sira"
                    value={sira}
                    onChange={(e) => {
                      setSira(e.target.value);
                      setSecimSayfasi(1);
                    }}
                    className="min-h-11 min-w-0 cursor-pointer appearance-none bg-transparent pl-1.5 pr-10 text-base font-bold text-gray-900 outline-none sm:text-sm"
                  >
                    {siralar.map((s) => (
                      <option key={s.id} value={s.id}>{s.ad}</option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden className="pointer-events-none absolute right-4 h-4 w-4 text-gray-700" />
                </div>
              )}
            </div>

            {sonuc.length === 0 ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center">
                <p className="font-bold text-gray-900">Bu filtrelere uyan yaz stajı ilanı yok.</p>
                <p className="mt-1 text-sm text-gray-600">Filtreleri temizleyince {ilanlar!.length} ilan yeniden listelenir.</p>
                <button type="button" onClick={temizle} className={`mt-4 ${KART_EYLEMI.kenar}`}>Temizle</button>
              </div>
            ) : cokGenis ? (
              /* `key`: geri tuşuyla başka sayfa numarasına dönünce o kaydın seçimi okunsun. */
              <YanAyrintiliIlanlar
                key={sayfa}
                ilanlar={bu}
                onNavigate={onNavigate}
                kayitlilar={kayitlilar}
                onKaydet={kaydet}
                girisGerekli={!(ogrenciId ?? CIHAZ_SAHIBI)}
              >
                {listeAlti}
              </YanAyrintiliIlanlar>
            ) : (
              <ul className="space-y-3 sm:space-y-4">
                {bu.map((ilan) => {
                  const yol = `/ilan/${listingSlug(ilan)}`;
                  const sirket = ilan.companies?.name ?? '';
                  const konum = ilan.il || ilan.city ? ilanKonumEtiketi(ilan) : '';
                  const calisma = calismaEtiketi(aciklanmisCalisma(ilan));
                  const kayitli = kayitlilar.has(ilan.id);
                  const kayitMetni = !(ogrenciId ?? CIHAZ_SAHIBI)
                    ? 'Kaydetmek için giriş yap'
                    : kayitli
                      ? 'Kayıtlardan çıkar'
                      : 'Daha sonra bakmak için kaydet';
                  return (
                    <li key={ilan.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-gray-300 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
                      <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-5">
                        <CompanyLogo name={sirket} logoUrl={ilan.companies?.logo_url ?? ''} className="h-16 w-16 shrink-0 rounded-xl p-1.5 text-xl sm:h-24 sm:w-24 sm:p-2 sm:text-2xl" />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-bold leading-6 text-slate-900 sm:text-lg">
                            <a href={yol} onClick={(e) => git(e, yol)} className={`break-words rounded hover:text-blue-700 ${ODAK_HALKASI}`}>{ilan.title}</a>
                          </h3>
                          {sirket && (
                            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-gray-700 sm:text-base">
                              <span className="min-w-0 break-words">{sirket}</span>
                              {ilan.companies?.verified === true && (
                                <>
                                  <BadgeCheck aria-hidden className="h-5 w-5 shrink-0 fill-blue-600 text-white" />
                                  <span className="sr-only">Doğrulanmış şirket</span>
                                </>
                              )}
                            </p>
                          )}
                          <ul className="mt-2 flex min-w-0 flex-wrap gap-2">
                            {konum && <Etiket Ikon={MapPin}>{konum}</Etiket>}
                            {calisma && <Etiket Ikon={Laptop}>{calisma}</Etiket>}
                            {baslikYillari(ilan.title).includes(metin.yil!) && <Etiket Ikon={CalendarDays}>{metin.yil} Yaz Stajı</Etiket>}
                          </ul>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => kaydet(ilan.id)}
                          aria-pressed={ogrenciId ?? CIHAZ_SAHIBI ? kayitli : undefined}
                          aria-label={`${kayitMetni}: ${ilan.title}`}
                          title={kayitMetni}
                          className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white transition-colors hover:border-blue-300 hover:text-blue-600 ${kayitli ? 'text-blue-600' : 'text-slate-800'} ${ODAK_HALKASI}`}
                        >
                          <Bookmark aria-hidden className={`h-5 w-5 ${kayitli ? 'fill-blue-600' : ''}`} />
                        </button>
                        <a href={yol} onClick={(e) => git(e, yol)} aria-label={`${ilan.title} ilanını incele`} className={`flex-1 sm:flex-none sm:px-6 ${KART_EYLEMI.dolu}`}>
                          İlanı İncele
                          <ArrowRight aria-hidden className="h-4 w-4" />
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {(!cokGenis || sonuc.length === 0) && listeAlti}
          </div>
        </div>
      )}
    </SayfaKabugu>
  );
};
