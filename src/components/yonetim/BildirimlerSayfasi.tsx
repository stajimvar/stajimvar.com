import React from 'react';
import { CheckCheck } from 'lucide-react';
import { BILDIRIM_LIMITI, bildirimOkundu, bildirimleriGetir, tumBildirimlerOkundu, type Bildirim } from '../../lib/bildirim';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, Iskelet } from './Grafikler';
import { KmBant, KmDugme, KmKart, KmRozet, KmSayfaBasligi, KmSecici } from './km';
import { tarihSaat } from './sistem-ortak';

/**
 * BİLDİRİMLER — /yonetim/bildirimler
 *
 * Yöneticinin kendi bildirimleri (`notifications`, RLS: alıcı = kendisi):
 * kaynak sorunu uyarıları (`yonetici_kaynak_sorunu`), onay talepleri ve
 * uygulamanın diğer bildirimleri. Okundu işaretlemek tek yazılan alan.
 */

const TUR_ADI: Record<string, string> = {
  yonetici_kaynak_sorunu: 'kaynak sorunu',
};

type Suzgec = 'hepsi' | 'okunmamis';

export const BildirimlerSayfasi: React.FC<{ onNavigate?: (y: string) => void }> = ({ onNavigate }) => {
  const [liste, setListe] = React.useState<Bildirim[] | null>(null);
  const [suzgec, setSuzgec] = React.useState<Suzgec>('hepsi');
  const [hata, setHata] = React.useState<string | null>(null);

  const yukle = React.useCallback(() => {
    bildirimleriGetir().then(setListe).catch(() => setListe([]));
  }, []);
  React.useEffect(yukle, [yukle]);

  const okundu = async (b: Bildirim) => {
    if (b.okunduMu) return;
    try {
      await bildirimOkundu(b.id);
      setListe((l) => (l ?? []).map((x) => (x.id === b.id ? { ...x, okunduMu: true } : x)));
    } catch {
      setHata('Bildirim okundu işaretlenemedi.');
    }
  };

  const hepsiOkundu = async () => {
    try {
      await tumBildirimlerOkundu();
      setListe((l) => (l ?? []).map((x) => ({ ...x, okunduMu: true })));
    } catch {
      setHata('Bildirimler okundu işaretlenemedi.');
    }
  };

  const okunmamis = (liste ?? []).filter((b) => !b.okunduMu).length;
  const gorunen = (liste ?? []).filter((b) => suzgec === 'hepsi' || !b.okunduMu);

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Bildirimler"
        aciklama={`Son ${BILDIRIM_LIMITI} bildirim. Kaynak sorunları ve yönetici uyarıları burada toplanıyor.`}
        sag={
          <>
            <KmSecici<Suzgec>
              etiket="Bildirim süzgeci"
              deger={suzgec}
              sec={setSuzgec}
              secenekler={[{ deger: 'hepsi', etiket: 'Hepsi' }, { deger: 'okunmamis', etiket: `Okunmamış (${okunmamis})` }]}
            />
            <KmDugme varyant="ikincil" kucuk ikon={CheckCheck} disabled={!okunmamis} onClick={() => void hepsiOkundu()}>
              Tümünü okundu yap
            </KmDugme>
          </>
        }
      />

      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}

      {!liste ? (
        <Iskelet yukseklik="h-40" />
      ) : gorunen.length === 0 ? (
        <BosDurum mesaj={suzgec === 'okunmamis' ? 'Okunmamış bildirim yok' : 'Bildirim yok'} />
      ) : (
        <KmKart govdeSinifi="">
          <ul className="divide-y divide-[var(--km-kenar)]">
            {gorunen.map((b) => (
              <li key={b.id} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
                <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${b.okunduMu ? 'bg-[var(--km-kenar-guclu)]' : 'bg-[var(--km-vurgu)]'}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`text-sm ${b.okunduMu ? 'font-medium text-[var(--km-ikincil)]' : 'font-semibold text-[var(--km-metin)]'}`}>{b.baslik}</p>
                    {TUR_ADI[b.tur] && <KmRozet ton="uyari">{TUR_ADI[b.tur]}</KmRozet>}
                  </div>
                  {b.govde && <p className="mt-0.5 text-[13px] text-[var(--km-ikincil)]">{b.govde}</p>}
                  <p className="mt-1 text-[11px] text-[var(--km-soluk)]">{tarihSaat(b.tarih)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center">
                  {b.hedef && onNavigate && (
                    <KmDugme varyant="hayalet" kucuk onClick={() => { void okundu(b); onNavigate(b.hedef!); }}>Aç</KmDugme>
                  )}
                  {!b.okunduMu && (
                    <KmDugme varyant="hayalet" kucuk onClick={() => void okundu(b)}>Okundu</KmDugme>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </KmKart>
      )}

      {liste && <p className="text-xs text-[var(--km-soluk)]">{sayi(okunmamis)} okunmamış bildirim.</p>}
    </div>
  );
};
