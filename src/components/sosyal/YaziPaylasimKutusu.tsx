import React from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  PAYLASIM_TURLERI,
  SosyalHata,
  YAZI_EN_FAZLA,
  yaziPaylas,
  type PaylasimKitlesi,
  type PaylasimTuru,
} from '../../lib/queries/sosyal';
import { FotografPaylasGirisi } from './FotografPaylasGirisi';

/**
 * YAZI PAYLAŞIM KUTUSU (19 Aralık 2026, kullanıcı kararı: "X gibi")
 *
 * Fotoğrafsız paylaşım: en çok 280 karakter. Fotoğraflı paylaşım aynı
 * kutudaki "Fotoğraf" düğmesiyle eskisi gibi açılıyor. Kimin göreceği
 * burada seçiliyor; sunucu aynı kitle kapısını uyguluyor.
 */
export const YaziPaylasimKutusu: React.FC<{
  hazirMi: boolean;
  paylasabilirMi: boolean;
  onOnKosulEksik: () => void;
  onNavigate: (yol: string) => void;
  onTamamlandi: () => void;
  yerTutucu?: string;
  /** Dışarıdan odaklanabilmek için metin kutusunun kimliği (profil menüsündeki "Paylaşım Yap"). */
  metinId?: string;
}> = ({ hazirMi, paylasabilirMi, onOnKosulEksik, onNavigate, onTamamlandi, yerTutucu = 'Ne düşünüyorsun?', metinId }) => {
  const [metin, setMetin] = React.useState('');
  const [kitle, setKitle] = React.useState<PaylasimKitlesi>('baglantilarim');
  /* 20 Aralık 2026: tür etiketi yazı paylaşımında da seçilebiliyor (Etkinlik, Soru …). */
  const [tur, setTur] = React.useState<PaylasimTuru | ''>('');
  const [gonderiliyor, setGonderiliyor] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  /* Bir deneme = bir anahtar: çift tıklama iki paylaşım bırakmasın. */
  const anahtar = React.useRef<string>(crypto.randomUUID());
  const kimlik = React.useId();
  const metinKimligi = metinId ?? `${kimlik}-metin`;

  const uzunluk = metin.trim().length;
  const asti = metin.length > YAZI_EN_FAZLA;

  const gonder = async (olay: React.FormEvent) => {
    olay.preventDefault();
    if (!paylasabilirMi) {
      onOnKosulEksik();
      return;
    }
    if (gonderiliyor || uzunluk === 0 || asti) return;
    setGonderiliyor(true);
    setHata(null);
    try {
      await yaziPaylas({ istemciAnahtari: anahtar.current, metin, kitle, tur: tur || null });
      anahtar.current = crypto.randomUUID();
      setMetin('');
      setTur('');
      onTamamlandi();
    } catch (sorun) {
      setHata(sorun instanceof SosyalHata ? sorun.message : 'Paylaşılamadı. Bağlantını kontrol edip yeniden dene.');
    } finally {
      setGonderiliyor(false);
    }
  };

  return (
    <form onSubmit={gonder} className="min-w-0 flex-1 space-y-2">
      <label htmlFor={metinKimligi} className="sr-only">Yazı paylaş</label>
      <textarea
        id={metinKimligi}
        value={metin}
        onChange={(e) => setMetin(e.target.value)}
        rows={metin ? 3 : 1}
        placeholder={yerTutucu}
        className={`block w-full resize-none rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-[15px] leading-relaxed text-gray-900 placeholder:text-gray-500 focus:bg-white ${ODAK_HALKASI}`}
      />
      <div className="flex flex-wrap items-center gap-2">
        <FotografPaylasGirisi
          hazirMi={hazirMi}
          paylasabilirMi={paylasabilirMi}
          onOnKosulEksik={onOnKosulEksik}
          onNavigate={onNavigate}
          onTamamlandi={onTamamlandi}
          ikon={ImageIcon}
          dugmeSinifi={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-gray-700 hover:bg-blue-50 hover:text-blue-700 ${RENK_GECISI} ${ODAK_HALKASI}`}
          ikonSinifi="h-5 w-5 text-blue-600"
          etiket="Fotoğraf"
          erisilebilirAd="Fotoğraflı paylaşım: fotoğraf seç"
        />
        <label className="sr-only" htmlFor={`${kimlik}-tur`}>Paylaşım türü</label>
        <select
          id={`${kimlik}-tur`}
          value={tur}
          onChange={(e) => setTur(e.target.value as PaylasimTuru | '')}
          className={`min-h-10 cursor-pointer rounded-xl border border-gray-200 bg-white px-2 text-sm font-semibold text-gray-700 ${ODAK_HALKASI}`}
        >
          <option value="">Tür: Genel</option>
          {PAYLASIM_TURLERI.map((t) => (
            <option key={t.deger} value={t.deger}>{t.etiket}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor={`${kimlik}-kitle`}>Kimler görsün</label>
        <select
          id={`${kimlik}-kitle`}
          value={kitle}
          onChange={(e) => setKitle(e.target.value as PaylasimKitlesi)}
          className={`min-h-10 cursor-pointer rounded-xl border border-gray-200 bg-white px-2 text-sm font-semibold text-gray-700 ${ODAK_HALKASI}`}
        >
          <option value="baglantilarim">Bağlantılarım</option>
          <option value="alan-toplulugum">Alan grubum</option>
        </select>
        <span className="ml-auto flex items-center gap-3">
          {metin.length > 0 && (
            <span aria-live="polite" className={`text-xs font-semibold ${asti ? 'text-rose-700' : 'text-gray-500'}`}>
              {metin.length}/{YAZI_EN_FAZLA}
            </span>
          )}
          <button
            type="submit"
            disabled={!hazirMi || gonderiliyor || uzunluk === 0 || asti}
            className={`inline-flex min-h-10 cursor-pointer items-center rounded-full bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
          >
            {gonderiliyor ? 'Paylaşılıyor…' : 'Paylaş'}
          </button>
        </span>
      </div>
      {hata && (
        <p role="alert" className="text-xs font-semibold text-rose-700">{hata}</p>
      )}
    </form>
  );
};
