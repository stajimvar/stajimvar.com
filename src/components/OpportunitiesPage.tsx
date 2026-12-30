import { UYE_GIRISI_ACIK } from '../lib/acik-site.mjs';
import { CIHAZ_SAHIBI } from '../lib/cihaz-kayitlari.mjs';
import React from 'react';
import { firsatAramaEslesiyor } from '../lib/firsat-aramasi.mjs';
import {
  ArrowUpDown,
  Bookmark,
  CalendarDays,
  ChevronDown,
  Globe2,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type { StudentProfile } from '../types';
import { ListingLogo } from './ListingLogo';
import { FiltreBlogu, SecenekSatiri } from '../ui';
import { SAYFA_GENISLIGI } from '../lib/duzen';
import {
  LISTE_BASLIGI,
  LISTE_BASLIGI_NOTU,
  LISTE_BASLIGI_YAZISI,
} from '../ui/tokens';
import { ODAK_HALKASI } from '../lib/renk-token';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import {
  fetchExpiredOpportunities,
  fetchOpportunities,
  fetchSavedOpportunityIds,
  toggleSavedOpportunity,
  type Opportunity,
} from '../lib/opportunities';
import {
  aktifFirsatSuzgecleri,
  daysUntilDeadline,
  opportunityReviewLabel,
  readOpportunityFilters,
  serializeOpportunityFilters,
  BOS_FIRSAT_SUZGECI,
} from '../lib/opportunity-domain.mjs';
import {
  firsatKategorisi,
  firsatRozetleri,
  yurtDisiFirsatMi,
  FIRSAT_KATEGORILERI,
  KATEGORI_ETIKETLERI,
} from '../lib/firsat-kategori.mjs';
import {
  firsatSirala,
  opportunityAmount,
  opportunityFit,
  personalizationReadyCount,
  sehirSartliSayisi,
} from '../lib/firsat-degerlendirme.mjs';
import { kisaTarihMetni, tarihMetni } from '../lib/tarih.mjs';
import { SON_GUNLER, firsatGruplari } from '../lib/firsat-gruplari.mjs';
import { KALAN_GUN_PENCERESI } from '../lib/ilan-kart-etiketleri.mjs';
import { useCokGenisEkran } from '../lib/ekran-genisligi';
import { useIlanSecimi } from '../lib/ilan-secimi-kancasi';
import { FirsatYanAyrinti, KompaktFirsatKarti } from './FirsatYanAyrinti';

/**
 * Fırsatlar — burs, öğrenci programı, yarışma ve kariyer etkinliği.
 *
 * TÜR DEĞİL KATEGORİ
 * ------------------
 * Süzgeç tek tek TÜR sunuyordu (`scholarship`, `student_support`,
 * `youth_program` …). Göç dört tür daha açınca (hackathon, teknofest,
 * career_day, career_fair) liste on bire çıktı ve hiçbiri öğrencinin
 * kafasındaki soruya karşılık gelmiyordu: kimse "student_support mu
 * youth_program mu" diye aramıyor.
 *
 * Şeritte dört kategori var ve haritası TEK YERDE — lib/firsat-kategori
 * (göçteki `public.firsat_kategori()` ile birebir). KYK beşinci daire
 * değil: bir kurum, bir kategori değil. Burslar seçiliyken "Kaynak: KYK /
 * Diğer kurumlar" süzgeci çıkıyor.
 *
 * ESKİ ADRESLER KOPYA SAYFA DEĞİL
 * -------------------------------
 * /burslar, /kyk, /yurtdisi-firsatlari, /yarismalar, /firsat-takvimi,
 * /bana-uygun ve /kaydedilen-firsatlar hâlâ çalışıyor ve indekslenmiş
 * durumda. Her biri AYNI bileşeni farklı bir başlangıç durumuyla açıyor
 * (`ROTA_BASLANGICI`); ayrı bileşen yazmak aynı hatanın yedi kopyasını
 * üretirdi.
 *
 * SÜRESİ DOLANLAR AYRI SORGUDA
 * ----------------------------
 * Ana liste sunucudan `status=published` + son tarihi geçmemiş olarak
 * geliyor (lib/opportunities). Arşiv `status=expired` ile AYRI çağrılıyor
 * ve yalnızca kullanıcı açtığında; kapanmış bir başvuru, açık listede
 * öğrencinin yapabileceği bir şey değil.
 */

/*
  ESKİ ADRES → BAŞLANGIÇ DURUMU

  Adres bir görünüm, süzgeç bir durum. Bu tablo ikisini bağlıyor: adrese
  girildiğinde süzgeçler o hâle kuruluyor. Yedi ayrı bileşen yazmak aynı
  düzeltmeyi yedi kez yapmayı gerektirirdi.
*/
const ROTA_BASLANGICI: Record<string, Partial<typeof BOS_FIRSAT_SUZGECI>> = {
  '/firsatlar': {},
  '/burslar': { kategori: 'burslar' },
  '/kyk': { kategori: 'burslar', kaynak: 'kyk' },
  '/yurtdisi-firsatlari': { kategori: 'programlar', bolge: 'yurtdisi' },
  '/yarismalar': { kategori: 'yarismalar' },
  /*
    `/firsat-takvimi` DURUYOR AMA ARTIK LİSTE AÇIYOR

    Takvim görünümü kalktı; adres indekslenmiş ve paylaşılmış olduğu için
    kaldırılmadı, yalnızca başlangıç süzgeci boşaldı. Aynı şey
    `?gorunum=takvim` için de geçerli: parametre okunmuyor, tanınmayan
    her değer gibi sessizce düşüyor ve sayfa listeyle açılıyor.
  */
  '/firsat-takvimi': {},
  '/bana-uygun': { banaUygun: true },
  '/kaydedilen-firsatlar': { kaydedilen: true },
};

/* Belge başlığı görünüme göre; paylaşılan bağlantı ve sekme adı için. */
const ROTA_BASLIGI: Record<string, string> = {
  '/burslar': 'Burslar',
  '/kyk': 'KYK bursları ve kredileri',
  '/yurtdisi-firsatlari': 'Yurt dışı öğrenci programları',
  '/yarismalar': 'Öğrenci yarışmaları',
  '/firsat-takvimi': 'Fırsat takvimi',
  '/bana-uygun': 'Sana uygun fırsatlar',
  '/kaydedilen-firsatlar': 'Kaydettiğin fırsatlar',
};

/* Süzgeçte ve başlıkta kısa adlar, sayının yanında tekil ad. Harita tek yerde: lib/firsat-kategori. */
const KATEGORI_KISA_ADLARI: Record<string, string> = {
  burslar: 'Burslar',
  programlar: 'Programlar',
  yarismalar: 'Yarışmalar',
  'kariyer-etkinlikleri': 'Etkinlikler',
};

const KATEGORI_TEKIL_ADLARI: Record<string, string> = {
  burslar: 'burs',
  programlar: 'program',
  yarismalar: 'yarışma',
  'kariyer-etkinlikleri': 'etkinlik',
};

/*
  ADRESTEKİ SEÇİM ROTANIN VARSAYILANINI EZİYOR (28 Aralık 2026)

  Tür seçimi sol panele taşınınca /burslar'da "Programlar" bir tık oldu ve
  adres `/burslar?kategori=programlar` diye yazılıyor. Rota varsayılanı
  sonra geldiği için yenileyince ya da fırsattan geri dönünce seçim
  sessizce Burslar'a dönüyordu. Tür değiştiyse rotanın KYK süzgeci de
  düşüyor; yoksa Programlar boş görünürdü.
*/
const baslangicSuzgeci = (path: string, arama: string) => {
  const okunan = readOpportunityFilters(arama);
  const rota = ROTA_BASLANGICI[path] ?? {};
  const secilen = Object.fromEntries(Object.entries(okunan).filter(([, v]) => Boolean(v)));
  const sonuc = { ...BOS_FIRSAT_SUZGECI, ...rota, ...secilen } as typeof BOS_FIRSAT_SUZGECI;
  if (okunan.kategori && rota.kategori && okunan.kategori !== rota.kategori) sonuc.kaynak = okunan.kaynak;
  return sonuc;
};

/*
  KONUM SATIRI — YALNIZ VERİDEN

  Şehir yazıyorsa şehir, ülke yazıyorsa ülke; ikisi de boşsa satır hiç
  çizilmiyor. "Türkiye" varsayılan olarak yazılmıyor: boş alan bilinmeyen
  demek. Yurt dışı kaydında ülke yoksa da yazmıyoruz — yurt dışı ölçütü
  zaten ülke listesinden okunuyor (lib/firsat-kategori · yurtDisiFirsatMi).
*/
const konumMetni = (item: Opportunity): string | null => {
  const yerler = item.cities.length ? item.cities : item.countries;
  const temiz = yerler.map((yer) => String(yer ?? '').trim()).filter(Boolean);
  if (!temiz.length) return null;
  return temiz.length > 2 ? `${temiz.slice(0, 2).join(', ')} +${temiz.length - 2}` : temiz.join(', ');
};

/*
  Tarih biçimi `lib/tarih` üzerinden. Elle yazılmış biçimlendirici saat
  dilimi vermiyordu: `application_deadline` saatsiz bir takvim günü ve
  `new Date('2026-09-06')` UTC gece yarısı demek — UTC'nin batısındaki
  okuyucuda 5 Eylül görünüyordu. Son başvuruda bu bir gün kaybettirir.
*/
const kisaTarih = (value?: string) => kisaTarihMetni(value, { yil: false });

const kucult = (metin: string) => String(metin ?? '').toLocaleLowerCase('tr-TR');

/*
  KURAL PAYLAŞILAN MODÜLDE

  Ön render /yurtdisi-firsatlari kapısını basarken aynı ölçütü kullanmak
  zorunda. Burada ayrı bir kopya kalsaydı iki tanım zamanla ayrışırdı:
  ekranda yurt dışı sayılan bir kayıt statik HTML'de sayılmayabilirdi.
  Gerekçesi `lib/firsat-kategori.mjs` içinde.
*/
const yurtDisiMi = (item: Opportunity) => yurtDisiFirsatMi(item);

type Suzgec = typeof BOS_FIRSAT_SUZGECI;

export const OpportunitiesPage: React.FC<{
  path: string;
  userId: string | null;
  student: StudentProfile | null;
  onNavigate: (path: string) => void;
  onRequireLogin: () => void;
  /**
   * SALT OKUNUR — şirket hesabı (tek kabuk, 18 Eylül 2026).
   *
   * "Bana uygun", kaydet ve profil çağrıları öğrenci profiline bağlı;
   * şirket hesabının öğrenci profili yok. Açıkken: kişisel süzgeçler
   * çizilmiyor, kaydet düğmesi yok, kayıt listesi hiç sorulmuyor ve
   * adresten gelen `uygun`/`kaydedilen` süzgeçleri yok sayılıyor.
   */
  saltOkunur?: boolean;
}> = ({ path, userId: uyeId, student, onNavigate, onRequireLogin, saltOkunur = false }) => {
  /* Burada kimlik yalnız kaydetme için; üye girişi kapalıyken kayıt bu cihazda. */
  const userId = uyeId ?? CIHAZ_SAHIBI;
  const [items, setItems] = React.useState<Opportunity[]>([]);
  const [saved, setSaved] = React.useState<string[]>([]);
  const [state, setState] = React.useState<'loading' | 'ready' | 'error'>('loading');
  const [panelAcik, setPanelAcik] = React.useState(false);
  /* "Yeniden dene" bunu artırıyor; yükleme etkisi buna bağlı. */
  const [deneme, setDeneme] = React.useState(0);

  /* Arşiv AYRI sorgu ve ayrı durum: ana liste onu beklemeden çiziliyor. */
  const [arsivKayitlari, setArsivKayitlari] = React.useState<Opportunity[]>([]);
  const [arsivDurumu, setArsivDurumu] = React.useState<'kapali' | 'loading' | 'ready' | 'error'>(
    'kapali'
  );
  /* Arşivin kendi "yeniden dene" sayacı: ana listeyi boşuna çekmiyor. */
  const [arsivDenemesi, setArsivDenemesi] = React.useState(0);

  /*
    KAYDET — İYİMSER, HATADA GERİ ALINIYOR

    Kaydedilenler zaten okunuyordu ("Kaydettiklerim" süzgeci onu
    kullanıyor) ama kartta yazacak bir yer yoktu: öğrenci süzgeci
    görüyor, listeyi dolduramıyordu. BurslarKesfetPage'deki desenin
    aynısı — ayrı bir mantık yazılmadı.

    Yazma başarısız olursa durum geri alınıyor: kullanıcı kaydettiğini
    sanıp kaybetmemeli.
  */
  const kaydiDegistir = React.useCallback(
    (item: Opportunity) => {
      if (!userId) return onRequireLogin();
      const kayitliydi = saved.includes(item.id);
      setSaved((o) => (kayitliydi ? o.filter((id) => id !== item.id) : [...o, item.id]));
      void toggleSavedOpportunity(userId, item.id, kayitliydi).catch(() => {
        setSaved((o) => (kayitliydi ? [...o, item.id] : o.filter((id) => id !== item.id)));
      });
    },
    [userId, saved, onRequireLogin],
  );

  /* Salt okunur listede kişisel süzgeç yok; adresteki de düşüyor. */
  const kisiselSuzgecsiz = (f: Suzgec): Suzgec =>
    saltOkunur ? { ...f, banaUygun: false, kaydedilen: false } : f;
  const [filters, setFilters] = React.useState<Suzgec>(() =>
    kisiselSuzgecsiz(baslangicSuzgeci(path, window.location.search)),
  );

  /*
    `set` KARARLI OLMAK ZORUNDA

    Her çizimde yeniden üretilen bir işlevdi. Ona bağlı `aramaDegisti` de
    her çizimde değişiyor, `useSayfaAramasiKaydet` etkisini yeniden
    koşturuyor, etki sağlayıcıda `setKapsam` çağırıyor ve uygulamanın
    KÖKÜ yeniden çiziliyordu — döngü orada kapanıyordu. Ölçüm: /firsatlar
    başarıyla yüklendiği hâlde konsolda 28+ "Maximum update depth
    exceeded". Sözleşme `lib/sayfa-aramasi` başlığında yazılı: geri
    çağrılar kararlı olacak.

    Bağımlılık listesi boş kalabiliyor çünkü `setFilters` kararlı ve
    güncelleme işlevsel — `patch` dışarıdan okunan hiçbir değere
    dayanmıyor.
  */
  const set = React.useCallback(
    (patch: Partial<Suzgec>) => setFilters((mevcut) => ({ ...mevcut, ...patch })),
    [],
  );

  /*
    ADRES DEĞİŞİNCE BAŞLANGIÇ DURUMU YENİDEN KURULUYOR

    `useState` başlatıcısı bir kez çalışıyor. Sayfa içi geçişte (/kyk'ye
    tıklamak) adres değişiyordu ama süzgeç yerinde kalıyordu: adres ve
    başlık değişiyor, LİSTE DEĞİŞMİYORDU. Sıfırlama YALNIZ yol değişince
    koşuyor, çünkü başlatıcı adresi ve sorgu dizesini zaten doğru okudu —
    mount anında yeniden yazmak paylaşılmış bir
    /firsatlar?kategori=burslar bağlantısının süzgecini silerdi.

    SORU "İLK RENDER MI" DEĞİL, "YOL DEĞİŞTİ Mİ"

    Önce tek atışlık bir `ilkRender` bayrağı vardı ve StrictMode'un çift
    mount etkisine dayanmıyordu: birinci koşu bayrağı tüketiyor, İKİNCİ
    koşu sıfırlama dalına giriyordu. Ölçüm: /firsatlar?bolge=yurtdisi
    açılınca adres /firsatlar'a düşüyor ve bölge süzgeci boşalıyordu —
    yani korunması istenen tek şey siliniyordu.

    Önceki YOL saklanınca etki idempotent oluyor: aynı yolda ikinci koşu
    erken dönüyor, sıfırlama yalnız gerçek rota değişiminde (/firsatlar →
    /kyk) çalışıyor.
  */
  const oncekiYol = React.useRef(path);
  React.useEffect(() => {
    if (oncekiYol.current === path) return;
    oncekiYol.current = path;
    setFilters(kisiselSuzgecsiz({ ...BOS_FIRSAT_SUZGECI, ...(ROTA_BASLANGICI[path] ?? {}) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  /* Süzgeçlerin tek gerçek kaynağı adres: paylaşılabilir ve yenilemeye dayanıklı. */
  React.useEffect(() => {
    const sorgu = serializeOpportunityFilters(filters);
    /* Geçmiş kaydı korunuyor: seçili fırsat (lib/ilan-secimi) orada; fırsattan geri dönünce aynı kart seçili. */
    if (window.location.search !== sorgu) window.history.replaceState(window.history.state, '', `${path}${sorgu}`);
  }, [filters, path]);

  React.useEffect(
    () =>
      sayfaMetaAyarla({
        baslik: `${ROTA_BASLIGI[path] ?? 'Fırsatlar'} | StajımVar`,
        aciklama:
          'Bursları, öğrenci programlarını, yarışmaları ve kariyer etkinliklerini tek listede topluyoruz; her kaydın kaynağı kurumun kendi sayfası.',
        yol: path,
      }),
    [path]
  );

  React.useEffect(() => {
    let iptal = false;
    setState('loading');
    Promise.all([
      fetchOpportunities(),
      userId && !saltOkunur ? fetchSavedOpportunityIds(userId) : Promise.resolve([]),
    ])
      .then(([kayitlar, kimlikler]) => {
        if (iptal) return;
        setItems(kayitlar);
        setSaved(kimlikler);
        setState('ready');
      })
      .catch(() => {
        if (!iptal) setState('error');
      });
    return () => {
      iptal = true;
    };
  }, [userId, saltOkunur, deneme]);

  /*
    ARŞİV YALNIZCA AÇILDIĞINDA ÇEKİLİYOR; kapalıyken ağa hiç çıkılmıyor.

    BAĞIMLILIKTA `arsivDurumu` YOK — ve olmamalı. Etkinin ilk işi durumu
    'loading' yapmaktı; durum bağımlılıkta olduğu için React etkiyi hemen
    söküp yeniden kuruyor, sökerken de temizlik `iptal = true` diyordu.
    İkinci kurulumda `arsivDurumu !== 'kapali'` koşulu erken dönüyor ve
    yeni istek hiç açılmıyordu. Ölçülen sonuç: istek 200 dönüyor, cevap
    `iptal` yüzünden atılıyor, ekran sonsuza kadar iskelette kalıyor —
    "Süresi dolanlar" açıkken kart da boş durum da hiç çizilmiyordu.
    StrictMode'un çift kurulumu aynı kilidi mount anında da üretiyor.
  */
  React.useEffect(() => {
    if (!filters.arsiv) return;
    let iptal = false;
    setArsivDurumu('loading');
    fetchExpiredOpportunities()
      .then((kayitlar) => {
        if (iptal) return;
        setArsivKayitlari(kayitlar);
        setArsivDurumu('ready');
      })
      .catch(() => {
        if (!iptal) setArsivDurumu('error');
      });
    return () => {
      iptal = true;
    };
  }, [filters.arsiv, arsivDenemesi]);

  /*
    KİŞİSELLEŞTİRMEYE HAZIR KAYIT SAYISI

    "Bana uygun" ancak doğrulanmış kısıtla anlamlı. Sayı sıfırsa ortada
    kişiselleştirme yok; süzgeci çizmek olmayan bir yetenek sunmak olur.
    Sayı veriye bağlı: doğrulama masasından ilk kayıt damgalandığı anda
    süzgeç kendiliğinden geri geliyor.
  */
  const hazirSayisi = React.useMemo(() => personalizationReadyCount(items), [items]);

  /*
    PROFİL EKSİKSE ORAN UYDURULMUYOR

    Eşleştirme üç boyut okuyor: bölüm, eğitim seviyesi ve şehir. Bölüm ya
    da sınıf boşsa HİÇBİR kayıt eşleşemiyor (burs-uygunluk.mjs); o durumda
    ekran sebebini söyleyip /cv'ye yönlendiriyor — "%60 uyumlu" gibi
    hesaplanmamış bir sayı üretmiyor.

    ŞEHİR BU ŞARTA DAHİL DEĞİL: ikamet ili isteğe bağlı ve şehir şartı
    OLMAYAN fırsatlar onsuz da eşleşiyor. Şehri buraya koymak, ili
    yazmamış herkesin listesini tümden boşaltırdı. Şehir yalnızca şehir
    şartlı kayıtlarda "belirsiz" üretiyor; onun çağrısı aşağıda, liste
    gerçekten boş kaldığında çiziliyor.
  */
  const profilEksik = !student || !student.department || !student.gradeLevel;

  const taban = filters.arsiv ? arsivKayitlari : items;

  /*
    KATILIM BİÇİMİ SÜZGECİ YALNIZCA VERİ VARKEN

    `event_mode` kariyer etkinliklerinde dolu, burs ve programlarda NULL.
    Listede tek bir dolu kayıt yokken "Yüz yüze / Çevrim içi" seçeneği
    sunmak, hiçbir zaman sonuç vermeyecek bir denetim çizmek olurdu.
  */
  const modVar = React.useMemo(() => taban.some((item) => Boolean(item.eventMode)), [taban]);

  /*
    Bölge dışındaki bütün süzgeçler. Geniş ekrandaki Türkiye / Yurt Dışı
    haplarının sayıları bunun üstünde (29 Aralık 2026, İlanlar düzeni).
  */
  const bolgeDisiSuzgec = React.useCallback(
    (item: Opportunity) => {
      if (filters.kaydedilen && !saved.includes(item.id)) return false;
      if (filters.sonGun) {
        const gun = gunKaldi(item);
        if (gun == null || gun > Number(filters.sonGun)) return false;
      }
      if (
        filters.sehir &&
        ![...item.cities, ...item.countries].some((yer) =>
          kucult(yer).includes(kucult(filters.sehir))
        )
      )
        return false;
      if (
        filters.mod === 'yuz-yuze' &&
        !(item.eventMode === 'in_person' || item.eventMode === 'hybrid')
      )
        return false;
      if (
        filters.mod === 'cevrim-ici' &&
        !(item.eventMode === 'online' || item.eventMode === 'hybrid')
      )
        return false;
      if (filters.banaUygun) {
        if (!student) return false;
        const fit = opportunityFit(item, student);
        if (!(fit.durum === 'uygun_olabilir' && fit.kesin)) return false;
      }
      /* Ana sayfa aramasının fırsat bloğuyla aynı eşleşme (lib/firsat-aramasi). */
      if (filters.query && !firsatAramaEslesiyor(item, filters.query)) return false;
      return true;
    },
    [filters, saved, student]
  );

  /* Kategori dışındaki bütün süzgeçler. Tür sayıları bunun üstünde. */
  const kategoriDisiSuzgec = React.useCallback(
    (item: Opportunity) => {
      if (filters.bolge === 'yurtdisi' && !yurtDisiMi(item)) return false;
      if (filters.bolge === 'turkiye' && yurtDisiMi(item)) return false;
      return bolgeDisiSuzgec(item);
    },
    [filters.bolge, bolgeDisiSuzgec]
  );

  const sayimTabani = React.useMemo(
    () => taban.filter(kategoriDisiSuzgec),
    [taban, kategoriDisiSuzgec]
  );

  /*
    TÜR SAYILARI GERÇEK VE LİSTEYLE AYNI TABANDAN

    Sayının tıklanınca tutmadığı bir süzgeç, kullanıcıya olmayan içerik
    vaat eder; bu projede aynı hata bir kez sayaç/liste arasında
    yaşanmıştı. Taban listenin kendi tabanı: kategori dışındaki bütün
    süzgeçler uygulanmış hâli.

    Kaydı olmayan kategori ÇİZİLMİYOR — tıklayınca boş sonuç veren bir
    seçenek, az seçenek görmekten daha çok güven kaybettiriyor. Seçili olan
    hep çiziliyor: yoksa listeyi neyin boşalttığı panelde görünmezdi.
  */
  const kategoriSayimlari = React.useMemo(() => {
    const sayim: Record<string, number> = {};
    for (const item of sayimTabani) {
      const kategori = firsatKategorisi(item.opportunityType);
      sayim[kategori] = (sayim[kategori] || 0) + 1;
    }
    return sayim;
  }, [sayimTabani]);

  const turSecenekleri = React.useMemo(
    () =>
      (FIRSAT_KATEGORILERI as string[])
        .map((id) => ({
          id,
          etiket: KATEGORI_KISA_ADLARI[id] ?? (KATEGORI_ETIKETLERI[id] as string),
          adet: kategoriSayimlari[id] ?? 0,
        }))
        .filter((kategori) => kategori.adet > 0 || kategori.id === filters.kategori),
    [kategoriSayimlari, filters.kategori]
  );

  /* Kaynak süzgecinin sayıları da gerçek: Burslar kategorisinin içinden. */
  const kaynakSayimlari = React.useMemo(() => {
    const burslar = sayimTabani.filter(
      (item) => firsatKategorisi(item.opportunityType) === 'burslar'
    );
    return {
      kyk: burslar.filter((item) => item.opportunityType === 'kyk').length,
      diger: burslar.filter((item) => item.opportunityType !== 'kyk').length,
    };
  }, [sayimTabani]);

  /*
    BÖLGE HAPLARININ SAYILARI listeyle aynı tabandan: bölge dışındaki bütün
    süzgeçler ve seçili tür (İlanlar'daki "Türkiye (313)" gibi). Tıklanınca
    tutmayan sayı gösterilmiyor.
  */
  const bolgeSayilari = React.useMemo(() => {
    let liste = taban.filter(bolgeDisiSuzgec);
    if (filters.kategori) liste = liste.filter((item) => firsatKategorisi(item.opportunityType) === filters.kategori);
    if (filters.kaynak === 'kyk') liste = liste.filter((item) => item.opportunityType === 'kyk');
    if (filters.kaynak === 'diger') liste = liste.filter((item) => item.opportunityType !== 'kyk');
    const yurtdisi = liste.filter(yurtDisiMi).length;
    return { turkiye: liste.length - yurtdisi, yurtdisi };
  }, [taban, bolgeDisiSuzgec, filters.kategori, filters.kaynak]);

  const filtered = React.useMemo(() => {
    let liste = sayimTabani;
    if (filters.kategori)
      liste = liste.filter((item) => firsatKategorisi(item.opportunityType) === filters.kategori);
    if (filters.kaynak === 'kyk') liste = liste.filter((item) => item.opportunityType === 'kyk');
    if (filters.kaynak === 'diger') liste = liste.filter((item) => item.opportunityType !== 'kyk');
    return firsatSirala(liste, {
      /*
        Uygunluk yalnız VARSAYILAN sırada belirleyici. "Bana uygun"
        açıkken zaten hepsi uygun (kova ayrımı anlamsız), kullanıcı bir
        sıra seçtiyse de onu ezmemesi gerekiyor — yoksa seçim yapıldığı
        hâlde liste değişmemiş görünürdü.
      */
      ogrenci: filters.banaUygun || profilEksik ? null : student,
      /* `Suzgec` .mjs sabitinden türediği için alan `string`; kabul edilen
         üç değer adres okunurken zaten doğrulanıyor (secilen()). */
      mod: filters.siralama as '' | 'son-tarih' | 'yeni',
    });
  }, [
    sayimTabani,
    filters.kategori,
    filters.kaynak,
    filters.siralama,
    filters.banaUygun,
    profilEksik,
    student,
  ]);

  const aktifSuzgecler = React.useMemo(
    () => aktifFirsatSuzgecleri(filters) as { id: string; etiket: string }[],
    [filters]
  );
  /* Arşiv bir daraltma değil, başka bir küme: rozet sayacında yer almıyor. */
  const aktifSuzgecSayisi = aktifSuzgecler.filter((s) => s.id !== 'arsiv').length;

  /*
    ARAMA SAYFANIN İÇİNDE (yeni tasarım, 17 Aralık 2026)

    Telefonda arama ve süzgeç üst çubuktaydı (lib/sayfa-aramasi). Tasarımda
    ikisi kategori haplarının altında, sayfanın kendi kutusunda; üst çubukta
    aynı aramayı ikinci kez sunmamak için sayfa artık kayıt yapmıyor (İlanlar
    ana sayfasındaki kararın aynısı). Geri çağrılar yine kararlı.
  */
  const aramaDegisti = React.useCallback((deger: string) => set({ query: deger }), [set]);
  const suzgecAc = React.useCallback(() => setPanelAcik(true), []);
  const listeDaraldi = aktifSuzgecSayisi > 0;

  /* Seçilmiş sıra ve arşiv düz liste; gruplama yalnız varsayılan sırada (lib/firsat-gruplari). */
  const gruplar = React.useMemo(
    () =>
      filters.siralama || filters.arsiv
        ? [{ id: 'hepsi', baslik: '', items: filtered }]
        : firsatGruplari(filtered),
    [filtered, filters.siralama, filters.arsiv],
  );

  /*
    BAŞLIK EKRANDAKİ TÜRÜ SÖYLÜYOR: rotanın kendi türü açıkken rotanın
    başlığı (KYK, yurt dışı…), panelden başka tür seçildiyse o tür. Belge
    başlığı rotada kalıyor.
  */
  const rotaTuru = ROTA_BASLANGICI[path]?.kategori ?? '';
  const baslik =
    filters.kategori && filters.kategori !== rotaTuru
      ? KATEGORI_KISA_ADLARI[filters.kategori]
      : rotaTuru && !filters.kategori
        ? 'Bütün fırsatlar'
        : ROTA_BASLIGI[path] ?? 'Burs, program ve kariyer fırsatlarını keşfet.';
  const birim = KATEGORI_TEKIL_ADLARI[filters.kategori] ?? 'fırsat';
  /* "Her biri kontrol edildi" yalnız ekrandaki kayıtların hepsinde damga varsa yazılıyor. */
  const hepsiDogrulandi = filtered.length > 0 && filtered.every((item) => Boolean(item.verifiedAt));

  const temizle = () => setFilters({ ...BOS_FIRSAT_SUZGECI, arsiv: filters.arsiv });

  /*
    'kapali' bir EKRAN durumu değil, "daha sorulmadı" demek: süzgeç yeni
    açıldığı karede istek henüz yola çıkmamış oluyor. Onu 'loading'
    saymazsak o tek karede "Arşivde kayıt yok" yazardı — elimizde cevap
    yokken yokluk iddia etmek, bu ekranın kaçındığı şeyin ta kendisi.
  */
  const listeDurumu = filters.arsiv ? (arsivDurumu === 'kapali' ? 'loading' : arsivDurumu) : state;

  /*
    GENİŞ EKRANDA İLANLAR DÜZENİ (29 Aralık 2026, kullanıcı isteği: "burs,
    program ve yarışmalar sayfalarında ilanlar sayfası gibi olsun")

    1280 px ve üstünde /staj-ilanlari'nın düzeni: solda süzgeç, ortada
    kompakt kartlar, sağda seçili fırsat (FirsatYanAyrinti). Bölge seçimi
    listenin üstündeki haplarda, sıralama simgede. Altında 28 Aralık'ta
    onaylanan satır kartları olduğu gibi. Seçim deposu ve geri dönüş kuralı
    İlanlar'ınkiyle aynı (lib/ilan-secimi-kancasi).
  */
  const yanAyrinti = useCokGenisEkran();
  const listeGorunur =
    listeDurumu === 'ready' &&
    filtered.length > 0 &&
    !(filters.kaydedilen && !userId) &&
    !(filters.banaUygun && (!student || profilEksik || hazirSayisi === 0));
  const gorunenler = React.useMemo(
    () => (listeGorunur ? gruplar.flatMap((grup) => grup.items as Opportunity[]) : []),
    [listeGorunur, gruplar],
  );
  const gorunenIdler = React.useMemo(() => gorunenler.map((item) => item.id), [gorunenler]);
  const { secim, sec: firsatSec, yeriniYaz } = useIlanSecimi(gorunenIdler, yanAyrinti, false);
  const kayitliMi = React.useCallback((id: string) => saved.includes(id), [saved]);
  const bulFirsat = React.useCallback((id: string) => taban.find((item) => item.id === id), [taban]);
  const yanPanel = yanAyrinti && listeGorunur;

  const suzgecler = (
    <Suzgecler
      filters={filters}
      set={set}
      temizle={temizle}
      aktifSuzgecSayisi={aktifSuzgecSayisi}
      turSecenekleri={turSecenekleri}
      turToplami={sayimTabani.length}
      kaynakSayimlari={kaynakSayimlari}
      modVar={modVar}
      banaUygunVar={!saltOkunur && hazirSayisi > 0 && (UYE_GIRISI_ACIK || !!student)}
      kaydedilenVar={!saltOkunur && Boolean(userId)}
      bolgeUstte={yanAyrinti}
    />
  );

  return (
    <main
      className={`w-full ${SAYFA_GENISLIGI} mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-0 sm:pt-3 pb-[calc(120px+env(safe-area-inset-bottom))] lg:pb-10`}
    >
      <div
        className={
          yanAyrinti
            ? `grid items-start gap-4 ${yanPanel ? 'grid-cols-[15rem_26.875rem_minmax(0,1fr)]' : 'grid-cols-[15rem_minmax(0,1fr)]'}`
            : 'grid grid-cols-1 items-start gap-0 lg:grid-cols-12 lg:gap-6'
        }
      >
        {/* Sol: süzgeç. Telefonda alttan açılan panelde (aynı bileşen). */}
        <div
          className={
            yanAyrinti
              ? 'sticky top-[88px] max-h-[calc(100vh-104px)] overflow-y-auto pt-2 [scrollbar-width:thin]'
              : 'hidden lg:sticky lg:top-[88px] lg:col-span-3 lg:block lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto lg:[scrollbar-width:thin]'
          }
        >
          {suzgecler}
        </div>

        <div className={yanAyrinti ? 'min-w-0' : 'min-w-0 lg:col-span-9'}>
          <div className="space-y-3">
          {yanAyrinti ? (
            /*
              İLANLAR'IN ÜST SATIRI: bölge hapları sayılarıyla, "Sana Uygun" ve
              yalnız simge sıralama (MatchedInternshipsView ile aynı ölçüler).
              Sayfa başlığı ve sayı ekran okuyucuda duruyor; tür sol panelde.
            */
            <div className="pt-2">
              <h1 className="sr-only">{baslik}</h1>
              {listeDurumu === 'ready' && (
                <p className="sr-only">
                  {filtered.length.toLocaleString('tr-TR')} {filters.arsiv ? 'süresi dolmuş' : 'açık'} {birim}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-1">
                <ul aria-label="Bölge" className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      ['', 'Tümü', null],
                      ['turkiye', 'Türkiye', bolgeSayilari.turkiye],
                      ['yurtdisi', 'Yurt Dışı', bolgeSayilari.yurtdisi],
                    ] as const
                  ).map(([id, ad, sayi]) => {
                    const aktif = filters.bolge === id;
                    const sayiGoster = sayi !== null && listeDurumu === 'ready';
                    return (
                      <li key={id || 'tumu'}>
                        <button
                          type="button"
                          aria-pressed={aktif}
                          aria-label={sayiGoster ? `${ad}, ${sayi} ${birim}` : ad}
                          onClick={() => set({ bolge: id })}
                          className={`inline-flex min-h-11 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold transition-colors ${ODAK_HALKASI} ${
                            aktif ? 'bg-slate-900 text-white' : 'border border-gray-200 bg-white text-slate-900 shadow-xs hover:bg-gray-50'
                          }`}
                        >
                          {ad}
                          {sayiGoster && (
                            <span aria-hidden className="text-xs tabular-nums">
                              ({sayi.toLocaleString('tr-TR')})
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex min-w-0 grow items-center justify-end gap-1">
                  {!saltOkunur && hazirSayisi > 0 && (UYE_GIRISI_ACIK || !!student) && (
                    <button
                      type="button"
                      aria-pressed={filters.banaUygun}
                      title="Sana uygun fırsatlar: profilindeki bölüm, sınıf ve şehre uyanlar"
                      onClick={() => set({ banaUygun: !filters.banaUygun })}
                      className={`mr-auto inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full px-3 text-[13px] font-semibold transition-colors ${ODAK_HALKASI} ${
                        filters.banaUygun ? 'bg-slate-900 text-white' : 'border border-gray-200 bg-white text-slate-900 shadow-xs hover:bg-gray-50'
                      }`}
                    >
                      Sana Uygun
                    </button>
                  )}
                  {/* Yalnız simge (İlanlar gibi); seçili sıra etikette ve `title`da, varsayılan dışındaki mavi. */}
                  <div
                    className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border shadow-xs focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600 ${
                      filters.siralama ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-slate-800'
                    }`}
                  >
                    <label htmlFor="firsat-siralama-genis" className="sr-only">
                      {`Sırala: ${filters.siralama === 'yeni' ? 'En yeni' : filters.siralama === 'son-tarih' ? 'Son başvuru' : 'Varsayılan'}`}
                    </label>
                    <ArrowUpDown aria-hidden className="h-4 w-4" />
                    <select
                      id="firsat-siralama-genis"
                      value={filters.siralama}
                      onChange={(e) => set({ siralama: e.target.value as typeof filters.siralama })}
                      title={`Sırala: ${filters.siralama === 'yeni' ? 'En yeni' : filters.siralama === 'son-tarih' ? 'Son başvuru' : 'Varsayılan'}`}
                      className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
                    >
                      <option value="">Varsayılan</option>
                      <option value="yeni">En yeni</option>
                      <option value="son-tarih">Son başvuru</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          ) : (
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 pt-4 sm:pt-2">
            <div className="min-w-0">
            <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-gray-950 sm:text-3xl">{baslik}</h1>
            {listeDurumu === 'loading' ? (
              <div aria-hidden className="mt-2 h-5 w-64 max-w-full animate-pulse rounded bg-gray-100" />
            ) : listeDurumu === 'ready' && filtered.length > 0 ? (
              <p className="mt-1 text-[15px] leading-6 text-gray-600">
                {filtered.length.toLocaleString('tr-TR')} {filters.arsiv ? 'süresi dolmuş' : 'açık'} {birim}.{' '}
                {hepsiDogrulandi ? 'Her birinin resmî kaynağı kontrol edildi.' : 'Kurumların resmî sayfalarından derlendi.'}
              </p>
            ) : null}
            </div>
            {/* Dar ekranda sıralama süzgeç panelinde; bir genişlikte tek yerde duruyor. */}
            {listeDurumu === 'ready' && filtered.length > 0 && (
              <label className="relative hidden lg:inline-flex items-center">
                <span className="sr-only">Sıralama</span>
                <ArrowUpDown aria-hidden className="pointer-events-none absolute left-3 h-4 w-4 text-gray-500" />
                <select
                  value={filters.siralama}
                  onChange={(e) => set({ siralama: e.target.value as typeof filters.siralama })}
                  className={`h-11 cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white pl-9 pr-8 text-sm font-semibold text-slate-800 shadow-xs ${ODAK_HALKASI}`}
                >
                  <option value="">Varsayılan</option>
                  <option value="yeni">En yeni</option>
                  <option value="son-tarih">Son başvuru</option>
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 h-4 w-4 text-gray-500" />
              </label>
            )}
          </div>
          )}

          {/*
            ARŞİV ŞERİDİ — TARAFSIZ

            "Kaçırdın" demiyor: geçen yılın takvimi gelecek yılın tahmini
            için işe yarıyor. Kartlarda başvuru düğmesi yok.
          */}
          {filters.arsiv && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
              <p className="text-sm font-semibold text-gray-700">
                Süresi dolan fırsatları görüyorsun. Başvuru dönemleri kapandı.
              </p>
              <button
                type="button"
                onClick={() => set({ arsiv: false })}
                className={`min-h-11 shrink-0 cursor-pointer rounded-lg px-2 text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
              >
                Açık fırsatlara dön
              </button>
            </div>
          )}

          {listeDurumu === 'ready' && (
            /*
              LİSTE BAŞLIĞI YALNIZ EKRAN OKUYUCUDA (kullanıcı isteği, 16 Eylül
              2026): görünen sayı sayfa başlığının altında, listenin adı ve
              süzülmüş olup olmadığı burada.
            */
            <div className={`${LISTE_BASLIGI} sr-only`}>
              <h2 className={LISTE_BASLIGI_YAZISI}>
                {filters.arsiv
                  ? 'Süresi dolan fırsatlar'
                  : listeDaraldi
                    ? 'Filtrelenen fırsatlar'
                    : 'Güncel fırsatlar'}
                {` (${listeDaraldi ? filtered.length : sayimTabani.length})`}
              </h2>
              <span className={LISTE_BASLIGI_NOTU}>
                Kurumların resmî sayfalarından derlendi
              </span>
            </div>
          )}

          {/*
            SAYFA İÇİ ARAMA (telefon ve tablet) — tasarımdaki arama kutusu
            ve süzgeç düğmesi. Masaüstünde soldaki süzgeç paneli zaten
            arama kutusunu taşıyor (`lg:hidden`). Değer aynı durum:
            `filters.query`. Başlıktaki arama düğmesi bu sayfada kayıtlı
            değil; iki arama kutusu yan yana durmasın.
          */}
          <div className="flex items-center gap-2 lg:hidden">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Burs, program veya fırsat ara</span>
              <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={filters.query}
                onChange={(e) => aramaDegisti(e.target.value)}
                placeholder="Burs, program veya fırsat ara..."
                enterKeyHint="search"
                className={`h-12 w-full rounded-2xl border border-gray-200 bg-white pl-11 pr-4 text-[15px] text-slate-900 shadow-xs placeholder:text-gray-400 ${ODAK_HALKASI}`}
              />
            </label>
            <button
              type="button"
              onClick={suzgecAc}
              aria-label={aktifSuzgecSayisi > 0 ? `Süzgeçler, ${aktifSuzgecSayisi} açık` : 'Süzgeçler'}
              className={`relative inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-gray-200 bg-white text-slate-800 shadow-xs hover:bg-gray-50 ${ODAK_HALKASI}`}
            >
              <SlidersHorizontal aria-hidden className="h-5 w-5" />
              {aktifSuzgecSayisi > 0 && (
                <span aria-hidden className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-blue-600" />
              )}
            </button>
          </div>


          </div>

          <div className={yanAyrinti ? 'pt-3' : 'pt-5 lg:pt-4'}>
          {/* ----------------------------------------------- dört durum --- */}
          {listeDurumu === 'loading' ? (
            <ListeIskeleti />
          ) : listeDurumu === 'error' ? (
            <Empty
              icon={<Sparkles />}
              title="Fırsatlar şu anda yüklenemedi"
              body="Bağlantı kurulamadı. Birkaç saniye sonra yeniden denemek çoğu zaman yetiyor."
              action="Yeniden dene"
              onClick={() =>
                filters.arsiv ? setArsivDenemesi((x) => x + 1) : setDeneme((x) => x + 1)
              }
            />
          ) : filters.kaydedilen && !userId ? (
            /*
              YETKİSİZ İLE BOŞ AYNI CÜMLE DEĞİL

              "Kaydettiğin fırsat yok" demek yanlış olurdu: liste sunucuda
              hesaba bağlı ve misafirken HİÇ sorulmuyor. Söylenen şey
              "göremiyorsun", "yok" değil.
            */
            <Empty
              icon={<Sparkles />}
              title="Kaydettiğin fırsatları görmek için giriş yap"
              body="Kaydetme listesi hesabına bağlı; giriş yapmadan hangi fırsatları kaydettiğini gösteremiyoruz."
              action="Giriş yap"
              onClick={onRequireLogin}
            />
          ) : filters.banaUygun && !student ? (
            <Empty
              icon={<Sparkles />}
              title="Eşleştirme için giriş yapman gerekiyor"
              body="Eleme yalnızca kendi profilindeki bilgilerle yapılıyor. Bütün fırsatları süzgeci kapatarak görebilirsin."
              action="Giriş yap"
              onClick={onRequireLogin}
            />
          ) : filters.banaUygun && profilEksik ? (
            <Empty
              icon={<Sparkles />}
              title="Eşleştirme için profilinde bölüm ve sınıf bilgisi gerekiyor"
              body="Bir fırsatın sana uyup uymadığını ancak bu iki bilgiyle söyleyebiliriz. Tahmini bir uyum oranı üretmiyoruz."
              action="Profilini tamamla"
              onClick={() => onNavigate('/cv')}
            />
          ) : filters.banaUygun && hazirSayisi === 0 ? (
            <Empty
              icon={<Sparkles />}
              title="Eşleştirme için yeterli doğrulanmış bilgi yok"
              body="Bir fırsatı sana uygun sayabilmemiz için bölüm, eğitim seviyesi ve şehir şartlarının kurumun kendi sayfasından doğrulanmış olması gerekiyor. Şu an bu üç bilgisi de doğrulanmış kayıt yok; uydurma bir eşleştirme göstermiyoruz."
              action="Bütün fırsatları gör"
              onClick={temizle}
            />
          ) : filtered.length ? (
            <div className="space-y-6">
              {gruplar.map((grup) => (
                <section key={grup.id} aria-labelledby={grup.baslik ? `grup-${grup.id}` : undefined}>
                  {grup.baslik && (
                    <h2
                      id={`grup-${grup.id}`}
                      className={yanAyrinti ? 'mb-2 text-[15px] font-bold text-slate-900' : 'mb-2.5 text-lg font-extrabold tracking-tight text-gray-950'}
                    >
                      {grup.baslik}
                    </h2>
                  )}
                  <ul className="space-y-2.5">
                    {grup.items.map((item: Opportunity) => (
                      <li key={item.id}>
                        {yanAyrinti ? (
                          <KompaktFirsatKarti
                            item={item}
                            secim={secim}
                            onSec={firsatSec}
                            kayitli={saved.includes(item.id)}
                            onKaydet={filters.arsiv || saltOkunur ? undefined : kaydiDegistir}
                            girisGerekli={!userId}
                            arsivde={filters.arsiv}
                            fit={student && !profilEksik ? opportunityFit(item, student) : null}
                          />
                        ) : (
                        <Card
                          item={item}
                          arsivde={filters.arsiv}
                          girisGerekli={!userId}
                          onRequireLogin={onRequireLogin}
                          onNavigate={onNavigate}
                          fit={student && !profilEksik ? opportunityFit(item, student) : null}
                          kayitli={saved.includes(item.id)}
                          onKaydet={filters.arsiv || saltOkunur ? undefined : () => kaydiDegistir(item)}
                        />
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : filters.banaUygun && student && !student.city && sehirSartliSayisi(taban) > 0 ? (
            /*
              LİSTE BOŞ VE SEBEBİ ŞEHİR

              Şehir şartı doğrulanmış bir kayıtta profilde il yazmıyorsa
              sonuç "uygun değil" değil BELİRSİZ: kayıt eleniyor değil,
              rozet alamıyor. Ama "Bana uygun" açıkken belirsizler zaten
              listeye girmiyor, dolayısıyla ekran boş kalıyor — ve genel
              "süzgeçler daraltıyor" cümlesi buradaki gerçek sebebi
              söylemiyordu.

              Sayı gerçek listeden: şehir şartı doğrulanmış ve dolu kayıt
              yoksa bu cümle hiç çıkmıyor, çünkü il yazmak o ekranda
              hiçbir şeyi değiştirmezdi.
            */
            <Empty
              icon={<Sparkles />}
              title="Şehir şartlı fırsatları eşleştirmek için ilini yazman gerekiyor"
              body={`Bu listede şehir şartı doğrulanmış ${sehirSartliSayisi(taban)} fırsat var; profilinde oturduğun il yazmadığı için bunların sana uyup uymadığını söyleyemiyoruz. İl isteğe bağlı — yazmazsan da şehir şartı olmayan fırsatlar eşleşmeye devam ediyor.`}
              action="Profilini tamamla"
              onClick={() => onNavigate('/cv')}
            />
          ) : taban.length > 0 && aktifSuzgecler.length ? (
            /*
              BOŞ SONUÇ HANGİ SÜZGECİN DARALTTIĞINI SÖYLÜYOR

              "Bu filtrelere uyan fırsat yok" cümlesi hangi süzgecin
              daralttığını söylemiyordu; kullanıcı paneli açıp tek tek
              aramak zorundaydı. Süzgeçler artık adıyla sayılıyor ve her
              biri tek tek kaldırılabiliyor.

              `taban.length > 0` ŞARTI: taban zaten boşsa daraltan bir
              süzgeç yok — "1 süzgeç onu boşaltıyor" demek yanlış olurdu.
              O durumda aşağıdaki "hiç kayıt yok" cümlesi çıkıyor.
            */
            <BosSonuc
              suzgecler={aktifSuzgecler}
              toplam={taban.length}
              onKaldir={(id) => set(bosDeger(id))}
              onTemizle={temizle}
            />
          ) : (
            /*
              SİSTEMDE HİÇ KAYIT YOK. Uydurma sayı, örnek kart ya da
              "yakında" kutusu yok: gerçekten boşsa ekran da boş.
            */
            <Empty
              icon={<Sparkles />}
              title={filters.arsiv ? 'Arşivde kayıt yok' : 'Şu anda yayında olan fırsat bulunmuyor'}
              body="Fırsatları resmî kaynağından doğrulayarak yayımlıyoruz; doğrulayamadığımız hiçbir burs, program veya yarışma listeye girmiyor."
            />
          )}
          </div>

          <aside className="mt-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
            <h2 className="text-[15px] font-bold text-gray-900">Fırsatları nasıl seçiyoruz</h2>
            <p className="mt-1.5 text-sm leading-6 text-gray-600">
              Her kaydın resmî kaynağı doğrulanıyor; kurumun kendi sayfasında görmediğimiz hiçbir
              burs, program veya yarışma listeye girmiyor. Tutar ve son başvuru tarihi her yıl
              değiştiği için uydurmuyoruz — yalnızca resmî kaynakta açıkça yazan tutarı, ait olduğu
              dönemle birlikte gösteriyoruz.
            </p>
          </aside>
        </div>

        {yanPanel && (
          /* Kutu listeden uzun olmuyor: `contain: size` (YanAyrintiliIlanlar ile aynı). */
          <div className="min-h-[32rem] min-w-0 pt-2 [contain:size]">
            <div className="sticky top-[88px] h-[calc(100vh-104px)] max-h-full [--text-xs:0.8125rem]">
              <FirsatYanAyrinti
                secim={secim}
                bul={bulFirsat}
                onFirsataGit={(item) => {
                  yeriniYaz(item.id);
                  onNavigate(`/firsatlar/${item.slug}`);
                }}
                kayitliMi={kayitliMi}
                onKaydet={filters.arsiv || saltOkunur ? undefined : kaydiDegistir}
                girisGerekli={!userId}
                arsivde={filters.arsiv}
                adaylar={gorunenler}
                onSec={firsatSec}
              />
            </div>
          </div>
        )}
      </div>

      {/* -------- mobil filtre paneli (alt levha) -------- */}
      {panelAcik && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/40"
          onClick={() => setPanelAcik(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filtreler"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full flex-col gap-3 rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-gray-900">Filtreler</h2>
              <button
                type="button"
                onClick={() => setPanelAcik(false)}
                aria-label="Kapat"
                className={`grid h-11 w-11 place-items-center rounded-lg text-gray-400 hover:bg-gray-100 cursor-pointer ${ODAK_HALKASI}`}
              >
                <X className="w-5 h-5" aria-hidden />
              </button>
            </div>
            {/* Yalnız liste kayıyor: "fırsatı göster" düğmesi hep elin altında. */}
            <div className="min-h-0 flex-1 overflow-y-auto">{suzgecler}</div>
            <button
              type="button"
              onClick={() => setPanelAcik(false)}
              className={`min-h-12 w-full shrink-0 rounded-xl bg-blue-600 text-sm font-bold text-white cursor-pointer ${ODAK_HALKASI}`}
            >
              {filtered.length} fırsatı göster
            </button>
          </div>
        </div>
      )}
    </main>
  );
};

/* ------------------------------------------------------------------ */

/** Son başvuruya kalan gün; tarih yoksa null. */
function gunKaldi(item: Opportunity): number | null {
  if (!item.applicationDeadline) return null;
  const son = new Date(item.applicationDeadline);
  if (!Number.isFinite(son.getTime())) return null;
  const bugun = new Date();
  bugun.setHours(0, 0, 0, 0);
  return Math.round((son.getTime() - bugun.getTime()) / 86400000);
}

/** Bir süzgecin "kapalı" değeri; boş durumdaki tek tek kaldırma için. */
function bosDeger(id: string): Partial<Suzgec> {
  if (id === 'banaUygun' || id === 'kaydedilen' || id === 'arsiv')
    return { [id]: false } as Partial<Suzgec>;
  /* Kaynak Burslar'ın alt süzgeci: kategori kalkınca o da kalkmalı. */
  if (id === 'kategori') return { kategori: '', kaynak: '' };
  return { [id]: '' } as Partial<Suzgec>;
}

const Suzgecler: React.FC<{
  filters: Suzgec;
  set: (patch: Partial<Suzgec>) => void;
  temizle: () => void;
  aktifSuzgecSayisi: number;
  /** Türler ve listedeki sayıları; kaydı olmayan tür gelmiyor. */
  turSecenekleri: { id: string; etiket: string; adet: number }[];
  turToplami: number;
  kaynakSayimlari: { kyk: number; diger: number };
  /** Listede `event_mode` dolu kayıt var mı; yoksa katılım süzgeci çizilmiyor. */
  modVar: boolean;
  /** Doğrulanmış kısıtı olan kayıt var mı; yoksa "Bana uygun" çizilmiyor. */
  banaUygunVar: boolean;
  kaydedilenVar: boolean;
  /** Geniş ekranda bölge listenin üstündeki haplarda; panelde ikinci kez yok. */
  bolgeUstte?: boolean;
}> = ({
  filters,
  set,
  temizle,
  aktifSuzgecSayisi,
  turSecenekleri,
  turToplami,
  kaynakSayimlari,
  modVar,
  banaUygunVar,
  kaydedilenVar,
  bolgeUstte = false,
}) => {
  /* İçinde açık bir süzgeç varsa bölüm açık geliyor: listeyi daraltan şey gizli kalmasın. */
  const digerAcik = Boolean(
    filters.kaynak || filters.banaUygun || filters.kaydedilen || filters.sehir || filters.mod || filters.arsiv,
  );
  const [digerleri, setDigerleri] = React.useState(digerAcik);
  return (
  <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white [&_h3]:text-[13px] [&_label]:min-h-11 lg:[&_label]:min-h-9 [&_label>span]:text-sm">
    <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3">
      <SlidersHorizontal className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
      <span className="text-sm font-bold text-gray-900">Filtrele</span>
      {aktifSuzgecSayisi > 0 && (
        <>
          <span className="shrink-0 rounded-full bg-blue-600 px-2 py-0.5 text-[13px] font-extrabold leading-4 text-white">
            {aktifSuzgecSayisi}
          </span>
          <button
            type="button"
            onClick={temizle}
            className={`-my-3 ml-auto min-h-11 shrink-0 cursor-pointer rounded-lg px-2 text-sm font-bold text-blue-600 hover:underline ${ODAK_HALKASI}`}
          >
            Temizle
          </button>
        </>
      )}
    </div>

    <div className="divide-y divide-gray-100">
      {/* Telefonda arama kutusu sayfanın kendisinde; panelde ikinci kez yok. */}
      <div className="max-lg:hidden">
      <FiltreBlogu baslik="Ara">
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          />
          <input
            aria-label="Fırsat ara"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="Burs, program veya yarışma ara"
            className={`w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm font-medium text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:border-blue-600 focus:outline-none ${ODAK_HALKASI}`}
          />
        </div>
      </FiltreBlogu>
      </div>

      <FiltreBlogu baslik="Ne arıyorsun?">
        <div className="space-y-0.5">
          <SecenekSatiri
            tip="radio"
            etiket="Tümü"
            adet={turToplami}
            secili={filters.kategori === ''}
            onChange={() => set({ kategori: '', kaynak: '' })}
          />
          {turSecenekleri.map((tur) => (
            <SecenekSatiri
              key={tur.id}
              tip="radio"
              etiket={tur.etiket}
              adet={tur.adet}
              secili={filters.kategori === tur.id}
              onChange={() => set({ kategori: tur.id, kaynak: tur.id === 'burslar' ? filters.kaynak : '' })}
            />
          ))}
        </div>
      </FiltreBlogu>

      {!bolgeUstte && (
      <FiltreBlogu baslik="Nerede">
        <div className="space-y-0.5">
          <SecenekSatiri
            tip="radio"
            etiket="Tümü"
            secili={filters.bolge === ''}
            onChange={() => set({ bolge: '' })}
          />
          <SecenekSatiri
            tip="radio"
            etiket="Türkiye"
            secili={filters.bolge === 'turkiye'}
            onChange={() => set({ bolge: 'turkiye' })}
          />
          <SecenekSatiri
            tip="radio"
            etiket="Yurt dışı"
            secili={filters.bolge === 'yurtdisi'}
            onChange={() => set({ bolge: 'yurtdisi' })}
          />
        </div>
      </FiltreBlogu>
      )}

      <FiltreBlogu baslik="Son başvuru">
        <div className="space-y-0.5">
          <SecenekSatiri
            tip="radio"
            etiket="Tümü"
            secili={filters.sonGun === ''}
            onChange={() => set({ sonGun: '' })}
          />
          <SecenekSatiri
            tip="radio"
            etiket="7 gün içinde"
            secili={filters.sonGun === '7'}
            onChange={() => set({ sonGun: '7' })}
          />
          <SecenekSatiri
            tip="radio"
            etiket="30 gün içinde"
            secili={filters.sonGun === '30'}
            onChange={() => set({ sonGun: '30' })}
          />
        </div>
      </FiltreBlogu>

      <div className="lg:hidden">
        <FiltreBlogu baslik="Sıralama">
          <div className="space-y-0.5">
            {([['', 'Varsayılan'], ['yeni', 'En yeni'], ['son-tarih', 'Son başvuru']] as const).map(([deger, etiket]) => (
              <SecenekSatiri
                key={deger}
                tip="radio"
                etiket={etiket}
                secili={filters.siralama === deger}
                onChange={() => set({ siralama: deger })}
              />
            ))}
          </div>
        </FiltreBlogu>
      </div>

      <div>
        <button
          type="button"
          aria-expanded={digerleri}
          onClick={() => setDigerleri((o) => !o)}
          className={`flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 px-4 text-sm font-bold text-blue-700 hover:bg-gray-50 ${ODAK_HALKASI}`}
        >
          Daha fazla filtre
          <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 ${digerleri ? 'rotate-180' : ''}`} />
        </button>
        {digerleri && (
          <div className="divide-y divide-gray-100 border-t border-gray-100">
      {/* KYK ayrı bir tür değil, Burslar'ın içindeki bir kurum: yalnız Burslar'da. */}
      {filters.kategori === 'burslar' && (
        <FiltreBlogu baslik="Kaynak">
          <div className="space-y-0.5">
            <SecenekSatiri
              tip="radio"
              etiket="Tümü"
              secili={filters.kaynak === ''}
              onChange={() => set({ kaynak: '' })}
            />
            {kaynakSayimlari.kyk > 0 && (
              <SecenekSatiri
                tip="radio"
                etiket="KYK"
                adet={kaynakSayimlari.kyk}
                secili={filters.kaynak === 'kyk'}
                onChange={() => set({ kaynak: 'kyk' })}
              />
            )}
            {kaynakSayimlari.diger > 0 && (
              <SecenekSatiri
                tip="radio"
                etiket="Diğer kurumlar"
                adet={kaynakSayimlari.diger}
                secili={filters.kaynak === 'diger'}
                onChange={() => set({ kaynak: 'diger' })}
              />
            )}
          </div>
        </FiltreBlogu>
      )}

      {(banaUygunVar || kaydedilenVar) && (
        <FiltreBlogu baslik="Listem">
          <div className="space-y-0.5">
            {banaUygunVar && (
              <SecenekSatiri
                tip="checkbox"
                etiket="Bana uygun"
                secili={filters.banaUygun}
                onChange={() => set({ banaUygun: !filters.banaUygun })}
              />
            )}
            {kaydedilenVar && (
              <SecenekSatiri
                tip="checkbox"
                etiket="Kaydedilenler"
                secili={filters.kaydedilen}
                onChange={() => set({ kaydedilen: !filters.kaydedilen })}
              />
            )}
          </div>
        </FiltreBlogu>
      )}

      <FiltreBlogu baslik="Şehir veya ülke">
        <div className="relative">
          <MapPin
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          />
          <input
            aria-label="Şehir veya ülke"
            value={filters.sehir}
            onChange={(e) => set({ sehir: e.target.value })}
            placeholder="Şehir veya ülke"
            className={`w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm font-medium text-gray-900 placeholder:font-normal placeholder:text-gray-400 focus:border-blue-600 focus:outline-none ${ODAK_HALKASI}`}
          />
        </div>
      </FiltreBlogu>

      {modVar && (
        <FiltreBlogu baslik="Katılım">
          <div className="space-y-0.5">
            <SecenekSatiri
              tip="radio"
              etiket="Tümü"
              secili={filters.mod === ''}
              onChange={() => set({ mod: '' })}
            />
            <SecenekSatiri
              tip="radio"
              etiket="Yüz yüze"
              secili={filters.mod === 'yuz-yuze'}
              onChange={() => set({ mod: 'yuz-yuze' })}
            />
            <SecenekSatiri
              tip="radio"
              etiket="Çevrim içi"
              secili={filters.mod === 'cevrim-ici'}
              onChange={() => set({ mod: 'cevrim-ici' })}
            />
          </div>
        </FiltreBlogu>
      )}

      <FiltreBlogu baslik="Ayrıca göster">
        <SecenekSatiri
          tip="checkbox"
          etiket="Süresi dolanlar"
          secili={filters.arsiv}
          onChange={() => set({ arsiv: !filters.arsiv })}
        />
      </FiltreBlogu>
          </div>
        )}
      </div>
    </div>
  </section>
  );
};

/*
  FIRSAT SATIRI (28 Aralık 2026, kullanıcının onayladığı görsel): solda son
  gün, logo, ad, kurum ve yer, kalan gün, kaydet. Bilinmeyen satır
  çizilmiyor.

  `export` yalnızca geliştirme fikstürü için: uzun başlık, tarihsiz kayıt,
  logosuz kurum gibi hâller üretimde aynı anda bulunmuyor.
*/
export const Card: React.FC<{
  item: Opportunity;
  onNavigate: (p: string) => void;
  fit: { durum: string; not: string | null; kesin: boolean } | null;
  /** Arşiv görünümünde başvuru düğmesi çizilmiyor: dönem kapandı. */
  arsivde?: boolean;
  girisGerekli: boolean;
  onRequireLogin: () => void;
  /** Kaydedilmiş mi — `saved_opportunities` tablosundan geliyor. */
  kayitli?: boolean;
  /** Verilmezse kaydet düğmesi hiç çizilmiyor (arşiv görünümü). */
  onKaydet?: () => void;
}> = ({
  item,
  onNavigate,
  fit,
  arsivde = false,
  girisGerekli,
  onRequireLogin,
  kayitli = false,
  onKaydet,
}) => {
  const tutar = opportunityAmount(item);
  const kaydetEtiketi = girisGerekli
    ? 'Kaydetmek için giriş yap'
    : kayitli
      ? 'Kayıtlardan çıkar'
      : 'Daha sonra bakmak için kaydet';
  const uygunRozeti = (firsatRozetleri(item, { fit }) as { id: string; etiket: string }[]).find((r) => r.id === 'uygun');
  const detayYolu = `/firsatlar/${item.slug}`;
  const konum = konumMetni(item);
  const detayaGit = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(detayYolu);
  };
  /*
    Kurum adı başlıkta tamamen geçiyorsa altta tekrar yok ("Erciyes Organ
    Nakli Vakfı" / "Erciyes Organ Nakli Vakfı Bursu").
  */
  const kurumBasliktaMi = kucult(item.title).includes(kucult(item.organizationName).trim());
  /* Kurum adında yazan ülke de ikinci kez yazılmıyor ("Aalto Üniversitesi (Finlandiya)"). */
  const kurum = kurumBasliktaMi ? null : item.organizationName;
  const altSatir = [kurum, konum && kurum && kucult(kurum).includes(kucult(konum)) ? null : konum].filter(Boolean).join(', ');
  const [gun, ay] = (kisaTarih(item.applicationDeadline) ?? '').split(' ');
  const kalan = item.applicationDeadline && !arsivde ? daysUntilDeadline(item.applicationDeadline, new Date()) : null;
  const yakin = kalan != null && kalan <= SON_GUNLER;
  const kalanMetni =
    kalan == null || kalan > KALAN_GUN_PENCERESI ? null : kalan === 0 ? 'Bugün son gün' : `${kalan} gün kaldı`;
  /*
    AYRINTI ÖNCE (kullanıcı kararı, 25 Eylül 2026): satır StajımVar'daki
    fırsat sayfasını açıyor. Tek bağlantı başlıktaki `<a>`; `after:` örtüsü
    satırın tamamını tıklatıyor. Kaydet örtünün üstünde (`relative z-10`).
  */
  return (
    <article className="group relative flex min-w-0 items-start gap-3 rounded-2xl border border-gray-200 bg-white p-3 transition-colors hover:border-gray-300 focus-within:ring-2 focus-within:ring-blue-600 sm:items-center sm:gap-4 sm:p-4">
      <div
        className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl sm:h-16 sm:w-16 ${
          yakin ? 'bg-orange-50 text-orange-800' : item.applicationDeadline && !arsivde ? 'bg-blue-50 text-blue-800' : 'bg-gray-100 text-gray-600'
        }`}
      >
        {item.applicationDeadline ? (
          <>
            <span className="sr-only">{arsivde ? 'Kapandı' : 'Son başvuru'}: {tarihMetni(item.applicationDeadline)}</span>
            <span aria-hidden className="text-xl font-extrabold leading-6 tabular-nums sm:text-2xl sm:leading-7">{gun}</span>
            <span aria-hidden className="text-[13px] font-bold leading-4">{ay}</span>
          </>
        ) : (
          <>
            <CalendarDays aria-hidden className="h-5 w-5" />
            <span className="sr-only">Başvuru takvimi için resmî kaynağı kontrol edin</span>
          </>
        )}
      </div>
      <ListingLogo
        name={item.organizationName}
        logoUrl={item.organizationLogoUrl}
        className="max-sm:!h-11 max-sm:!w-11 max-sm:!p-1 !rounded-xl"
      />
      <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
        <div className="min-w-0 sm:flex-1">
          <h3 className="break-words text-[15px] font-bold leading-5 text-slate-900 sm:text-base sm:leading-6">
            <a
              href={detayYolu}
              onClick={detayaGit}
              aria-label={`${item.title}: ${opportunityReviewLabel(item.opportunityType)}`}
              className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-blue-700"
            >
              {item.title}
            </a>
          </h3>
          {altSatir && <p className="mt-0.5 break-words text-sm leading-5 text-gray-600">{altSatir}</p>}
          {(tutar.kartSatiri || uygunRozeti) && (
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm leading-5 text-gray-700">
              {tutar.kartSatiri && <span className="min-w-0 break-words font-semibold">{tutar.kartSatiri}</span>}
              {uygunRozeti && <span className="font-semibold text-emerald-800">{uygunRozeti.etiket}</span>}
            </p>
          )}
        </div>
        {kalanMetni && (
          <p className={`shrink-0 text-sm font-bold leading-5 max-sm:mt-1 ${yakin ? 'text-orange-800' : 'text-gray-600'}`}>{kalanMetni}</p>
        )}
      </div>
      {onKaydet && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onKaydet();
          }}
          aria-pressed={girisGerekli ? undefined : kayitli}
          aria-label={kaydetEtiketi}
          title={kaydetEtiketi}
          className={`relative z-10 -mr-1.5 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors max-sm:-mt-1.5 ${ODAK_HALKASI} ${
            kayitli ? 'text-blue-600' : 'text-slate-600 hover:bg-gray-100 hover:text-blue-600'
          }`}
        >
          <Bookmark aria-hidden className={`h-5 w-5 ${kayitli ? 'fill-blue-600' : ''}`} strokeWidth={1.75} />
        </button>
      )}
    </article>
  );
};

/*
  TAKVİM BİLEŞENİ KALDIRILDI

  Liste/Takvim geçişi kalkınca bu bileşeni çizecek bir dal kalmadı;
  ulaşılamayan kod olarak duracaktı. Aylara bölen alan mantığı
  (`opportunityCalendar`, lib/firsat-degerlendirme) yerinde ve testleri
  duruyor — geri getirilmek istenirse gövde oradan yeniden kurulabilir.
*/

/* İskelet satırın yerinde ve boyunda: liste gelince sayfa zıplamasın. */
const ListeIskeleti: React.FC = () => (
  <div
    role="status"
    aria-label="Fırsatlar yükleniyor"
    className="space-y-2.5"
  >
    {[1, 2, 3, 4, 5, 6].map((x) => (
      <div key={x} aria-hidden className="h-[90px] animate-pulse rounded-2xl bg-gray-100 sm:h-[98px]" />
    ))}
  </div>
);

const BosSonuc: React.FC<{
  suzgecler: { id: string; etiket: string }[];
  toplam: number;
  onKaldir: (id: string) => void;
  onTemizle: () => void;
}> = ({ suzgecler, toplam, onKaldir, onTemizle }) => (
  <section className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center sm:p-10">
    <div
      aria-hidden
      className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-gray-100 text-gray-500"
    >
      <Globe2 />
    </div>
    <h2 className="font-extrabold text-gray-900">Bu süzgeçlere uyan fırsat yok</h2>
    <p className="mt-1 text-sm text-gray-600">
      Listede {toplam} fırsat var; {suzgecler.length} süzgeç onu boşaltıyor. Birini kaldırmayı dene.
    </p>
    <ul className="mt-4 flex flex-wrap items-center justify-center gap-2">
      {suzgecler.map((suzgec) => (
        <li key={suzgec.id}>
          <button
            type="button"
            onClick={() => onKaldir(suzgec.id)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-sm font-bold text-gray-800 hover:bg-gray-50 cursor-pointer ${ODAK_HALKASI}`}
          >
            {suzgec.etiket}
            <X className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="sr-only">süzgecini kaldır</span>
          </button>
        </li>
      ))}
    </ul>
    <button
      type="button"
      onClick={onTemizle}
      className={`mt-4 min-h-11 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white cursor-pointer ${ODAK_HALKASI}`}
    >
      Temizle
    </button>
  </section>
);

const Empty: React.FC<{
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: string;
  onClick?: () => void;
}> = ({ icon, title, body, action, onClick }) => (
  <section className="rounded-2xl border border-dashed border-gray-300 bg-white p-6 text-center sm:p-10">
    <div
      aria-hidden
      className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-gray-100 text-gray-500"
    >
      {icon}
    </div>
    <h2 className="font-extrabold text-gray-900">{title}</h2>
    <p className="mt-1 text-sm text-gray-600">{body}</p>
    {action && (
      <button
        type="button"
        onClick={onClick}
        className={`mt-4 min-h-11 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white cursor-pointer ${ODAK_HALKASI}`}
      >
        {action}
      </button>
    )}
  </section>
);
