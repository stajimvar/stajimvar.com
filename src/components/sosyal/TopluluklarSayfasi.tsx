import React from 'react';
import { ChevronRight, Crown, Search, Users } from 'lucide-react';
import { KULUP_IKONLARI } from './SektorKulupleri';
import { KULUP_GORSELI_OLANLAR, KULUP_KATEGORILERI, kulupAramaEslesir, kulupKategorisi, kulupBolumleri } from '../../lib/kulup-kategorileri.mjs';
import { kulupSekmeBasligi } from '../../lib/sekme-basligi.mjs';
import { SAYFA_GENISLIGI } from '../../lib/duzen';
import { SayfaKabugu } from '../SayfaKabugu';
import { KulupSayfasi } from './KulupSayfasi';
import { KuluplerMobil } from './KuluplerMobil';
import { bellegeYaz, bellektenOku } from '../../lib/oturum-bellegi.mjs';
import { kulupSirala } from '../../lib/kulup-siralama.mjs';
import { KulupKatilPenceresi } from './KulupKatilPenceresi';
import { useGenisEkran } from './useGenisEkran';
import { BIRINCIL_EYLEM, ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  SosyalHata,
  sosyalToplulugaKatil,
  sosyalTopluluklariGetir,
  type AlanToplulugu,
  kurucuDurumumuGetir,
  kendiSosyalProfiliGetir,
  type KurucuDurumu,
  type SosyalProfil,
} from '../../lib/queries/sosyal';

/**
 * ALAN TOPLULUKLARI — LİSTE VE DETAY
 *
 * ÜYELİK PROFİLDEN AYRI BİR KAVRAM
 * --------------------------------
 * `social_profiles.yayinda_mi` bir zamanlar üç şeyi birden anlatıyordu
 * (profilim görünür mü, topluluktayım mı, paylaşımlarım kime açık) ve
 * sosyal profili kullanmak topluluğa katılmayı ZORUNLU kılıyordu.
 * 20260926030000 üyeliği ayrı bir tabloya (`community_members`) taşıdı:
 * artık profil görünürlüğü dişlide, üyelik burada. İki eylem aynı yerde
 * dursaydı kullanıcı profilini gizlemek isterken topluluğundan çıkmış
 * olurdu.
 *
 * UYGUNLUK SUNUCUDA, ARAYÜZDE DEĞİL
 * ---------------------------------
 * Bölüm şartı kalktı (28 Aralık 2026, kullanıcı kararı): giriş yapmış her
 * öğrenci her kulübe, birden çoğuna da katılabiliyor. `uygun_mu` artık
 * yalnız "Sana uygun" etiketi ve sıralama. Şirket ve resmî hesap
 * katılamıyor; onlara düğme çizilmiyor ama kapı yine
 * `sosyal_topluluga_katil`de, reddederse cümlesi pencerede yazıyor.
 *
 * ÜYE SAYISI HİÇBİR YERDE YOK
 * ---------------------------
 * Kullanıcı kararı: sunucu sayıyı üyeye verse de içeride de yazılmıyor.
 *
 * KATILMA KURAL ONAYINDAN GEÇİYOR
 * -------------------------------
 * Listedeki ve kulüp sayfasındaki bütün "Katıl" düğmeleri aynı pencereyi
 * açıyor (`KulupKatilPenceresi`); isteği yalnız o pencere gönderiyor.
 * Hâlihazırda üye olandan onay yeniden istenmiyor.
 *
 * ÜYE OLMAYANA İÇERİK ÇİZİLMİYOR
 * ------------------------------
 * "Henüz içerik yok" DENMİYOR: o cümle dolu bir kulübü boş göstermek
 * olurdu. Sınırın kendisi sunucuda (`paylasim_gorunur`).
 */

const KART = 'rounded-2xl border border-gray-200 bg-white p-2.5 sm:p-3.5';

