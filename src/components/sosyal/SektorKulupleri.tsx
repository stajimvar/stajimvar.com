import React from 'react';
import {
  Clapperboard,
  Drama,
  Rocket,
  Music,
  Camera,
  BookOpen,
  HandHeart,
  Gamepad2,
  Mountain,
  Award,
  BarChart3,
  Bot,
  Brain,
  Briefcase,
  Building2,
  Car,
  ChevronRight,
  Code,
  Cog,
  Crown,
  Dumbbell,
  Factory,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  Landmark,
  LayoutGrid,
  Leaf,
  Luggage,
  Megaphone,
  Plane,
  Scale,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Users,
  Wheat,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  SosyalHata,
  kurucuDurumumuGetir,
  sosyalToplulugaKatil,
  sosyalTopluluklariGetir,
  type AlanToplulugu,
  type KurucuDurumu,
} from '../../lib/queries/sosyal';
import { KulupKatilPenceresi } from './KulupKatilPenceresi';
import { kulupSirala } from '../../lib/kulup-siralama.mjs';
import { KULUP_GORSELI_OLANLAR } from '../../lib/kulup-kategorileri.mjs';

/**
 * TOPLULUK SOL SÜTUNU — SEKTÖR KULÜPLERİ VE KURUCU ÜYE KUTUSU
 * (19 Aralık 2026, kullanıcı tasarımı)
 *
 * Kulüp = sektör alan topluluğu (`sectors` + `community_members`). Kurallar:
 *   · ÜYE SAYISI YOK (kullanıcı kararı): bugün gerçek sayılar çok düşük;
 *     "1 üye" yazmak yerine sayı hiç gösterilmiyor. Sunucu da sayıyı yalnız
 *     üyeye veriyor.
 *   · "En aktif" gibi etiket yok: arkasında ölçülen bir etkinlik verisi yok.
 *   · Sıra: üye olduğun kulüpler, sonra sana uygun kulüp, sonra katalog
 *     sırası. Senin kulübün solunda mavi çizgi (seçili durumu).
 *   · Kurucu rozeti (20270321010000) gerçek: tetikleyici katılma anında
 *     ilk 50 öğrenciye yazıyor. Kutu yalnız gerçek durumu söylüyor:
 *     kurucuysan rozetin, değilsen ve sana uygun kulüpte kontenjan
 *     açıksa davet; ikisi de değilse kutu yok.
 *   · Veri alınamazsa kart çizilmiyor; örnek içerik yok.
 */

export const KULUP_IKONLARI: Record<string, LucideIcon> = {
  'tekstil-moda-hazir-giyim': Shirt,
  'bilisim-yazilim': Code,
  'elektrik-elektronik-enerji': Zap,
  'makine-imalat': Cog,
  'otomotiv-mobilite': Car,
  'insaat-mimarlik-yapi': Building2,
  'gida-tarim-hayvancilik': Wheat,
  'saglik-ilac': HeartPulse,
  'kimya-malzeme-maden': FlaskConical,
  'lojistik-havacilik-denizcilik': Plane,
  'finans-bankacilik-sigorta': BarChart3,
  'ticaret-pazarlama-eticaret': ShoppingBag,
  'medya-iletisim-yaratici': Megaphone,
  'turizm-konaklama': Luggage,
  'cevre-surdurulebilirlik': Leaf,
  'endustri-operasyon-yonetimi': Factory,
  'mekatronik-otomasyon': Bot,
  'ekonomi-isletme-yonetim': Briefcase,
  'is-sagligi-guvenligi-kalite': ShieldCheck,
  'kamu-siyaset-uluslararasi-iliskiler': Landmark,
  'hukuk-adalet': Scale,
  'psikoloji-sosyal-bilimler': Brain,
  'egitim-cocuk-gelisimi': GraduationCap,
  'spor-ve-rekreasyon': Dumbbell,
  'kulup-sinema': Clapperboard,
  'kulup-tiyatro': Drama,
  'kulup-girisimcilik': Rocket,
  'kulup-muzik': Music,
  'kulup-fotografcilik': Camera,
  'kulup-kitap-edebiyat': BookOpen,
  'kulup-gonulluluk': HandHeart,
  'kulup-oyun-espor': Gamepad2,
  'kulup-gezi-doga': Mountain,
};

