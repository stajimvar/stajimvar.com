import React from 'react';
import { X } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { bolumleriGetir, type SosyalBolum } from '../../lib/queries/sosyal';
import {
  UST_KATEGORI_ADI,
  bolumAlanOnizlemesi,
  meslekiAlanSec,
  sosyalBolumSec,
  tumMeslekiAlanlar,
  type MeslekiAlan,
} from '../../lib/queries/mesleki-alan';
import { BolumSecimi } from './BolumSecimi';
import { BolumTalebi } from './BolumTalebi';

/**
 * ALAN TAMAMLAMA KARTI — Faz B-2 (20270228010000, kullanıcı kararları 8 Aralık 2026)
 *
 * ZORUNLU DEĞİL: Ağım, Alanım ve Keşfet'te kapatılabilir kart. Kapatılınca
 * 7 gün görünmez (yalnız bu tarayıcıda; sunucuda bir şey tutulmuyor).
 *
 * ÜÇ DURUM
 *   bolum-yok      Katalogdan bölüm seçilir, seçerken alan önizlemesi
 *                  ("Bu bölümle alanın: …"). Kaydedince alan bölümden gelir.
 *   ortak-program  Bölüm katalogda ama mesleki alanı yok: 45 alandan biri.
 *                  İlk seçim beklemesiz, sonraki değişiklik 30 günde bir
 *                  (kural sunucuda, `mesleki_alan_sec`).
 *   listede-yok    Bölümü katalogda olmayan öğrenci alan SEÇEMEZ; bölüm
 *                  talebi açar (mevcut talep akışı, yönetici kararı).
 */

const KAPAT_ANAHTARI = 'stajimvar:alan-karti-kapandi';
const KAPALI_SURE = 7 * 24 * 60 * 60 * 1000;

function kapaliMi(): boolean {
  try {
    const an = Number(window.localStorage.getItem(KAPAT_ANAHTARI));
    return Number.isFinite(an) && an > 0 && Date.now() - an < KAPALI_SURE;
  } catch {
    return false;
  }
}

function kapat() {
  try {
    window.localStorage.setItem(KAPAT_ANAHTARI, String(Date.now()));
  } catch {
    /* Depolama kapalıysa kart bu oturumda kapanır, sonra yine görünür. */
  }
}

const DUGME = `inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-bold ${RENK_GECISI} ${ODAK_HALKASI}`;

/** Ortak program: 45 alan, üst kategoriye göre gruplu. */
export const MeslekiAlanSecici: React.FC<{
  mevcutSlug?: string | null;
  onKaydedildi: () => void;
  onVazgec?: () => void;
}> = ({ mevcutSlug = null, onKaydedildi, onVazgec }) => {
  const [alanlar, setAlanlar] = React.useState<MeslekiAlan[] | null>(null);
  const [secili, setSecili] = React.useState<string>(mevcutSlug ?? '');
  const [islemde, setIslemde] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);

  React.useEffect(() => {
    let iptal = false;
    tumMeslekiAlanlar()
      .then((a) => !iptal && setAlanlar(a))
      .catch(() => !iptal && setHata('Alan listesi alınamadı. Yeniden dene.'));
    return () => {
      iptal = true;
    };
  }, []);

  const kaydet = async () => {
    if (!secili || islemde) return;
    setIslemde(true);
    setHata(null);
    try {
      await meslekiAlanSec(secili);
      onKaydedildi();
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Kaydedilemedi.');
    } finally {
      setIslemde(false);
    }
  };

  const gruplar = Object.keys(UST_KATEGORI_ADI).map((k) => ({
    k,
    ad: UST_KATEGORI_ADI[k],
    alanlar: (alanlar ?? []).filter((a) => a.ustKategori === k),
  }));

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="text-xs font-bold text-slate-700">Mesleki alanın</span>
        <select
          value={secili}
          onChange={(e) => setSecili(e.target.value)}
          disabled={!alanlar}
          className={`mt-1 min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-slate-900 ${ODAK_HALKASI}`}
        >
          <option value="">{alanlar ? 'Seç…' : 'Yükleniyor…'}</option>
          {gruplar.map((g) =>
            g.alanlar.length ? (
              <optgroup key={g.k} label={g.ad}>
                {g.alanlar.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.ad}
                  </option>
                ))}
              </optgroup>
            ) : null,
          )}
        </select>
      </label>
      {hata && (
        <p role="alert" className="text-sm font-semibold text-rose-700">
          {hata}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={!secili || secili === mevcutSlug || islemde}
          onClick={() => void kaydet()}
          className={`${DUGME} cursor-pointer bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50`}
        >
          {islemde ? 'Kaydediliyor…' : 'Alanımı kaydet'}
        </button>
        {onVazgec && (
          <button type="button" onClick={onVazgec} className={`${DUGME} cursor-pointer text-slate-700 hover:bg-gray-100`}>
            Vazgeç
          </button>
        )}
      </div>
    </div>
  );
};