const IKINCIL = `inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-bold text-gray-800 hover:bg-gray-50 disabled:opacity-40 ${RENK_GECISI} ${ODAK_HALKASI}`;

type Durum = 'yukleniyor' | 'hazir' | 'hata';

interface Props {
  /** `/topluluklar/<slug>` için adresteki slug; liste ekranında null. */
  slug: string | null;
  kullaniciId: string | null;
  /** Oturum okunmadan "giriş yapmamış" kararı verilmiyor. */
  oturumHazir: boolean;
  onNavigate: (yol: string, secenek?: { degistir?: boolean }) => void;
  onGirisGerekli?: () => void;
  /** Oturum sahibinin eski kolondaki fotoğrafı; yalnız kendi avatarında yedek. */
  ogrenciAvatarAdresi?: string | null;
  /** Şirket hesabı kulüplere bakabiliyor, katılamıyor. */
  sirketHesabi?: boolean;
}

const Iskelet: React.FC = () => (
  <div aria-busy="true" className="min-h-dvh space-y-2">
    {[0, 1, 2].map((sira) => (
      <div key={sira} className={`${KART} flex items-center gap-3`}>
        <div aria-hidden className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-gray-100" />
        <div aria-hidden className="h-5 w-40 animate-pulse rounded bg-gray-100" />
      </div>
    ))}
  </div>
);

