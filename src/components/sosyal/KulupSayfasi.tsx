import React from 'react';
import { ArrowLeft, Crown, Info, Newspaper, Users } from 'lucide-react';
import { BIRINCIL_EYLEM, ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  begeniDurumuGetir,
  kaydetmeDurumuGetir,
  kulupAkisiGetir,
  kulupUyeleriGetir,
  type AkisPaylasimi,
  type AlanToplulugu,
  type BegeniDurumu,
  type KulupUyesi,
} from '../../lib/queries/sosyal';
import { KULUP_GORSELI_OLANLAR } from '../../lib/kulup-kategorileri.mjs';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { KULUP_IKONLARI } from './SektorKulupleri';
import { AkisKarti } from './AkisKarti';
import { FotografPaylasGirisi } from './FotografPaylasGirisi';
import { ProfilFotografi } from './ProfilFotografi';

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
  const [sekme, setSekme] = React.useState<'akis' | 'uyeler'>('akis');
  const [uyeler, setUyeler] = React.useState<KulupUyesi[] | null>(null);
  const [akis, setAkis] = React.useState<AkisPaylasimi[] | null>(null);
  const [hata, setHata] = React.useState(false);
  const [begeniler, setBegeniler] = React.useState<Map<string, BegeniDurumu>>(new Map());
  const [kayitlilar, setKayitlilar] = React.useState<Set<string>>(new Set());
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
        const [b, k] = await Promise.all([
          begeniDurumuGetir(idler).catch(() => new Map<string, BegeniDurumu>()),
          kaydetmeDurumuGetir(idler).catch(() => new Set<string>()),
        ]);
        if (!iptal) {
          setBegeniler(b);
          setKayitlilar(k);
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

  return (
    <div className="space-y-4">
      <a
        href="/topluluklar"
        onClick={git('/topluluklar')}
        className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-base font-semibold text-gray-700 hover:text-gray-900 ${ODAK_HALKASI}`}
      >
        <ArrowLeft aria-hidden className="h-5 w-5" /> Kulüpler
      </a>

      {/* AFİŞ: solda koyu zemin, ikon ve ad (HTML); sağda kulübün fotoğrafı. */}
      <header className="relative overflow-hidden rounded-3xl bg-slate-900 text-white shadow-sm">
        {gorselVar && (
          <picture aria-hidden>
            <source type="image/avif" srcSet={`/kulup-gorselleri/kart-${topluluk.slug}.avif`} />
            <img
              src={`/kulup-gorselleri/kart-${topluluk.slug}.webp`}
              alt=""
              className="absolute inset-y-0 right-0 h-full w-full object-cover object-right sm:w-3/4"
            />
          </picture>
        )}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-slate-900 from-35% via-slate-900/85 via-55% to-transparent" />
        <div className="relative flex min-h-[200px] flex-col justify-center gap-3 p-6 sm:min-h-[260px] sm:p-10">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/25 backdrop-blur">
            <Ikon aria-hidden className="h-7 w-7" />
          </span>
          <h1 className="max-w-xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{topluluk.ad}</h1>
          <span aria-hidden className="block h-1.5 w-32 rounded-full bg-blue-500" />
        </div>
      </header>

      {/* AÇIKLAMA VE DURUM */}
      <section className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gray-100 text-gray-700">
            <Users className="h-5 w-5" />
          </span>
          <p className="text-sm leading-relaxed text-gray-700">
            Bu kulüp, {topluluk.ad.toLocaleLowerCase('tr-TR')} alanına ilgi duyan öğrencileri bir araya getirir.
            Paylaşım yap, deneyimlerini anlat ve sektörünle daha yakından bağ kur.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {topluluk.uyeMiyim ? (
            <span
              className={`inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-xs font-bold ${
                kurucuMu ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'
              }`}
            >
              {kurucuMu && <Crown aria-hidden className="h-3.5 w-3.5" />}
              {kurucuMu ? 'Kurucu Üye' : 'Üyesin'}
            </span>
          ) : topluluk.uygunMu ? (
            <button type="button" onClick={onKatil} disabled={islemde} className={BIRINCIL_EYLEM}>
              {islemde ? 'Katılıyor…' : 'Kulübe katıl'}
            </button>
          ) : (
            <span className="text-sm text-gray-600">Bu kulüp senin bölümüne açık değil.</span>
          )}
        </div>
      </section>
      {islemHatasi && (
        <p role="alert" className="text-xs font-semibold leading-relaxed text-rose-700">{islemHatasi}</p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {/* SEKMELER: yalnız var olan iki görünüm. */}
          <div role="tablist" aria-label="Kulüp" className="flex gap-2">
            {(
              [
                { id: 'akis', etiket: 'Akış', ikon: Newspaper },
                { id: 'uyeler', etiket: 'Üyeler', ikon: Users },
              ] as const
            ).map((t) => {
              const secili = sekme === t.id;
              const TIkon = t.ikon;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={secili}
                  onClick={() => setSekme(t.id)}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-5 text-sm font-bold ${RENK_GECISI} ${ODAK_HALKASI} ${
                    secili ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/25' : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300'
                  }`}
                >
                  <TIkon aria-hidden className="h-4 w-4" /> {t.etiket}
                </button>
              );
            })}
          </div>

          {!topluluk.uyeMiyim ? (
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
              <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4">
                <FotografPaylasGirisi
                  hazirMi
                  paylasabilirMi={paylasabilirMi}
                  onOnKosulEksik={() => onNavigate('/cv')}
                  onNavigate={onNavigate}
                  onTamamlandi={() => setTazele((n) => n + 1)}
                  dugmeSinifi={`flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-5 text-left text-sm text-gray-600 hover:border-blue-200 hover:bg-blue-50/50 ${ODAK_HALKASI}`}
                  ikonSinifi="h-5 w-5 shrink-0 text-blue-600"
                  etiket="Kulüpte bir paylaşım yap…"
                  erisilebilirAd="Kulüpte paylaşım yap: fotoğraf seç"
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
          ) : uyeler === null ? (
            <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-gray-100" />
          ) : (
            <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
              {uyeler.map((u) => {
                const yol = u.kullaniciAdi ? profilYolu(u.kullaniciAdi) : null;
                const ad = u.gorunenAd ?? (u.kullaniciAdi ? `@${u.kullaniciAdi}` : 'Üye');
                const icerik = (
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
                        {icerik}
                      </a>
                    ) : (
                      <div className="flex items-center gap-3 px-4 py-3">{icerik}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* KULÜP HAKKINDA: yalnız gerçek bilgiler. */}
        <aside className="h-fit space-y-3 rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-gray-900">
            <Info aria-hidden className="h-5 w-5 text-blue-600" /> Kulüp Hakkında
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="grid grid-cols-[110px_1fr] gap-2">
              <dt className="font-semibold text-gray-600">Sektör</dt>
              <dd className="text-gray-900">{topluluk.ad}</dd>
            </div>
            <div className="grid grid-cols-[110px_1fr] gap-2">
              <dt className="font-semibold text-gray-600">Katılım</dt>
              <dd className="text-gray-900">{topluluk.uygunMu || topluluk.uyeMiyim ? 'Bölümüne açık' : 'Bölümüne açık değil'}</dd>
            </div>
            {kontenjanAcik !== null && (
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <dt className="font-semibold text-gray-600">Kurucu Üye</dt>
                <dd className="text-gray-900">
                  {kontenjanAcik ? 'İlk 50 öğrenci üyeye kalıcı rozet; kontenjan açık' : 'İlk 50 kontenjanı doldu'}
                </dd>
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
        </aside>
      </div>
    </div>
  );
};