/** Kartta gösterilen kulüp sayısı; kalanı "Tüm kulüpleri gör"de. */
export const GOSTERILEN_KULUP = 4;

function git(onNavigate: (yol: string) => void, yol: string) {
  return (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
}

export const SektorKulupleri: React.FC<{
  onNavigate: (yol: string) => void;
  /** Şirket ve resmî hesap kulübe katılamıyor; düğme ve davet çizilmiyor. */
  katilabilirMi?: boolean;
}> = ({ onNavigate, katilabilirMi = true }) => {
  const [kulupler, setKulupler] = React.useState<AlanToplulugu[] | null>(null);
  const [kurucu, setKurucu] = React.useState<Map<string, KurucuDurumu>>(new Map());
  const [tazele, setTazele] = React.useState(0);
  const [katiliyor, setKatiliyor] = React.useState<string | null>(null);
  /* Kural onayı bekleyen kulüp; istek yalnız pencereden gidiyor. */
  const [onaydaki, setOnaydaki] = React.useState<AlanToplulugu | null>(null);
  const [katilHatasi, setKatilHatasi] = React.useState<string | null>(null);
  const katil = async (k: AlanToplulugu) => {
    if (katiliyor) return;
    setKatiliyor(k.sektorId);
    setKatilHatasi(null);
    try {
      await sosyalToplulugaKatil(k.sektorId);
      setOnaydaki(null);
      setTazele((n) => n + 1);
    } catch (sorun) {
      setKatilHatasi(sorun instanceof SosyalHata ? sorun.message : 'Kulübe katılamadın. Yeniden deneyebilirsin.');
    } finally {
      setKatiliyor(null);
    }
  };

  React.useEffect(() => {
    let iptal = false;
    sosyalTopluluklariGetir()
      .then((l) => !iptal && setKulupler(l))
      .catch(() => !iptal && setKulupler([]));
    /* Rozet durumu ayrı: alınamazsa kulüp listesi yine çiziliyor, yalnız rozet yok. */
    kurucuDurumumuGetir()
      .then((l) => !iptal && setKurucu(new Map(l.map((d) => [d.sektorId, d]))))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [tazele]);

  if (!kulupler || kulupler.length === 0) return null;

  const sirali = kulupSirala(kulupler) as AlanToplulugu[];
  const gosterilen = sirali.slice(0, GOSTERILEN_KULUP);
  /* Birden çok kulüpte kurucu olunabiliyor; hepsi yazılıyor. */
  const kurucuKulupler = kulupler.filter((k) => kurucu.get(k.sektorId)?.kurucuMuyum);
  const davet = katilabilirMi
    ? sirali.find((k) => k.uygunMu && !k.uyeMiyim && kurucu.get(k.sektorId)?.kontenjanAcik)
    : undefined;

  return (
    <>
      {onaydaki && (
        <KulupKatilPenceresi
          kulupAdi={onaydaki.ad}
          islemde={katiliyor !== null}
          hata={katilHatasi}
          onKatil={() => void katil(onaydaki)}
          onKapat={() => {
            setOnaydaki(null);
            setKatilHatasi(null);
          }}
        />
      )}
      <section
        aria-labelledby="sektor-kulupleri"
        data-testid="sektor-kulupleri"
        className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        {/*
          20 Aralık 2026 (kullanıcı tasarımı): sağ sütunda görselli satırlar,
          başlıkta "Tümünü Gör", satırda Katıl. Üye sayısı YAZILMIYOR
          (kullanıcı kararı); satırın altında gerçek durum.
        */}
        <div className="flex items-center justify-between gap-2">
          <h2 id="sektor-kulupleri" className="text-base font-extrabold text-gray-900">
            Kulüpler
          </h2>
          <a
            href="/topluluklar"
            onClick={git(onNavigate, '/topluluklar')}
            className={`inline-flex min-h-9 items-center gap-1 text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
          >
            Tümünü Gör <ChevronRight aria-hidden className="h-4 w-4" />
          </a>
        </div>
        <ul className="mt-3 space-y-3">
          {gosterilen.map((k) => {
            const Ikon = KULUP_IKONLARI[k.slug] ?? Users;
            const yol = `/topluluklar/${k.slug}`;
            const kurucuMu = kurucu.get(k.sektorId)?.kurucuMuyum === true;
            return (
              <li key={k.sektorId} className="flex items-center gap-3">
                <a
                  href={yol}
                  onClick={git(onNavigate, yol)}
                  className={`group flex min-w-0 flex-1 items-center gap-3 rounded-xl ${ODAK_HALKASI}`}
                >
                  <span aria-hidden className="block h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-800">
                    {KULUP_GORSELI_OLANLAR.has(k.slug) ? (
                      <img src={`/kulup-gorselleri/kart-${k.slug}.webp`} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-white">
                        <Ikon className="h-5 w-5" />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold leading-snug text-gray-900 group-hover:text-blue-700">{k.ad}</span>
                    {(k.uyeMiyim || (katilabilirMi && k.uygunMu)) && (
                      <span className="mt-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-gray-500">
                        {k.uyeMiyim ? 'Üyesin' : 'Sana uygun'}
                        {kurucuMu && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-px font-bold text-amber-800">
                            <Crown aria-hidden className="h-3 w-3" /> Kurucu
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                </a>
                {!k.uyeMiyim && katilabilirMi ? (
                  <button
                    type="button"
                    onClick={() => setOnaydaki(k)}
                    disabled={katiliyor !== null}
                    className={`min-h-9 shrink-0 max-lg:min-h-11 cursor-pointer rounded-full border border-blue-200 px-4 text-sm font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-60 ${RENK_GECISI} ${ODAK_HALKASI}`}
                  >
                    {katiliyor === k.sektorId ? 'Katılıyor…' : 'Katıl'}
                  </button>
                ) : (
                  <a
                    href={yol}
                    onClick={git(onNavigate, yol)}
                    aria-label={`${k.ad} kulübünü aç`}
                    className={`grid h-9 w-9 shrink-0 max-lg:h-11 max-lg:w-11 place-items-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-blue-700 ${ODAK_HALKASI}`}
                  >
                    <ChevronRight aria-hidden className="h-4 w-4" />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {kurucuKulupler.length > 0 ? (
        <section
          data-testid="kurucu-rozeti"
          className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 shadow-sm"
        >
          <p className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
            <Award aria-hidden className="h-5 w-5 text-amber-600" /> Kurucu Üyesin
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-amber-900/80">
            {kurucuKulupler.length === 1
              ? `${kurucuKulupler[0].ad} kulübünün ilk 50 üyesindensin. Rozet kalıcı.`
              : `Şu kulüplerin ilk 50 üyesindensin: ${kurucuKulupler.map((k) => k.ad).join('; ')}. Rozetler kalıcı.`}
          </p>
        </section>
      ) : davet ? (
        <section
          data-testid="kurucu-davet"
          className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-4 text-white shadow-sm"
        >
          <p className="flex items-center gap-2 text-base font-extrabold leading-tight">
            <Award aria-hidden className="h-5 w-5 shrink-0 text-amber-300" /> İlk 50’ye katıl, Kurucu Üye rozetini al
          </p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-blue-50">
            Kendi alanının kulübüne katılan ilk 50 öğrenciye kalıcı “Kurucu Üye” rozeti veriliyor.{' '}
            {davet.ad} kulübünde yer hâlâ açık.
          </p>
          <a
            href={`/topluluklar/${davet.slug}`}
            onClick={git(onNavigate, `/topluluklar/${davet.slug}`)}
            className={`mt-3 inline-flex min-h-10 max-lg:min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-bold text-blue-700 hover:bg-blue-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
          >
            Kulübü gör <ChevronRight aria-hidden className="h-4 w-4" />
          </a>
        </section>
      ) : null}
    </>
  );
};
