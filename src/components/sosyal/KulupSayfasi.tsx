import React from 'react';
import { ArrowLeft, ChevronRight, CircleHelp, Crown, Lock, MessageCircle, Users } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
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
  type SosyalProfil,
} from '../../lib/queries/sosyal';
import { KULUP_GORSELI_OLANLAR, kulupAciklamasi, ilgiKulubuMu } from '../../lib/kulup-kategorileri.mjs';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { KULUP_IKONLARI } from './SektorKulupleri';
import { AkisKarti } from './AkisKarti';
import { KulupKurallari } from './KulupKatilPenceresi';
import { KulupPaylasimMenusu } from './KulupPaylasimMenusu';
import { HAP, HAP_BIRINCIL } from './ProfilKimlikKalibi';
import { YaziPaylasimKutusu } from './YaziPaylasimKutusu';
import { ResmiTik } from './ResmiTik';
import { ProfilFotografi } from './ProfilFotografi';
import { PaylasimIzgarasi } from './PaylasimIzgarasi';
import { useGenisEkran } from './useGenisEkran';
import { ListingLogo } from '../ListingLogo';
import { listingSlug } from '../../lib/slug';
import { fetchSektorIlanlari } from '../../lib/queries/anasayfa';
import type { InternshipListing } from '../../types';

/**
 * KULÜP SAYFASI (/topluluklar/<slug>) — 28 Aralık 2026, kullanıcı tasarımı.
 *
 * Kulüp, profilden bağımsız özel bir grup: içeride yazılan profilde ve ana
 * akışta çıkmıyor, profil paylaşımı da burada çıkmıyor
 * (`posts.kitle = 'kulup'`, 20270412010000).
 *
 * ÜYE OLMAYAN yalnız kulübün ne olduğunu görüyor: paylaşım, üye adı ve
 * fotoğrafı istenmiyor bile. Üye SAYISI içeride de yazılmıyor (kullanıcı
 * kararı). Asıl sınır sunucuda; buradaki kapı ikinci kapı.
 *
 * "Ayrıl" burada yok: Ayarlar → Topluluk ve kulüpler.
 */

const KART = 'rounded-2xl border border-gray-200 bg-white shadow-sm';
const BOS = `${KART} p-6 text-center text-[15px] text-gray-600`;

/*
  KULÜP GÖRSELİNİN YAZISIZ KISMI

  `kart-<slug>` görsellerinin SOLUNDA ikon, ALT YARISINDA kulüp adı gömülü;
  ad en uzun kulüpte görselin sağ kenarına kadar geliyor. 24 görselin
  hepsinde yazısız kalan ortak bölge sağ üst şerit (yatayda %35'ten sonra,
  dikeyde %43'e kadar). Kapak ve küçük kare yalnız o şeridi gösteriyor.
  Kutuların en-boy oranı sabit: oran değişirse yazı kadraja girer.
*/
const KulupFotografi: React.FC<{ slug: string; tur: 'kapak' | 'kare' }> = ({ slug, tur }) => (
  <picture aria-hidden>
    <source type="image/avif" srcSet={`/kulup-gorselleri/kart-${slug}.avif`} />
    <img
      src={`/kulup-gorselleri/kart-${slug}.webp`}
      alt=""
      className={
        tur === 'kapak'
          ? 'absolute -right-[4%] -top-[6%] h-auto w-[160%] max-w-none'
          : 'absolute -left-[307%] -top-[6%] h-auto w-[459%] max-w-none'
      }
    />
  </picture>
);

