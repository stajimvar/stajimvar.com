import React from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  CalendarCheck,
  Database,
  FileDown,
  Lock,
  Settings,
  TrendingUp,
  Workflow,
  Building2,
  ClipboardCheck,
  Compass,
  Contact,
  DatabaseZap,
  FileSpreadsheet,
  Handshake,
  ListTodo,
  Scale,
  FileText,
  Flag,
  GraduationCap,
  Award,
  LayoutDashboard,
  Library,
  Megaphone,
  Menu,
  Moon,
  Radio,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sun,
  X,
  UserCog,
} from 'lucide-react';
import { bildirimleriGetir, type Bildirim } from '../../lib/bildirim';

/**
 * STAJIMVAR CONTROL CENTER — KABUK (6 Aralık 2026)
 *
 * Koyu lacivert kenar çubuğu, üst çubuk (sayfa adı, arama, bildirim,
 * tema), mobilde çekmece. Renkler `.km` belirteçlerinden
 * (src/index.css); koyu tema yalnız belirteçleri değiştiriyor.
 *
 * NEDEN AYNI MENÜ İKİ KEZ ÇİZİLMİYOR
 * ----------------------------------
 * Masaüstünde sabit sütun, mobilde çekmece — ama menü öğeleri TEK
 * yerde tanımlı (`YONETIM_SAYFALARI`). İki ayrı liste yazılsaydı biri
 * güncellenip öteki unutulur ve aynı panel iki farklı menü gösterirdi.
 * Komut paleti (Ctrl+K) de aynı listeyi arıyor.
 *
 * MENÜDE YALNIZ ÇALIŞAN EKRAN VAR
 * -------------------------------
 * Gruplar Control Center planındaki adlarla (Genel, Platform,
 * Operasyon, Büyüme, Sistem). Menüye "yakında" diye öğe konmuyor:
 * tıklanınca boş ekran açan bir öğe, panelin bozuk olduğunu düşündürür.
 * Her öğenin arkasında gerçek veriyle çalışan bir ekran var.
 *
 * DOKUNMA HEDEFİ
 * --------------
 * Bağlantılar `min-h-11` (44 piksel): mobilde parmakla isabet
 * ettirilebilir olması gerekiyor.
 */

export type YonetimSayfaKimlik =
  | 'ozet' | 'trafik' | 'canli' | 'ogrenciler' | 'ilanlar' | 'basvurular'
  | 'sirketler' | 'onay' | 'tarama' | 'kalite' | 'kesfet' | 'bolum' | 'firsatlar' | 'paylasim'
  | 'gunluk' | 'seo' | 'otomasyonlar' | 'bildirimler' | 'guvenlik' | 'veritabani' | 'raporlar' | 'ayarlar'
  | 'crm' | 'crmsirketler' | 'crmkisiler' | 'crmgorevler' | 'crmaktar' | 'crmuyum' | 'crmveri'
  | 'alanduzelt' | 'sikayetler' | 'kampuselci';

type Grup = 'genel' | 'platform' | 'crm' | 'operasyon' | 'buyume' | 'sistem';

