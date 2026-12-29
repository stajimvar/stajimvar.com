import React from 'react';
import { Briefcase, ChevronDown } from 'lucide-react';
import {
  arayisiGuncelle,
  arayisiOnayla,
  arayisTercihleriniKaydet,
  type ArayisTercihleri,
} from '../lib/queries';
import {
  CALISMA_SEKILLERI,
  IS_POZISYON_SINIRI,
  IS_TURLERI,
  STAJ_SURELERI,
  STAJ_TURLERI,
  guncellik,
} from '../lib/arayis-tercihleri.mjs';
import { HEDEF_POZISYONLAR } from '../lib/pozisyonlar.mjs';
import { useGenisEkran } from './sosyal/useGenisEkran';

/**
 * İŞ ARIYORUM / STAJ ARIYORUM
 *
 * İki açık seçim. Açıldığında öğrenci, DOĞRULANMIŞ şirketlerin gördüğü
 * iki ayrı listeye giriyor; kapatıldığında anında düşüyor.
 *
 * DÜĞMENİN KENDİSİ RIZA — O YÜZDEN NE PAYLAŞILDIĞI YAZIYOR
 * -------------------------------------------------------
 * Ürün kararı şu: öğrenci düğmeyi açtığında profilinin paylaşılacağını
 * bilerek açıyor. Bu ancak neyin paylaşıldığı EKRANDA yazıyorsa
 * doğrudur. Bu yüzden kartta hangi alanların şirkete gideceği tek tek
 * sayılıyor ve küçük punto bir dipnot değil, düğmenin hemen yanında.
 *
 * NEDEN is_open_to_offers'IN YERİNE GEÇMİYOR
 * ------------------------------------------
 * O alan kayıtta VARSAYILAN açık geliyor: 22 öğrencinin 22'si "teklife
 * açık" görünüyor, yani kimse onu bilerek açmadı ve bir rıza kanıtı
 * değil. Buradaki iki alan varsayılan KAPALI. Eskisi kaldırılmadı çünkü
 * başka yerlerde okunuyor; sessizce anlamını değiştirmek ona güvenen
 * kodu bozardı.
 */

/*
  NE PAYLAŞILDIĞI TEK TEK SAYILIYOR

  Bu metin bir süs değil, rızanın kendisi: öğrenci anahtarı açarken
  neyin görüneceğini buradan okuyor. Şirket tarafına yeni bir alan
  eklendiğinde ÖNCE bu cümle genişletilmeli — sırası tersine dönerse
  öğrenciye söylenmemiş veri paylaşılmış olur.

  27 Eylül 2026'da genişletildi: aday kartı ve aday profili artık
  profil fotoğrafını, hakkında metnini, becerileri ve projeleri de
  gösteriyor (bkz. göç 20261114010000_aday_profili).

  12 Aralık 2026'da genişletildi (20270310010000): açık arayışın
  isteğe bağlı tercihleri de (staj türü, başlangıç, süre; iş türü,
  ilgilenilen pozisyonlar, başlangıç; çalışma şekli) şirkete gidiyor.
  Kapalı arayışın tercihi sunucudan dönmüyor.

  KASITLI OLARAK DIŞARIDA: telefon, not ortalaması, CV dosyasının
  kendisi ve profildeki genel çalışma tercihleri (pref_*). Bunlar bu
  cümlede sayılmadığı için şirket tarafında da dönmüyor.
*/
const PAYLASILAN =
  'profil fotoğrafın, adın, e-postan, okul ve bölümün, sınıfın, şehrin, ' +
  'hakkında yazdığın tanıtım, hedef rollerin, becerilerin, projelerin, ' +
  'varsa portföy/LinkedIn/GitHub adreslerin, CV yükleyip yüklemediğin ve ' +
  'açık arayışın için doldurduğun tercihler (staj türü, başlangıç tarihi, ' +
  'süre, iş türü, ilgilendiğin pozisyonlar, çalışma şekli)';

/* Yerel gösterim için gün.ay.yıl; saat dilimi kayması olmasın diye İstanbul. */
const gunAy = (d: Date | null) =>
  d
    ? d.toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Europe/Istanbul',
      })
    : '';