/** Kulüp paylaşımları, sayfa sayfa. Kulüp ya da üyelik değişince baştan. */
function useKulupAkisi(kulupId: string, etkin: boolean, yalnizMedya: boolean, tazele: number) {
  const [liste, setListe] = React.useState<AkisPaylasimi[] | null>(null);
  const [imlec, setImlec] = React.useState<string | null>(null);
  const [durum, setDurum] = React.useState<'bosta' | 'okuyor' | 'hata'>('bosta');
  /* Geç dönen eski istek yeni listenin üstüne yazmasın. */
  const istek = React.useRef(0);

  const oku = React.useCallback(
    async (oncesi?: string) => {
      const sira = ++istek.current;
      setDurum('okuyor');
      try {
        const sayfa = await kulupAkisiGetir(kulupId, { oncesi, yalnizMedya });
        if (sira !== istek.current) return;
        setListe((onceki) => (oncesi ? [...(onceki ?? []), ...sayfa.paylasimlar] : sayfa.paylasimlar));
        setImlec(sayfa.sonrakiOncesi);
        setDurum('bosta');
      } catch {
        if (sira === istek.current) setDurum('hata');
      }
    },
    [kulupId, yalnizMedya],
  );

  React.useEffect(() => {
    if (!etkin) return;
    void oku();
    return () => {
      istek.current += 1;
    };
  }, [etkin, oku, tazele]);

  return {
    liste,
    durum,
    devamVar: imlec !== null,
    dahaFazla: () => void oku(imlec ?? undefined),
    yenidenDene: () => void oku(liste ? (imlec ?? undefined) : undefined),
    kaldir: (id: string) => setListe((onceki) => onceki?.filter((p) => p.id !== id) ?? null),
  };
}

type Sekme = 'akis' | 'medya' | 'uyeler' | 'hakkinda';

const SEKMELER: { id: Sekme; etiket: string }[] = [
  { id: 'akis', etiket: 'Paylaşımlar' },
  { id: 'medya', etiket: 'Medya' },
  { id: 'uyeler', etiket: 'Üyeler' },
  { id: 'hakkinda', etiket: 'Hakkında' },
];

