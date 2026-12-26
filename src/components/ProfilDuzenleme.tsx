import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  AtSign,
  Award,
  BadgeCheck,
  Briefcase,
  ChartNoAxesColumnIncreasing,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  FileText,
  Globe,
  GraduationCap,
  Layers,
  Lightbulb,
  Link2,
  Loader2,
  Save,
  Sparkles,
  Target,
  Upload,
  User,
} from 'lucide-react';
import type { CvGizliAlan, SkillQuiz, StudentProfile } from '../types';
import { CvAlani } from './CvAlani';
import { ODAK_HALKASI } from '../lib/renk-token';
import { HARD_SKILLS_DICTIONARY } from '../data/skillsDictionary';
import { YETENEK_GRUPLARI } from '../data/cv-secenekleri';
import { profilDolulugu } from '../lib/cv-hazirlik.mjs';
import { dunyaOkullariniYukle, useDunyaOkullari } from '../lib/dunyaOkullari';
import { degisenBolumler, taslakKirliMi, taslakOlustur, taslaktanYama } from '../lib/profil-taslagi.mjs';
import { BIRINCIL, IKINCIL } from './profil/form-siniflari';
import { FotografKimligi } from './profil/FotografKimligi';
import { CvGorunurluk } from './profil/CvGorunurluk';
import { Baglantilar, KisiselBilgiler } from './profil/KisiselBilgiler';
import { DeneyimListesi, EgitimListesi, ProjeListesi, SertifikaListesi } from './profil/KayitListeleri';
import { DilListesi, YetenekVeIlgi } from './profil/DilVeYetenek';
import { TercihAyarlari } from './profil/TercihAyarlari';
import type { BolumProps, Taslak } from './profil/ortak';
import {
  AYRILMA_SORUSU,
  kaydedilmemisAbone,
  kaydedilmemisIsaretle,
  kaydedilmemisKaydet,
  kaydedilmemisOnekVarMi,
  kaydedilmemisTemizle,
  kaydedilmemisVarMi,
} from '../lib/kaydedilmemis-degisiklik.mjs';

/**
 * PROFİLİNİ DÜZENLE — TEK TASLAK, TEK KAYDET (11 Ekim 2026, kullanıcının
 * verdiği mobil tasarım)
 *
 * Önceden her bölümün kendi "Kaydet"i vardı ve liste öğeleri eklendiği an
 * sunucuya gidiyordu. Artık:
 *
 *  · Bütün bölümler TEK bir taslağı düzenliyor (`lib/profil-taslagi.mjs`).
 *    Bölümden bölüme geçmek hiçbir değişikliği kaybettirmiyor.
 *  · Ekranın altındaki "Değişiklikleri Kaydet" taslağı doğruluyor ve
 *    değişen bölümleri TEK istekte, sunucuda TEK işlemde yazıyor
 *    (`ogrenci_profilini_kaydet`, 20261207010000). Hata olursa taslak
 *    yerinde kalıyor; düğme kaydederken kilitli (çift kayıt yok).
 *  · Kaydedilmemiş değişiklikle çıkmak isteyen soruluyor (geri tuşu,
 *    "Profili görüntüle", sekme kapatma).
 *
 * YERLEŞİM (22 Aralık 2026, kullanıcının verdiği üç sütunlu tasarım)
 *  Solda kimlik ve bölüm menüsü, ortada TEK açık bölüm, sağda tamamlanma,
 *  CV belgesi ve ipuçları. Bütün bölümler eşit: açılır kart yok.
 *  Telefonda menü açılış ekranı; bölüm menünün yerine açılıyor
 *  ("‹ Profili düzenle" ile dönülüyor). CV kartı sayfada bir kez kurulu:
 *  geniş ekranda sağda, telefonda menünün altında ve CV bölümünde.
 *
 * TAMAMLANMA yalnız temel bilgilere bakıyor (`profilDolulugu`); yetenek,
 * proje, sertifika, deneyim ve bağlantılar isteğe bağlı.
 */

export type DuzenlemeBolumu =
  | 'temel'
  | 'kisisel'
  | 'baglanti'
  | 'deneyim'
  | 'egitim'
  | 'dil'
  | 'yetenek'
  | 'proje'
  | 'sertifika'
  | 'cv'
  | 'cv-gorunurluk'
  | 'tercih'
  | 'rozet'
  | 'sosyal';

/* 'temel' ve 'cv-gorunurluk' eski bağlantıların adı; ekranda karşılığı aşağıdaki bölümler. */
type Bolum = Exclude<DuzenlemeBolumu, 'temel' | 'cv-gorunurluk'>;

interface Props {
  student: StudentProfile;
  /** App'teki kayıt; `false` dönerse kayıt başarısız (eski hâl geri yüklendi). */
  onUpdateProfile: (yama: Partial<StudentProfile>) => unknown;
  /** "Profili görüntüle" — kaydedilmemiş değişiklik sorusu bu bileşende. */
  onGeri: () => void;
  /** Açılışta açık bölüm (sayfanın başka yerinden gelinen bağlantı). */
  acilisBolumu?: DuzenlemeBolumu | null;
  /** Açılışta odaklanacak alanın kimliği (ör. 'universite'). */
  odakAlani?: string | null;
  /** Üstteki fotoğraf kartı (sosyal profilin fotoğraf parçası). */
  fotografKarti?: React.ReactNode;
  /** Profil fotoğrafı var mı (sosyal profildeki yol ya da eski adres) — tamamlanma için. */
  fotografVar?: boolean;
  /** Fotoğraf yüklemeyi açar (tamamlanma kartındaki "profil fotoğrafı ekle"). */
  onFotografEkle?: () => void;
  /** Sosyal profil satırının içeriği: kapak, kullanıcı adı, görünen ad, biyografi. */
  sosyalProfilDuzenleme?: React.ReactNode;
  /** "Profilimden CV oluştur": profildeki bilgilerle yazdırılabilir CV. */
  onCvOlustur?: () => void;
  quizzes?: SkillQuiz[];
  onStartQuiz?: (quiz: SkillQuiz) => void;
  /**
   * Hesabımı sil (20270114010000). Kullanıcı kararı: menüde değil, bu
   * sayfanın en dibinde soluk bir yazı bağlantısı — aranınca bulunuyor,
   * gezinirken göze batmıyor.
   */
  onHesabiSil?: () => void;
}