export const YONETIM_SAYFALARI: {
  kimlik: YonetimSayfaKimlik;
  etiket: string;
  ikon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  grup: Grup;
  /*
    KABUKTA SARILI ESKİ EKRANLAR (6 Aralık 2026)

    Keşfet arşivi, bölüm talepleri, burs/fırsat ve gönderi paylaşma
    ekranları panelden ÖNCE yazılmıştı ve kendi adreslerinde çalışıyor.
    Eskiden tıklanınca kenar çubuğu kayboluyordu; artık App.tsx bu
    adresleri `YonetimSarmal` ile bu kabuğun içinde çiziyor. Ekranların
    içi (formlar, kuyruklar) değişmedi: çalışan bir akışı görünüm için
    yeniden yazmak, onu bozma riski.
  */
  sarili?: boolean;
}[] = [
  { kimlik: 'ozet', etiket: 'Kontrol Merkezi', ikon: LayoutDashboard, grup: 'genel' },
  { kimlik: 'gunluk', etiket: 'Günlük Operasyon', ikon: CalendarCheck, grup: 'genel' },
  { kimlik: 'trafik', etiket: 'Analitik', ikon: BarChart3, grup: 'genel' },
  { kimlik: 'canli', etiket: 'Canlı ziyaretçiler', ikon: Radio, grup: 'genel' },
  { kimlik: 'ogrenciler', etiket: 'Öğrenciler', ikon: GraduationCap, grup: 'platform' },
  /* Faz B-2 (20270228010000): gerekçeli bölüm ve mesleki alan düzeltmesi, işlem kaydıyla. */
  { kimlik: 'alanduzelt', etiket: 'Bölüm ve Alan Düzeltme', ikon: UserCog, grup: 'platform' },
  /* Y2 (20270313010000): paylaşım, mesaj ve profil şikâyetleri; paylaşımı gerekçeyle kaldırma. */
  { kimlik: 'sikayetler', etiket: 'Şikâyetler', ikon: Flag, grup: 'platform' },
  { kimlik: 'ilanlar', etiket: 'İlanlar', ikon: FileText, grup: 'platform' },
  { kimlik: 'basvurular', etiket: 'Başvurular', ikon: Send, grup: 'platform' },
  { kimlik: 'sirketler', etiket: 'Şirketler', ikon: Building2, grup: 'platform' },
  { kimlik: 'crm', etiket: 'CRM Genel Bakış', ikon: Handshake, grup: 'crm' },
  { kimlik: 'crmsirketler', etiket: 'CRM Şirketleri', ikon: Building2, grup: 'crm' },
  { kimlik: 'crmkisiler', etiket: 'İletişim Kişileri', ikon: Contact, grup: 'crm' },
  { kimlik: 'crmgorevler', etiket: 'Görevler', ikon: ListTodo, grup: 'crm' },
  { kimlik: 'crmveri', etiket: 'Veri Zenginleştirme', ikon: DatabaseZap, grup: 'crm' },
  { kimlik: 'crmaktar', etiket: 'Şirket İçe Aktarma', ikon: FileSpreadsheet, grup: 'crm' },
  { kimlik: 'crmuyum', etiket: 'Hukuki Uyum', ikon: Scale, grup: 'crm' },
  { kimlik: 'tarama', etiket: 'Kaynak Sağlığı', ikon: Activity, grup: 'operasyon' },
  { kimlik: 'kalite', etiket: 'İlan Kalite Kontrolü', ikon: ShieldCheck, grup: 'operasyon' },
  { kimlik: 'onay', etiket: 'Onay Kuyrukları', ikon: ClipboardCheck, grup: 'operasyon' },
  { kimlik: 'seo', etiket: 'SEO Merkezi', ikon: TrendingUp, grup: 'buyume' },
  { kimlik: 'kesfet', etiket: 'İçerik (Keşfet)', ikon: Compass, grup: 'buyume', sarili: true },
  { kimlik: 'bolum', etiket: 'Bölüm Yönetimi', ikon: Library, grup: 'buyume', sarili: true },
  { kimlik: 'kampuselci', etiket: 'Kampüs Elçileri', ikon: Megaphone, grup: 'buyume', sarili: true },
  { kimlik: 'firsatlar', etiket: 'Burs ve Fırsatlar', ikon: Award, grup: 'buyume', sarili: true },
  { kimlik: 'paylasim', etiket: 'Instagram paylaşımı', ikon: Share2, grup: 'buyume', sarili: true },
  { kimlik: 'otomasyonlar', etiket: 'Otomasyonlar', ikon: Workflow, grup: 'sistem' },
  { kimlik: 'bildirimler', etiket: 'Bildirimler', ikon: Bell, grup: 'sistem' },
  { kimlik: 'guvenlik', etiket: 'Güvenlik', ikon: Lock, grup: 'sistem' },
  { kimlik: 'veritabani', etiket: 'Veritabanı', ikon: Database, grup: 'sistem' },
  { kimlik: 'raporlar', etiket: 'Raporlar', ikon: FileDown, grup: 'sistem' },
  { kimlik: 'ayarlar', etiket: 'Ayarlar', ikon: Settings, grup: 'sistem' },
];

