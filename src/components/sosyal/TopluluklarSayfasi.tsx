import React from 'react';
import { ChevronRight, Crown, Search, Users } from 'lucide-react';
import { KULUP_IKONLARI } from './SektorKulupleri';
import { KULUP_GORSELI_OLANLAR, KULUP_KATEGORILERI, kulupAramaEslesir, kulupKategorisi } from '../../lib/kulup-kategorileri.mjs';
import { SAYFA_GENISLIGI } from '../../lib/duzen';
import { SayfaKabugu } from '../SayfaKabugu';
import { BIRINCIL_EYLEM, ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  SosyalHata,
  sosyalToplulugaKatil,
  sosyalTopluluklariGetir,
  sosyalTopluluktanAyril,
  type AlanToplulugu,
  kurucuDurumumuGetir,
  type KurucuDurumu,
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
 * "Katıl" düğmesi yalnız `uygun_mu` satırında çiziliyor ama bu bir
 * KAPI DEĞİL, kolaylık: `sosyal_topluluga_katil` gönderilen kimliği bir
 * istek olarak alıyor ve uygun alanı çağıranın bölümünden kendisi
 * okuyor. İstemcinin kimliği değiştirmesi kuralı aşmıyor.
 *
 * ÜYE SAYISI SIFIRLA DOLDURULMUYOR
 * --------------------------------
 * `uye_sayisi` yalnız ÜYE OLUNAN toplulukta dolu; ötekilerde `null` ve
 * NULL "sıfır" değil "sana verilmiyor" demek. Ekranda `null` iken hiçbir
 * sayı çizilmiyor — 0 basmak ölçülmemiş bir sayı uydurmak olurdu.
 *
 * ÜYE OLMAYANA İÇERİK ÇİZİLMİYOR
 * ------------------------------
 * Detay ekranında üye olmayan kişiye boş bir liste ve "henüz içerik yok"
 * cümlesi GÖSTERİLMİYOR: o cümle, dolu bir topluluğu boş göstermek
 * olurdu. "Üye olunca görünür" farklı bir şey söylüyor ve doğrusu bu —
 * sunucu da paylaşımları `sosyal_gizli.ayni_toplulukta` kapısından
 * geçiriyor, yani arayüz burada ikinci kapı.
 *
 * NE YOK
 * ------
 * Üye listesi, topluluk akışı, yönetici, kural metni, katılma isteği
 * kuyruğu: hiçbirinin arka ucu yok. `community_members` iki kolon ve bir
 * zaman damgasından ibaret.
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
}