/* ------------------------------------------------------------------ */

const BOLUM_BILGISI: Record<Bolum, { baslik: string; aciklama: string; ikon: React.ReactNode }> = {
  kisisel: { baslik: 'Kişisel Bilgiler', aciklama: 'Temel iletişim ve tanıtım bilgilerin.', ikon: <User /> },
  egitim: { baslik: 'Eğitim', aciklama: 'Okulların ve programların. Okul adı CV’de yalnız Eğitim bölümünde yazar.', ikon: <GraduationCap /> },
  deneyim: {
    baslik: 'Deneyim',
    aciklama: 'İş, staj ve gönüllü çalışmaların. İsteğe bağlı; CV’de en yeniden eskiye sıralanır.',
    ikon: <Briefcase />,
  },
  dil: { baslik: 'Diller', aciklama: 'Bildiğin diller ve seviyeleri.', ikon: <Globe /> },
  yetenek: { baslik: 'Yetenekler', aciklama: 'Yeteneklerin ve ilgi alanların. İsteğe bağlı.', ikon: <ChartNoAxesColumnIncreasing /> },
  proje: { baslik: 'Projeler', aciklama: 'Okulda ya da kendi başına yaptığın işler. İsteğe bağlı.', ikon: <Layers /> },
  sertifika: { baslik: 'Sertifikalar', aciklama: 'Aldığın eğitim ve sertifikalar. İsteğe bağlı.', ikon: <Award /> },
  cv: { baslik: 'CV', aciklama: 'Profilinden oluşturulan CV’nin içeriği.', ikon: <FileText /> },
  baglanti: { baslik: 'Bağlantılar', aciklama: 'İsteğe bağlı. Boş bağlantı CV’de görünmez.', ikon: <Link2 /> },
  tercih: { baslik: 'Tercihler', aciklama: 'Hedef pozisyon ve şehir; eşleşmeler buna göre.', ikon: <Target /> },
  rozet: { baslik: 'Testler', aciklama: 'İstersen kısa testlerle yeteneğini doğrula.', ikon: <BadgeCheck /> },
  sosyal: { baslik: 'Sosyal Profil', aciklama: 'Kullanıcı adı, görünen ad, biyografi ve kapak.', ikon: <AtSign /> },
};
const BOLUMLER = Object.keys(BOLUM_BILGISI) as Bolum[];

const bolumeCevir = (b: DuzenlemeBolumu | null): Bolum | null =>
  b === 'temel' ? 'kisisel' : b === 'cv-gorunurluk' ? 'cv' : b;

/* Taslak bölümü → ekrandaki yer (değişiklik ve hata işaretleri için). */
const TASLAK_YERI: Record<string, Bolum> = {
  kisisel: 'kisisel',
  baglanti: 'baglanti',
  egitimler: 'egitim',
  deneyimler: 'deneyim',
  diller: 'dil',
  yetenekler: 'yetenek',
  ilgiler: 'yetenek',
  projeler: 'proje',
  sertifikalar: 'sertifika',
  cvGizli: 'cv',
  tercih: 'tercih',
};

/*
  Tamamlanma maddelerinin adı. `profilDolulugu` etiketleri "şehrini seç"
  gibi yapılacak iş; tamamlanmış maddenin yanında yanlış okunurdu. Hangi
  madde var ve tamam mı, yine yalnız `profilDolulugu`dan geliyor.
*/
const ADIM_ADI: Record<string, string> = {
  ad: 'Ad ve soyad',
  foto: 'Profil fotoğrafı',
  sehir: 'Şehir',
  telefon: 'Telefon',
  eposta: 'E-posta',
  tanitim: 'Hakkımda',
  egitim: 'Eğitim bilgisi',
  dil: 'En az bir dil',
};

const KART = 'rounded-2xl border border-gray-200 bg-white shadow-sm';

type Isaret = 'hata' | 'degisti' | null;

/** Satırın sağındaki küçük durum işareti. */
const DurumIsareti: React.FC<{ isaret: Isaret }> = ({ isaret }) =>
  isaret === 'hata' ? (
    <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">Düzelt</span>
  ) : isaret === 'degisti' ? (
    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
      <span className="lg:sr-only">Kaydedilmedi</span>
      {/* Dar menüde sözcük bölüm adını kırpardı; ekran okuyucu yine duyuyor. */}
      <span aria-hidden className="hidden lg:inline">●</span>
    </span>
  ) : null;