const ETIKET = 'mb-1 block text-sm font-medium text-gray-700';
const GIRDI =
  'min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-base text-gray-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/30';

/* Çoklu seçim: dokunması kolay hap düğmeler (aria-pressed). */
const Haplar: React.FC<{
  baslik: string;
  secenekler: { id: string; etiket: string }[];
  secili: string[];
  degistir: (yeni: string[]) => void;
}> = ({ baslik, secenekler, secili, degistir }) => (
  <fieldset>
    <legend className={ETIKET}>{baslik}</legend>
    <div className="flex flex-wrap gap-2">
      {secenekler.map((s) => {
        const acik = secili.includes(s.id);
        return (
          <button
            key={s.id}
            type="button"
            aria-pressed={acik}
            onClick={() =>
              degistir(acik ? secili.filter((x) => x !== s.id) : [...secili, s.id])
            }
            className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              acik
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
            }`}
          >
            {s.etiket}
          </button>
        );
      })}
    </div>
  </fieldset>
);

/*
  "HÂLÂ ARIYOR MUSUN?" ŞERİDİ (30. gün) VE OTOMATİK KAPANMA NOTU

  Sunucu 30. günde bildirim gönderiyor ve 45. günde arayışı kapatıyor;
  bu şerit aynı soruyu panelde soruyor. Tarih sunucunun eşikleriyle aynı.
*/
const GuncellikSeridi: React.FC<{
  baslik: string;
  sonGun: Date | null;
  bekliyor: boolean;
  onayla: () => void;
}> = ({ baslik, sonGun, bekliyor, onayla }) => (
  <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4" role="status">
    <p className="text-sm font-semibold text-gray-900">{baslik}</p>
    <p className="mt-0.5 text-sm leading-5 text-gray-700">
      {sonGun
        ? `${gunAy(sonGun)} tarihine kadar onaylamazsan listeden çıkarılırsın.`
        : 'Onaylamazsan bir süre sonra listeden çıkarılırsın.'}
    </p>
    <button
      type="button"
      onClick={onayla}
      disabled={bekliyor}
      className="mt-3 min-h-11 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-60"
    >
      Evet, hâlâ arıyorum
    </button>
  </div>
);

const virgulle = (d: string) =>
  d
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, IS_POZISYON_SINIRI);

/* Staj ya da iş tercih formu — hepsi isteğe bağlı. */
const TercihFormu: React.FC<{
  tur: 'staj' | 'is';
  ilk: ArayisTercihleri;
  kaydet: (t: ArayisTercihleri) => Promise<void>;
}> = ({ tur, ilk, kaydet }) => {
  const [t, setT] = React.useState<ArayisTercihleri>(ilk);
  const [pozisyonMetni, setPozisyonMetni] = React.useState((ilk.isPozisyonlari ?? []).join(', '));
  const [durum, setDurum] = React.useState<'bos' | 'kaydediliyor' | 'kaydedildi' | 'hata'>('bos');
  const kimlik = `arayis-${tur}`;

  const gonder = async () => {
    setDurum('kaydediliyor');
    try {
      const yama: ArayisTercihleri =
        tur === 'staj'
          ? {
              stajTuru: t.stajTuru ?? null,
              stajBaslangic: t.stajBaslangic ?? null,
              stajSuresi: t.stajSuresi ?? null,
              stajCalismaSekli: t.stajCalismaSekli ?? [],
            }
          : {
              isTuru: t.isTuru ?? [],
              isPozisyonlari: virgulle(pozisyonMetni),
              isBaslangic: t.isBaslangic ?? null,
              isCalismaSekli: t.isCalismaSekli ?? [],
            };
      await kaydet(yama);
      setDurum('kaydedildi');
    } catch {
      setDurum('hata');
    }
  };

  return (
    <details className="group rounded-2xl border border-gray-200 bg-white">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
        {tur === 'staj' ? 'Staj tercihlerin' : 'İş tercihlerin'}
        <span className="text-xs font-normal text-gray-500">İsteğe bağlı</span>
      </summary>
      <div className="space-y-4 border-t border-gray-100 px-4 pb-4 pt-3">
        {tur === 'staj' ? (
          <>
            <Haplar
              baslik="Staj türü"
              secenekler={STAJ_TURLERI}
              secili={t.stajTuru ? [t.stajTuru] : []}
              degistir={(y) =>
                setT({ ...t, stajTuru: (y.filter((x) => x !== t.stajTuru)[0] ?? null) as ArayisTercihleri['stajTuru'] })
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`${kimlik}-baslangic`} className={ETIKET}>Başlangıç tarihi</label>
                <input
                  id={`${kimlik}-baslangic`}
                  type="date"
                  className={GIRDI}
                  value={t.stajBaslangic ?? ''}
                  onChange={(e) => setT({ ...t, stajBaslangic: e.target.value || null })}
                />
              </div>
              <div>
                <label htmlFor={`${kimlik}-sure`} className={ETIKET}>Süre</label>
                <select
                  id={`${kimlik}-sure`}
                  className={GIRDI}
                  value={t.stajSuresi ?? ''}
                  onChange={(e) =>
                    setT({ ...t, stajSuresi: (e.target.value || null) as ArayisTercihleri['stajSuresi'] })
                  }
                >
                  <option value="">Belirtme</option>
                  {STAJ_SURELERI.map((s) => (
                    <option key={s.id} value={s.id}>{s.etiket}</option>
                  ))}
                </select>
              </div>
            </div>
            <Haplar
              baslik="Çalışma şekli"
              secenekler={CALISMA_SEKILLERI}
              secili={t.stajCalismaSekli ?? []}
              degistir={(y) => setT({ ...t, stajCalismaSekli: y })}
            />
          </>
        ) : (
          <>
            <Haplar
              baslik="Çalışma süresi"
              secenekler={IS_TURLERI}
              secili={t.isTuru ?? []}
              degistir={(y) => setT({ ...t, isTuru: y })}
            />
            <div>
              <label htmlFor={`${kimlik}-pozisyon`} className={ETIKET}>İlgilendiğin pozisyonlar</label>
              <input
                id={`${kimlik}-pozisyon`}
                list={`${kimlik}-pozisyon-oneri`}
                className={GIRDI}
                value={pozisyonMetni}
                maxLength={800}
                placeholder="Örn. Yazılım Geliştirici, Veri Analisti"
                onChange={(e) => setPozisyonMetni(e.target.value)}
              />
              <datalist id={`${kimlik}-pozisyon-oneri`}>
                {HEDEF_POZISYONLAR.map((p: string) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
              <p className="mt-1 text-xs text-gray-500">Virgülle ayır; en çok {IS_POZISYON_SINIRI} pozisyon.</p>
            </div>
            <div className="sm:max-w-xs">
              <label htmlFor={`${kimlik}-baslangic`} className={ETIKET}>Başlangıç tarihi</label>
              <input
                id={`${kimlik}-baslangic`}
                type="date"
                className={GIRDI}
                value={t.isBaslangic ?? ''}
                onChange={(e) => setT({ ...t, isBaslangic: e.target.value || null })}
              />
            </div>
            <Haplar
              baslik="Çalışma şekli"
              secenekler={CALISMA_SEKILLERI}
              secili={t.isCalismaSekli ?? []}
              degistir={(y) => setT({ ...t, isCalismaSekli: y })}
            />
          </>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void gonder()}
            disabled={durum === 'kaydediliyor'}
            className="min-h-11 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            Tercihleri kaydet
          </button>
          {durum === 'kaydedildi' && <span className="text-sm text-gray-600" role="status">Kaydedildi.</span>}
          {durum === 'hata' && (
            <span className="text-sm text-rose-700" role="alert">Kaydedilemedi, tekrar dene.</span>
          )}
        </div>
      </div>
    </details>
  );
};

/*
  KÜÇÜK ANAHTAR (19 Aralık 2026): profil kartının içindeki sıkışık arayış
  satırı için hap biçimi. Durumu yine yalnız anahtar taşıyor (role="switch").

  23 Aralık 2026: `lg` altında iki anahtar eşit sütun ve 36 piksel yüksek;
  `after` kutusu dokunma alanını 44 piksele tamamlıyor.
*/
const KucukAnahtar: React.FC<{
  acik: boolean;
  bekliyor: boolean;
  etiket: string;
  degistir: () => void;
}> = ({ acik, bekliyor, etiket, degistir }) => (
  <button
    type="button"
    role="switch"
    onClick={degistir}
    disabled={bekliyor}
    aria-checked={acik}
    className={`relative inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-semibold transition-colors max-lg:min-h-9 max-lg:justify-between max-lg:after:absolute max-lg:after:-inset-x-px max-lg:after:-inset-y-[5px] max-lg:after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-60 ${
      acik ? 'border-blue-200 bg-blue-50 text-blue-800' : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
    }`}
  >
    {etiket}
    <span aria-hidden className={`h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors ${acik ? 'bg-blue-600' : 'bg-gray-300'}`}>
      <span className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${acik ? 'translate-x-4' : ''}`} />
    </span>
  </button>
);

/*
  METİN SOLDA, ANAHTAR SAĞDA (mobil sadeleştirme, 25 Eylül 2026)

  Solda açıkken maviye dönen büyük onay kutusu vardı ve sağdaki anahtarla
  AYNI durumu ikinci kez söylüyordu; kart da açıkken maviye boyanıyordu.
  Durumu artık yalnız anahtar taşıyor (`role="switch"`, `aria-checked`).
*/
const Anahtar: React.FC<{
  acik: boolean;
  bekliyor: boolean;
  baslik: string;
  aciklama: string;
  degistir: () => void;
}> = ({ acik, bekliyor, baslik, aciklama, degistir }) => (
  <button
    type="button"
    role="switch"
    onClick={degistir}
    disabled={bekliyor}
    aria-checked={acik}
    className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-left transition-colors hover:border-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-60"
  >
    <span className="min-w-0 flex-1">
      <span className="block text-base font-semibold leading-[22px] text-gray-900">{baslik}</span>
      <span className="mt-0.5 block text-sm leading-5 text-gray-600">{aciklama}</span>
    </span>
    <span
      aria-hidden
      className={`h-7 w-12 shrink-0 rounded-full p-0.5 transition-colors ${
        acik ? 'bg-blue-600' : 'bg-gray-300'
      }`}
    >
      <span
        className={`block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
          acik ? 'translate-x-5' : ''
        }`}
      />
    </span>
  </button>
);

/* Güncellik damgaları — yalnız sunucu yazar, panel yalnız okur. */
export interface ArayisGuncelligi {
  stajOnayAt?: string | null;
  isOnayAt?: string | null;
  stajOtomatikPasifAt?: string | null;
  isOtomatikPasifAt?: string | null;
}

export const ArayisKartlari: React.FC<{
  ogrenciId: string;
  isArayan: boolean;
  stajArayan: boolean;
  onDegisti: (yeni: { isArayan: boolean; stajArayan: boolean }) => void;
  /* 20270310010000: isteğe bağlı tercihler ve güncellik damgaları. */
  tercihler?: ArayisTercihleri;
  guncellikDamgalari?: ArayisGuncelligi;
  /**
   * PROFİL KARTININ İÇİNDE (19 Aralık 2026, kullanıcı isteği: bölüm profilde
   * çok yer kaplıyor, paylaşımların önüne geçiyordu). Anahtarlar tek satır
   * hap; tercih formları ve rıza metninin tamamı "Tercihler ve gizlilik"
   * altında. Güncellik sorusu, otomatik kapanma notu ve hata her zaman
   * görünür; rızanın özü tek cümle olarak da her zaman yazıyor.
   */
  kompakt?: boolean;
  /**
   * TELEFONDA TEK KART (29 Aralık 2026, kullanıcı onaylı görsel): iki anahtar
   * ve ayrıntılar karta dokununca aynı yerde açılıyor. Rızanın özü kapalıyken
   * de kartın üstünde yazıyor; yazma yolu aynı.
   */
  telefonda?: boolean;
}> = ({ ogrenciId, isArayan, stajArayan, onDegisti, tercihler, guncellikDamgalari, kompakt = false, telefonda = false }) => {
  const [ayrintiAcik, setAyrintiAcik] = React.useState(false);
  const genisEkran = useGenisEkran();
  const [bekliyor, setBekliyor] = React.useState<'is' | 'staj' | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [damga, setDamga] = React.useState<ArayisGuncelligi>(guncellikDamgalari ?? {});
  React.useEffect(() => {
    setDamga(guncellikDamgalari ?? {});
  }, [guncellikDamgalari]);
  const [onayBekliyor, setOnayBekliyor] = React.useState<'is' | 'staj' | null>(null);

  const onayla = async (tur: 'is' | 'staj') => {
    setOnayBekliyor(tur);
    setHata(null);
    try {
      const an = await arayisiOnayla(tur);
      setDamga((d) => (tur === 'staj' ? { ...d, stajOnayAt: an } : { ...d, isOnayAt: an }));
    } catch {
      setHata('Onay kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setOnayBekliyor(null);
    }
  };

  /* Kaydedilen tercih yerelde tutuluyor: anahtar kapatılıp açılınca form son kaydı göstersin. */
  const [kayitli, setKayitli] = React.useState<ArayisTercihleri>(tercihler ?? {});
  React.useEffect(() => {
    setKayitli(tercihler ?? {});
  }, [tercihler]);
  const tercihKaydet = async (t: ArayisTercihleri) => {
    await arayisTercihleriniKaydet(ogrenciId, t);
    setKayitli((k) => ({ ...k, ...t }));
  };

  const degistir = async (hangi: 'is' | 'staj') => {
    const yeni = {
      isArayan: hangi === 'is' ? !isArayan : isArayan,
      stajArayan: hangi === 'staj' ? !stajArayan : stajArayan,
    };
    setBekliyor(hangi);
    setHata(null);
    try {
      await arayisiGuncelle(ogrenciId, yeni);
      /* Açmak onaydır (sunucu damgalıyor); ekranda da öyle görünsün. */
      const simdi = new Date().toISOString();
      setDamga((d) =>
        hangi === 'staj'
          ? { ...d, stajOnayAt: yeni.stajArayan ? simdi : null, stajOtomatikPasifAt: yeni.stajArayan ? null : d.stajOtomatikPasifAt }
          : { ...d, isOnayAt: yeni.isArayan ? simdi : null, isOtomatikPasifAt: yeni.isArayan ? null : d.isOtomatikPasifAt },
      );
      onDegisti(yeni);
    } catch {
      /*
        Başarısızlıkta anahtar ESKİ HÂLİNDE kalıyor ve sebep yazılıyor.
        İyimser çevirip sessizce geri almak, öğrencinin listede olduğunu
        sanmasına yol açardı — burada yanılmak pahalı.
      */
      setHata('Kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setBekliyor(null);
    }
  };

  const acikVar = isArayan || stajArayan;
  const stajG = guncellik(stajArayan, damga.stajOnayAt);
  const isG = guncellik(isArayan, damga.isOnayAt);
  const otomatikNotu = (an: string | null | undefined, ad: string) => {
    if (!an) return null;
    const d = new Date(an);
    if (Number.isNaN(d.getTime())) return null;
    return (
      <p className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700">
        {ad} arayışın 45 gün onaylanmadığı için {gunAy(d)} tarihinde kapatıldı. Hâlâ arıyorsan yeniden açabilirsin.
      </p>
    );
  };

  if (kompakt) {
    /*
      TEK DÜĞME, İKİ YER: geniş ekranda anahtarların satırında; `lg` altında
      görünürlük cümlesinin sonunda, çünkü iki eşit sütunda üçüncü bir öğe
      boş bir satır açıyordu (23 Aralık 2026). `after` kutusu satır içindeki
      düğmeyi 44 piksellik dokunma alanına tamamlıyor.
    */
    const ayrintiDugmesi = (
      <button
        type="button"
        onClick={() => setAyrintiAcik((a) => !a)}
        aria-expanded={ayrintiAcik}
        className={`cursor-pointer text-xs font-bold text-blue-700 hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
          genisEkran
            ? 'inline-flex min-h-10 items-center px-1'
            : "relative whitespace-nowrap after:absolute after:-bottom-2 after:-top-5 after:inset-x-0 after:content-['']"
        }`}
      >
        {ayrintiAcik ? 'Tercihleri gizle' : 'Tercihler ve gizlilik'}
      </button>
    );
    const anahtarlar = (
        <div className="grid grid-cols-2 gap-2 sm:max-w-md lg:flex lg:max-w-none lg:flex-wrap lg:items-center">
          <KucukAnahtar acik={stajArayan} bekliyor={bekliyor === 'staj'} etiket="Staj arıyorum" degistir={() => void degistir('staj')} />
          <KucukAnahtar acik={isArayan} bekliyor={bekliyor === 'is'} etiket="İş arıyorum" degistir={() => void degistir('is')} />
          {genisEkran && ayrintiDugmesi}
        </div>
    );
    const telefonKarti = (
      <>
        <button
          type="button"
          onClick={() => setAyrintiAcik((a) => !a)}
          aria-expanded={ayrintiAcik}
          aria-controls="arayis-ayrintisi"
          className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            acikVar ? 'border-emerald-200 bg-emerald-50' : 'border-gray-200 bg-gray-50'
          }`}
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white">
            <Briefcase aria-hidden className={`h-5 w-5 ${acikVar ? 'text-emerald-700' : 'text-gray-600'}`} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold leading-tight text-gray-900">
              {stajArayan && isArayan
                ? 'Staj ve iş arıyorsun'
                : stajArayan
                  ? 'Staj arıyorsun'
                  : isArayan
                    ? 'İş arıyorsun'
                    : 'Staj ya da iş arıyor musun?'}
            </span>
            {/* Rızanın özü; tamamı kartın altında açılıyor. */}
            <span className={`mt-1 block text-[13px] leading-snug ${acikVar ? 'text-emerald-900' : 'text-gray-700'}`}>
              {acikVar ? 'Yalnız' : 'Şirketler şu an seni listede görmüyor. Açarsan yalnız'} StajımVar’ın doğruladığı şirketler seni ilgili listede görür ve sana mesaj atabilir.
            </span>
          </span>
          <ChevronDown aria-hidden className={`h-5 w-5 shrink-0 text-gray-600 transition-transform motion-reduce:transition-none ${ayrintiAcik ? 'rotate-180' : '-rotate-90'}`} />
        </button>
        {ayrintiAcik && anahtarlar}
      </>
    );
    return (
      <section aria-label="Arayış durumu" className={`space-y-2${telefonda ? ' [&_.text-xs]:text-[13px]' : ''}`}>
        {telefonda ? telefonKarti : anahtarlar}
        {/* Rızanın özü her zaman görünür; tamamı "Tercihler ve gizlilik" altında. */}
        {!telefonda && (
        <p className="text-xs leading-relaxed text-gray-500">
          {acikVar ? 'Açık: ' : 'Açarsan '}yalnız StajımVar’ın doğruladığı şirketler seni ilgili listede görür ve sana mesaj atabilir.
          {!genisEkran && <> {ayrintiDugmesi}</>}
        </p>
        )}
        {stajArayan && stajG.durum === 'soru' && (
          <GuncellikSeridi baslik="Hâlâ staj arıyor musun?" sonGun={stajG.sonGun} bekliyor={onayBekliyor === 'staj'} onayla={() => void onayla('staj')} />
        )}
        {isArayan && isG.durum === 'soru' && (
          <GuncellikSeridi baslik="Hâlâ iş arıyor musun?" sonGun={isG.sonGun} bekliyor={onayBekliyor === 'is'} onayla={() => void onayla('is')} />
        )}
        {!stajArayan && otomatikNotu(damga.stajOtomatikPasifAt, 'Staj')}
        {!isArayan && otomatikNotu(damga.isOtomatikPasifAt, 'İş')}
        {hata && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{hata}</p>
        )}
        {ayrintiAcik && (
          <div id="arayis-ayrintisi" className="space-y-2 pt-1">
            {telefonda && <h2 className="text-sm font-bold text-gray-900">Tercihler ve gizlilik</h2>}
            {stajArayan && <TercihFormu tur="staj" ilk={kayitli} kaydet={tercihKaydet} />}
            {isArayan && <TercihFormu tur="is" ilk={kayitli} kaydet={tercihKaydet} />}
            <p className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm leading-5 text-gray-700">
              {acikVar ? 'Şu an' : 'Açarsan'} yalnızca <strong>StajımVar’ın doğruladığı
              şirketler</strong> seni ilgili listede görebilir ve {PAYLASILAN} onlara
              görünür. Aynı şirketler sana <strong>StajımVar üzerinden mesaj</strong> da
              gönderebilir; mesajları Mesajlar kutunda görür, yanıtlamak zorunda
              kalmadan silebilir ya da göndereni engelleyebilirsin. İstediğin an
              kapatabilirsin; kapattığın anda listeden düşersin ve yeni mesaj almazsın
              (başlamış bir yazışma sürer, onu engelleyerek bitirebilirsin). Listede
              güncel kalman için 30 günde bir hâlâ arayıp aramadığını sorarız; 45 gün
              yanıt vermezsen arayışın kendiliğinden kapanır.
            </p>
          </div>
        )}
      </section>
    );
  }

  return (
    /* `pt-4`: telefonda profil kartı kenarsız; başlık üstteki çizgiye yapışmasın. */
    <section className="space-y-2 pt-4 sm:pt-0" aria-label="Arayış durumu">
      <h2 className="px-1 text-xl font-extrabold leading-[26px] tracking-tight text-gray-900">
        Ne arıyorsun?
      </h2>

      <Anahtar
        acik={stajArayan}
        bekliyor={bekliyor === 'staj'}
        baslik="Staj arıyorum"
        aciklama="Staj arayan öğrenciler listesinde görünürsün."
        degistir={() => void degistir('staj')}
      />
      {stajArayan && stajG.durum === 'soru' && (
        <GuncellikSeridi
          baslik="Hâlâ staj arıyor musun?"
          sonGun={stajG.sonGun}
          bekliyor={onayBekliyor === 'staj'}
          onayla={() => void onayla('staj')}
        />
      )}
      {!stajArayan && otomatikNotu(damga.stajOtomatikPasifAt, 'Staj')}
      {stajArayan && <TercihFormu tur="staj" ilk={kayitli} kaydet={tercihKaydet} />}

      <Anahtar
        acik={isArayan}
        bekliyor={bekliyor === 'is'}
        baslik="İş arıyorum"
        aciklama="İş arayan öğrenciler listesinde görünürsün."
        degistir={() => void degistir('is')}
      />
      {isArayan && isG.durum === 'soru' && (
        <GuncellikSeridi
          baslik="Hâlâ iş arıyor musun?"
          sonGun={isG.sonGun}
          bekliyor={onayBekliyor === 'is'}
          onayla={() => void onayla('is')}
        />
      )}
      {!isArayan && otomatikNotu(damga.isOtomatikPasifAt, 'İş')}
      {isArayan && <TercihFormu tur="is" ilk={kayitli} kaydet={tercihKaydet} />}

      {hata && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {hata}
        </p>
      )}

      {/*
        NE PAYLAŞILDIĞI HER ZAMAN YAZIYOR — yalnız açıkken değil.
        Kapalıyken de yazması, öğrencinin açmadan önce ne olacağını
        bilmesini sağlıyor; rıza ancak o zaman bilgilendirilmiş olur.
      */}
      {/* 12/16 yerine 14/20 ve daha koyu gri: rıza metni dipnot gibi okunmasın (25 Eylül 2026). */}
      <p className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm leading-5 text-gray-700">
        {acikVar ? 'Şu an' : 'Açarsan'} yalnızca <strong>StajımVar’ın doğruladığı
        şirketler</strong> seni ilgili listede görebilir ve {PAYLASILAN} onlara
        görünür. Aynı şirketler sana <strong>StajımVar üzerinden mesaj</strong> da
        gönderebilir; mesajları Mesajlar kutunda görür, yanıtlamak zorunda
        kalmadan silebilir ya da göndereni engelleyebilirsin. İstediğin an
        kapatabilirsin; kapattığın anda listeden düşersin ve yeni mesaj almazsın
        (başlamış bir yazışma sürer, onu engelleyerek bitirebilirsin). Listede
        güncel kalman için 30 günde bir hâlâ arayıp aramadığını sorarız; 45 gün
        yanıt vermezsen arayışın kendiliğinden kapanır.
      </p>
    </section>
  );
};