const Iskelet: React.FC = () => (
  <div aria-busy="true" className="space-y-2">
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
}) => {
  const [liste, setListe] = React.useState<AlanToplulugu[]>([]);
  const [durum, setDurum] = React.useState<Durum>('yukleniyor');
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

  /* Tüm Kulüpler süzgeci ve araması (yalnız gezinme; kurala etkisi yok). */
  const [kategori, setKategori] = React.useState<string>('tumu');
  const [arama, setArama] = React.useState('');

  /* Kurucu rozeti durumu (20270321010000); alınamazsa yalnız rozet satırı çıkmıyor. */
  const [kurucu, setKurucu] = React.useState<Map<string, KurucuDurumu>>(new Map());
  React.useEffect(() => {
    if (!kullaniciId) return;
    let iptal = false;
    kurucuDurumumuGetir()
      .then((l) => !iptal && setKurucu(new Map(l.map((d) => [d.sektorId, d]))))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [kullaniciId, deneme, liste]);

  React.useEffect(() => {
    if (!kullaniciId) return;
    let iptal = false;
    setDurum('yukleniyor');
    sosyalTopluluklariGetir()
      .then((satirlar) => {
        if (iptal) return;
        setListe(satirlar);
        setDurum('hazir');
      })
      .catch(() => {
        if (!iptal) setDurum('hata');
      });
    return () => {
      iptal = true;
    };
  }, [kullaniciId, deneme]);

  /**
   * Katıl / ayrıl — tek fonksiyon, iki yön.
   *
   * İYİMSER GÜNCELLEME YOK: liste sunucudan YENİDEN okunuyor. Yerel
   * durumu elde değiştirmek, `uye_sayisi` alanını da istemcide
   * artırmak/azaltmak demekti ve o sayı sunucunun kendi kapısından
   * geçerek geliyor — istemcide üretilen bir sayı ölçülmemiş bir sayı
   * olurdu.
   */
  const uyelikDegistir = async (topluluk: AlanToplulugu) => {
    if (islemdeki) return;
    setIslemdeki(topluluk.sektorId);
    setIslemHatasi(null);
    try {
      if (topluluk.uyeMiyim) await sosyalTopluluktanAyril(topluluk.sektorId);
      else await sosyalToplulugaKatil(topluluk.sektorId);
      setIslemdeki(null);
      setDeneme((sayi) => sayi + 1);
    } catch (sorun) {
      /*
        Başarısız bir istek SESSİZ GEÇMİYOR: cümle olmasaydı kullanıcı
        düğmeye basıp hiçbir şey olmadığını görür ve katıldığını sanırdı.
      */
      setIslemHatasi(
        sorun instanceof SosyalHata
          ? sorun.message
          : 'İşlem tamamlanamadı. Yeniden deneyebilirsin.',
      );
      setIslemdeki(null);
    }
  };

  const kabuk = (icerik: React.ReactNode, onBack?: () => void) => (
    <SayfaKabugu onBack={onBack}>{icerik}</SayfaKabugu>
  );

  if (!oturumHazir) return kabuk(<Iskelet />);

  /* YETKİSİZ: oturum yok. Topluluklar giriş yapmış kullanıcıya açık. */
  if (!kullaniciId) {
    return kabuk(
      <div className={`${KART} space-y-3 text-center`}>
        <h1 className="text-lg font-extrabold text-gray-900">Alan grupları için giriş gerekiyor</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Alan grupları yalnızca giriş yapmış kullanıcılara açık.
        </p>
        {onGirisGerekli && (
          <button type="button" onClick={onGirisGerekli} className={BIRINCIL_EYLEM}>
            Giriş yap
          </button>
        )}
      </div>,
    );
  }

  if (durum === 'yukleniyor') return kabuk(<Iskelet />);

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
    if (topluluk.uyeMiyim) return 'Üye';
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

    return kabuk(
      <div className="space-y-3">
        <header className="space-y-1.5">
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900 sm:text-2xl">
            {topluluk.ad}
          </h1>
          {/*
            SAYI YALNIZ ÜYEDE VE YALNIZ GELDİYSE

            `uyeSayisi` null iken satır hiç çizilmiyor. "— üye" ya da
            "0 üye" yazmak, sunucunun bilerek vermediği bir bilgiyi
            uydurmak olurdu.
          */}
          {/* 19 Aralık 2026: üye sayısı gösterilmiyor (kullanıcı kararı; gerçek sayılar henüz çok düşük). */}
        </header>

        {/*
          ÜYE OLMAYANA İÇERİK YERİNE SEBEP

          Boş bir ızgara ve "henüz içerik yok" cümlesi burada YANLIŞ
          olurdu: içerik olabilir, sunucu vermiyor. İkisi kullanıcıya
          farklı şey söylüyor.
        */}
        {!topluluk.uyeMiyim && (
          <p className={`${KART} text-sm leading-relaxed text-gray-600`}>
            Grup paylaşımları üye olunca görünür.
          </p>
        )}
        {topluluk.uyeMiyim && (
          <p className={`${KART} text-sm leading-relaxed text-gray-600`}>
            Bu grubun üyesisin. Paylaşırken kitle olarak "Alan grubum" seçebilirsin.
          </p>
        )}
        {/*
          KURUCU ÜYE (20270321010000): gerçek durum. Kurucuysan rozet; uygun
          ama üye değilsen ve ilk 50 kontenjanı açıksa davet cümlesi.
        */}
        {kurucu.get(topluluk.sektorId)?.kurucuMuyum ? (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-900">
            Kurucu Üyesin: bu grubun ilk 50 üyesindensin. Rozet kalıcı.
          </p>
        ) : !topluluk.uyeMiyim && topluluk.uygunMu && kurucu.get(topluluk.sektorId)?.kontenjanAcik ? (
          <p className="rounded-2xl border border-blue-200 bg-blue-50 p-3 text-sm leading-relaxed text-blue-900">
            İlk 50 öğrenci üyeye kalıcı <b>Kurucu Üye</b> rozeti veriliyor; bu grupta yer hâlâ açık.
          </p>
        ) : null}

        {islemHatasi && (
          <p role="alert" className="text-xs font-semibold leading-relaxed text-rose-700">
            {islemHatasi}
          </p>
        )}

        {/*
          "Katıl" yalnız uygun toplulukta. Uygun olmayanda düğme DOM'a
          hiç girmiyor: her basışta reddedilecek bir eylem sunmak yerine
          sebebi yazılıyor.
        */}
        {/*
          19 Aralık 2026 (kullanıcı kararı): kulüp sayfasında "Ayrıl" yok;
          ayrılmanın tek yeri Profil → Ayarlar → Topluluk ve kulüpler
          (onay penceresiyle). Burada yalnız uygun ve üye olmayana "Katıl".
        */}
        {!topluluk.uyeMiyim && topluluk.uygunMu && (
          <button
            type="button"
            onClick={() => uyelikDegistir(topluluk)}
            disabled={islemdeki !== null}
            className={BIRINCIL_EYLEM}
          >
            {eylemEtiketi(topluluk)}
          </button>
        )}
        {!topluluk.uyeMiyim && !topluluk.uygunMu && (
          <p className="text-sm leading-relaxed text-gray-600">
            Bu grup senin bölümüne açık değil.
          </p>
        )}
      </div>,
      () => onNavigate('/topluluklar'),
    );
  }

  /* ------------------------------------------------------------ LİSTE */
  /*
    Kullanıcının katılabileceği hiçbir topluluk yoksa sebebi yazılıyor.
    Bu, "topluluk yok" DEMEK DEĞİL: liste dolu olabilir ama kullanıcının
    bölümü katalogla eşleşmemiş ya da bölümünün alanı tanımlı değil
    (`department_sectors` satırı yok). Yakın bir topluluk ÖNERİLMİYOR —
    yanlış topluluk, yanlış alan ve yanlış içerik demek.
  */
  const uygunVarMi = liste.some((satir) => satir.uygunMu);

  /*
    TÜM KULÜPLER (19 Aralık 2026, kullanıcı tasarımı): afiş, kategori
    süzgeci, arama ve kart ızgarası. Kurallar değişmedi:
      · ÜYE SAYISI YOK (kullanıcı kararı; sunucu da yalnız üyeye veriyor).
      · "Katıl" yalnız bölümüne açık kulüpte; ötekinde sebep yazıyor.
      · Kart gövdesi kulüp sayfasına giden gerçek `<a href>`; düğme kardeşi.
    Kart fotoğrafı yok (24 kulübün görseli yok): ikonlu renkli şerit.
  */
  const gorunenler = liste.filter(
    (t) => (kategori === 'tumu' || kulupKategorisi(t.slug) === kategori) && kulupAramaEslesir(t.ad, arama),
  );
  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };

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

          {liste.length === 0 && (
            <p className={`${KART} text-sm leading-relaxed text-gray-600`}>Şu anda açık bir kulüp yok.</p>
          )}
          {liste.length > 0 && !uygunVarMi && (
            <p role="status" className={`${KART} text-sm leading-relaxed text-gray-600`}>
              Bölümün için kulüp henüz tanımlı değil. Kulüpleri inceleyebilirsin; katılmak bölümüne açık kulüpte mümkün.
            </p>
          )}
          {islemHatasi && (
            <p role="alert" className="text-xs font-semibold leading-relaxed text-rose-700">{islemHatasi}</p>
          )}
          {liste.length > 0 && gorunenler.length === 0 && (
            <p className={`${KART} text-sm text-gray-600`}>Bu aramaya uyan kulüp yok.</p>
          )}

          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            {gorunenler.map((topluluk) => {
              const yol = `/topluluklar/${topluluk.slug}`;
              const Ikon = KULUP_IKONLARI[topluluk.slug] ?? Users;
              const kurucuMu = kurucu.get(topluluk.sektorId)?.kurucuMuyum;
              const durumMetni = topluluk.uyeMiyim
                ? null
                : topluluk.uygunMu
                  ? 'Bölümüne açık'
                  : 'Bölümüne açık değil';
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
                        <span className="mt-1 block text-xs font-semibold text-gray-500">{durumMetni}</span>
                      )}
                    </span>
                  </a>
                  <div className="flex items-center justify-end px-4 pb-4 pt-1">
                    {topluluk.uyeMiyim ? (
                      /* Üyede düğme yok (kullanıcı kararı): yalnız üyelik bilgisi. */
                      <span
                        className={`inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-xs font-bold ${
                          kurucuMu ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {kurucuMu && <Crown aria-hidden className="h-3.5 w-3.5" />}
                        {kurucuMu ? 'Kurucu Üye' : 'Üye'}
                      </span>
                    ) : topluluk.uygunMu ? (
                      <button
                        type="button"
                        onClick={() => uyelikDegistir(topluluk)}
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

        {/*
          KULÜP KURALLARI — afişteki düğmenin hedefi. Yalnız sitede GERÇEKTEN
          uygulanan kurallar (sunucu kuralları ve kararlar); vaat yok.
        */}
        <section id="kulup-kurallari" aria-labelledby="kulup-kurallari-baslik" className={`${KART} scroll-mt-24 space-y-2`}>
          <h2 id="kulup-kurallari-baslik" className="text-lg font-extrabold text-gray-900">Kulüp kuralları</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
            <li>Bölümünün alanına açık kulübe katılabilirsin; diğer kulüpleri inceleyebilirsin.</li>
            <li>Üyelik profil görünürlüğünden ayrı: katılmak ya da ayrılmak profilini değiştirmez.</li>
            <li>Kulüp üyesiyken paylaşırken kitle olarak “Alan grubum”u seçebilirsin; o paylaşımı aynı alandaki kulüp üyeleri görür.</li>
            <li>Her kulübe katılan ilk 50 öğrenci kalıcı “Kurucu Üye” rozeti alır.</li>
            <li>Saygılı ol: rahatsız eden paylaşımı şikâyet edebilir, kişiyi engelleyebilirsin; şikâyetleri StajımVar inceler.</li>
          </ul>
        </section>
      </div>
    </SayfaKabugu>
  );
};
