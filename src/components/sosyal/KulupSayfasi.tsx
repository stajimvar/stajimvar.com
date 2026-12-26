import React from 'react';
import { ArrowLeft, CheckCircle2, ChevronRight, Crown, Home, Image as ImageIcon, Info, Settings, Users } from 'lucide-react';
import { BIRINCIL_EYLEM, ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  begeniDurumuGetir,
  kaydetmeDurumuGetir,
  kulupAkisiGetir,
  kulupUyeleriGetir,
  yorumSayilariGetir,
  type AkisPaylasimi,
  type AlanToplulugu,
  type BegeniDurumu,
  type KulupUyesi,
} from '../../lib/queries/sosyal';
import { KULUP_GORSELI_OLANLAR } from '../../lib/kulup-kategorileri.mjs';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { KULUP_IKONLARI } from './SektorKulupleri';
import { AkisKarti } from './AkisKarti';
import { YaziPaylasimKutusu } from './YaziPaylasimKutusu';
import { ProfilFotografi } from './ProfilFotografi';
import { PaylasimIzgarasi } from './PaylasimIzgarasi';
import { ListingLogo } from '../ListingLogo';
import { listingSlug } from '../../lib/slug';
import { fetchSektorIlanlari } from '../../lib/queries/anasayfa';
import type { InternshipListing } from '../../types';

/**
 * KULÜP SAYFASI (/topluluklar/<slug>) — 19 Aralık 2026, kullanıcı tasarımı.
 *
 * Yalnız GERÇEK veri:
 *   · Afiş: kulübün kart görselinin fotoğraf kısmı + HTML ad ve ikon.
 *   · Sekmeler: Akış (kulüp üyelerinin paylaşımları) ve Üyeler. Tasarımdaki
 *     "Etkinlikler" ve "Dosyalar" yok: sitede bu özellikler yok.
 *   · Üye ve etkinlik SAYISI yok (kullanıcı kararı / özellik yok).
 *   · "Kulüp Hakkında": sektör, katılım durumu, kurucu kontenjanı, kurallar.
 *     Tasarımdaki "Kuruluş: 2024" gibi veri olmayan satır yok.
 *   · Akış ve üye listesi yalnız ÜYEYE görünüyor ("uyelik okunur" ve
 *     paylaşım görünürlüğü sunucuda); üye olmayana sebep yazıyor.
 *   · "Ayrıl" burada yok: Profil → Ayarlar → Topluluk ve kulüpler.
 */
