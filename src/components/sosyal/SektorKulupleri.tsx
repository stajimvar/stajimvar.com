import React from 'react';
import {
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
  kurucuDurumumuGetir,
  sosyalTopluluklariGetir,
  type AlanToplulugu,
  type KurucuDurumu,
} from '../../lib/queries/sosyal';
import { kulupSirala } from '../../lib/kulup-siralama.mjs';

/**
 * TOPLULUK SOL SÜTUNU — SEKTÖR KULÜPLERİ VE KURUCU ÜYE KUTUSU
 * (19 Aralık 2026, kullanıcı tasarımı)
 *
 * Kulüp = sektör alan topluluğu (`sectors` + `community_members`). Kurallar:
 *   · ÜYE SAYISI YOK (kullanıcı kararı): bugün gerçek sayılar çok düşük;
 *     "1 üye" yazmak yerine sayı hiç gösterilmiyor. Sunucu da sayıyı yalnız
 *     üyeye veriyor.
 *   · "En aktif" gibi etiket yok: arkasında ölçülen bir etkinlik verisi yok.
 *   · Sıra: üye olduğun kulüpler, sonra bölümüne açık kulüp, sonra katalog
 *     sırası. Senin kulübün solunda mavi çizgi (seçili durumu).
 *   · Kurucu rozeti (20270321010000) gerçek: tetikleyici katılma anında
 *     ilk 50 öğrenciye yazıyor. Kutu yalnız gerçek durumu söylüyor:
 *     kurucuysan rozetin, değilsen ve bölümünün kulübünde kontenjan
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
};

/** Kartta gösterilen kulüp sayısı; kalanı "Tüm kulüpleri gör"de. */
export const GOSTERILEN_KULUP = 6;

function git(onNavigate: (yol: string) => void, yol: string) {
  return (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };
}

export const SektorKulupleri: React.FC<{ onNavigate: (yol: string) => void }> = ({ onNavigate }) => {
  const [kulupler, setKulupler] = React.useState<AlanToplulugu[] | null>(null);
  const [kurucu, setKurucu] = React.useState<Map<string, KurucuDurumu>>(new Map());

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
  }, []);

  if (!kulupler || kulupler.length === 0) return null;

  const sirali = kulupSirala(kulupler) as AlanToplulugu[];
  const gosterilen = sirali.slice(0, GOSTERILEN_KULUP);
  const benimKulubum = sirali.find((k) => k.uygunMu) ?? null;
  const benimDurum = benimKulubum ? kurucu.get(benimKulubum.sektorId) : undefined;

  return (
    <>
      <section
        aria-labelledby="sektor-kulupleri"
        data-testid="sektor-kulupleri"
        className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
      >
        <h2 id="sektor-kulupleri" className="text-base font-extrabold text-gray-900">
          Sektör Kulüpleri
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-gray-600">
          Aynı sektöre ilgi duyan öğrencilerle buluş, deneyim paylaş ve kariyer ağını genişlet.
        </p>
        <ul className="mt-3 space-y-1">
          {gosterilen.map((k) => {
            const Ikon = KULUP_IKONLARI[k.slug] ?? Users;
            const benim = k.uyeMiyim || k.uygunMu;
            const yol = `/topluluklar/${k.slug}`;
            return (
              <li key={k.sektorId}>
                <a
                  href={yol}
                  onClick={git(onNavigate, yol)}
                  aria-current={benim ? 'true' : undefined}
                  className={`group relative flex min-h-12 items-center gap-3 rounded-xl py-1.5 pl-3 pr-2 ${RENK_GECISI} ${ODAK_HALKASI} ${
                    benim ? 'bg-blue-50' : 'hover:bg-gray-50'
                  }`}
                >
                  {/* Seçili kulüp: solda 3 px mavi çizgi (öneri 2). */}
                  {benim && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-blue-600" />}
                  <span
                    aria-hidden
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                      benim ? 'bg-white text-blue-600 shadow-sm' : 'bg-blue-50 text-blue-600'
                    }`}
                  >
                    <Ikon className="h-4.5 w-4.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-gray-900">{k.ad}</span>
                    {(k.uyeMiyim || k.uygunMu || kurucu.get(k.sektorId)?.kurucuMuyum) && (
                      <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-gray-500">
                        {k.uyeMiyim ? 'Üyesin' : 'Bölümünün kulübü'}
                        {kurucu.get(k.sektorId)?.kurucuMuyum && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-px font-bold text-amber-800">
                            <Crown aria-hidden className="h-3 w-3" /> Kurucu
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                  <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-blue-600" />
                </a>
              </li>
            );
          })}
        </ul>
        <a
          href="/topluluklar"
          onClick={git(onNavigate, '/topluluklar')}
          className={`mt-3 flex min-h-11 items-center gap-2 rounded-xl bg-blue-50 px-3 text-sm font-bold text-blue-700 hover:bg-blue-100 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          <LayoutGrid aria-hidden className="h-4 w-4" />
          Tüm kulüpleri gör ({kulupler.length})
          <ChevronRight aria-hidden className="ml-auto h-4 w-4" />
        </a>
      </section>

      {benimKulubum && benimDurum?.kurucuMuyum ? (
        <section
          data-testid="kurucu-rozeti"
          className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 shadow-sm"
        >
          <p className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
            <Award aria-hidden className="h-5 w-5 text-amber-600" /> Kurucu Üyesin
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
            {benimKulubum.ad} kulübünün ilk 50 üyesindensin. Rozet kalıcı.
          </p>
        </section>
      ) : benimKulubum && !benimKulubum.uyeMiyim && benimDurum?.kontenjanAcik ? (
        <section
          data-testid="kurucu-davet"
          className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-4 text-white shadow-sm"
        >
          <p className="flex items-center gap-2 text-base font-extrabold leading-tight">
            <Award aria-hidden className="h-5 w-5 shrink-0 text-amber-300" /> İlk 50’ye katıl, Kurucu Üye rozetini al
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-blue-50">
            Her kulübün ilk 50 öğrenci üyesine kalıcı “Kurucu Üye” rozeti veriliyor.{' '}
            {benimKulubum.ad} kulübünde yer hâlâ açık.
          </p>
          <a
            href={`/topluluklar/${benimKulubum.slug}`}
            onClick={git(onNavigate, `/topluluklar/${benimKulubum.slug}`)}
            className={`mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-bold text-blue-700 hover:bg-blue-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
          >
            Kulübüne katıl <ChevronRight aria-hidden className="h-4 w-4" />
          </a>
        </section>
      ) : null}
    </>
  );
};