export const KulupSayfasi: React.FC<{
  topluluk: AlanToplulugu;
  kurucuMu: boolean;
  kontenjanAcik: boolean | null;
  islemde: boolean;
  /** Katılma penceresini açar; doğrudan katmaz (kural onayı orada). */
  onKatil: () => void;
  kullaniciId: string;
  /** Kendi profilin; `undefined` = daha okunmadı. */
  benim: SosyalProfil | null | undefined;
  ogrenciAvatarAdresi?: string | null;
  /** Paylaşım ön koşulu (profil yayında + alan seçili). */
  paylasabilirMi: boolean;
  /** Giriş yapmış öğrenci. Şirket ve resmî hesapta düğme hiç çizilmiyor. */
  katilabilirMi: boolean;
  onNavigate: (yol: string) => void;
}> = ({ topluluk, kurucuMu, kontenjanAcik, islemde, onKatil, kullaniciId, benim, ogrenciAvatarAdresi = null, paylasabilirMi, katilabilirMi, onNavigate }) => {
  const uye = topluluk.uyeMiyim;
  /* İlgi kulübü bir meslek alanı değil: ilanı, sektör kutusu yok. */
  const ilgi = ilgiKulubuMu(topluluk.slug);
  const genisEkran = useGenisEkran();
  const [sekme, setSekme] = React.useState<Sekme>('akis');
  const [tazele, setTazele] = React.useState(0);
  const akis = useKulupAkisi(topluluk.sektorId, uye, false, tazele);
  /* Medya kendi sorgusuyla: akışın ilk sayfasında fotoğraf olmayabilir. */
  const [medyaAcildi, setMedyaAcildi] = React.useState(false);
  const medya = useKulupAkisi(topluluk.sektorId, uye && medyaAcildi, true, tazele);

  const [begeniler, setBegeniler] = React.useState<Map<string, BegeniDurumu>>(new Map());
  const [kayitlilar, setKayitlilar] = React.useState<Set<string> | null>(null);
  const [yorumSayilari, setYorumSayilari] = React.useState<Map<string, number>>(new Map());
  const kimlikler = (akis.liste ?? []).map((p) => p.id).join(',');
  React.useEffect(() => {
    if (!kimlikler) return;
    const idler = kimlikler.split(',');
    let iptal = false;
    begeniDurumuGetir(idler).then((b) => !iptal && setBegeniler(b)).catch(() => undefined);
    kaydetmeDurumuGetir(idler).then((k) => !iptal && setKayitlilar(k)).catch(() => undefined);
    yorumSayilariGetir(idler).then((y) => !iptal && setYorumSayilari(y)).catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [kimlikler]);

  /* Üye listesi yalnız sekmesi açılınca isteniyor. */
  const [uyeler, setUyeler] = React.useState<KulupUyesi[] | null>(null);
  const [uyeHatasi, setUyeHatasi] = React.useState(false);
  const [uyeDeneme, setUyeDeneme] = React.useState(0);
  const uyelerAcik = uye && sekme === 'uyeler';
  React.useEffect(() => {
    if (!uyelerAcik) return;
    let iptal = false;
    setUyeHatasi(false);
    kulupUyeleriGetir(topluluk.sektorId)
      .then((u) => !iptal && setUyeler(u))
      .catch(() => !iptal && setUyeHatasi(true));
    return () => {
      iptal = true;
    };
  }, [uyelerAcik, topluluk.sektorId, uyeDeneme]);

  /* Sektör fırsatları: kulübün sektörüne bağlı gerçek ilanlar (yoksa kart yok). */
  const [ilanlar, setIlanlar] = React.useState<InternshipListing[]>([]);
  React.useEffect(() => {
    let iptal = false;
    setIlanlar([]);
    if (ilgi) return;
    fetchSektorIlanlari(topluluk.sektorId, 3).then((l) => !iptal && setIlanlar(l));
    return () => {
      iptal = true;
    };
  }, [topluluk.sektorId, ilgi]);

  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
  const Ikon = KULUP_IKONLARI[topluluk.slug] ?? Users;
  const gorselVar = KULUP_GORSELI_OLANLAR.has(topluluk.slug);
  const uyelikEtiketi = (
    <span
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-bold ${
        kurucuMu ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-gray-200 bg-white text-gray-800'
      }`}
    >
      {kurucuMu && <Crown aria-hidden className="h-4 w-4" />}
      {kurucuMu ? 'Kurucu Üye' : 'Üyesin'}
    </span>
  );

  const hataKutusu = (cumle: string, onDene: () => void) => (
    <div role="alert" className={`${BOS} space-y-3`}>
      <p>{cumle}</p>
      <button type="button" onClick={onDene} className={HAP}>
        Yeniden dene
      </button>
    </div>
  );
  const devamDugmesi = (kaynak: ReturnType<typeof useKulupAkisi>) =>
    kaynak.liste && kaynak.durum === 'hata' ? (
      hataKutusu('Paylaşımlar alınamadı.', kaynak.yenidenDene)
    ) : kaynak.devamVar ? (
      <div className="text-center">
        <button type="button" onClick={kaynak.dahaFazla} disabled={kaynak.durum === 'okuyor'} className={`${HAP} disabled:opacity-60`}>
          {kaynak.durum === 'okuyor' ? 'Yükleniyor…' : 'Daha eski paylaşımlar'}
        </button>
      </div>
    ) : null;
  const iskelet = <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-gray-100" />;

  /* ---------------------------------------------------- ÜYE OLMAYAN */
  const ICERIDE = [
    { ikon: MessageCircle, baslik: 'Yalnız üyelere açık sohbet', metin: 'Rahatça yaz, dışarıdan kimse görmez.' },
    { ikon: CircleHelp, baslik: 'Soru sor, deneyim oku', metin: ilgi ? 'Merak ettiğini sor, bildiğini anlat.' : 'Staj, okul ve sektör hakkında.' },
    { ikon: Users, baslik: 'Aynı konuya ilgi duyanlarla tanış', metin: 'Üye listesi içeride açılır.' },
    /* Rozet yalnız kişinin kendi alanının kulübünde; kontenjan dolduysa da söz verilmiyor. */
    ...(!topluluk.uygunMu || !katilabilirMi || kontenjanAcik === false
      ? []
      : [{ ikon: Crown, baslik: 'Kurucu Üye rozeti', metin: 'İlk 50 öğrenciye kalıcı rozet.' }]),
  ];
  const disaridan = (
    <>
      <section aria-labelledby="kulup-iceride" className={`${KART} p-5 sm:p-7`}>
        <h2 id="kulup-iceride" className="text-xl font-extrabold text-gray-900">
          İçeride neler var?
        </h2>
        <ul className="mt-5 grid gap-5 sm:grid-cols-2">
          {ICERIDE.map(({ ikon: SatirIkonu, baslik, metin }) => (
            <li key={baslik} className="flex items-center gap-3.5">
              <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                <SatirIkonu className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-bold text-gray-900">{baslik}</span>
                <span className="block text-sm text-gray-600">{metin}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className={`${KART} flex flex-col items-center px-5 py-10 text-center`}>
        <span aria-hidden className="grid h-12 w-12 place-items-center rounded-full bg-slate-900 text-white">
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-[17px] font-extrabold text-gray-900">Paylaşımlar kulüp üyelerine özel</h2>
        <p className="mt-1.5 text-sm text-gray-600">
          {katilabilirMi ? 'Katılınca hemen görürsün.' : 'Kulüplere yalnız öğrenciler katılabilir.'}
        </p>
      </section>
    </>
  );

  /* ------------------------------------------------------------- ÜYE */
  const icerik = !uye ? (
    disaridan
  ) : sekme === 'akis' ? (
    <>
      <div className={`${KART} flex items-start gap-3 p-3 sm:p-5`}>
        {(() => {
          const avatar = (
            <ProfilFotografi
              ad={benim?.gorunenAd ?? benim?.kullaniciAdi ?? 'Sen'}
              yol={benim?.avatarYolu ?? null}
              yedekAdres={ogrenciAvatarAdresi}
              className="h-11 w-11 shrink-0 rounded-full text-sm"
            />
          );
          return (
            <>
              {genisEkran && avatar}
              <YaziPaylasimKutusu
                key={topluluk.sektorId}
                kulupId={topluluk.sektorId}
                siki={!genisEkran}
                avatar={avatar}
                hazirMi={benim !== undefined}
                paylasabilirMi={paylasabilirMi}
                onOnKosulEksik={() => onNavigate('/cv')}
                onTamamlandi={() => setTazele((n) => n + 1)}
                yerTutucu="Kulübe bir şey yaz…"
              />
            </>
          );
        })()}
      </div>
      {akis.liste === null ? (
        akis.durum === 'hata' ? hataKutusu('Kulüp paylaşımları alınamadı.', akis.yenidenDene) : iskelet
      ) : akis.liste.length === 0 && !akis.devamVar && akis.durum !== 'hata' ? (
        <p className={BOS}>Kulüpte henüz paylaşım yok. İlk paylaşımı sen yap.</p>
      ) : (
        <div className="space-y-4 max-sm:-mx-4">
          {akis.liste.map((p) => (
            <AkisKarti
              key={p.id}
              paylasim={p}
              begeni={begeniler.get(p.id)}
              kayitliMi={kayitlilar?.has(p.id) ?? false}
              kayitBilinmiyor={kayitlilar === null}
              yedekAvatarAdresi={p.yazarId === kullaniciId ? ogrenciAvatarAdresi : null}
              yorumAdedi={yorumSayilari.get(p.id) ?? 0}
              onProfilAc={(ad) => onNavigate(profilYolu(ad))}
              onBegeniDegisti={(id, yeni) => setBegeniler((o) => new Map(o).set(id, yeni))}
              onKayitDegisti={(id, k) =>
                setKayitlilar((o) => {
                  const y = new Set(o ?? []);
                  if (k) y.add(id);
                  else y.delete(id);
                  return y;
                })
              }
              menu={
                <KulupPaylasimMenusu
                  postId={p.id}
                  kullaniciId={kullaniciId}
                  benimMi={p.yazarId === kullaniciId}
                  onKaldirildi={(id) => {
                    akis.kaldir(id);
                    medya.kaldir(id);
                  }}
                />
              }
            />
          ))}
        </div>
      )}
      {devamDugmesi(akis)}
    </>
  ) : sekme === 'medya' ? (
    <>
      <PaylasimIzgarasi
        paylasimlar={medya.liste ?? []}
        durum={medya.liste ? 'hazir' : medya.durum === 'hata' ? 'hata' : 'yukleniyor'}
        onYenidenDene={medya.yenidenDene}
        bosMetni="Kulüpte henüz fotoğraflı paylaşım yok."
        gorunum="galeri"
      />
      {devamDugmesi(medya)}
    </>
  ) : sekme === 'hakkinda' ? (
    <section aria-labelledby="kulup-hakkinda" className={`${KART} space-y-4 p-5 sm:p-7`}>
      <h2 id="kulup-hakkinda" className="text-lg font-extrabold text-gray-900">
        Kulüp hakkında
      </h2>
      <p className="text-[15px] leading-relaxed text-gray-700">{kulupAciklamasi(topluluk.slug, topluluk.ad)}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2.5 text-[15px]">
        <dt className="text-gray-600">{ilgi ? 'Konu' : 'Sektör'}</dt>
        <dd className="text-gray-900">{topluluk.ad}</dd>
        <dt className="text-gray-600">Kimler katılır</dt>
        <dd className="text-gray-900">Giriş yapmış her öğrenci</dd>
        {topluluk.uygunMu && kontenjanAcik !== null && (
          <>
            <dt className="text-gray-600">Kurucu Üye</dt>
            <dd className="text-gray-900">
              {kontenjanAcik ? 'İlk 50 öğrenci üyeye kalıcı rozet; kontenjan açık' : 'İlk 50 kontenjanı doldu'}
            </dd>
          </>
        )}
      </dl>
      <a href="/ayarlar/kulupler" onClick={git('/ayarlar/kulupler')} className={HAP}>
        Kulüp ayarların
      </a>
    </section>
  ) : uyeHatasi ? (
    hataKutusu('Üyeler alınamadı.', () => setUyeDeneme((n) => n + 1))
  ) : uyeler === null ? (
    iskelet
  ) : (
    <ul className={`${KART} divide-y divide-gray-100`}>
      {uyeler.map((u) => {
        const yol = u.kullaniciAdi ? profilYolu(u.kullaniciAdi) : null;
        const ad = u.gorunenAd ?? (u.kullaniciAdi ? `@${u.kullaniciAdi}` : 'Üye');
        const satir = (
          <>
            <ProfilFotografi ad={ad} yol={u.avatarYolu} className="h-10 w-10 shrink-0 rounded-full text-sm" />
            <span className="min-w-0 flex-1">
              <span className="flex min-w-0 items-center gap-1">
                <span className="truncate text-[15px] font-bold text-gray-900">{ad}</span>
                <ResmiTik resmiMi={u.resmiMi} />
              </span>
              {u.bolumEtiketi && <span className="block truncate text-[13px] text-gray-600">{u.bolumEtiketi}</span>}
            </span>
            {u.kurucuMu && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[13px] font-bold text-amber-900">
                <Crown aria-hidden className="h-3.5 w-3.5" /> Kurucu Üye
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
    <div className="space-y-3">
      <a
        href="/topluluklar"
        onClick={git('/topluluklar')}
        className={`inline-flex min-h-11 items-center gap-2 rounded-lg text-[15px] font-semibold text-gray-700 hover:text-gray-900 ${ODAK_HALKASI}`}
      >
        <ArrowLeft aria-hidden className="h-5 w-5" /> Bütün kulüpler
      </a>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <header className={`${KART} overflow-hidden`}>
            <div className="relative isolate flex min-h-[132px] items-center gap-4 overflow-hidden bg-slate-900 px-4 py-5 sm:min-h-[172px] sm:gap-6 sm:px-7">
              {gorselVar && (
                <span aria-hidden className="absolute inset-y-0 right-0 -z-10 aspect-[29/10] overflow-hidden">
                  <KulupFotografi slug={topluluk.slug} tur="kapak" />
                  {/* Fotoğrafı koyu zemine eritiyor; telefonda ad onun üstünde kaldığı için daha koyu. */}
                  <span className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/85 to-slate-900/60 sm:via-slate-900/35 sm:to-transparent" />
                </span>
              )}
              <span className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border-[3px] border-white bg-slate-800 text-white sm:h-[88px] sm:w-[88px]">
                {gorselVar ? <KulupFotografi slug={topluluk.slug} tur="kare" /> : <Ikon aria-hidden className="h-9 w-9" />}
              </span>
              <div className="min-w-0 lg:max-w-[60%]">
                <h1 className="text-xl font-extrabold leading-tight tracking-tight text-white sm:text-[28px]">{topluluk.ad}</h1>
                <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-snug text-slate-200 sm:text-[15px]">
                  <Lock aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  Özel kulüp · Paylaşımları yalnız üyeler görür
                </p>
                {uye && <div className="mt-2.5 sm:hidden">{uyelikEtiketi}</div>}
              </div>
            </div>
            {uye ? (
              <div className="flex items-center justify-between gap-3 px-1 sm:px-6">
                <div role="tablist" aria-label="Kulüp" className="flex min-w-0 flex-1 sm:flex-none">
                  {SEKMELER.map((t) => {
                    const secili = sekme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={secili}
                        onClick={() => {
                          setSekme(t.id);
                          if (t.id === 'medya') setMedyaAcildi(true);
                        }}
                        className={`min-h-[52px] flex-auto cursor-pointer whitespace-nowrap border-b-[3px] px-2 text-sm font-bold sm:px-5 sm:text-[15px] ${RENK_GECISI} ${ODAK_HALKASI} ${
                          secili ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        {t.etiket}
                      </button>
                    );
                  })}
                </div>
                <div className="hidden shrink-0 sm:block">{uyelikEtiketi}</div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <p className="text-[15px] leading-relaxed text-gray-700">
                  {ilgi
                    ? kulupAciklamasi(topluluk.slug, topluluk.ad)
                    : 'Bu alanda okuyan, çalışmak isteyen ya da merak eden öğrencilerin kendi yeri.'}
                </p>
                {katilabilirMi && (
                  <button
                    type="button"
                    onClick={onKatil}
                    disabled={islemde}
                    className={`${HAP_BIRINCIL} min-h-12 shrink-0 px-7 text-[15px] disabled:opacity-60`}
                  >
                    Kulübe katıl
                  </button>
                )}
              </div>
            )}
          </header>

          {icerik}
        </div>

        <aside aria-label="Kulüp bilgileri" className="h-fit space-y-4">
          <KulupKurallari onGit={git('/topluluklar#kulup-kurallari')} />
          {ilanlar.length > 0 && (
            <section aria-labelledby="kulup-firsatlari" className={`${KART} p-5`}>
              <h2 id="kulup-firsatlari" className="text-lg font-extrabold text-gray-900">
                Sektör fırsatları
              </h2>
              <ul className="mt-3 space-y-1">
                {ilanlar.map((ilan) => {
                  const yol = `/ilan/${listingSlug(ilan)}`;
                  return (
                    <li key={ilan.id}>
                      <a href={yol} onClick={git(yol)} className={`group flex min-h-14 items-center gap-3 rounded-xl ${ODAK_HALKASI}`}>
                        <ListingLogo name={ilan.companyName} logoUrl={ilan.companyLogo || undefined} className="!h-10 !w-10 shrink-0 !rounded-lg !p-1 !text-xs" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-gray-900 group-hover:text-blue-700">{ilan.title}</span>
                          <span className="block truncate text-[13px] text-gray-600">{ilan.companyName}</span>
                        </span>
                        <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-gray-500" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};