export const KulupSayfasi: React.FC<{
  topluluk: AlanToplulugu;
  kurucuMu: boolean;
  kontenjanAcik: boolean | null;
  islemde: boolean;
  islemHatasi: string | null;
  onKatil: () => void;
  /** Paylaşım ön koşulu (profil yayında + alan seçili); bilinmiyorsa false. */
  paylasabilirMi: boolean;
  onNavigate: (yol: string) => void;
}> = ({ paylasabilirMi, topluluk, kurucuMu, kontenjanAcik, islemde, islemHatasi, onKatil, onNavigate }) => {
  const [sekme, setSekme] = React.useState<'akis' | 'medya' | 'uyeler' | 'hakkinda'>('akis');
  const [uyeler, setUyeler] = React.useState<KulupUyesi[] | null>(null);
  const [akis, setAkis] = React.useState<AkisPaylasimi[] | null>(null);
  const [hata, setHata] = React.useState(false);
  const [begeniler, setBegeniler] = React.useState<Map<string, BegeniDurumu>>(new Map());
  const [kayitlilar, setKayitlilar] = React.useState<Set<string>>(new Set());
  const [yorumSayilari, setYorumSayilari] = React.useState<Map<string, number>>(new Map());
  const [tazele, setTazele] = React.useState(0);

  React.useEffect(() => {
    if (!topluluk.uyeMiyim) return;
    let iptal = false;
    (async () => {
      try {
        const u = await kulupUyeleriGetir(topluluk.sektorId);
        if (iptal) return;
        setUyeler(u);
        const p = await kulupAkisiGetir(u.map((x) => x.profilId));
        if (iptal) return;
        setAkis(p);
        const idler = p.map((x) => x.id);
        const [b, k, y] = await Promise.all([
          begeniDurumuGetir(idler).catch(() => new Map<string, BegeniDurumu>()),
          kaydetmeDurumuGetir(idler).catch(() => new Set<string>()),
          yorumSayilariGetir(idler).catch(() => new Map<string, number>()),
        ]);
        if (!iptal) {
          setBegeniler(b);
          setKayitlilar(k);
          setYorumSayilari(y);
        }
      } catch {
        if (!iptal) setHata(true);
      }
    })();
    return () => {
      iptal = true;
    };
  }, [topluluk.sektorId, topluluk.uyeMiyim, tazele]);

  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
  const Ikon = KULUP_IKONLARI[topluluk.slug] ?? Users;
  const gorselVar = KULUP_GORSELI_OLANLAR.has(topluluk.slug);

  /* Sektör fırsatları: kulübün sektörüne bağlı gerçek ilanlar (yoksa kart yok). */
  const [ilanlar, setIlanlar] = React.useState<InternshipListing[]>([]);
  React.useEffect(() => {
    let iptal = false;
    fetchSektorIlanlari(topluluk.sektorId, 3).then((l) => !iptal && setIlanlar(l));
    return () => {
      iptal = true;
    };
  }, [topluluk.sektorId]);

  const durumMetni = topluluk.uyeMiyim
    ? kurucuMu
      ? 'Kurucu Üyesin'
      : 'Üyesin'
    : topluluk.uygunMu
      ? 'Bölümüne açık'
      : 'Bölümüne açık değil';

  const SEKMELER = [
    { id: 'akis', etiket: 'Akış', ikon: Home },
    { id: 'medya', etiket: 'Medya', ikon: ImageIcon },
    { id: 'uyeler', etiket: 'Üyeler', ikon: Users },
    { id: 'hakkinda', etiket: 'Hakkında', ikon: Info },
  ] as const;

  const hakkindaKarti = (
    <section aria-labelledby="kulup-hakkinda" className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 id="kulup-hakkinda" className="text-lg font-extrabold text-gray-900">Kulüp Hakkında</h2>
        <Info aria-hidden className="h-5 w-5 text-gray-500" />
      </div>
      <dl className="space-y-2.5 text-sm">
        <div className="grid grid-cols-[110px_1fr] gap-2">
          <dt className="text-gray-600">Sektör</dt>
          <dd className="text-gray-900">{topluluk.ad}</dd>
        </div>
        <div className="grid grid-cols-[110px_1fr] gap-2">
          <dt className="text-gray-600">Katılım</dt>
          <dd className="text-gray-900">{topluluk.uygunMu || topluluk.uyeMiyim ? 'Bölümüne açık' : 'Bölümüne açık değil'}</dd>
        </div>
        {kontenjanAcik !== null && (
          <div className="grid grid-cols-[110px_1fr] gap-2">
            <dt className="text-gray-600">Kurucu Üye</dt>
            <dd className="text-gray-900">{kontenjanAcik ? 'İlk 50 öğrenci üyeye kalıcı rozet; kontenjan açık' : 'İlk 50 kontenjanı doldu'}</dd>
          </div>
        )}
      </dl>
      <a
        href="/topluluklar#kulup-kurallari"
        onClick={git('/topluluklar#kulup-kurallari')}
        className="inline-flex min-h-9 items-center text-sm font-bold text-blue-700 hover:underline"
      >
        Kulüp kurallarını oku
      </a>
    </section>
  );

  const firsatlarKarti =
    ilanlar.length > 0 ? (
      <section aria-labelledby="kulup-firsatlari" className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 id="kulup-firsatlari" className="text-lg font-extrabold text-gray-900">Sektör Fırsatları</h2>
          <a href="/" onClick={git('/')} className={`inline-flex min-h-9 items-center gap-1 text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}>
            Tümünü Gör <ChevronRight aria-hidden className="h-4 w-4" />
          </a>
        </div>
        <ul className="mt-3 space-y-3">
          {ilanlar.map((ilan) => {
            const yol = `/ilan/${listingSlug(ilan)}`;
            return (
              <li key={ilan.id}>
                <a href={yol} onClick={git(yol)} className={`group flex items-center gap-3 rounded-xl ${ODAK_HALKASI}`}>
                  <ListingLogo name={ilan.companyName} logoUrl={ilan.companyLogo || undefined} className="!h-10 !w-10 shrink-0 !rounded-lg !p-1 !text-xs" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-gray-900 group-hover:text-blue-700">{ilan.title}</span>
                    <span className="block truncate text-xs text-gray-500">{ilan.companyName}</span>
                  </span>
                  <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-gray-400" />
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    ) : null;

  const icerik = !topluluk.uyeMiyim ? (
    <p className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
      Kulübün akışı ve üyeleri üye olunca görünür.
    </p>
  ) : hata ? (
    <div role="alert" className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
      Kulüp içeriği alınamadı.{' '}
      <button type="button" onClick={() => { setHata(false); setTazele((n) => n + 1); }} className="font-bold text-blue-700 underline">
        Yeniden dene
      </button>
    </div>
  ) : sekme === 'akis' ? (
    <>
      <div className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <YaziPaylasimKutusu
          hazirMi
          paylasabilirMi={paylasabilirMi}
          onOnKosulEksik={() => onNavigate('/cv')}
          onNavigate={onNavigate}
          onTamamlandi={() => setTazele((n) => n + 1)}
          yerTutucu="Kulüpte bir paylaşım yap…"
        />
      </div>
      {akis === null ? (
        <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-gray-100" />
      ) : akis.length === 0 ? (
        <p className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
          Kulüpte henüz paylaşım yok. İlk paylaşımı sen yap.
        </p>
      ) : (
        <div className="space-y-4">
          {akis.map((p) => (
            <AkisKarti
              key={p.id}
              paylasim={p}
              begeni={begeniler.get(p.id)}
              kayitliMi={kayitlilar.has(p.id)}
              yorumAdedi={yorumSayilari.get(p.id) ?? 0}
              onProfilAc={(ad) => onNavigate(profilYolu(ad))}
              onBegeniDegisti={(id, yeni) => setBegeniler((o) => new Map(o).set(id, yeni))}
              onKayitDegisti={(id, k) =>
                setKayitlilar((o) => {
                  const y = new Set(o);
                  if (k) y.add(id);
                  else y.delete(id);
                  return y;
                })
              }
            />
          ))}
        </div>
      )}
    </>
  ) : sekme === 'medya' ? (
    <PaylasimIzgarasi
      paylasimlar={(akis ?? []).filter((p) => p.gorselSayisi > 0)}
      durum={akis === null ? 'yukleniyor' : 'hazir'}
      gorunum="galeri"
    />
  ) : sekme === 'hakkinda' ? (
    hakkindaKarti
  ) : uyeler === null ? (
    <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-gray-100" />
  ) : (
    <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white shadow-sm">
      {uyeler.map((u) => {
        const yol = u.kullaniciAdi ? profilYolu(u.kullaniciAdi) : null;
        const ad = u.gorunenAd ?? (u.kullaniciAdi ? `@${u.kullaniciAdi}` : 'Üye');
        const satir = (
          <>
            <ProfilFotografi ad={ad} yol={u.avatarYolu} className="h-10 w-10 shrink-0 rounded-full text-sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-gray-900">{ad}</span>
              {u.bolumEtiketi && <span className="block truncate text-xs text-gray-600">{u.bolumEtiketi}</span>}
            </span>
            {u.kurucuMu && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                <Crown aria-hidden className="h-3 w-3" /> Kurucu Üye
              </span>
            )}
          </>
        );
        return (
          <li key={u.profilId}>
            {yol ? (
              <a href={yol} onClick={git(yol)} className={`flex items-center gap-3 px-4 py-3 hover:bg-gray-50 ${ODAK_HALKASI}`}>
                {satir}
              </a>
            ) : (
              <div className="flex items-center gap-3 px-4 py-3">{satir}</div>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="space-y-4">
      <a
        href="/topluluklar"
        onClick={git('/topluluklar')}
        className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-base font-semibold text-gray-700 hover:text-gray-900 ${ODAK_HALKASI}`}
      >
        <ArrowLeft aria-hidden className="h-5 w-5" /> Topluluklara Dön
      </a>

      {/*
        21 Aralık 2026 (kullanıcı tasarımı): solda Kulüp Menüsü, ortada kapaklı
        başlık + sekmeler + akış, sağda Kulüp Hakkında ve Sektör Fırsatları.
        Yalnız gerçek veri: üye sayısı (kullanıcı kararı), Etkinlikler ve
        Yaklaşan Etkinlikler (özellik yok), onay rozeti ve "Takiptesin"
        (kulüpte takip yok; üyelik var) tasarımdan alınmadı.
      */}
      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)_320px]">
        <nav aria-label="Kulüp menüsü" className="hidden h-fit rounded-2xl border border-gray-200 bg-white p-4 shadow-sm lg:block">
          <h2 className="px-2 text-lg font-extrabold text-gray-900">Kulüp Menüsü</h2>
          <ul className="mt-3 space-y-1">
            {SEKMELER.map((t) => {
              const secili = sekme === t.id;
              const TIkon = t.ikon;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setSekme(t.id)}
                    aria-current={secili ? 'page' : undefined}
                    className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-[15px] font-semibold ${RENK_GECISI} ${ODAK_HALKASI} ${
                      secili ? 'bg-blue-50 text-blue-700' : 'text-gray-800 hover:bg-gray-50'
                    }`}
                  >
                    <TIkon aria-hidden className="h-5 w-5" /> {t.etiket}
                  </button>
                </li>
              );
            })}
            <li>
              <a
                href="/ayarlar/kulupler"
                onClick={git('/ayarlar/kulupler')}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold text-gray-800 hover:bg-gray-50 ${ODAK_HALKASI}`}
              >
                <Settings aria-hidden className="h-5 w-5" /> Ayarlar
              </a>
            </li>
          </ul>
        </nav>

        <main className="min-w-0 space-y-4">
          <header className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="relative h-32 bg-slate-800 sm:h-44">
              {gorselVar && (
                <picture aria-hidden>
                  <source type="image/avif" srcSet={`/kulup-gorselleri/kart-${topluluk.slug}.avif`} />
                  <img src={`/kulup-gorselleri/kart-${topluluk.slug}.webp`} alt="" className="h-full w-full object-cover" />
                </picture>
              )}
            </div>
            <div className="px-5 pb-1 sm:px-7">
              <div className="-mt-10 flex items-end justify-between gap-3 sm:-mt-12">
                <span className="grid h-20 w-20 place-items-center rounded-2xl border-4 border-white bg-slate-800 text-white shadow-md sm:h-24 sm:w-24">
                  <Ikon aria-hidden className="h-9 w-9 sm:h-11 sm:w-11" />
                </span>
                <div className="pb-1">
                  {topluluk.uyeMiyim ? (
                    <span
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-bold ${
                        kurucuMu ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-gray-200 bg-white text-gray-800'
                      }`}
                    >
                      {kurucuMu ? <Crown aria-hidden className="h-4 w-4" /> : <CheckCircle2 aria-hidden className="h-4 w-4 text-emerald-600" />}
                      {kurucuMu ? 'Kurucu Üye' : 'Üyesin'}
                    </span>
                  ) : topluluk.uygunMu ? (
                    <button type="button" onClick={onKatil} disabled={islemde} className={BIRINCIL_EYLEM}>
                      {islemde ? 'Katılıyor…' : 'Kulübe katıl'}
                    </button>
                  ) : null}
                </div>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">{topluluk.ad}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-600">
                <span className="inline-flex items-center gap-1"><Users aria-hidden className="h-4 w-4" /> Kulüp</span>
                <span aria-hidden>·</span>
                <span>{durumMetni}</span>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-gray-700">
                {topluluk.ad} alanına ilgi duyan öğrencileri bir araya getirir. Paylaşım yap, deneyimlerini anlat ve
                sektörünle daha yakından bağ kur.
              </p>
              {islemHatasi && <p role="alert" className="mt-2 text-xs font-semibold text-rose-700">{islemHatasi}</p>}
              <div role="tablist" aria-label="Kulüp" className="mt-4 flex overflow-x-auto border-t border-gray-100 [scrollbar-width:none]">
                {SEKMELER.map((t) => {
                  const secili = sekme === t.id;
                  const TIkon = t.ikon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={secili}
                      onClick={() => setSekme(t.id)}
                      className={`-mb-px inline-flex min-h-12 flex-1 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap border-b-2 px-3 text-[15px] font-bold ${RENK_GECISI} ${
                        secili ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <TIkon aria-hidden className="h-5 w-5" /> {t.etiket}
                    </button>
                  );
                })}
              </div>
            </div>
          </header>

          {icerik}

          {/* Geniş ekran altında sağ sütun yok: fırsatlar akışın altında. */}
          <div className="space-y-4 xl:hidden">{sekme !== 'hakkinda' && firsatlarKarti}</div>
        </main>

        <aside className="hidden h-fit space-y-4 xl:block">
          {hakkindaKarti}
          {firsatlarKarti}
        </aside>
      </div>
    </div>
  );
};