const GRUP_ADI: Record<Grup, string> = {
  genel: 'Genel',
  platform: 'Platform',
  crm: 'Şirket Yönetimi (CRM)',
  operasyon: 'Operasyon',
  buyume: 'Büyüme',
  sistem: 'Sistem',
};

/* ------------------------------------------------------------------ */
/*  TEMA                                                               */
/* ------------------------------------------------------------------ */

export type Tema = 'acik' | 'koyu' | 'sistem';
const TEMA_ANAHTARI = 'stajimvar-km-tema';

/* Ayarlar ekranı temayı buradan okuyup değiştiriyor; kabuk tek sahibi. */
export const KmTemaBaglami = React.createContext<{ tema: Tema; setTema: (t: Tema) => void }>({
  tema: 'acik',
  setTema: () => undefined,
});

function sistemKoyuMu(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

/*
  Tercih yalnız bu tarayıcıda (kişisel kolaylık). Okunamazsa (gizli
  pencere, engellenmiş depolama) açık temayla devam ediliyor.
*/
function temaOku(): Tema {
  try {
    const t = window.localStorage.getItem(TEMA_ANAHTARI);
    return t === 'koyu' || t === 'sistem' ? t : 'acik';
  } catch {
    return 'acik';
  }
}

function temaYaz(t: Tema) {
  try {
    window.localStorage.setItem(TEMA_ANAHTARI, t);
  } catch {
    /* saklanamadıysa bu oturumluk geçerli */
  }
}

/* ------------------------------------------------------------------ */
/*  MENÜ                                                               */
/* ------------------------------------------------------------------ */

const Logo: React.FC = () => (
  <div className="flex items-center gap-2.5 px-4 pb-4 pt-5">
    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-sm font-bold text-white">S</span>
    <div className="min-w-0 leading-tight">
      <p className="text-sm font-semibold text-white">StajımVar</p>
      <p className="text-[11px] text-[var(--km-yan-soluk)]">Control Center</p>
    </div>
  </div>
);

const MenuIcerik: React.FC<{
  etkin: YonetimSayfaKimlik;
  sec: (k: YonetimSayfaKimlik) => void;
  onSiteyeDon: () => void;
}> = ({ etkin, sec, onSiteyeDon }) => (
  <nav className="flex h-full flex-col bg-[var(--km-yan)]" aria-label="Yönetim menüsü">
    <Logo />

    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-color:rgba(255,255,255,0.15)_transparent] [scrollbar-width:thin]">
      {(Object.keys(GRUP_ADI) as Grup[]).map((grup) => (
        <div key={grup} className="mb-4">
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--km-yan-soluk)]">
            {GRUP_ADI[grup]}
          </p>
          <ul className="space-y-0.5">
            {YONETIM_SAYFALARI.filter((s) => s.grup === grup).map((s) => {
              const Ikon = s.ikon;
              const seciliMi = etkin === s.kimlik;
              return (
                <li key={s.kimlik}>
                  <button
                    type="button"
                    onClick={() => sec(s.kimlik)}
                    aria-current={seciliMi ? 'page' : undefined}
                    className={`relative flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition-colors lg:min-h-10 ${
                      seciliMi
                        ? 'bg-[var(--km-yan-secili)] font-semibold text-white'
                        : 'font-medium text-[var(--km-yan-metin)] hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {seciliMi && (
                      <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-[#60A5FA]" />
                    )}
                    <Ikon aria-hidden className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 truncate">{s.etiket}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>

    <div className="border-t border-white/10 p-3">
      <button
        type="button"
        onClick={onSiteyeDon}
        className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-white/15 px-3 text-[13px] font-semibold text-[var(--km-yan-metin)] hover:bg-white/5 hover:text-white"
      >
        Siteye dön
      </button>
    </div>
  </nav>
);

/* ------------------------------------------------------------------ */
/*  KOMUT PALETİ — Ctrl+K                                              */
/* ------------------------------------------------------------------ */

const KomutPaleti: React.FC<{
  kapat: () => void;
  sec: (k: YonetimSayfaKimlik) => void;
}> = ({ kapat, sec }) => {
  const [sorgu, setSorgu] = React.useState('');
  const [imlec, setImlec] = React.useState(0);
  const giris = React.useRef<HTMLInputElement>(null);

  const q = sorgu.trim().toLocaleLowerCase('tr');
  const sonuc = YONETIM_SAYFALARI.filter(
    (s) => !q || `${s.etiket} ${GRUP_ADI[s.grup]}`.toLocaleLowerCase('tr').includes(q),
  );

  React.useEffect(() => { giris.current?.focus(); }, []);
  React.useEffect(() => { setImlec(0); }, [sorgu]);

  const tus = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setImlec((i) => Math.min(i + 1, sonuc.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setImlec((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && sonuc[imlec]) { sec(sonuc[imlec].kimlik); kapat(); }
    if (e.key === 'Escape') kapat();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Panelde ara">
      <button type="button" aria-label="Aramayı kapat" onClick={kapat} className="absolute inset-0 cursor-default bg-[#0B1B3F]/40" />
      <div className="relative w-full max-w-lg overflow-hidden rounded-xl border border-[var(--km-kenar)] bg-[var(--km-yuzey)] shadow-[var(--km-golge-yuksek)]">
        <div className="flex items-center gap-2 border-b border-[var(--km-kenar)] px-4">
          <Search aria-hidden className="h-4 w-4 text-[var(--km-soluk)]" />
          <input
            ref={giris}
            value={sorgu}
            onChange={(e) => setSorgu(e.target.value)}
            onKeyDown={tus}
            placeholder="Modül ara…"
            aria-label="Modül ara"
            className="min-h-12 flex-1 bg-transparent text-sm text-[var(--km-metin)] outline-none placeholder:text-[var(--km-soluk)]"
          />
          <kbd className="hidden rounded border border-[var(--km-kenar)] px-1.5 py-0.5 text-[10px] text-[var(--km-soluk)] sm:inline">Esc</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto p-1.5">
          {sonuc.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-[var(--km-ikincil)]">Eşleşen modül yok</li>
          )}
          {sonuc.map((s, i) => {
            const I = s.ikon;
            return (
              <li key={s.kimlik}>
                <button
                  type="button"
                  onMouseEnter={() => setImlec(i)}
                  onClick={() => { sec(s.kimlik); kapat(); }}
                  className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm ${
                    i === imlec ? 'bg-[var(--km-vurgu-zemin)] text-[var(--km-vurgu)]' : 'text-[var(--km-metin)]'
                  }`}
                >
                  <I aria-hidden className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate font-medium">{s.etiket}</span>
                  <span className="text-[11px] text-[var(--km-soluk)]">
                    {GRUP_ADI[s.grup]}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  BİLDİRİMLER                                                        */
/* ------------------------------------------------------------------ */

/*
  Yöneticinin kendi bildirimleri (`notifications`, RLS: alıcı = kendisi).
  Kaynak sorunu uyarıları (`yonetici_kaynak_sorunu`) da buraya düşüyor.
  Okunamazsa liste boş, sayaç gösterilmiyor: "bilinmiyor" sıfır değil.
*/
const BildirimZili: React.FC<{ onNavigate?: (yol: string) => void }> = ({ onNavigate }) => {
  const [liste, setListe] = React.useState<Bildirim[] | null>(null);
  const [acik, setAcik] = React.useState(false);
  const kutu = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let iptal = false;
    bildirimleriGetir().then((b) => { if (!iptal) setListe(b); }).catch(() => { if (!iptal) setListe([]); });
    return () => { iptal = true; };
  }, []);

  React.useEffect(() => {
    if (!acik) return;
    const disari = (e: MouseEvent) => {
      if (kutu.current && !kutu.current.contains(e.target as Node)) setAcik(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAcik(false); };
    document.addEventListener('mousedown', disari);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', disari); document.removeEventListener('keydown', esc); };
  }, [acik]);

  const okunmamis = liste?.filter((b) => !b.okunduMu).length ?? 0;

  return (
    <div ref={kutu} className="relative">
      <button
        type="button"
        onClick={() => setAcik((a) => !a)}
        aria-label={okunmamis ? `Bildirimler, ${okunmamis} okunmamış` : 'Bildirimler'}
        aria-expanded={acik}
        className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--km-ikincil)] hover:bg-[var(--km-yuzey-2)] hover:text-[var(--km-metin)] lg:h-9 lg:w-9"
      >
        <Bell aria-hidden className="h-[18px] w-[18px]" />
        {okunmamis > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--km-kritik)] px-1 text-[10px] font-bold leading-none text-white lg:right-0.5 lg:top-0.5">
            {okunmamis > 9 ? '9+' : okunmamis}
          </span>
        )}
      </button>
      {acik && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[var(--km-kenar)] bg-[var(--km-yuzey)] shadow-[var(--km-golge-yuksek)]">
          <p className="border-b border-[var(--km-kenar)] px-4 py-2.5 text-sm font-semibold text-[var(--km-metin)]">Bildirimler</p>
          <ul className="max-h-96 overflow-y-auto">
            {liste === null && <li className="px-4 py-6 text-center text-sm text-[var(--km-ikincil)]">Yükleniyor…</li>}
            {liste?.length === 0 && <li className="px-4 py-6 text-center text-sm text-[var(--km-ikincil)]">Bildirim yok</li>}
            {liste?.slice(0, 10).map((b) => (
              <li key={b.id} className="border-b border-[var(--km-kenar)] last:border-0">
                <button
                  type="button"
                  disabled={!b.hedef || !onNavigate}
                  onClick={() => { if (b.hedef && onNavigate) { setAcik(false); onNavigate(b.hedef); } }}
                  className="flex w-full cursor-pointer gap-2.5 px-4 py-3 text-left hover:bg-[var(--km-yuzey-2)] disabled:cursor-default"
                >
                  <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${b.okunduMu ? 'bg-transparent' : 'bg-[var(--km-vurgu)]'}`} />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold text-[var(--km-metin)]">{b.baslik}</span>
                    {b.govde && <span className="mt-0.5 line-clamp-2 block text-xs text-[var(--km-ikincil)]">{b.govde}</span>}
                    <span className="mt-1 block text-[11px] text-[var(--km-soluk)]">
                      {new Date(b.tarih).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {onNavigate && (
            <button
              type="button"
              onClick={() => { setAcik(false); onNavigate('/yonetim/bildirimler'); }}
              className="block min-h-11 w-full cursor-pointer border-t border-[var(--km-kenar)] text-center text-[13px] font-semibold text-[var(--km-vurgu)] hover:bg-[var(--km-yuzey-2)]"
            >
              Tümünü gör
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  KABUK                                                              */
/* ------------------------------------------------------------------ */

export const YonetimKabuk: React.FC<{
  etkin: YonetimSayfaKimlik;
  sec: (k: YonetimSayfaKimlik) => void;
  onSiteyeDon: () => void;
  onNavigate?: (yol: string) => void;
  /** Kabukta sarılı eski ekran: kendi `<main>`'i ve dolgusu var. */
  eskiEkran?: boolean;
  children: React.ReactNode;
}> = ({ etkin, sec, onSiteyeDon, onNavigate, eskiEkran, children }) => {
  const [acik, setAcik] = React.useState(false);
  const [palet, setPalet] = React.useState(false);
  const [tema, setTema] = React.useState<Tema>(temaOku);
  const sayfa = YONETIM_SAYFALARI.find((s) => s.kimlik === etkin);
  const baslik = sayfa?.etiket ?? 'Yönetim';

  /* Çekmece açıkken gövde kaymasın; kapanınca eski hâline dönsün. */
  React.useEffect(() => {
    if (!acik && !palet) return;
    const onceki = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = onceki; };
  }, [acik, palet]);

  /* Sayfa değişince çekmece kapanıyor: seçim yapıldı, açık kalması engel. */
  React.useEffect(() => { setAcik(false); }, [etkin]);

  React.useEffect(() => {
    const tus = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalet((p) => !p);
      }
    };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, []);

  const [sistemKoyu, setSistemKoyu] = React.useState(sistemKoyuMu);
  React.useEffect(() => {
    if (tema !== 'sistem') return undefined;
    let mq: MediaQueryList | null = null;
    try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch { return undefined; }
    const d = () => setSistemKoyu(mq!.matches);
    d();
    mq.addEventListener('change', d);
    return () => mq!.removeEventListener('change', d);
  }, [tema]);
  const koyu = tema === 'koyu' || (tema === 'sistem' && sistemKoyu);

  const temaSec = React.useCallback((t: Tema) => {
    setTema(t);
    temaYaz(t);
  }, []);
  const temaDegistir = () => temaSec(koyu ? 'acik' : 'koyu');

  return (
    <KmTemaBaglami.Provider value={{ tema, setTema: temaSec }}>
    <div className="km min-h-screen font-sans" data-tema={koyu ? 'koyu' : undefined}>
      {/* ---- mobil çekmece ---- */}
      {acik && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Menüyü kapat"
            onClick={() => setAcik(false)}
            className="absolute inset-0 cursor-pointer bg-[#0B1B3F]/50"
          />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col shadow-xl">
            <button
              type="button"
              onClick={() => setAcik(false)}
              aria-label="Menüyü kapat"
              className="absolute right-2 top-3 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--km-yan-metin)] hover:bg-white/10"
            >
              <X aria-hidden className="h-5 w-5" />
            </button>
            <MenuIcerik etkin={etkin} sec={sec} onSiteyeDon={onSiteyeDon} />
          </div>
        </div>
      )}

      {palet && <KomutPaleti kapat={() => setPalet(false)} sec={sec} />}

      <div className="flex w-full">
        {/* ---- masaüstü sütun ---- */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">
          <MenuIcerik etkin={etkin} sec={sec} onSiteyeDon={onSiteyeDon} />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* ---- üst çubuk ---- */}
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-[var(--km-kenar)] bg-[var(--km-yuzey)]/95 px-2 backdrop-blur sm:px-4 lg:h-16 lg:px-6">
            <button
              type="button"
              onClick={() => setAcik(true)}
              aria-label="Menüyü aç"
              aria-expanded={acik}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--km-ikincil)] hover:bg-[var(--km-yuzey-2)] lg:hidden"
            >
              <Menu aria-hidden className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="hidden text-[11px] font-medium text-[var(--km-soluk)] sm:block">
                {sayfa ? GRUP_ADI[sayfa.grup] : 'Yönetim'}
              </p>
              <h1 className="truncate text-sm font-semibold text-[var(--km-metin)]">{baslik}</h1>
            </div>

            <button
              type="button"
              onClick={() => setPalet(true)}
              aria-label="Panelde ara"
              className="hidden min-h-9 w-64 cursor-pointer items-center gap-2 rounded-lg border border-[var(--km-kenar)] bg-[var(--km-yuzey-2)] px-3 text-left text-[13px] text-[var(--km-soluk)] hover:border-[var(--km-kenar-guclu)] md:flex"
            >
              <Search aria-hidden className="h-4 w-4" />
              <span className="flex-1">Modül ara…</span>
              <kbd className="rounded border border-[var(--km-kenar)] bg-[var(--km-yuzey)] px-1.5 text-[10px]">Ctrl K</kbd>
            </button>
            <button
              type="button"
              onClick={() => setPalet(true)}
              aria-label="Panelde ara"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--km-ikincil)] hover:bg-[var(--km-yuzey-2)] md:hidden"
            >
              <Search aria-hidden className="h-[18px] w-[18px]" />
            </button>

            <BildirimZili onNavigate={onNavigate} />

            <button
              type="button"
              onClick={temaDegistir}
              aria-label={koyu ? 'Açık temaya geç' : 'Koyu temaya geç'}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[var(--km-ikincil)] hover:bg-[var(--km-yuzey-2)] hover:text-[var(--km-metin)] lg:h-9 lg:w-9"
            >
              {koyu ? <Sun aria-hidden className="h-[18px] w-[18px]" /> : <Moon aria-hidden className="h-[18px] w-[18px]" />}
            </button>
          </header>

          {eskiEkran ? (
            /* Eski ekran kendi <main>'ini getiriyor; iki ana bölge olmasın. */
            <div className="w-full min-w-0 flex-1">{children}</div>
          ) : (
            <main className="mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-3 py-4 sm:px-5 sm:py-6 lg:px-8">
              {children}
            </main>
          )}
        </div>
      </div>
    </div>
    </KmTemaBaglami.Provider>
  );
};