/** Bölüm menüsünün satırı. Özet yalnız telefonda: geniş ekranda bölümün kendisi yanda. */
const MenuSatiri: React.FC<{
  id: Bolum;
  ozet: string;
  secili: boolean;
  onAc: (id: Bolum) => void;
  isaret?: Isaret;
}> = ({ id, ozet, secili, onAc, isaret = null }) => (
  <li>
    <button
      type="button"
      id={`satir-${id}`}
      onClick={() => onAc(id)}
      aria-current={secili ? 'true' : undefined}
      className={`relative flex w-full min-h-14 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-gray-50 lg:min-h-8.5 lg:gap-2.5 lg:py-1 ${
        secili
          ? 'lg:bg-blue-50 lg:text-blue-700 lg:before:absolute lg:before:inset-y-1 lg:before:left-0 lg:before:w-1 lg:before:rounded-full lg:before:bg-blue-600'
          : ''
      } ${ODAK_HALKASI}`}
    >
      <span
        aria-hidden
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 lg:h-6 lg:w-6 lg:bg-transparent [&>svg]:h-5 [&>svg]:w-5 ${secili ? '' : 'lg:text-gray-600'}`}
      >
        {BOLUM_BILGISI[id].ikon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold lg:text-sm">{BOLUM_BILGISI[id].baslik}</span>
        <span className="line-clamp-1 text-sm text-gray-600 lg:hidden">{ozet}</span>
      </span>
      <DurumIsareti isaret={isaret} />
      <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-gray-500 lg:hidden" />
    </button>
  </li>
);

const listeOzeti = (liste: string[], ek = 2) =>
  liste.slice(0, ek).join(', ') + (liste.length > ek ? ` +${liste.length - ek}` : '');

/* ------------------------------------------------------------------ */

export const ProfilDuzenleme: React.FC<Props> = ({
  student,
  onUpdateProfile,
  onGeri,
  acilisBolumu = null,
  odakAlani = null,
  fotografKarti,
  fotografVar,
  onFotografEkle,
  sosyalProfilDuzenleme,
  onCvOlustur,
  quizzes = [],
  onStartQuiz,
  onHesabiSil,
}) => {
  /* Açılışta istenen bölüm; null → telefonda menü, geniş ekranda Kişisel Bilgiler. */
  const ilkYer = bolumeCevir(acilisBolumu);
  const [secili, setSecili] = useState<Bolum | null>(ilkYer);

  /* ============================== TASLAK ============================== */
  /*
    `taslak === null` → ekranda kayıtlı değer. İlk yazışta taslak doğuyor;
    kayıt başarılı olunca atılıyor ve ekran yeni kayıtlı değeri gösteriyor.
    Başarısız olursa (App eski hâle döndürüyor) taslak yerinde kalıyor.
  */
  const taban = useMemo(() => taslakOlustur(student), [student]);
  const [taslak, setTaslak] = useState<Taslak | null>(null);
  const t = taslak ?? taban;
  const degistir = (f: (t: Taslak) => Taslak) => {
    setTaslak((o) => f(o ?? taban));
    if (durum === 'kaydedildi' || durum === 'hata') setDurum('bos');
  };
  const kirli = taslakKirliMi(taslak, student);

  const yetenekTuru = useMemo(() => {
    const turler = new Map(YETENEK_GRUPLARI.flatMap((g) => g.ogeler).map((o) => [o.ad.toLocaleLowerCase('tr-TR'), o.tur]));
    const programlar = new Set(HARD_SKILLS_DICTIONARY.map((h) => h.toLocaleLowerCase('tr-TR')));
    /* Hazır listede türü yazılı; değilse geniş program sözlüğündeyse program, yoksa beceri. */
    return (ad: string) => {
      const k = ad.toLocaleLowerCase('tr-TR');
      return turler.get(k) ?? (programlar.has(k) ? 'program' : 'beceri');
    };
  }, []);
  /* Listeyi okul alanı ya da kayıt indiriyor; bu ekran açıldı diye indirilmiyor. */
  const dunyaOkullari = useDunyaOkullari(false);
  const secenekler = useMemo(() => ({ yetenekTuru, dunyaOkullari }), [yetenekTuru, dunyaOkullari]);

  /* Doğrulama mesajları ilk kayıt denemesinden sonra gösteriliyor; düzeltildikçe kalkıyor. */
  const [dogrulamaAcik, setDogrulamaAcik] = useState(false);
  const hatalar = useMemo(
    () => (dogrulamaAcik && taslak ? taslaktanYama(taslak, student, secenekler).hatalar : []),
    [dogrulamaAcik, taslak, student, secenekler],
  );
  const hataHaritasi = useMemo(() => new Map(hatalar.map((h) => [h.alan, h.mesaj])), [hatalar]);
  const bolumProps: BolumProps = {
    t,
    degistir,
    hata: (alan) => hataHaritasi.get(alan),
    hataVar: (onEk) => hatalar.some((h) => h.alan.startsWith(onEk)),
  };

  const degisen = useMemo(() => new Set(degisenBolumler(taslak, student).map((k) => TASLAK_YERI[k])), [taslak, student]);
  const hataliYerler = useMemo(() => {
    const s = new Set<string>();
    for (const h of hatalar) s.add(h.bolum === 'yetenek' ? 'yetenek' : h.bolum);
    return s;
  }, [hatalar]);
  const isaret = (yer: Bolum): Isaret => (hataliYerler.has(yer) ? 'hata' : degisen.has(yer) ? 'degisti' : null);

  /* ============================== KAYIT =============================== */
  type Durum = 'bos' | 'kaydediliyor' | 'kaydedildi' | 'hata';
  const [durum, setDurum] = useState<Durum>('bos');
  const kilit = useRef(false);
  const zamanlayici = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(zamanlayici.current), []);

  const yereGit = (bolum: string, alan?: string | null) => {
    if ((BOLUMLER as string[]).includes(bolum)) bolumAc(bolum as Bolum, false);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const hedef = (alan && document.getElementById(alan)) || document.getElementById(`duzenle-${bolum}`);
        hedef?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (alan) document.getElementById(alan)?.focus({ preventScroll: true });
      }),
    );
  };

  /** Bütün değişiklikleri kaydeder. Başarılıysa true. */
  const kaydetHepsi = async (): Promise<boolean> => {
    if (kilit.current) return false;
    if (!taslak || !kirli) return true;
    let dunya = dunyaOkullari;
    if (!dunya && degisenBolumler(taslak, student).includes('egitimler')) {
      kilit.current = true;
      setDurum('kaydediliyor');
      dunya = await dunyaOkullariniYukle();
      kilit.current = false;
    }
    const { yama, hatalar: bulunan } = taslaktanYama(taslak, student, { ...secenekler, dunyaOkullari: dunya });
    setDogrulamaAcik(true);
    if (bulunan.length > 0) {
      setDurum('bos');
      yereGit(bulunan[0].bolum, bulunan[0].alan);
      return false;
    }
    if (Object.keys(yama).length === 0) {
      setDurum('bos');
      setTaslak(null);
      return true;
    }
    kilit.current = true;
    setDurum('kaydediliyor');
    let sonuc: unknown;
    try {
      sonuc = await Promise.resolve(onUpdateProfile(yama as Partial<StudentProfile>));
    } catch {
      sonuc = false;
    }
    kilit.current = false;
    if (sonuc === false) {
      setDurum('hata');
      return false;
    }
    setTaslak(null);
    setDogrulamaAcik(false);
    setDurum('kaydedildi');
    window.clearTimeout(zamanlayici.current);
    zamanlayici.current = window.setTimeout(() => setDurum((d) => (d === 'kaydedildi' ? 'bos' : d)), 3000);
    return true;
  };

  /* Tek seferlik kayıt (PDF CV yükleme): taslaktan bağımsız, dosya hemen yazılıyor. */
  const tekKayit = async (yama: Partial<StudentProfile>) => {
    let sonuc: unknown;
    try {
      sonuc = await Promise.resolve(onUpdateProfile(yama));
    } catch {
      sonuc = false;
    }
    return sonuc !== false;
  };

  /* ======================== KİRLİLİK VE GEZİNME ======================= */
  /*
    SOSYAL PROFİL FORMU kendi bileşeninde ve kendi gönderimiyle kaydediliyor;
    kirliliğini ortak kayda 'sosyal:' önekiyle yazıyor. Bu ekran ona abone.
  */
  const sosyalKirli = useSyncExternalStore(
    kaydedilmemisAbone,
    () => kaydedilmemisOnekVarMi('sosyal:'),
    () => false,
  );
  useEffect(() => {
    kaydedilmemisIsaretle('profil:taslak', kirli);
  }, [kirli]);
  useEffect(() => () => kaydedilmemisTemizle('profil:'), []);

  /* Sekme kapatma / yenileme: tarayıcının kendi sorusu. */
  useEffect(() => {
    if (!kirli && !sosyalKirli) return;
    const dur = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', dur);
    return () => window.removeEventListener('beforeunload', dur);
  }, [kirli, sosyalKirli]);

  /* Telefonun alt menüsü bu ekranda gizli; yerinde kaydet çubuğu var (index.css). */
  useEffect(() => {
    document.documentElement.setAttribute('data-profil-duzenleme', '');
    return () => document.documentElement.removeAttribute('data-profil-duzenleme');
  }, []);

  const geriDon = () => {
    if (kaydedilmemisVarMi() && !window.confirm(AYRILMA_SORUSU)) return;
    kaydedilmemisTemizle('profil:');
    onGeri();
  };

  /* Panel aç / listeye dön. Telefonda panel listenin yerine geçiyor; dönüşte kaldığın yere. */
  const listeKonumu = useRef(0);
  /*
    Kirli sosyal form sessizce sökülmüyor (kendi gönderimiyle kaydediliyor,
    taslakta karşılığı yok): önce kaydet ya da at. `hedef` atılınca gidilecek yer.
  */
  const [sosyalUyari, setSosyalUyari] = useState<{ hedef: Bolum | null } | null>(null);
  const sosyaldeKal = (hedef: Bolum | null) => {
    if (secili !== 'sosyal' || hedef === 'sosyal' || !sosyalKirli) return false;
    setSosyalUyari({ hedef });
    window.scrollTo(0, 0);
    return true;
  };
  useEffect(() => {
    if (sosyalUyari && !sosyalKirli) setSosyalUyari(null);
  }, [sosyalUyari, sosyalKirli]);

  const bolumAc = (id: Bolum, kaydir = true) => {
    if (sosyaldeKal(id)) return;
    if (secili === null) listeKonumu.current = window.scrollY;
    setSecili(id);
    if (kaydir) window.scrollTo(0, 0);
  };
  const listeyeDon = () => {
    if (sosyaldeKal(null)) return;
    const y = listeKonumu.current;
    setSecili(null);
    requestAnimationFrame(() => window.scrollTo(0, y));
  };

  /* Açılışta istenen alana odak (bir kare sonra: bölüm o an çiziliyor). */
  useEffect(() => {
    if (!ilkYer) return;
    requestAnimationFrame(() => {
      if (odakAlani) document.getElementById(odakAlani)?.focus();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* "Profilimden CV oluştur" kaydedilmemiş değişiklik varken önce kaydettiriyor: CV kayıtlı bilgiden oluşuyor. */
  const [cvSorusu, setCvSorusu] = useState(false);

  /* ============================ TAMAMLANMA =========================== */
  const doluluk = profilDolulugu(student, { fotografVar });

  /* ============================== ÖZETLER ============================= */
  const dolEgitim = t.egitimler.filter((e) => e.okul.trim()).length;
  const ozetler: Record<Bolum, string> = {
    kisisel: 'Ad soyad, hakkında, telefon, e-posta',
    baglanti:
      [t.baglanti.linkedin.trim() && 'LinkedIn', t.baglanti.portfolyo.trim() && 'Portföy', t.baglanti.github.trim() && 'GitHub']
        .filter(Boolean)
        .join(', ') || 'LinkedIn, Portföy',
    deneyim: t.deneyimler.length ? `${t.deneyimler.length} deneyim eklendi` : 'İsteğe bağlı',
    egitim: dolEgitim ? `${dolEgitim} eğitim eklendi` : 'Okulunu ekle',
    dil: t.diller.length ? listeOzeti(t.diller.map((l) => l.ad).filter(Boolean), 3) || 'Dil seç' : 'Bildiğin dilleri ekle',
    yetenek: t.yetenekler.length + t.ilgiler.length ? listeOzeti([...t.yetenekler, ...t.ilgiler], 3) : 'İsteğe bağlı · dokunarak seç',
    proje: t.projeler.length
      ? `${t.projeler.length} proje · ${listeOzeti(t.projeler.map((p) => p.baslik).filter(Boolean), 1)}`
      : 'İsteğe bağlı',
    sertifika: t.sertifikalar.length
      ? `${t.sertifikalar.length} sertifika · ${listeOzeti(t.sertifikalar.map((c) => c.ad).filter(Boolean), 1)}`
      : 'Aldığın eğitim ve sertifikalar',
    cv: 'Belgen ve CV’de görünecek bilgiler',
    tercih:
      t.tercih.hedefler.length || t.tercih.sehirler.length
        ? [listeOzeti(t.tercih.hedefler, 2), t.tercih.sehirler.join(', ')].filter(Boolean).join(' · ')
        : 'Hedef pozisyon ve şehir',
    rozet: student.earnedBadges?.length
      ? `${student.earnedBadges.length} rozet kazandın`
      : 'Kısa testlerle yeteneğini doğrula',
    sosyal: 'Kullanıcı adı, biyografi ve kapak',
  };
  /* İçeriği verilmeyen bölüm menüde de yok. */
  const menuBolumleri = BOLUMLER.filter(
    (b) => (b !== 'rozet' || quizzes.length > 0) && (b !== 'sosyal' || Boolean(sosyalProfilDuzenleme)),
  );

  /* Kimlik kartına hesap rozeti ve "Profilimi Görüntüle" (çıkış) ekleniyor; kart App'te kuruluyor. */
  const kimlikEki = (
    <>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
        <GraduationCap aria-hidden className="h-3.5 w-3.5" />
        Öğrenci Hesabı
      </span>
      <button
        type="button"
        onClick={geriDon}
        className={`inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full border border-blue-200 bg-white px-4 text-sm font-semibold text-blue-700 hover:bg-blue-50 lg:min-h-7 lg:px-2 lg:text-xs xl:px-2.5 ${ODAK_HALKASI}`}
      >
        Profilimi Görüntüle
        <ArrowUpRight aria-hidden className="h-4 w-4" />
      </button>
    </>
  );
  const ustKart = React.isValidElement(fotografKarti) ? (
    React.cloneElement(fotografKarti as React.ReactElement<{ fotografKartiEk?: React.ReactNode }>, {
      fotografKartiEk: kimlikEki,
    })
  ) : (
    <FotografKimligi ad={student.fullName} yol={null} yedekAdres={student.avatarUrl || null} ek={kimlikEki} />
  );

  /* ============================== PANEL =============================== */
  const panelBolumu: Bolum = secili ?? 'kisisel';
  const panelIcerigi = (id: Bolum) => {
    switch (id) {
      case 'kisisel':
        return <KisiselBilgiler {...bolumProps} eposta={student.email ?? ''} />;
      case 'baglanti':
        return <Baglantilar {...bolumProps} />;
      case 'deneyim':
        return <DeneyimListesi {...bolumProps} />;
      case 'egitim':
        return <EgitimListesi {...bolumProps} />;
      case 'dil':
        return <DilListesi {...bolumProps} />;
      case 'cv':
        return (
          <CvGorunurluk
            student={{ ...student, cvGizli: t.cvGizli as CvGizliAlan[] }}
            onDegis={(gizli) => degistir((o) => ({ ...o, cvGizli: gizli }))}
            fotografVar={fotografVar}
          />
        );
      case 'yetenek':
        return <YetenekVeIlgi {...bolumProps} />;
      case 'proje':
        return <ProjeListesi {...bolumProps} />;
      case 'sertifika':
        return <SertifikaListesi {...bolumProps} />;
      case 'tercih':
        return <TercihAyarlari t={t} degistir={degistir} />;
      case 'rozet':
        return (
          <div className="space-y-4">
            {(student.earnedBadges ?? []).length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {(student.earnedBadges ?? []).map((b) => (
                  <li
                    key={b}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-sm font-semibold text-emerald-900"
                  >
                    <CheckCircle2 aria-hidden className="h-4 w-4" />
                    {/* Rozet adı şirket ekranıyla aynı biçimde (aday-profil-farki.mjs `rozetEtiketi`). */}
                    {b.replace(/^(badge|quiz)-/, '')}
                  </li>
                ))}
              </ul>
            )}
            <ul className="divide-y divide-gray-100">
              {quizzes.map((quiz) => {
                const kazanildi = (student.earnedBadges ?? []).includes(quiz.badgeName);
                return (
                  <li key={quiz.id}>
                    <button
                      type="button"
                      onClick={() => onStartQuiz?.(quiz)}
                      className={`-mx-2 flex w-full min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-blue-50/60 ${ODAK_HALKASI}`}
                    >
                      {kazanildi ? (
                        <CheckCircle2 aria-hidden className="h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <Award aria-hidden className="h-5 w-5 shrink-0 text-blue-600" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-gray-900">{quiz.skillName}</span>
                        <span className="block text-xs text-gray-600">
                          {kazanildi ? 'Rozet kazanıldı · tekrar çözebilirsin' : `${quiz.questions.length} soru · ~5 dk`}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      case 'sosyal':
        return (
          <div className="space-y-4">
            {sosyalUyari && sosyalKirli && (
              <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="min-w-0 basis-full text-sm font-semibold text-amber-950">
                  Bu bölümde kaydedilmemiş değişiklik var.
                </p>
                <button type="button" onClick={() => kaydedilmemisKaydet('sosyal:')} className={BIRINCIL}>
                  Kaydet
                </button>
                <button
                  type="button"
                  onClick={() => {
                    kaydedilmemisTemizle('sosyal:');
                    setSecili(sosyalUyari.hedef);
                    setSosyalUyari(null);
                    window.scrollTo(0, 0);
                  }}
                  className={IKINCIL}
                >
                  Değişiklikleri at
                </button>
              </div>
            )}
            {sosyalProfilDuzenleme}
          </div>
        );
    }
  };

  const kayitMetni =
    durum === 'kaydediliyor'
      ? 'Kaydediliyor…'
      : durum === 'hata'
        ? 'Kaydedilemedi. Yazdıkların duruyor; yeniden dene.'
        : hatalar.length > 0
          ? `Kaydetmeden önce ${hatalar.length === 1 ? 'işaretli alanı' : `${hatalar.length} alanı`} düzelt.`
          : durum === 'kaydedildi'
            ? 'Tüm değişiklikler kaydedildi.'
            : kirli
              ? `${degisen.size} bölümde kaydedilmemiş değişiklik var.`
              : null;

  /* Sosyal profil ve testler kendi eylemiyle bitiyor; taslak temizken ikinci bir "kaydet" çizilmiyor. */
  const kaydetCubugu = kirli || kayitMetni !== null || (panelBolumu !== 'sosyal' && panelBolumu !== 'rozet');

  /* ============================== ÇİZİM =============================== */
  return (
    <div className="w-full pb-[calc(env(safe-area-inset-bottom)+8rem)] pt-3 sm:pt-0 lg:pb-0">
      {/*
        Sayfa başlığı sütunların üstünde tek satır: orta sütunun içindeyken
        bölüm kartı yan kartlardan aşağıda başlıyordu. Üç sütun aynı ızgara
        satırında, üst kenarları eşit.
        lg altında başlık yalnız ekran okuyucuda: kullanıcı buraya zaten
        "Profilini düzenle" düğmesiyle geliyor, görünür tekrar yer kaplıyordu.
      */}
      <div className="grid gap-3 lg:grid-cols-[15rem_minmax(0,1fr)_15rem] lg:items-start lg:gap-y-1.5 xl:grid-cols-[16.5rem_minmax(0,1fr)_21rem] xl:gap-x-4">
        <header
          className={`min-w-0 px-1 max-lg:sr-only lg:col-span-3 lg:flex lg:items-center lg:gap-3 ${secili ? 'hidden' : ''}`}
        >
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-gray-900 lg:text-xl">
            Profili Düzenle
            <Sparkles aria-hidden className="h-5 w-5 shrink-0 text-blue-600" />
          </h1>
          <p className="text-sm text-gray-600">
            Profil bilgilerini güncelleyerek başvuru şansını artır.
          </p>
        </header>

        {/* ------------------------- SOL: KİMLİK VE MENÜ ------------------------- */}
        {/*
          Menü kendi içinde kaymıyor. Yapışkanlık yalnız kart ekrana sığarken
          (en az 680 px yükseklik); fotoğraf yükleme formu açıkken kart
          uzuyor ve sayfayla birlikte akıyor. Üst değer 72 px'lik site çubuğu
          + kenarlığı + 12 px.
        */}
        <aside
          className={`${KART} min-w-0 overflow-hidden lg:[@media(min-height:680px)]:sticky lg:top-[85px] has-[form]:static! ${secili ? 'hidden lg:block' : ''}`}
        >
          <div className="bg-gradient-to-b from-blue-100 to-white p-3 lg:py-2.5">{ustKart}</div>
          <nav aria-label="Profil bölümleri" className="border-t border-gray-100 p-2 lg:py-1">
            <ul>
              {menuBolumleri.map((id) => (
                <MenuSatiri
                  key={id}
                  id={id}
                  ozet={ozetler[id]}
                  secili={panelBolumu === id}
                  onAc={bolumAc}
                  isaret={id === 'sosyal' ? (sosyalKirli ? 'degisti' : null) : isaret(id)}
                />
              ))}
            </ul>
          </nav>
        </aside>

        {/* ------------------------------ ORTA: BÖLÜM ------------------------------ */}
        <div className={`min-w-0 rounded-2xl ${secili ? '' : 'max-lg:contents'} lg:border lg:border-gray-200 lg:bg-white lg:shadow-sm`}>
          <section
            aria-labelledby="duzenle-panel-baslik"
            id={`duzenle-${panelBolumu}`}
            className={`${KART} relative scroll-mt-24 p-4 lg:rounded-b-none lg:py-2.5 lg:border-0 lg:shadow-none ${secili ? '' : 'hidden lg:block'}`}
          >
            <button
              type="button"
              onClick={listeyeDon}
              className={`-ml-1 mb-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-blue-700 hover:underline lg:hidden ${ODAK_HALKASI}`}
            >
              <ArrowLeft aria-hidden className="h-4 w-4 shrink-0" />
              Profili düzenle
            </button>
            <div className="mb-3 flex items-center gap-3 border-b border-gray-100 pb-3 lg:mb-2.5 lg:pb-2.5">
              <span
                aria-hidden
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 [&>svg]:h-5 [&>svg]:w-5"
              >
                {BOLUM_BILGISI[panelBolumu].ikon}
              </span>
              <div className="min-w-0">
                <h2 id="duzenle-panel-baslik" className="text-lg font-bold leading-tight text-gray-900">
                  {BOLUM_BILGISI[panelBolumu].baslik}
                </h2>
                <p className="text-sm text-gray-600">{BOLUM_BILGISI[panelBolumu].aciklama}</p>
              </div>
            </div>
            {panelIcerigi(panelBolumu)}
            <button type="button" onClick={listeyeDon} className={`${IKINCIL} mt-4 w-full lg:hidden`}>
              Bitti
            </button>
          </section>

          {/*
            TOPLU KAYDET ÇUBUĞU — telefonda başparmağın altında, sabit.
            Alt menü bu ekranda gizli (index.css); çubuk güvenli alanı da
            sayıyor ve sayfanın alt boşluğu çubuktan yüksek: son alan
            çubuğun üstüne kaydırılabiliyor. İleti telefonda küçük yazıyla
            tek satır: çubuk, alt bilginin 88 px'lik alt dolgusunu aşmasın.
            Geniş ekranda bölüm kartının akan son satırı; hiçbir şeyi örtmüyor.
          */}
          {kaydetCubugu && (
            <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white shadow-[0_-4px_16px_rgba(15,23,42,0.06)] lg:static lg:rounded-b-2xl lg:shadow-none">
              <div className="flex flex-col gap-1 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2 sm:px-6 lg:flex-row lg:flex-wrap lg:items-center lg:justify-end lg:gap-2 lg:px-4 lg:py-2">
              {kayitMetni && (
                <p
                  role={durum === 'hata' || hatalar.length ? 'alert' : 'status'}
                  className={`text-center text-xs font-semibold lg:mr-auto lg:text-left lg:text-sm ${
                    durum === 'hata' || hatalar.length
                      ? 'text-rose-700'
                      : durum === 'kaydedildi'
                        ? 'text-emerald-700'
                        : 'text-gray-700'
                  }`}
                >
                  {kayitMetni}
                  {hatalar.length > 0 && (
                    <button
                      type="button"
                      onClick={() => yereGit(hatalar[0].bolum, hatalar[0].alan)}
                      className={`ml-2 cursor-pointer font-bold underline ${ODAK_HALKASI}`}
                    >
                      Göster
                    </button>
                  )}
                </p>
              )}
                {/* Telefonda çıkış menüdeki "Profilimi Görüntüle"; ikisi de aynı soruyu soruyor. */}
                <button type="button" onClick={geriDon} className={`${IKINCIL} max-lg:hidden lg:min-h-10`}>
                  İptal
                </button>
                <button
                  type="button"
                  onClick={() => void kaydetHepsi()}
                  disabled={!kirli || durum === 'kaydediliyor'}
                  aria-busy={durum === 'kaydediliyor' || undefined}
                  className={`${BIRINCIL} w-full text-base lg:min-h-10 lg:w-auto lg:text-sm`}
                >
                  {durum === 'kaydediliyor' ? (
                    <Loader2 aria-hidden className="h-5 w-5 animate-spin" />
                  ) : (
                    <Save aria-hidden className="h-5 w-5" />
                  )}
                  Değişiklikleri Kaydet
                </button>
              </div>
            </div>
          )}
        </div>

        {/* --------------------------- SAĞ: YARDIMCI KARTLAR --------------------------- */}
        <div
          className={`min-w-0 space-y-3 lg:space-y-2.5 ${secili && secili !== 'cv' ? 'hidden lg:block' : ''}`}
        >
          {/* TAMAMLANMA — yalnız temel bilgiler; isteğe bağlı alanlar yüzdeyi etkilemiyor. */}
          <section aria-labelledby="tamamlanma-baslik" className={`${KART} overflow-hidden ${secili ? 'hidden lg:block' : ''}`}>
            <div className="flex items-center gap-3 bg-gradient-to-br from-blue-50 to-blue-100 px-3 py-2 lg:py-1.5">
              <div
                className="relative h-13 w-13 shrink-0"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={doluluk.oran}
                aria-label="Profil tamamlanma oranı"
              >
                <svg aria-hidden viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                  <circle cx="18" cy="18" r="16" pathLength={100} className="fill-white stroke-blue-200" strokeWidth="3" />
                  <circle
                    cx="18"
                    cy="18"
                    r="16"
                    pathLength={100}
                    className="fill-none stroke-blue-600"
                    strokeWidth="3"
                    strokeDasharray={`${doluluk.oran} 100`}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-gray-900">
                  %{doluluk.oran}
                </span>
              </div>
              <div className="min-w-0">
                <h2 id="tamamlanma-baslik" className="text-base font-bold leading-tight text-gray-900">
                  Profil Tamamlama
                </h2>
                <p className="text-sm leading-snug text-gray-700">
                  {doluluk.tamam ? (
                    <>Profilin tamamlandı; başvurularında kullanabilirsin.</>
                  ) : (
                    <>Eksikleri tamamla, başvuruların güçlensin.</>
                  )}
                </p>
              </div>
            </div>
            <ul className="grid grid-cols-2 p-1.5 lg:py-1 lg:grid-cols-1 xl:grid-cols-2">
              {doluluk.adimlar.map((a) => (
                <li key={a.anahtar}>
                  <button
                    type="button"
                    onClick={() => (a.bolum === 'foto' ? onFotografEkle?.() : yereGit(a.bolum, a.alan))}
                    className={`flex w-full min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-1.5 text-left text-sm leading-tight text-gray-900 hover:bg-gray-50 lg:min-h-7 ${ODAK_HALKASI}`}
                  >
                    {a.tamam ? (
                      <CheckCircle2 aria-hidden className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle aria-hidden className="h-4 w-4 shrink-0 text-gray-400" />
                    )}
                    <span className={`min-w-0 flex-1 ${a.tamam ? '' : 'font-semibold'}`}>
                      {ADIM_ADI[a.anahtar] ?? a.etiket}
                      <span className="sr-only">{a.tamam ? ' (tamam)' : ' (eksik)'}</span>
                    </span>
                    <ChevronRight aria-hidden className="h-3.5 w-3.5 shrink-0 text-gray-500" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/*
            İKİ AYRI SEÇENEK: öğrencinin kendi yüklediği PDF ve StajımVar'ın
            profilden oluşturduğu CV. Yüklenen PDF'e dokunulmuyor; yükleme
            taslaktan bağımsız, dosya seçilince hemen yazılıyor.
          */}
          <section aria-labelledby="cv-karti-baslik" className={`${KART} space-y-2.5 p-3 lg:space-y-2 lg:py-2.5`}>
            <div className="flex items-center gap-3">
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 id="cv-karti-baslik" className="text-base font-bold leading-tight text-gray-900">
                  CV’n
                </h2>
                <p className="text-sm leading-snug text-gray-600">
                  {student.cvPath ? 'Güncel CV’n ile başvurularını güçlendir.' : 'Hazır PDF’ini yükle ya da profilinden oluştur.'}
                </p>
              </div>
            </div>
            {cvSorusu && kirli && onCvOlustur && (
              <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="min-w-0 basis-full text-sm font-semibold text-amber-950">
                  Kaydedilmemiş değişikliklerin var. CV kayıtlı bilgilerden oluşur.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    if (await kaydetHepsi()) {
                      setCvSorusu(false);
                      onCvOlustur();
                    }
                  }}
                  disabled={durum === 'kaydediliyor'}
                  className={BIRINCIL}
                >
                  Kaydet ve CV’yi aç
                </button>
                <button type="button" onClick={() => setCvSorusu(false)} className={IKINCIL}>
                  Vazgeç
                </button>
              </div>
            )}
            <div className="empty:hidden">
              <CvAlani
                kompakt
                girdiId="cv-dosya-girdisi"
                userId={student.id}
                cvPath={student.cvPath}
                onDegisti={async (yeniYol) => {
                  if (!(await tekKayit({ cvPath: yeniYol ?? '' }))) throw new Error('CV kaydedilemedi.');
                }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 xl:grid-cols-2">
              <button
                type="button"
                onClick={() => document.getElementById('cv-dosya-girdisi')?.click()}
                className={`${IKINCIL} px-3 lg:min-h-9`}
              >
                <Upload aria-hidden className="h-4 w-4 shrink-0" />
                {student.cvPath ? 'Yeni CV Yükle' : 'CV Yükle'}
              </button>
              {onCvOlustur && (
                <button
                  type="button"
                  onClick={() => (kirli ? setCvSorusu(true) : onCvOlustur())}
                  className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 px-3 text-sm font-semibold text-blue-700 hover:bg-blue-100 lg:min-h-9 ${ODAK_HALKASI}`}
                >
                  <Sparkles aria-hidden className="h-4 w-4 shrink-0" />
                  CV Oluştur
                </button>
              )}
            </div>
          </section>

          <section
            aria-labelledby="ipucu-baslik"
            className={`rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-3 shadow-sm lg:py-2.5 ${secili ? 'hidden lg:block' : ''}`}
          >
            <h2 id="ipucu-baslik" className="flex items-center gap-2 text-base font-bold text-gray-900">
              <Lightbulb aria-hidden className="h-5 w-5 shrink-0 text-amber-600" />
              Daha Güçlü Bir Profil İçin
            </h2>
            <ul className="mt-1.5 space-y-1 text-sm leading-snug text-gray-700">
              {[
                'Hakkımda’da ilgi alanlarını ve hedefini yaz.',
                'Staj, iş ve gönüllü çalışmalarını güncel tut.',
                'Aradığın pozisyonla ilgili yeteneklerini ekle.',
              ].map((ipucu) => (
                <li key={ipucu} className="flex gap-2">
                  <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  {ipucu}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {onHesabiSil && (
        <div className={`px-1 pt-2 ${secili ? 'hidden lg:block' : ''}`}>
          <button
            type="button"
            onClick={onHesabiSil}
            className={`min-h-11 cursor-pointer text-xs font-semibold text-gray-400 underline-offset-2 hover:text-red-600 hover:underline ${ODAK_HALKASI}`}
          >
            Hesabını sil
          </button>
        </div>
      )}
    </div>
  );
};