export const TopluluklarSayfasi: React.FC<Props> = ({
  slug,
  kullaniciId,
  oturumHazir,
  onNavigate,
  onGirisGerekli,
  ogrenciAvatarAdresi = null,
  sirketHesabi = false,
}) => {
  /* Sayfa son görülen listeyle açılıyor, istek arkada (bkz. lib/oturum-bellegi). */
  const [bellek] = React.useState(() => ({
    liste: bellektenOku(kullaniciId, 'kulupler') as AlanToplulugu[] | undefined,
    kurucu: bellektenOku(kullaniciId, 'kurucu') as KurucuDurumu[] | undefined,
    profil: bellektenOku(kullaniciId, 'profil') as SosyalProfil | null | undefined,
  }));
  const [liste, setListe] = React.useState<AlanToplulugu[]>(bellek.liste ?? []);
  /* Telefon ve tablet (lg altı) kendi yerleşimini çiziyor: KuluplerMobil. */
  const genisEkran = useGenisEkran();
  const [durum, setDurum] = React.useState<Durum>(bellek.liste ? 'hazir' : 'yukleniyor');
  const [deneme, setDeneme] = React.useState(0);

  /* Hangi satırda istek uçuyor: iki satır aynı anda kilitlenmesin. */
  const [islemdeki, setIslemdeki] = React.useState<string | null>(null);
  const [islemHatasi, setIslemHatasi] = React.useState<string | null>(null);

  /* Oturum yoksa mevcut giriş akışı açılıyor; sayfa da kapıyı çiziyor. */
  React.useEffect(() => {
    if (!oturumHazir || kullaniciId) return;
    onGirisGerekli?.();
    /*
      `onGirisGerekli` bağımlılığa konmuyor: App her render'da yeni bir
      fonksiyon üretiyor ve modal her render'da yeniden açılırdı.
    */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oturumHazir, kullaniciId]);

  /* Kulüp sayfasındaki paylaşım girişi için ön koşul (profil yayında + alan seçili). */
  const [benim, setBenim] = React.useState<SosyalProfil | null | undefined>(bellek.profil);
  const [profilOkunamadi, setProfilOkunamadi] = React.useState(false);
  React.useEffect(() => {
    if (!kullaniciId) return;
    let iptal = false;
    kendiSosyalProfiliGetir(kullaniciId)
      .then((p) => {
        if (iptal) return;
        bellegeYaz(kullaniciId, 'profil', p);
        setBenim(p);
      })
      .catch(() => {
        if (iptal) return;
        /* Bilinmeyen koşul "eksik" sayılmıyor: kutu açık kalıyor, kararı sunucu veriyor. */
        setProfilOkunamadi(true);
        setBenim(null);
      });
    return () => {
      iptal = true;
    };
  }, [kullaniciId]);

  /* Tüm Kulüpler süzgeci ve araması (yalnız gezinme; kurala etkisi yok). */
  const [kategori, setKategori] = React.useState<string>('tumu');
  const [arama, setArama] = React.useState('');

  /* Kurucu rozeti durumu (20270321010000); alınamazsa yalnız rozet satırı çıkmıyor. */
  const [kurucu, setKurucu] = React.useState<Map<string, KurucuDurumu>>(() => new Map((bellek.kurucu ?? []).map((d) => [d.sektorId, d])));
  React.useEffect(() => {
    if (!kullaniciId) return;
    let iptal = false;
    kurucuDurumumuGetir()
      .then((l) => {
        if (iptal) return;
        bellegeYaz(kullaniciId, 'kurucu', l);
        setKurucu(new Map(l.map((d) => [d.sektorId, d])));
      })
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [kullaniciId, deneme, liste]);

  React.useEffect(() => {
    if (!kullaniciId) return;
    let iptal = false;
    /* Katılınca bütün sayfa iskelete dönmüyor; liste yerinde tazeleniyor. */
    setDurum((d) => (d === 'hazir' ? d : 'yukleniyor'));
    sosyalTopluluklariGetir()
      .then((satirlar) => {
        if (iptal) return;
        bellegeYaz(kullaniciId, 'kulupler', satirlar);
        setListe(satirlar);
        setDurum('hazir');
      })
      .catch(() => {
        if (!iptal) setDurum((d) => (d === 'hazir' ? d : 'hata'));
      });
    return () => {
      iptal = true;
    };
  }, [kullaniciId, deneme]);

  /*
    Profil okunana kadar düğme yok: şirket sayfasında görünüp kaybolurdu.
    Resmî hesap her kulübe girebiliyor (28 Aralık 2026, kullanıcı kararı).
    Profili olmayan ya da okunamayan öğrenci katılabiliyor; kararı sunucu veriyor.
  */
  const katilabilirMi = !sirketHesabi && benim !== undefined && !benim?.sirketId;

  /*
    Sekmede kulübün adı. App bu adreslerde genel "Kulüpler" başlığını yazıyor;
    ad liste okununca geliyor. Kulüpten listeye dönünce genel başlık geri
    konuyor: App'in etkisi iki adreste de aynı metni verdiği için yeniden çalışmıyor.
  */
  const kulupAdi = kullaniciId && slug !== null ? liste.find((satir) => satir.slug === slug)?.ad : undefined;
  React.useEffect(() => {
    if (!kulupAdi) return;
    document.title = kulupSekmeBasligi(kulupAdi);
    return () => {
      document.title = kulupSekmeBasligi(null);
    };
  }, [kulupAdi]);

  /* Kural onayı bekleyen kulüp; boşsa pencere kapalı. */
  const [katilinacak, setKatilinacak] = React.useState<AlanToplulugu | null>(null);

  /**
   * Katıl — yalnız onay penceresinden çağrılıyor.
   *
   * İYİMSER GÜNCELLEME YOK: liste sunucudan YENİDEN okunuyor. Başarısız
   * istek sessiz geçmiyor; cümlesi açık kalan pencerede yazıyor.
   */
  const katil = async (topluluk: AlanToplulugu) => {
    if (islemdeki) return;
    setIslemdeki(topluluk.sektorId);
    setIslemHatasi(null);
    try {
      await sosyalToplulugaKatil(topluluk.sektorId);
      setKatilinacak(null);
      setDeneme((sayi) => sayi + 1);
    } catch (sorun) {
      setIslemHatasi(sorun instanceof SosyalHata ? sorun.message : 'İşlem tamamlanamadı. Yeniden deneyebilirsin.');
    } finally {
      setIslemdeki(null);
    }
  };

  const katilPenceresi = katilinacak && (
    <KulupKatilPenceresi
      kulupAdi={katilinacak.ad}
      islemde={islemdeki !== null}
      hata={islemHatasi}
      onKatil={() => void katil(katilinacak)}
      onKapat={() => {
        setKatilinacak(null);
        setIslemHatasi(null);
      }}
    />
  );

  const kabuk = (icerik: React.ReactNode, onBack?: () => void) => (
    <SayfaKabugu onBack={onBack}>{icerik}</SayfaKabugu>
  );

  if (!oturumHazir) return kabuk(<Iskelet />);

  /* YETKİSİZ: oturum yok. Topluluklar giriş yapmış kullanıcıya açık. */
  if (!kullaniciId) {
    return kabuk(
      <div className={`${KART} space-y-3 text-center`}>
        <h1 className="text-lg font-extrabold text-gray-900">Kulüpler için giriş gerekiyor</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Giriş yapan her öğrenci istediği kulübe katılabilir.
        </p>
        {onGirisGerekli && (
          <button type="button" onClick={onGirisGerekli} className={BIRINCIL_EYLEM}>
            Giriş yap
          </button>
        )}
      </div>,
    );
  }

  /*
    LİSTE OKUNURKEN SAYFANIN KENDİSİ ÇİZİLİYOR (28 Aralık 2026): afiş,
    süzgeç ve arama veriye bağlı değil. Yerlerine üç satır konunca liste
    gelince her şey yer değiştiriyordu; iskelet yalnız kulüp kartlarında.
  */
  const okunuyor = durum === 'yukleniyor';
  if (okunuyor && slug !== null) return kabuk(<Iskelet />);

  /* HATA: boş listeyle karıştırılmıyor. */
  if (durum === 'hata') {
    return kabuk(
      <div className={`${KART} space-y-3 text-center`} role="alert">
        <h1 className="text-lg font-extrabold text-gray-900">Alan grupları alınamadı</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Sunucudan cevap alınamadı. Üyeliğinde bir değişiklik olmadı.
        </p>
        <button type="button" onClick={() => setDeneme((sayi) => sayi + 1)} className={IKINCIL}>
          Yeniden dene
        </button>
      </div>,
    );
  }

  const eylemEtiketi = (topluluk: AlanToplulugu) => {
    const suruyor = islemdeki === topluluk.sektorId;
    return suruyor ? 'Katılıyor…' : 'Katıl';
  };

  /* ------------------------------------------------------------ DETAY */
  if (slug !== null) {
    const topluluk = liste.find((satir) => satir.slug === slug) ?? null;

    /*
      Adresteki slug listede yoksa tek bir güvenli ekran: "böyle bir
      topluluk yok" ile "bu topluluk sana kapalı" ayrı cümleler olsaydı
      adres çubuğu bir topluluk sözlüğüne dönerdi. `sosyal_topluluklar`
      zaten yalnız aktif sektörleri veriyor.
    */
    if (!topluluk) {
      return kabuk(
        <div className={`${KART} space-y-3 text-center`}>
          <h1 className="text-lg font-extrabold text-gray-900">Bu grup görüntülenemiyor</h1>
          <p className="text-sm leading-relaxed text-gray-600">
            Adres yanlış olabilir ya da bu grup artık açık olmayabilir.
          </p>
        </div>,
        () => onNavigate('/topluluklar'),
      );
    }

    const kd = kurucu.get(topluluk.sektorId);
    return (
      <SayfaKabugu icerikGenisligi={SAYFA_GENISLIGI}>
        <KulupSayfasi
          topluluk={topluluk}
          kurucuMu={kd?.kurucuMuyum === true}
          kontenjanAcik={kd ? kd.kontenjanAcik : null}
          islemde={islemdeki !== null}
          kullaniciId={kullaniciId}
          benim={benim}
          ogrenciAvatarAdresi={ogrenciAvatarAdresi}
          /* Alan şartı yok: kulüp ucu yalnız kullanıcı adı istiyor, gizli profilin yazısını ise kimse göremiyor. */
          paylasabilirMi={profilOkunamadi || Boolean(benim?.yayindaMi && benim?.kullaniciAdi)}
          katilabilirMi={katilabilirMi}
          onKatil={() => setKatilinacak(topluluk)}
          onNavigate={onNavigate}
        />
        {katilPenceresi}
      </SayfaKabugu>
    );
  }

  /* ------------------------------------------------------------ LİSTE */
  /*
    TÜM KULÜPLER (19 Aralık 2026, kullanıcı tasarımı): afiş, kategori
    süzgeci, arama ve kart ızgarası. Kurallar değişmedi:
      · ÜYE SAYISI YOK (kullanıcı kararı; sunucu da yalnız üyeye veriyor).
      · "Katıl" her kulüpte (şirket hariç: "İncele").
      · Sıra: üye olunanlar, sana uygun olan, sonra katalog sırası.
      · Kart gövdesi kulüp sayfasına giden gerçek `<a href>`; düğme kardeşi.
    Kart fotoğrafı yok (24 kulübün görseli yok): ikonlu renkli şerit.
  */
  const gorunenler = (kulupSirala(liste) as AlanToplulugu[]).filter(
    (t) => (kategori === 'tumu' || kulupKategorisi(t.slug) === kategori) && kulupAramaEslesir(t.ad, arama),
  );
  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };

  /*
    KULÜP KURALLARI — afişteki düğmenin hedefi. Yalnız sitede GERÇEKTEN
    uygulanan kurallar (sunucu kuralları ve kararlar); vaat yok.
  */
  const kurallar = (
    <section id="kulup-kurallari" aria-labelledby="kulup-kurallari-baslik" className={`${KART} scroll-mt-24 space-y-2`}>
      <h2 id="kulup-kurallari-baslik" className="text-lg font-extrabold text-gray-900">Kulüp kuralları</h2>
      <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
        <li>Hangi bölümde okursan oku istediğin kulübe katılabilirsin; birden çok kulübe de.</li>
        <li>Üyelik profil görünürlüğünden ayrı: katılmak ya da ayrılmak profilini değiştirmez.</li>
        <li>Kulüpte yazdığını yalnız o kulübün üyeleri görür; profilinde ve ana akışta çıkmaz.</li>
        <li>Profil paylaşımın kulüpte görünmez.</li>
        <li>Kendi alanının kulübüne katılan ilk 50 öğrenci kalıcı “Kurucu Üye” rozeti alır.</li>
        <li>Saygılı ol: rahatsız eden kulüp paylaşımını şikâyet edebilir, kişiyi engelleyebilirsin; şikâyetleri StajımVar inceler.</li>
      </ul>
    </section>
  );

  /* TELEFON VE TABLET (24 Aralık 2026, kullanıcı isteği): karşılama, faydalar, arama, süzgeç, yatay kartlar. */
  if (!genisEkran) {
    return (
      <SayfaKabugu icerikGenisligi={SAYFA_GENISLIGI}>
        <div className="space-y-6">
          <KuluplerMobil
            okunuyor={okunuyor}
            liste={liste}
            gorunenler={gorunenler}
            kategori={kategori}
            setKategori={setKategori}
            arama={arama}
            setArama={setArama}
            islemdeki={islemdeki}
            kurucuMu={(sektorId) => kurucu.get(sektorId)?.kurucuMuyum === true}
            onKatil={setKatilinacak}
            katilabilirMi={katilabilirMi}
            git={git}
            mesajlar={
              <>
                {!okunuyor && liste.length === 0 && (
                  <p className={`${KART} text-sm leading-relaxed text-gray-600`}>Şu anda açık bir kulüp yok.</p>
                )}
                {liste.length > 0 && gorunenler.length === 0 && (
                  <p className={`${KART} text-sm text-gray-600`}>Bu aramaya uyan kulüp yok.</p>
                )}
              </>
            }
          />
          {kurallar}
        </div>
        {katilPenceresi}
      </SayfaKabugu>
    );
  }

  return (
    <SayfaKabugu icerikGenisligi={SAYFA_GENISLIGI}>
      <div className="space-y-6">
        {/* Afiş: kullanıcının tasarımındaki görsel; düğmesi aşağıdaki kurallara iner. */}
        <h1 className="sr-only">Tüm Kulüpler</h1>
        <a
          href="#kulup-kurallari"
          aria-label="İlgi alanına uygun kulübüne katıl — Kulüp kurallarını oku"
          className={`block overflow-hidden rounded-2xl shadow-sm ${ODAK_HALKASI}`}
        >
          <picture>
            <source type="image/avif" srcSet="/kulup-gorselleri/afis-800.avif 800w, /kulup-gorselleri/afis-1547.avif 1547w" sizes="(min-width: 1440px) 1360px, 100vw" />
            <img
              src="/kulup-gorselleri/afis-1547.webp"
              srcSet="/kulup-gorselleri/afis-800.webp 800w, /kulup-gorselleri/afis-1547.webp 1547w"
              sizes="(min-width: 1440px) 1360px, 100vw"
              alt="StajımVar Kulüpleri: İlgi alanına uygun kulübüne katıl. Aynı hedeflere sahip öğrencilerle tanış, deneyim paylaş."
              width={1547}
              height={313}
              className="block h-auto w-full"
            />
          </picture>
        </a>

        <section aria-labelledby="tum-kulupler" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="tum-kulupler" className="text-2xl font-extrabold tracking-tight text-gray-900">
              Tüm Kulüpler
            </h2>
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div role="group" aria-label="Kulüp kategorisi" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {[{ id: 'tumu', etiket: 'Tümü' }, ...KULUP_KATEGORILERI].map((k) => {
                const secili = kategori === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    aria-pressed={secili}
                    onClick={() => setKategori(k.id)}
                    className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-4 text-sm font-semibold ${RENK_GECISI} ${ODAK_HALKASI} ${
                      secili ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700 hover:border-blue-200'
                    }`}
                  >
                    {k.etiket}
                  </button>
                );
              })}
            </div>
            <label className="relative block w-full lg:w-80">
              <span className="sr-only">Kulüp ara</span>
              <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={arama}
                onChange={(e) => setArama(e.target.value)}
                placeholder="Kulüp ara…"
                className="min-h-11 w-full rounded-full border border-gray-200 bg-white pl-10 pr-4 text-sm text-gray-900 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>

          {okunuyor && (
            <div aria-busy="true" className="min-h-dvh space-y-3 pt-2">
              <span className="block h-7 w-36 animate-pulse rounded bg-gray-100" />
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                {Array.from({ length: 10 }, (_, i) => (
                  <li key={i} aria-hidden className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    <span className="block aspect-[32/17] animate-pulse bg-gray-100" />
                    <span className="mx-4 mb-16 mt-4 block h-4 w-2/3 animate-pulse rounded bg-gray-100" />
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!okunuyor && liste.length === 0 && (
            <p className={`${KART} text-sm leading-relaxed text-gray-600`}>Şu anda açık bir kulüp yok.</p>
          )}
          {liste.length > 0 && gorunenler.length === 0 && (
            <p className={`${KART} text-sm text-gray-600`}>Bu aramaya uyan kulüp yok.</p>
          )}

          {kulupBolumleri(gorunenler).map((bolum) => (
          <section key={bolum.id} aria-labelledby={`kulupler-${bolum.id}`} className="space-y-3 pt-2">
          <h3 id={`kulupler-${bolum.id}`} className="text-lg font-extrabold text-gray-900">{bolum.baslik}</h3>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            {bolum.kulupler.map((topluluk) => {
              const yol = `/topluluklar/${topluluk.slug}`;
              const Ikon = KULUP_IKONLARI[topluluk.slug] ?? Users;
              const kurucuMu = kurucu.get(topluluk.sektorId)?.kurucuMuyum;
              /* Profil okunurken de yazıyor: sonradan eklenen satır kartı uzatıyordu. */
              const durumMetni = (katilabilirMi || (benim === undefined && !sirketHesabi)) && !topluluk.uyeMiyim && topluluk.uygunMu ? 'Sana uygun' : null;
              return (
                <li
                  key={topluluk.sektorId}
                  className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                >
                  <a href={yol} onClick={git(yol)} className={`group block flex-1 ${ODAK_HALKASI}`}>
                    {/*
                      KART YÜZÜ (19 Aralık 2026): kullanıcının görseli (ad ve ikon
                      içinde). Görseli olmayan kulüpte aynı tarzda koyu zemin, ikon
                      ve beyaz ad. Resmî kulüp adı her iki durumda da altta yazıyor.
                    */}
                    <span aria-hidden className="relative block aspect-[32/17] overflow-hidden bg-slate-800">
                      {KULUP_GORSELI_OLANLAR.has(topluluk.slug) ? (
                        <picture>
                          <source type="image/avif" srcSet={`/kulup-gorselleri/kart-${topluluk.slug}.avif`} />
                          <img
                            src={`/kulup-gorselleri/kart-${topluluk.slug}.webp`}
                            alt=""
                            width={320}
                            height={170}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </picture>
                      ) : (
                        <span className="flex h-full w-full flex-col justify-center gap-2 bg-gradient-to-br from-slate-800 via-blue-900 to-indigo-800 p-4 text-white">
                          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25">
                            <Ikon className="h-5 w-5" />
                          </span>
                          <span className="text-base font-extrabold leading-tight">{topluluk.ad}</span>
                          <span className="block h-1 w-16 rounded-full bg-blue-500" />
                        </span>
                      )}
                    </span>
                    <span className="block px-4 pb-1 pt-3">
                      <span className="block text-sm font-bold leading-snug text-gray-900 group-hover:text-blue-700">
                        {topluluk.ad}
                      </span>
                      {durumMetni && (
                        <span className="mt-1 block text-[13px] font-semibold text-gray-500">{durumMetni}</span>
                      )}
                    </span>
                  </a>
                  <div className="flex items-center justify-end px-4 pb-4 pt-1">
                    {topluluk.uyeMiyim ? (
                      /* Üyede düğme yok (kullanıcı kararı): yalnız üyelik bilgisi. */
                      <span
                        className={`inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-[13px] font-bold ${
                          kurucuMu ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {kurucuMu && <Crown aria-hidden className="h-3.5 w-3.5" />}
                        {kurucuMu ? 'Kurucu Üye' : 'Üye'}
                      </span>
                    ) : katilabilirMi ? (
                      <button
                        type="button"
                        onClick={() => setKatilinacak(topluluk)}
                        disabled={islemdeki !== null}
                        className={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 ${RENK_GECISI} ${ODAK_HALKASI}`}
                      >
                        {eylemEtiketi(topluluk)}
                        <ChevronRight aria-hidden className="h-4 w-4" />
                      </button>
                    ) : (
                      <a
                        href={yol}
                        onClick={git(yol)}
                        className={`inline-flex min-h-9 items-center gap-1 rounded-full border border-gray-200 px-4 text-sm font-bold text-gray-700 hover:bg-gray-50 ${ODAK_HALKASI}`}
                      >
                        İncele <ChevronRight aria-hidden className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          </section>
          ))}
        </section>

        {kurallar}
      </div>
      {katilPenceresi}
    </SayfaKabugu>
  );
};