export const AlanTamamlamaKarti: React.FC<{
  kullaniciId: string;
  /** Sosyal profildeki katalog bölümü; null = bölüm yok. */
  bolumId: string | null;
  onTamamlandi: () => void;
}> = ({ kullaniciId, bolumId, onTamamlandi }) => {
  const [gizli, setGizli] = React.useState(kapaliMi);
  const [listedeYok, setListedeYok] = React.useState(false);
  const [bolumler, setBolumler] = React.useState<SosyalBolum[] | null>(null);
  const [seciliSlug, setSeciliSlug] = React.useState('');
  const [onizleme, setOnizleme] = React.useState<{ durum: 'yok' | 'yukleniyor' | 'hazir'; alan: MeslekiAlan | null }>({
    durum: 'yok',
    alan: null,
  });
  const [islemde, setIslemde] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);

  const bolumYok = !bolumId;

  React.useEffect(() => {
    if (!bolumYok || gizli) return;
    let iptal = false;
    bolumleriGetir()
      .then((b) => !iptal && setBolumler(b))
      .catch(() => !iptal && setHata('Bölüm listesi alınamadı. Yeniden dene.'));
    return () => {
      iptal = true;
    };
  }, [bolumYok, gizli]);

  /* Seçilen bölümün alanı — kaydetmeden önce gösteriliyor. */
  React.useEffect(() => {
    const bolum = bolumler?.find((b) => b.slug === seciliSlug);
    if (!bolum) {
      setOnizleme({ durum: 'yok', alan: null });
      return;
    }
    let iptal = false;
    setOnizleme({ durum: 'yukleniyor', alan: null });
    bolumAlanOnizlemesi(bolum.id)
      .then((alan) => !iptal && setOnizleme({ durum: 'hazir', alan }))
      .catch(() => !iptal && setOnizleme({ durum: 'yok', alan: null }));
    return () => {
      iptal = true;
    };
  }, [seciliSlug, bolumler]);

  if (gizli) return null;

  const bolumuKaydet = async () => {
    if (!seciliSlug || islemde) return;
    setIslemde(true);
    setHata(null);
    try {
      await sosyalBolumSec(seciliSlug);
      onTamamlandi();
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Kaydedilemedi.');
    } finally {
      setIslemde(false);
    }
  };

  return (
    <section aria-labelledby="alan-tamamla" className="relative rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:p-5">
      <button
        type="button"
        onClick={() => {
          kapat();
          setGizli(true);
        }}
        aria-label="Kartı kapat"
        className={`absolute right-2 top-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-slate-600 hover:bg-white ${ODAK_HALKASI}`}
      >
        <X aria-hidden className="h-5 w-5" />
      </button>
      <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">İsteğe bağlı</p>
      <h2 id="alan-tamamla" className="mt-0.5 pr-10 text-lg font-extrabold text-slate-900">
        {bolumYok ? 'Bölümünü seç, alanındaki öğrencilerle buluş' : 'Mesleki alanını seç'}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-700">
        {bolumYok
          ? 'Mesleki alanın bölümünden belirlenir. Bölümünü bir kez seçersin; sonradan değişiklik için yönetici gerekçeyle düzeltir.'
          : 'Bölümün ortak bir program (bölüm seçimi sonraki yıllarda). Hedeflediğin mesleki alanı seç; ilk seçim hemen, sonraki değişiklik 30 günde bir.'}
      </p>

      <div className="mt-3">
        {!bolumYok ? (
          <MeslekiAlanSecici onKaydedildi={onTamamlandi} />
        ) : listedeYok ? (
          <BolumTalebi kip="bolum-yok" kullaniciId={kullaniciId} bolum={null} onGeri={() => setListedeYok(false)} />
        ) : (
          <div className="space-y-3">
            {bolumler ? (
              <BolumSecimi bolumler={bolumler} seciliSlug={seciliSlug} onSecim={setSeciliSlug} />
            ) : (
              !hata && <div aria-busy="true" className="h-24 animate-pulse rounded-xl bg-white/70" />
            )}
            {onizleme.durum === 'yukleniyor' && <p className="text-sm text-slate-600">Alan bulunuyor…</p>}
            {onizleme.durum === 'hazir' && (
              <p role="status" className="rounded-xl bg-white px-3 py-2 text-sm text-slate-800 ring-1 ring-blue-100">
                {onizleme.alan ? (
                  <>
                    Bu bölümle alanın: <span className="font-bold">{onizleme.alan.ad}</span>{' '}
                    <span className="text-slate-600">· {onizleme.alan.ustKategoriAdi}</span>
                  </>
                ) : (
                  'Bu bölüm ortak bir program; kaydettikten sonra hedeflediğin alanı seçeceksin.'
                )}
              </p>
            )}
            {hata && (
              <p role="alert" className="text-sm font-semibold text-rose-700">
                {hata}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!seciliSlug || onizleme.durum !== 'hazir' || islemde}
                onClick={() => void bolumuKaydet()}
                className={`${DUGME} cursor-pointer bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50`}
              >
                {islemde ? 'Kaydediliyor…' : 'Bölümümü kaydet'}
              </button>
              <button
                type="button"
                onClick={() => setListedeYok(true)}
                className={`${DUGME} cursor-pointer text-blue-700 hover:bg-white`}
              >
                Bölümüm listede yok
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
