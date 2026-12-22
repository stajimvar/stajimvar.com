import React from 'react';
import { firsatAramaEslesiyor } from '../lib/firsat-aramasi.mjs';
import {
  ArrowRight,
  ArrowUpDown,
  Bookmark,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Globe2,
  GraduationCap,
  LayoutGrid,
  Layers,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import type { StudentProfile } from '../types';
import { ListingLogo } from './ListingLogo';
import { FiltreBlogu, SecenekSatiri } from '../ui';
import { KonuSeridi } from './KonuSeridi';
import { donukKure, kureDokunusu } from '../lib/kure-donusu.mjs';
import { SAYFA_GENISLIGI } from '../lib/duzen';
import {
  LISTE_BASLIGI,
  LISTE_BASLIGI_NOTU,
  LISTE_BASLIGI_YAZISI,
  LISTE_BLOGU,
  SERIT,
  YUZEY,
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
  opportunityReviewLabel,
  opportunityTypeLabel,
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
import { kisaTarihMetni } from '../lib/tarih.mjs';
import { oneCikanFirsatlar } from '../lib/one-cikan-firsatlar.mjs';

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

/*
  KATEGORİ → İKON

  Şerit rehberdekiyle aynı bileşen (KonuSeridi); değişen tek şey ikon
  haritası ve sayının yanındaki ad. Anahtarlar `FIRSAT_KATEGORILERI`.
*/
const KATEGORI_IKONLARI: Record<string, React.ComponentType<{ className?: string }>> = {
  burslar: GraduationCap,
  programlar: Briefcase,
  yarismalar: Trophy,
  'kariyer-etkinlikleri': CalendarDays,
};

/*
  YENİ TASARIM (kullanıcının mobil tasarımı, 17 Aralık 2026)

  Haplarda ve üst karttaki kısayollarda kısa adlar; kartın sol üstündeki
  rozette tekil ad ve kategori rengi. Kategori haritası yine tek yerde
  (lib/firsat-kategori); burası yalnız görünüm.
*/
const KATEGORI_KISA_ADLARI: Record<string, string> = {
  burslar: 'Burslar',
  programlar: 'Programlar',
  yarismalar: 'Yarışmalar',
  'kariyer-etkinlikleri': 'Etkinlikler',
};

const KATEGORI_TEKIL_ADLARI: Record<string, string> = {
  burslar: 'Burs',
  programlar: 'Program',
  yarismalar: 'Yarışma',
  'kariyer-etkinlikleri': 'Etkinlik',
};

const KATEGORI_RENKLERI: Record<string, { rozet: string; ton: string }> = {
  burslar: { rozet: 'bg-violet-100 text-violet-700', ton: 'to-violet-50' },
  programlar: { rozet: 'bg-blue-100 text-blue-700', ton: 'to-blue-50' },
  yarismalar: { rozet: 'bg-amber-100 text-amber-800', ton: 'to-amber-50' },
  'kariyer-etkinlikleri': { rozet: 'bg-emerald-100 text-emerald-700', ton: 'to-emerald-50' },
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
}> = ({ path, userId, student, onNavigate, onRequireLogin, saltOkunur = false }) => {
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
    kisiselSuzgecsiz({
      ...BOS_FIRSAT_SUZGECI,
      ...readOpportunityFilters(window.location.search),
      ...(ROTA_BASLANGICI[path] ?? {}),
    }),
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
    if (window.location.search !== sorgu) window.history.replaceState({}, '', `${path}${sorgu}`);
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

  /* Kategori dışındaki bütün süzgeçler. Şerit sayıları bunun üstünde. */
  const kategoriDisiSuzgec = React.useCallback(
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
      if (filters.bolge === 'yurtdisi' && !yurtDisiMi(item)) return false;
      if (filters.bolge === 'turkiye' && yurtDisiMi(item)) return false;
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

  /*
    DAİRE DÖNÜŞÜ — SÜZGEÇTEN AYRI DURUM

    Seçili daireye tekrar dokununca daire dönüp sayısını gösteriyor;
    süzgeç değişmiyor. Durum süzgeç imzasıyla saklanıyor: süzgeç
    değişince eski dönüş görünmüyor (lib/kure-donusu.mjs). Sayı zaten
    dairenin altında yazan gerçek sayı; bütün kayıtlar tek istekte geliyor.
  */
  const suzgecImzasi = JSON.stringify(filters);
  const [daireDurumu, setDaireDurumu] = React.useState<{ anahtar: string; imza: string } | null>(null);
  const donukDaire = donukKure(daireDurumu, suzgecImzasi);
  const daireCevir = (id: string) =>
    setDaireDurumu((durum) => kureDokunusu(durum, { anahtar: id, secili: true, imza: suzgecImzasi }).durum);

  const sayimTabani = React.useMemo(
    () => taban.filter(kategoriDisiSuzgec),
    [taban, kategoriDisiSuzgec]
  );

  /*
    ŞERİT SAYILARI GERÇEK VE LİSTEYLE AYNI TABANDAN

    Sayının tıklanınca tutmadığı bir süzgeç, kullanıcıya olmayan içerik
    vaat eder; bu projede aynı hata bir kez sayaç/liste arasında
    yaşanmıştı. Taban listenin kendi tabanı: kategori dışındaki bütün
    süzgeçler uygulanmış hâli.

    Kaydı olmayan kategori ÇİZİLMİYOR — tıklayınca boş sonuç veren bir
    daire, az seçenek görmekten daha çok güven kaybettiriyor.
  */
  const kategoriSayimlari = React.useMemo(() => {
    const sayim: Record<string, number> = {};
    for (const item of sayimTabani) {
      const kategori = firsatKategorisi(item.opportunityType);
      sayim[kategori] = (sayim[kategori] || 0) + 1;
    }
    return sayim;
  }, [sayimTabani]);

  const seritKategorileri = React.useMemo(
    () =>
      (FIRSAT_KATEGORILERI as string[])
        .map((id) => ({
          id,
          etiket: KATEGORI_ETIKETLERI[id] as string,
          adet: kategoriSayimlari[id] ?? 0,
        }))
        .filter((kategori) => kategori.adet > 0),
    [kategoriSayimlari]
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

  /*
    SAĞ SÜTUN SAYAÇLARI — EKRANDAKİ LİSTEDEN TÜRÜYOR

    Kaynak `filtered`: kullanıcı bir süzgeç açtığında sayılar gördüğü
    listeyi anlatıyor, arkadaki katalogu değil. İlanlar'daki kural aynı
    (MatchedInternshipsView, sağ sütun). İkinci bir sorgu atılmıyor —
    sayı zaten yüklü olan diziden çıkıyor, ayrı bir sorgu liste ile
    sayacın ayrışabileceği ikinci bir gerçek üretirdi.

    Fırsat sayısı için ek bir "açık mı" denetimi YOK, çünkü gerekmiyor:
    ana liste sorgusu zaten yayında VE son başvurusu geçmemiş kayıtları
    getiriyor (lib/opportunities.ts · fetchOpportunities). Arşiv açıkken
    şerit hiç çizilmiyor; orada "Açık fırsat" yazmak, süresi dolmuş
    kayıtları açık göstermek olurdu.

    ÜLKE YALNIZCA BİLİNENLERDEN: `countries` kayıtların bir kısmında boş.
    Boş alan ne "Türkiye" sayılıyor ne de bir ülke olarak sayılıyor —
    sayı ülkesi YAZAN kayıtlardan türüyor, eksik veri tahmin edilmiyor.
    Ayrıştırma küçük harfe indirgenerek yapılıyor: aynı ülkenin iki farklı
    yazımı tek ülke.
  */
  const sayaclar = React.useMemo(() => {
    const kurumlar = new Set<string>();
    const ulkeler = new Set<string>();
    for (const item of filtered) {
      const kurum = kucult(item.organizationName).trim();
      if (kurum) kurumlar.add(kurum);
      for (const ham of item.countries) {
        const ulke = kucult(ham).trim();
        if (ulke) ulkeler.add(ulke);
      }
    }
    return { firsat: filtered.length, kurum: kurumlar.size, ulke: ulkeler.size };
  }, [filtered]);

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

  /*
    KATALOG SAYILARI — ÜST KARTTAKİ KISAYOLLAR VE DÖRTLÜ SAYAÇ

    Açık kataloğun kategori dağılımı (süzgeçten bağımsız): sayaç "bu sitede
    kaç burs var" sorusunu cevaplıyor. Kaydı olmayan kategori ne kısayolda
    ne sayaçta çiziliyor — tıklayınca boş liste veren bir düğme güven
    kaybettiriyor (şeritteki kuralın aynısı).
  */
  const katalogKategorileri = React.useMemo(() => {
    const sayim: Record<string, number> = {};
    for (const item of items) {
      const kategori = firsatKategorisi(item.opportunityType);
      sayim[kategori] = (sayim[kategori] || 0) + 1;
    }
    return (FIRSAT_KATEGORILERI as string[])
      .map((id) => ({ id, adet: sayim[id] ?? 0 }))
      .filter((kategori) => kategori.adet > 0);
  }, [items]);

  /*
    ÖNE ÇIKANLAR EKRANDAKİ LİSTEDEN

    Şerit `filtered` üstünden seçiliyor: Burslar seçiliyken şeritte yarışma
    durmuyor. Arama yazılıyken ve arşivde şerit yok — orada kullanıcı belirli
    bir şey arıyor. Seçim kuralı lib/one-cikan-firsatlar.
  */
  const oneCikanlar = React.useMemo(
    () => (filters.query || filters.arsiv ? [] : (oneCikanFirsatlar(filtered) as Opportunity[])),
    [filtered, filters.query, filters.arsiv],
  );
  const listeyeKaydir = () =>
    document.getElementById('firsat-listesi')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const temizle = () => setFilters({ ...BOS_FIRSAT_SUZGECI, arsiv: filters.arsiv });

  /*
    'kapali' bir EKRAN durumu değil, "daha sorulmadı" demek: süzgeç yeni
    açıldığı karede istek henüz yola çıkmamış oluyor. Onu 'loading'
    saymazsak o tek karede "Arşivde kayıt yok" yazardı — elimizde cevap
    yokken yokluk iddia etmek, bu ekranın kaçındığı şeyin ta kendisi.
  */
  const listeDurumu = filters.arsiv ? (arsivDurumu === 'kapali' ? 'loading' : arsivDurumu) : state;

  const suzgecler = (
    <Suzgecler
      filters={filters}
      set={set}
      temizle={temizle}
      aktifSuzgecSayisi={aktifSuzgecSayisi}
      kaynakSayimlari={kaynakSayimlari}
      modVar={modVar}
      banaUygunVar={!saltOkunur && hazirSayisi > 0}
      kaydedilenVar={!saltOkunur && Boolean(userId)}
    />
  );

  return (
    <main
      className={`w-full ${SAYFA_GENISLIGI} mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 pt-0 sm:pt-3 pb-[calc(120px+env(safe-area-inset-bottom))] lg:pb-10`}
    >
      {/*
        Telefonda satır boşluğu SIFIR: başlık `sr-only` olunca ızgaranın
        ilk satırı boş kalıyor ve `gap-4` onu 16 piksellik bir bant
        olarak gösteriyordu. `sm:` üstünde boşluk duruyor — orada iki
        sütun yan yana ve aralarında nefes payı gerekiyor.
      */}
      <div className={`grid grid-cols-1 items-start gap-0 sm:gap-6 lg:grid-cols-12 ${YUZEY.kolon}`}>
        {/* --------------------------------- sol: başlık, arama, süzgeçler */}
        {/*
          Sol sütun telefonda YER KAPLAMIYOR: başlık `sr-only` olunca
          çizecek bir şey kalmıyor ama sütun yine de satır açıyordu.
          `contents` kabı düzenden çıkarıyor; `lg:block` ile geniş
          ekranda sütun eskisi gibi geri geliyor. (İlanlar'daki kalıbın
          aynısı.)
        */}
        <div className="contents lg:block lg:col-span-3 lg:space-y-4 lg:sticky lg:top-4">

          {/*
            TELEFONDA ARAMA VE SÜZGEÇ ÜST ÇUBUKTA (lib/sayfa-aramasi).
            Durum burada kaldı; üst çubuk yalnız bir tutamak alıyor.
          */}

          <div className="hidden lg:block">{suzgecler}</div>

          {/*
            SAYFA BAŞLIĞI ORTA SÜTUNDAKİ BAŞLIK KARTINDA (2 Kasım 2026).
            Burada yalnız ekran okuyucuya açık bir h1 vardı; görünür kart
            gelince ikinci bir h1 olmasın diye kaldırıldı.
          */}

          {/*
            AYIRICI KALDIRILDI.

            "Kontroller bitti, liste başlıyor" demek için konmuştu. O
            kontroller — arama kutusu ve süzgeç düğmesi — telefonda üst
            çubuğa taşındı; ayıracak bir şey kalmadı. Geriye yalnız
            üst çubuğun altında duran ince bir çizgi kalıyordu.
          */}
        </div>

        {/* ------------------------------------------- orta: kart akışı --- */}
        <div className="min-w-0 lg:col-span-6">
          {/*
            BAŞLIK VE ŞERİTLER KENDİ RİTMİNDE

            Sütunun tamamı `space-y-4` idi ve liste de o ritmin bir
            üyesiydi: ilk karta 16 piksel üst boşluk düşüyordu, sonraki
            kartların arasında ise boşluk değil 1 pikselik çizgi vardı.
            Ölçüldü (375 px): şerit alt çizgisinden ilk kartın kurum
            satırına 43 piksel, sonrakilerde 27.

            Boşluk `space-y` ile MARGIN olarak veriliyordu; listeye
            `padding-top: 0` demek onu götürmüyor. Bu yüzden ritim
            bölündü: başlık ve şeritler kendi `space-y-4` kabında,
            liste onun dışında ve kendi üst boşluğunu açıkça veriyor
            (ui/tokens · LISTE_BLOGU). Negatif kenar boşluğu yok;
            listeye düşen bir margin de yok.
          */}
          <div className="space-y-4">
          {/*
            BAŞLIK KARTI — İLANLAR SAYFASIYLA AYNI (2 Kasım 2026, kullanıcı
            isteği). Sınıflar MatchedInternshipsView'daki kartın aynısı:
            telefonda düz başlık ve açıklama, geniş ekranda (`lg:`) açık
            mavi tonlu kart ve sağda simge. Simge süs (`aria-hidden`).
            Başlık rotaya göre (ROTA_BASLIGI); açıklama sayfanın meta
            açıklamasıyla aynı.
          */}
          <section className="relative mt-3 overflow-hidden rounded-2xl bg-gradient-to-br from-blue-900 via-blue-700 to-blue-500 p-4 text-white shadow-lg shadow-blue-900/15 sm:mt-0 sm:p-6">
            <span aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
            <span aria-hidden className="pointer-events-none absolute -bottom-16 left-1/3 h-36 w-36 rounded-full bg-sky-300/20" />
            {/*
              İLLÜSTRASYON SÜS (`aria-hidden`): kep ve kitaplar. Başlık ile
              kısayolların arasında, alt köşede; dar ekranda (< 360 px) yer
              kalmadığı için çizilmiyor.
            */}
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-3 right-[7.25rem] h-16 w-16 max-[359px]:hidden sm:bottom-auto sm:right-44 sm:top-1/2 sm:h-24 sm:w-24 sm:-translate-y-1/2"
            >
              <span className="absolute bottom-0 left-0 h-3 w-full rounded-md bg-blue-100 shadow-md sm:h-4" />
              <span className="absolute bottom-3 left-1 h-3 w-[90%] rounded-md bg-white shadow-md sm:bottom-4 sm:h-4" />
              <GraduationCap className="absolute -top-1 left-0 h-full w-full text-white drop-shadow-lg" strokeWidth={1.4} />
              <span className="absolute right-1 top-1/2 h-4 w-1 rounded-full bg-amber-300 sm:h-6" />
            </div>
            <div className="relative flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="max-w-[10.5rem] text-[21px] font-extrabold leading-[1.15] tracking-tight sm:max-w-xs sm:text-[28px]">
                  {ROTA_BASLIGI[path] ?? 'Burs, program ve kariyer fırsatlarını keşfet.'}
                </h1>
                <p className="mt-2 max-w-[9.5rem] text-xs leading-4 text-blue-50 sm:max-w-xs sm:text-sm sm:leading-5">
                  Burslar, öğrenci programları, yarışmalar ve daha fazlası tek yerde.
                </p>
              </div>
              {/*
                KISAYOLLAR — haplarla AYNI durum (`filters.kategori`). Kaydı
                olmayan kategori çizilmiyor (katalogKategorileri).
              */}
              {katalogKategorileri.length > 0 && (
                <ul className="relative flex w-[6.5rem] shrink-0 flex-col gap-1.5 sm:w-32">
                  {katalogKategorileri.map(({ id }) => {
                    const Ikon = KATEGORI_IKONLARI[id] ?? Layers;
                    const secili = filters.kategori === id;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          aria-pressed={secili}
                          onClick={() => set({ kategori: secili ? '' : id, kaynak: '' })}
                          className={`flex min-h-10 w-full cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-left text-xs font-semibold shadow-sm transition-colors sm:text-sm ${ODAK_HALKASI} ${
                            secili ? 'bg-slate-900 text-white' : 'bg-white/95 text-slate-800 hover:bg-white'
                          }`}
                        >
                          <Ikon className={`h-4 w-4 shrink-0 ${secili ? 'text-white' : 'text-blue-700'}`} />
                          <span className="truncate">{KATEGORI_TEKIL_ADLARI[id]}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          {/*
            KATALOG SAYACI — her kategori için açık kayıt sayısı. Yüklenirken
            iskelet: "0" ile "henüz bilmiyoruz" aynı cümle değil. Arşivde yok
            (sayılar açık kataloğu anlatıyor).
          */}
          {!filters.arsiv && state === 'loading' ? (
            <div role="status" aria-label="Kategori sayıları yükleniyor" className="grid grid-cols-3 gap-2 rounded-2xl border border-gray-200 bg-white p-3">
              {[1, 2, 3].map((x) => (
                <div key={x} aria-hidden className="mx-auto h-16 w-16 rounded-lg bg-gray-100 animate-pulse" />
              ))}
            </div>
          ) : !filters.arsiv && state === 'ready' && katalogKategorileri.length > 0 ? (
            <ul
              className="grid divide-x divide-gray-100 rounded-2xl border border-gray-200 bg-white py-3 shadow-xs"
              style={{ gridTemplateColumns: `repeat(${katalogKategorileri.length}, minmax(0, 1fr))` }}
            >
              {katalogKategorileri.map(({ id, adet }) => {
                const Ikon = KATEGORI_IKONLARI[id] ?? Layers;
                return (
                  <li key={id} className="flex min-w-0 flex-col items-center px-1 text-center">
                    <Ikon aria-hidden className="h-5 w-5 text-blue-600" />
                    <span className="mt-1 text-xl font-extrabold leading-6 text-slate-900 tabular-nums">
                      {adet.toLocaleString('tr-TR')}
                    </span>
                    <span className="truncate text-xs font-medium text-gray-600">{KATEGORI_TEKIL_ADLARI[id]}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {/*
            LİSTE/TAKVİM GEÇİŞİ KALDIRILDI

            Listenin üstünde iki sekmelik bir hap duruyordu. Takvim aynı
            kayıtları ay ay diziyordu — ikinci bir görünüm, ikinci bir
            zihinsel model; üstelik sekme kendi satırını ve altındaki 16
            pikseli kaplıyor, başlığı ve kartları o kadar aşağı itiyordu.

            Sayfa artık her zaman liste. Eski bağlantılar kırılmıyor:
            `?gorunum=takvim` ve `/firsat-takvimi` adresleri açılıyor ama
            görünüm anahtarı olarak değerlendirilmiyor — ikisi de listeyi
            gösteriyor (alan modelinden `takvim` süzgeci kalktı, tanınmayan
            parametre sessizce düşüyor).

            Takvimin asıl işini kart zaten yapıyor: "Son başvuru" alanı ve
            gerçekten yaklaşan tarihte yanan "Son 3 gün" rozeti.
          */}

          {/*
            ARŞİV ŞERİDİ — TARAFSIZ

            "Kaçırdın" demiyor: geçen yılın takvimi gelecek yılın tahmini
            için işe yarıyor. Kartlarda başvuru düğmesi yok.
          */}
          {filters.arsiv && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
              <p className="text-xs font-semibold text-gray-700">
                Süresi dolan fırsatları görüyorsun. Başvuru dönemleri kapandı.
              </p>
              <button
                type="button"
                onClick={() => set({ arsiv: false })}
                className={`shrink-0 cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
              >
                Açık fırsatlara dön
              </button>
            </div>
          )}

          {listeDurumu === 'ready' && (
            /*
              LİSTE BAŞLIĞI YALNIZ EKRAN OKUYUCUDA — her genişlikte
              (kullanıcı isteği, 16 Eylül 2026). Küre şeridinin üstünde yazı
              durmuyor; sayı dönen kürede. Listenin adı ve sayısı ekran
              okuyucuya söylenmeye devam ediyor.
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
            ŞERİDİN YERİ YÜKLENİRKEN DE DURUYOR (22 Aralık 2026): şerit sonradan
            gelince arama kutusu ve kartlar 85 px iniyordu (390'da CLS 0,26).
          */}
          {listeDurumu === 'loading' && (
            <div aria-hidden data-iskelet="kategori-seridi" className={SERIT.kabuk}>
              <div className={`${SERIT.ic} flex gap-2 overflow-hidden`}>
                {[1, 2, 3, 4].map((x) => (
                  <span key={x} className="flex h-11 shrink-0 items-center">
                    <span className="h-9 w-24 animate-pulse rounded-full bg-gray-100" />
                  </span>
                ))}
              </div>
            </div>
          )}

          {listeDurumu === 'ready' && (
            <KonuSeridi
              konular={seritKategorileri}
              secili={filters.kategori}
              toplam={sayimTabani.length}
              onSec={(kategori) =>
                set({
                  kategori,
                  kaynak: kategori === 'burslar' ? filters.kaynak : '',
                })
              }
              onTumu={() => set({ kategori: '', kaynak: '' })}
              birim="fırsat"
              ikonlar={KATEGORI_IKONLARI}
              varsayilanIkon={Layers}
              tumuEtiketi="Tüm kategoriler"
              ikonGoster
              tumuIkonu={LayoutGrid}
              kisaEtiketler={KATEGORI_KISA_ADLARI}
              donuk={donukDaire}
              onCevir={daireCevir}
              donukSayi={filtered.length}
            />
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

          {/* Öne çıkanlar (264 px) ve sayı satırı (40 px) da yerini baştan alıyor; aramada ve arşivde öne çıkanlar yok. */}
          {listeDurumu === 'loading' && (
            <>
              {!filters.query && !filters.arsiv && (
                <div aria-hidden className="h-66 animate-pulse rounded-2xl bg-gray-100" />
              )}
              <div aria-hidden className="h-10 w-28 animate-pulse rounded-xl bg-gray-100" />
            </>
          )}
          {listeDurumu === 'ready' && oneCikanlar.length > 0 && (
            <OneCikanSeridi items={oneCikanlar} onNavigate={onNavigate} onTumu={listeyeKaydir} />
          )}

          {listeDurumu === 'ready' && filtered.length > 0 && (
            <div id="firsat-listesi" className="flex scroll-mt-20 items-center justify-between gap-3">
              <p aria-hidden className="text-sm font-semibold text-slate-900">
                {filtered.length.toLocaleString('tr-TR')} fırsat
              </p>
              <label className="relative inline-flex items-center">
                <span className="sr-only">Sıralama</span>
                <ArrowUpDown aria-hidden className="pointer-events-none absolute left-3 h-4 w-4 text-gray-500" />
                <select
                  value={filters.siralama}
                  onChange={(e) => set({ siralama: e.target.value as typeof filters.siralama })}
                  className={`h-10 cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white pl-9 pr-8 text-sm font-semibold text-slate-800 shadow-xs ${ODAK_HALKASI}`}
                >
                  <option value="">Varsayılan</option>
                  <option value="yeni">En yeni</option>
                  <option value="son-tarih">Son başvuru</option>
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 h-4 w-4 text-gray-500" />
              </label>
            </div>
          )}

          </div>

          {/*
            LİSTE, SÜTUNUN `space-y-4` RİTMİNDEN ÇIKIYOR

            Kartlar o ritmin bir üyesiydi ve ilk karta 16 piksel üst boşluk
            düşüyordu; sonraki kartların arasında ise boşluk değil 1
            pikselik çizgi var. Şeridin alt çizgisi zaten ilk kartın
            ayırıcısı — İlanlar'daki kalıbın aynısı (ui/tokens ·
            LISTE_BLOGU).
          */}
          <div className={LISTE_BLOGU}>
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
            /*
              TELEFONDA TEK SÜTUN

              İki sütundu: 375 piksellik ekranda karta 174 piksel
              kalıyordu ve kartın yarısı — kime uygun olduğu, tutarın
              dönemi, şart notu — oraya sığmadığı için `hidden sm:block`
              ile gizleniyordu. Yani telefon kullanıcısı en az bilgiyi
              gören kullanıcıydı.

              Tek sütun ve tam genişlik: aynı kart artık bütün alanlarını
              gösteriyor. `sm:` üstünde iki, `lg:` üstünde üç sütun —
              masaüstü düzeni değişmedi.

              KENARA YASLI DEĞİL (13 Ekim 2026): kap telefonda
              `YUZEY.kap` (`-mx-4`) ile ekran kenarına yaslanıyordu;
              fırsat kartı da ilan kartı gibi yuvarlak köşeli ve
              kenarlıklı olduğu için köşeleri ekran kenarında kesik
              görünüyordu. Kartlar artık sayfanın 16 px yan boşluğunda;
              kart tasarımı değişmedi.
            */
            <div className="flex flex-col gap-1.5 sm:gap-3">
              {filtered.map((item: Opportunity) => (
                <Card
                  key={item.id}
                  item={item}
                  arsivde={filters.arsiv}
                  girisGerekli={!userId}
                  onRequireLogin={onRequireLogin}
                  onNavigate={onNavigate}
                  fit={student && !profilEksik ? opportunityFit(item, student) : null}
                  kayitli={saved.includes(item.id)}
                  onKaydet={filters.arsiv || saltOkunur ? undefined : () => kaydiDegistir(item)}
                />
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
        </div>

        {/* ------------------------------------------ sağ: yardımcı sütun --- */}
        <div className="hidden lg:block lg:col-span-3 space-y-4 lg:sticky lg:top-4">
          {/*
            SAYAÇ ŞERİDİ — VERİ GELDİYSE, SIFIRLA DEĞİL

            Yükleme sırasında sayı yerine iskelet çiziliyor: "0 açık
            fırsat" ile "henüz yüklenmedi" aynı cümle değil ve sıfır
            yazmak elimizde olmayan bir cevabı iddia etmek olurdu.

            Hata, yetkisiz ve boş sonuçta şerit HİÇ çizilmiyor: üçünün
            de cümlesi sol sütunda zaten yazıyor, yanına "0 / 0 / 0"
            koymak aynı şeyi daha az doğru söylemek olurdu. Arşiv
            görünümünde de yok — etiket "Açık fırsat" ve arşivdekiler
            açık değil.

            Kart kabı ve ölçüler İlanlar'daki şeridin birebir aynısı;
            ikinci bir görünüm türetilmedi. (10 Ekim 2026: İlanlar'daki şerit
            simgeli tasarıma geçince bu da birlikte geçti — kural aynı.)
          */}
          {!filters.arsiv && listeDurumu === 'loading' ? (
            <div
              role="status"
              aria-label="Fırsat sayıları yükleniyor"
              className="grid grid-cols-3 divide-x divide-gray-100 bg-white rounded-2xl border border-gray-200 py-4 shadow-xs"
            >
              {[1, 2, 3].map((x) => (
                <div key={x} aria-hidden className="flex min-w-0 flex-col items-center px-2">
                  <div className="mb-2 h-9 w-9 rounded-xl bg-gray-100 animate-pulse" />
                  <div className="mx-auto h-7 w-10 rounded bg-gray-100 animate-pulse" />
                  <div className="mx-auto mt-1 h-3 w-14 rounded bg-gray-100 animate-pulse" />
                </div>
              ))}
            </div>
          ) : !filters.arsiv && listeDurumu === 'ready' && sayaclar.firsat > 0 ? (
            <div className="grid grid-cols-3 divide-x divide-gray-100 bg-white rounded-2xl border border-gray-200 py-4 shadow-xs">
              {[
                { etiket: 'Açık fırsat', deger: String(sayaclar.firsat), ikon: Sparkles },
                { etiket: 'Kurum', deger: String(sayaclar.kurum), ikon: Building2 },
                { etiket: 'Ülke', deger: String(sayaclar.ulke), ikon: Globe2 },
              ].map((kutu) => (
                <div key={kutu.etiket} className="flex min-w-0 flex-col items-center px-2 text-center">
                  <span aria-hidden className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <kutu.ikon className="h-[18px] w-[18px]" />
                  </span>
                  <p className="text-[28px] font-black text-gray-900 tabular-nums leading-none">
                    {kutu.deger}
                  </p>
                  <p className="text-xs font-medium text-gray-500 mt-1.5 truncate">
                    {kutu.etiket}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          <aside className="rounded-2xl border border-gray-200 bg-white p-4 space-y-2">
            <p className="text-sm font-bold text-gray-900">Fırsatları nasıl seçiyoruz</p>
            <p className="text-xs text-gray-600 leading-relaxed">
              Her kaydın resmî kaynağı doğrulanıyor; kurumun kendi sayfasında görmediğimiz hiçbir
              burs, program veya yarışma listeye girmiyor. Tutar ve son başvuru tarihi her yıl
              değiştiği için uydurmuyoruz — yalnızca resmî kaynakta açıkça yazan tutarı, ait olduğu
              dönemle birlikte gösteriyoruz.
            </p>
          </aside>
        </div>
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
            className="w-full max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-4 space-y-3"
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
            {suzgecler}
            <button
              type="button"
              onClick={() => setPanelAcik(false)}
              className={`min-h-11 w-full rounded-xl bg-blue-600 text-sm font-bold text-white cursor-pointer ${ODAK_HALKASI}`}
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
  kaynakSayimlari: { kyk: number; diger: number };
  /** Listede `event_mode` dolu kayıt var mı; yoksa katılım süzgeci çizilmiyor. */
  modVar: boolean;
  /** Doğrulanmış kısıtı olan kayıt var mı; yoksa "Bana uygun" çizilmiyor. */
  banaUygunVar: boolean;
  kaydedilenVar: boolean;
}> = ({
  filters,
  set,
  temizle,
  aktifSuzgecSayisi,
  kaynakSayimlari,
  modVar,
  banaUygunVar,
  kaydedilenVar,
}) => (
  <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
    <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3">
      <SlidersHorizontal className="h-4 w-4 shrink-0 text-gray-500" aria-hidden />
      <span className="text-sm font-bold text-gray-900">Filtreler</span>
      {aktifSuzgecSayisi > 0 && (
        <>
          <span className="shrink-0 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white">
            {aktifSuzgecSayisi}
          </span>
          <button
            type="button"
            onClick={temizle}
            className={`ml-auto shrink-0 cursor-pointer rounded-lg px-1 text-xs font-bold text-blue-600 hover:underline ${ODAK_HALKASI}`}
          >
            Temizle
          </button>
        </>
      )}
    </div>

    <div className="divide-y divide-gray-100">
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

      {/*
        KAYNAK YALNIZCA BURSLARDA

        KYK ayrı bir kategori değil, Burslar'ın içindeki bir kurum. Şerit
        Burslar'da değilken bu blok çizilmiyor: yarışmalar listesinde
        "KYK / Diğer kurumlar" seçeneği sunmak anlamsız olurdu.
      */}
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

      <FiltreBlogu baslik="Son başvuru tarihi">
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

      <FiltreBlogu baslik="Sıralama">
        <div className="space-y-0.5">
          <SecenekSatiri
            tip="radio"
            etiket="Varsayılan"
            secili={filters.siralama === ''}
            onChange={() => set({ siralama: '' })}
          />
          <SecenekSatiri
            tip="radio"
            etiket="Son başvuru tarihi"
            secili={filters.siralama === 'son-tarih'}
            onChange={() => set({ siralama: 'son-tarih' })}
          />
          <SecenekSatiri
            tip="radio"
            etiket="Yeni eklenen"
            secili={filters.siralama === 'yeni'}
            onChange={() => set({ siralama: 'yeni' })}
          />
        </div>
      </FiltreBlogu>

      <FiltreBlogu baslik="Ayrıca göster">
        <SecenekSatiri
          tip="checkbox"
          etiket="Süresi dolanlar"
          secili={filters.arsiv}
          onChange={() => set({ arsiv: !filters.arsiv })}
        />
      </FiltreBlogu>
    </div>
  </section>
);

/*
  ÖNE ÇIKAN FIRSATLAR (tasarım, 17 Aralık 2026)

  Seçim lib/one-cikan-firsatlar'da: logosu olan ve kaynağı doğrulanmış
  kayıtlar, son tarihi yakın olan önce; en az 3 yoksa şerit hiç
  çizilmiyor. Kart tek bir bağlantı (`<a>`), altındaki noktalar yalnız
  görünüm (`aria-hidden`): kaydırma konumunu gösteriyor.
*/
const OneCikanSeridi: React.FC<{
  items: Opportunity[];
  onNavigate: (p: string) => void;
  onTumu: () => void;
}> = ({ items, onNavigate, onTumu }) => {
  const kapRef = React.useRef<HTMLDivElement>(null);
  const [etkin, setEtkin] = React.useState(0);
  const kaydirildi = () => {
    const kap = kapRef.current;
    if (!kap || !kap.firstElementChild) return;
    const adim = (kap.firstElementChild as HTMLElement).offsetWidth + 12;
    setEtkin(Math.min(items.length - 1, Math.max(0, Math.round(kap.scrollLeft / adim))));
  };
  return (
    <section aria-labelledby="one-cikan-baslik" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="one-cikan-baslik" className="flex items-center gap-1.5 text-base font-bold text-slate-900">
          <Zap aria-hidden className="h-5 w-5 fill-amber-400 text-amber-500" />
          Öne Çıkan Fırsatlar
        </h2>
        <button
          type="button"
          onClick={onTumu}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg text-sm font-semibold text-blue-700 hover:underline ${ODAK_HALKASI}`}
        >
          Tümünü Gör
          <ArrowRight aria-hidden className="h-4 w-4" />
        </button>
      </div>
      <div
        ref={kapRef}
        onScroll={kaydirildi}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
      >
        {items.map((item) => {
          const kategori = firsatKategorisi(item.opportunityType);
          const renk = KATEGORI_RENKLERI[kategori] ?? { rozet: 'bg-gray-100 text-gray-700', ton: 'to-gray-50' };
          const yol = `/firsatlar/${item.slug}`;
          return (
            <a
              key={item.id}
              href={yol}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onNavigate(yol);
              }}
              className={`flex w-[15.5rem] shrink-0 snap-start flex-col rounded-2xl border border-gray-200 bg-gradient-to-br from-white ${renk.ton} p-4 transition-colors hover:border-gray-300 ${ODAK_HALKASI}`}
            >
              <div className="flex items-start justify-between gap-2">
                <ListingLogo
                  name={item.organizationName}
                  logoUrl={item.organizationLogoUrl}
                  className="!h-14 !w-14 !rounded-xl !p-1.5 !text-lg"
                />
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold leading-4 ${renk.rozet}`}>
                  {KATEGORI_TEKIL_ADLARI[kategori] ?? opportunityTypeLabel(item.opportunityType)}
                </span>
              </div>
              <p className="mt-3 line-clamp-2 text-sm font-semibold leading-5 text-slate-900">{item.title}</p>
              <p className="mt-1 truncate text-xs text-gray-600">{item.organizationName}</p>
              <p className="mt-auto flex items-center gap-1.5 pt-2 text-xs text-gray-600">
                <CalendarDays aria-hidden className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                {item.applicationDeadline ? (
                  <span>
                    Son başvuru: <strong className="font-semibold text-gray-800">{kisaTarih(item.applicationDeadline)}</strong>
                  </span>
                ) : (
                  <span>Tarih resmî kaynakta</span>
                )}
              </p>
            </a>
          );
        })}
      </div>
      {items.length > 1 && (
        <div aria-hidden className="flex justify-center gap-1.5">
          {items.map((item, i) => (
            <span
              key={item.id}
              className={`h-1.5 rounded-full transition-all ${i === etkin ? 'w-4 bg-blue-600' : 'w-1.5 bg-gray-300'}`}
            />
          ))}
        </div>
      )}
    </section>
  );
};

/*
  FIRSAT KARTI

  Kartın söyleme sırası: kimden, bu ne, kime, nerede, ne kadar, ne zaman.
  Veri YOKSA satır hiç çizilmiyor — boş bir alan bilgi sanılıp okunuyor ve
  kartı uzatıyor.

  `export` yalnızca geliştirme fikstürü için: kart uzun başlık, tarihsiz
  kayıt, logosuz kurum gibi durumlarda tarayıcıda hiç görülmeden
  değişiyordu ve üretimde bu varyasyonların hepsi aynı anda bulunmuyor.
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
  const rozetler = firsatRozetleri(item, { fit }) as {
    id: string;
    etiket: string;
  }[];
  /*
    Telefondaki saat ikonlu satırın kaynağı. Yeni bir kural yazılmıyor:
    aynı rozet listesinden okunuyor, yani "Son 3 gün" orada hangi tarih
    hesabıyla yanıyorsa burada da onunla yanıyor.
  */
  const sonGunlerRozeti = rozetler.find((r) => r.id === 'son_gunler') ?? null;
  const detayYolu = `/firsatlar/${item.slug}`;
  const kategori = firsatKategorisi(item.opportunityType);
  const renk = KATEGORI_RENKLERI[kategori] ?? { rozet: 'bg-gray-100 text-gray-700', ton: 'to-gray-50' };
  const konum = konumMetni(item);
  const detayaGit = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(detayYolu);
  };
  /*
    KURUM ADI BAŞLIKTA TAMAMEN GEÇİYORSA ALT SATIRDA TEKRAR YOK
    ("Erciyes Organ Nakli Vakfı" / "Erciyes Organ Nakli Vakfı Bursu").
    Karşılaştırma Türkçe küçük harfe çevrilerek; adlar değiştirilmiyor.
  */
  const kurumBasliktaMi = item.title
    .toLocaleLowerCase('tr-TR')
    .includes(item.organizationName.trim().toLocaleLowerCase('tr-TR'));
  /*
    AYRINTI ÖNCE (kullanıcı kararı, 25 Eylül 2026): kart StajımVar'daki
    fırsat sayfasını açıyor. Kurumun başvuru sayfasına giden düğme — giriş
    kapısıyla birlikte — o sayfada, şartların altında (OpportunityDetailPage).

    AYRI DÜĞME YOK (son rötuş): her kartta tekrarlanan "Ayrıntıları gör"
    kalktı. Tek bağlantı başlıktaki `<a>`: gerçek bağlantı (Tab ile
    odaklanıyor, orta tuş yeni sekme) ve `after:` örtüsüyle kartın tamamı
    tıklanıyor. Kaydet örtünün üstünde (`relative z-10`) ayrı bir düğme;
    iç içe bağlantı ya da düğme yok.
  */
  return (
    <article
      className="group relative flex min-w-0 flex-col rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-gray-300 focus-within:ring-2 focus-within:ring-blue-600"
    >
      {/*
        FIRSAT KARTI — HİYERARŞİ (mobil sadeleştirme, 25 Eylül 2026)

          SOL     80 × 80 kurum logosu (ilan kartıyla aynı, 26 Eylül 2026)
          ORTA    başlık → gerekiyorsa kurum → tür (ve destek) →
                  son tarih ve aciliyet
          SAĞ ÜST kaydet
          ORTA    ... son olarak kaynak ("Resmî kaynak", yalnız doğrulandıysa)

        İlan kartıyla aynı dil ama aynı alanlara zorlanmadı. "Son 3 gün"
        kesin tarihin YANINDA, onun yerine değil.
      */}
      <div className="flex min-w-0 items-start gap-3">
        {/*
          SOL SÜTUN: kategori rozeti logonun üstünde (tasarım, 17 Aralık
          2026). Rozet tür etiketinin kaba hali (Burs, Program, Yarışma,
          Etkinlik); ince tür ve tutar başlığın altındaki satırda.
        */}
        <div className="flex shrink-0 flex-col items-center gap-1.5" title={item.organizationName}>
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold leading-4 ${renk.rozet}`}>
            {KATEGORI_TEKIL_ADLARI[kategori] ?? opportunityTypeLabel(item.opportunityType)}
          </span>
          <ListingLogo
            name={item.organizationName}
            logoUrl={item.organizationLogoUrl}
            className="!h-20 !w-20 !rounded-xl !p-2 !text-2xl"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-base font-semibold leading-[22px] text-slate-900">
            <a
              href={detayYolu}
              onClick={detayaGit}
              aria-label={`${item.title}: ${opportunityReviewLabel(item.opportunityType)}`}
              className="rounded-sm outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:text-blue-700"
            >
              {item.title}
            </a>
          </h2>
          {!kurumBasliktaMi && (
            <p className="mt-0.5 break-words text-sm leading-5 text-gray-700">{item.organizationName}</p>
          )}
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm leading-5 text-gray-600">
            <Tag aria-hidden className="h-4 w-4 shrink-0 text-gray-400" />
            <span className="min-w-0 break-words">
              {opportunityTypeLabel(item.opportunityType)}
              {tutar.kartSatiri ? ` · ${tutar.kartSatiri}` : ''}
            </span>
          </p>
          {konum && (
            <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs leading-4 text-gray-600">
              <MapPin aria-hidden className="h-4 w-4 shrink-0 text-gray-400" />
              <span className="min-w-0 truncate">{konum}</span>
            </p>
          )}
          <p className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4 text-gray-600">
            <CalendarDays aria-hidden className="h-4 w-4 shrink-0 text-gray-400" />
            {item.applicationDeadline ? (
              <span>
                {arsivde ? 'Kapandı' : 'Son başvuru'}:{' '}
                <strong className="font-semibold text-gray-800">{kisaTarih(item.applicationDeadline)}</strong>
              </span>
            ) : (
              <span className="min-w-0 flex-1">Başvuru takvimi için resmî kaynağı kontrol edin</span>
            )}
            {sonGunlerRozeti && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {sonGunlerRozeti.etiket}
              </span>
            )}
          </p>
          {/*
            ALT SATIR: solda "Resmî kaynak" (yalnız `verifiedAt` varsa),
            sağda "Detayları Gör". Ayrı bir bağlantı DEĞİL — başlıktaki
            `<a>` örtüsü kartın tamamını zaten tıklatıyor; bu yalnız
            görünen ipucu (`aria-hidden`), ekran okuyucuya ikinci kez
            söylenmiyor. Arşivde çizilmiyor.
          */}
          {(item.verifiedAt || !arsivde) && (
            <div className="mt-2.5 flex min-w-0 flex-wrap items-center justify-between gap-2">
              {item.verifiedAt ? (
                <p className="flex min-w-0 items-center gap-1.5 text-xs leading-4 text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                  <span>Resmî kaynak</span>
                </p>
              ) : (
                <span aria-hidden />
              )}
              {!arsivde && (
                <span
                  aria-hidden
                  className="ml-auto inline-flex h-8 items-center gap-1 rounded-full bg-blue-50 px-3 text-xs font-bold text-blue-700 transition-colors group-hover:bg-blue-600 group-hover:text-white"
                >
                  Detayları Gör
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          )}
        </div>
        <div className="relative z-10 -mr-2 -mt-2 shrink-0">
          {onKaydet ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onKaydet();
              }}
              aria-pressed={girisGerekli ? undefined : kayitli}
              aria-label={kaydetEtiketi}
              title={kaydetEtiketi}
              className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                kayitli ? 'text-blue-600' : 'text-slate-700 hover:bg-gray-100 hover:text-blue-600'
              }`}
            >
              <Bookmark aria-hidden className={`h-6 w-6 ${kayitli ? 'fill-blue-600' : ''}`} strokeWidth={1.75} />
            </button>
          ) : (
            <span aria-hidden className="block h-11 w-11" />
          )}
        </div>
      </div>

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

/*
  İSKELET LİSTEYLE AYNI IZGARADA

  Tek sütunlu üç gri blok çiziliyordu; liste gelince ızgara iki sütuna
  atlıyor ve sayfa zıplıyordu. İskelet artık kartların oturacağı yere
  oturuyor.
*/
const ListeIskeleti: React.FC = () => (
  <div
    role="status"
    aria-label="Fırsatlar yükleniyor"
    className="flex flex-col gap-1.5 sm:gap-3"
  >
    {[1, 2, 3, 4, 5, 6].map((x) => (
      <div key={x} aria-hidden className="h-32 rounded-xl bg-gray-100 animate-pulse" />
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
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-xs font-bold text-gray-800 hover:bg-gray-50 cursor-pointer ${ODAK_HALKASI}`}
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
