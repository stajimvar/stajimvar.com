import React from 'react';
import { SadeIlanKarti } from './SadeIlanKarti';
import { useCokGenisEkran } from '../lib/ekran-genisligi';
import { bolumIlanAlani, bolumIlanlari } from '../lib/bolum-ilanlari.mjs';
/*
  YALNIZ TİP: `lib/queries` gövdesi Supabase istemcisini kuruyor; ön render
  Node'da çalıştığı için gerçek import efektin içinde (RehberdeIlanlar ile
  aynı gerekçe).
*/
import type { BolumIlanSatiri } from '../lib/queries';
import type { KaydedilenYanAyrintiliIlanlar } from './YanAyrintiliIlanlar';

/**
 * BÖLÜM SAYFASINDA GÜNCEL STAJ İLANLARI (14 Ekim 2026)
 *
 * Seçim `lib/bolum-ilanlari.mjs`te ve ön render'la ORTAK: bölümün alanına
 * birincil alanıyla uyan, süresi geçmemiş, tekrarsız en çok altı ilan;
 * Türkiye ilanları önce. Eşleşen yoksa dolgu ilan YOK — tek cümle ve
 * /staj-ilanlari bağlantısı. Haritada olmayan bölümde (sağlık) blok yok.
 *
 * Kart InternshipCard'ın iskeleti (80×80 logo, başlık, şirket, şehir ·
 * çalışma şekli, "İlanı incele"); ön render'daki `.sv-kart` aynı ölçülerle
 * yazılı. Kaydet düğmesi yok: bu blok bir liste ekranı değil, yönlendirme.
 */
type Durum =
  | { tur: 'yukleniyor' }
  | { tur: 'hazir'; alanAdi: string | null; ilanlar: BolumIlanSatiri[] }
  | { tur: 'hata' };

export const BolumIlanlari: React.FC<{
  bolumSlug: string;
  onNavigate: (yol: string) => void;
  ogrenciId?: string | null;
  onGirisGerekli?: () => void;
}> = ({ bolumSlug, onNavigate, ogrenciId = null, onGirisGerekli }) => {
  const [durum, setDurum] = React.useState<Durum>({ tur: 'yukleniyor' });
  const uygun = bolumIlanAlani(bolumSlug) !== null;

  React.useEffect(() => {
    if (!uygun) return;
    let iptal = false;
    setDurum({ tur: 'yukleniyor' });
    void (async () => {
      try {
        const { fetchBolumIlanVerisi } = await import('../lib/queries');
        const { ilanlar, sektorler } = await fetchBolumIlanVerisi();
        if (iptal) return;
        const sonuc = bolumIlanlari({ bolumSlug, ilanlar, sektorler });
        setDurum({ tur: 'hazir', alanAdi: sonuc.alan?.ad ?? null, ilanlar: sonuc.ilanlar as BolumIlanSatiri[] });
      } catch {
        if (!iptal) setDurum({ tur: 'hata' });
      }
    })();
    return () => {
      iptal = true;
    };
  }, [bolumSlug, uygun]);

  /*
    Geniş ekranın yan ayrıntılı listesi de aynı gerekçeyle efektin içinde:
    ilan okuma kodunu (Supabase) getiriyor. Parça inmezse eski kartlar
    çiziliyor; inene kadar blok bekliyor, önce kart sonra liste görünmesin.
  */
  const cokGenis = useCokGenisEkran();
  const [yanListe, setYanListe] = React.useState<{ Liste: typeof KaydedilenYanAyrintiliIlanlar | null } | null>(null);
  React.useEffect(() => {
    if (!uygun || !cokGenis || yanListe) return;
    let iptal = false;
    import('./YanAyrintiliIlanlar').then(
      (m) => !iptal && setYanListe({ Liste: m.KaydedilenYanAyrintiliIlanlar }),
      () => !iptal && setYanListe({ Liste: null }),
    );
    return () => {
      iptal = true;
    };
  }, [uygun, cokGenis, yanListe]);

  if (!uygun || durum.tur === 'yukleniyor' || (cokGenis && !yanListe)) return null;
  const Liste = cokGenis ? yanListe?.Liste : null;

  const git = (yol: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(yol);
  };
  const tumIlanlar = (metin: string) => (
    <a
      href="/staj-ilanlari"
      onClick={git('/staj-ilanlari')}
      className="text-sm font-bold text-blue-700 hover:underline"
    >
      {metin}
    </a>
  );

  /* Okuma düşerse "ilan yok" denmiyor: yalnız tüm ilanlara giden yol. */
  if (durum.tur === 'hata') {
    return <p className="mt-8">{tumIlanlar('Tüm staj ilanları →')}</p>;
  }

  const baslik = durum.alanAdi ? `${durum.alanAdi} alanında açık staj ilanları` : 'Açık staj ilanları';

  return (
    /* Metin 688 px okuma genişliğinde kalıyor; yalnız yan ayrıntılı liste 1072 px'e taşıyor. */
    <section className={`mt-8 ${Liste && durum.ilanlar.length > 0 ? 'xl:-mx-48' : ''}`} aria-labelledby="bolum-ilanlari-baslik">
      <h2 id="bolum-ilanlari-baslik" className="text-lg font-bold text-gray-900">
        {baslik}
      </h2>
      {durum.ilanlar.length === 0 ? (
        <p className="mt-2 text-sm leading-6 text-gray-600">
          Şu anda bu alanda açık staj ilanı yok. {tumIlanlar('Tüm staj ilanlarına göz at →')}
        </p>
      ) : Liste ? (
        <div className="mt-3">
          <Liste key={bolumSlug} ilanlar={durum.ilanlar} onNavigate={onNavigate} ogrenciId={ogrenciId} onGirisGerekli={() => onGirisGerekli?.()}>
            <p className="mt-3">{tumIlanlar('Tüm staj ilanları →')}</p>
          </Liste>
        </div>
      ) : (
        <>
          <ul className="mt-3 space-y-1.5 sm:space-y-3">
            {durum.ilanlar.map((ilan) => (
              <SadeIlanKarti key={ilan.id} ilan={ilan} onNavigate={onNavigate} />
            ))}
          </ul>
          <p className="mt-3">{tumIlanlar('Tüm staj ilanları →')}</p>
        </>
      )}
    </section>
  );
};
