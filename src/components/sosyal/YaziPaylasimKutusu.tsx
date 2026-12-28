import React from 'react';
import { CircleHelp, Image as ImageIcon, Lock, PenLine, Users } from 'lucide-react';
import { SIRKETE_ACIK_GORUNURLUK_NOTU } from '../../lib/kulup-kurallari.mjs';
import { useSirketIzni } from '../../lib/useSirketIzni';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  PAYLASIM_TURLERI,
  SosyalHata,
  YAZI_EN_FAZLA,
  yaziPaylas,
  type PaylasimTuru,
} from '../../lib/queries/sosyal';
import { FotografPaylasGirisi } from './FotografPaylasGirisi';
import { SoruAlintisi } from './SoruAlintisi';
import { KULUP_GORUNURLUK_NOTU, PROFIL_GORUNURLUK_NOTU } from '../../lib/kulup-kurallari.mjs';
import { cevapSiniri, soruylaBirlestir } from '../../lib/gunun-sorusu.mjs';

export interface YaziTaslagi {
  metin?: string;
  alinti?: string | null;
  tur?: PaylasimTuru | '';
  anahtar?: string;
}

/** Kapalı kutunun altındaki kısayollar; kutuyu türü seçilmiş açıyor. */
const KISAYOLLAR = [
  { tur: 'soru', etiket: 'Soru sor', ikon: CircleHelp, renk: 'text-orange-600', yerTutucu: 'Ne sormak istersin?' },
  { tur: 'deneyim', etiket: 'Deneyim yaz', ikon: PenLine, renk: 'text-violet-600', yerTutucu: 'Nasıl bir deneyim yaşadın?' },
] as const;

const KISAYOL = `inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 sm:px-3 ${RENK_GECISI} ${ODAK_HALKASI}`;

/**
 * YAZI PAYLAŞIM KUTUSU (19 Aralık 2026, kullanıcı kararı: "X gibi")
 *
 * Fotoğrafsız paylaşım: en çok 280 karakter. Fotoğraflı paylaşım aynı
 * kutudaki "Fotoğraf" düğmesiyle eskisi gibi açılıyor.
 *
 * KİTLE SEÇİLMİYOR (28 Aralık 2026, kullanıcı kararı): profil paylaşımı
 * alanındakilere ve bağlantılarına, `kulupId` verilirse yalnız o kulübe.
 * Kimin göreceği tek satırla yazıyor.
 */
export const YaziPaylasimKutusu: React.FC<{
  hazirMi: boolean;
  paylasabilirMi: boolean;
  onOnKosulEksik: () => void;
  onTamamlandi: () => void;
  yerTutucu?: string;
  /** Kulüp sayfası: yazı ve fotoğraf bu kulübe gidiyor, profile değil. */
  kulupId?: string;
  /** Dışarıdan odaklanabilmek için metin kutusunun kimliği (profil menüsündeki "Paylaşım Yap"). */
  metinId?: string;
  /**
   * Topluluk akışının ve kendi profilinin telefon görünümü (22-23 Aralık
   * 2026, kullanıcı isteği): kapalıyken TEK satır (avatar, metin kutusu,
   * fotoğraf simgesi). Tür, kimin göreceği ve Paylaş kutuya dokununca altta tek
   * satırda açılıyor.
   */
  siki?: boolean;
  /**
   * Yalnız `siki`de. Avatar kutunun içinde, çünkü açılan satır onun ALTINDAN
   * başlamak zorunda: yanında kalsaydı 360 piksellik ekranda iki seçim ve
   * Paylaş'a yalnız 276 piksel kalırdı.
   */
  avatar?: React.ReactNode;
  /**
   * Topluluk akışı (28 Aralık 2026, kullanıcı tasarımı): kapalıyken avatar, tek
   * satır metin kutusu ve üç yazılı kısayol. Tür, kimin göreceği ve Paylaş
   * kutu açılınca geliyor; kısayollar o sırada kalkıyor, çünkü tür seçicisiyle
   * aynı işi yapıyorlar.
   */
  sade?: boolean;
  /** Yalnız `sade`de: günün sorusu kutuyu bu soruyu alıntılayarak açıyor. `no` her basışta değişiyor. */
  soruIstegi?: { soru: string; no: number } | null;
  /**
   * Yarım yazının saklandığı yer. Topluluk'ta kulüp değişince kutu yeniden
   * kuruluyor (yazı yanlış kulübe gitmesin); geri dönünce yazı yerinde olsun.
   */
  taslak?: YaziTaslagi;
}> = ({ hazirMi, paylasabilirMi, onOnKosulEksik, onTamamlandi, kulupId, yerTutucu = 'Ne düşünüyorsun?', metinId, siki = false, avatar, sade = false, soruIstegi = null, taslak }) => {
  const sirketIzni = useSirketIzni();
  const [metin, setMetin] = React.useState(taslak?.metin ?? '');
  /* Alıntılanan soru kutuya YAZILMIYOR: altında kart olarak duruyor, gönderirken ekleniyor. */
  const [alinti, setAlinti] = React.useState<string | null>(taslak?.alinti ?? null);
  /* 20 Aralık 2026: tür etiketi yazı paylaşımında da seçilebiliyor (Etkinlik, Soru …). */
  const [tur, setTur] = React.useState<PaylasimTuru | ''>(taslak?.tur ?? '');
  const [gonderiliyor, setGonderiliyor] = React.useState(false);
  const [hata, setHata] = React.useState<string | null>(null);
  /*
    KİMİN GÖRECEĞİ YAZMADAN PAYLAŞILMIYOR: Paylaş metinsiz pasif, metin de kutuya
    dokunmadan yazılamıyor; dokunmak o satırı açıyor. Odak gidince
    KAPANMIYOR: kapansaydı düğmeler parmağın altında yer değiştirir ve
    dokunuş boşa giderdi. Paylaşım tamamlanınca kapanıyor.
  */
  const [acildi, setAcildi] = React.useState(false);
  const secimlerGorunur = !siki || acildi || metin.length > 0;
  /* Bir deneme = bir anahtar: çift tıklama iki paylaşım bırakmasın. */
  const anahtar = React.useRef<string>(taslak?.anahtar ?? crypto.randomUUID());
  React.useEffect(() => {
    if (taslak) Object.assign(taslak, { metin, alinti, tur, anahtar: anahtar.current });
  }, [taslak, metin, alinti, tur]);
  /* Kilit `ref`te: aynı karede gelen ikinci gönderim durumu beklemeden durmalı. */
  const kilit = React.useRef(false);
  const kimlik = React.useId();
  const metinKimligi = metinId ?? `${kimlik}-metin`;

  const metinRef = React.useRef<HTMLTextAreaElement>(null);
  /*
    Ön koşul YAZMADAN ÖNCE soruluyor: kısayola basan kişi yazıp sonra
    "profilini tamamla" ekranına atılsaydı yazdığı kaybolurdu.
  */
  const kisayolAc = (secilen: PaylasimTuru) => {
    if (!paylasabilirMi) {
      onOnKosulEksik();
      return;
    }
    setTur(secilen);
    setAcildi(true);
    metinRef.current?.focus();
  };
  /* Kurulurken duran istek eski: kulüpten dönünce soru kendiliğinden açılmasın. */
  const sonIstek = React.useRef(soruIstegi?.no ?? 0);
  React.useEffect(() => {
    if (!soruIstegi || soruIstegi.no === sonIstek.current || !hazirMi) return;
    sonIstek.current = soruIstegi.no;
    if (!paylasabilirMi) {
      onOnKosulEksik();
      return;
    }
    setAlinti(soruIstegi.soru);
    setAcildi(true);
    /* İmleç yarım kalmış yazının sonuna; kutu bir sonraki karede açılmış oluyor. */
    requestAnimationFrame(() => {
      const kutu = metinRef.current;
      if (!kutu) return;
      kutu.focus({ preventScroll: true });
      kutu.setSelectionRange(kutu.value.length, kutu.value.length);
      kutu.scrollIntoView({ block: 'center' });
    });
  }, [soruIstegi, hazirMi, paylasabilirMi, onOnKosulEksik]);

  const uzunluk = metin.trim().length;
  /* Sunucudaki 280 sınırı soruyu da sayıyor; sayaç cevaba kalan yeri gösteriyor. */
  const sinir = cevapSiniri(alinti, YAZI_EN_FAZLA);
  const asti = metin.length > sinir;

  const gonder = async (olay: React.FormEvent) => {
    olay.preventDefault();
    if (!paylasabilirMi) {
      onOnKosulEksik();
      return;
    }
    if (kilit.current || uzunluk === 0 || asti) return;
    kilit.current = true;
    setGonderiliyor(true);
    setHata(null);
    try {
      await yaziPaylas({ istemciAnahtari: anahtar.current, metin: soruylaBirlestir(alinti, metin), kitle: 'profil', kulupId, tur: tur || null });
      anahtar.current = crypto.randomUUID();
      /* Kutu bu arada kapandıysa effect çalışmıyor; gönderilmiş yazı taslakta kalmasın. */
      if (taslak) Object.assign(taslak, { metin: '', alinti: null, tur: '', anahtar: anahtar.current });
      setMetin('');
      setAlinti(null);
      setTur('');
      setAcildi(false);
      onTamamlandi();
    } catch (sorun) {
      setHata(sorun instanceof SosyalHata ? sorun.message : 'Paylaşılamadı. Bağlantını kontrol edip yeniden dene.');
    } finally {
      kilit.current = false;
      setGonderiliyor(false);
    }
  };

  const secimler = (
    <>
        <label className="sr-only" htmlFor={`${kimlik}-tur`}>Paylaşım türü</label>
        <select
          id={`${kimlik}-tur`}
          value={tur}
          onChange={(e) => setTur(e.target.value as PaylasimTuru | '')}
          className={`${siki ? 'min-h-11 min-w-0 flex-1 px-1.5' : 'min-h-11 px-2'} cursor-pointer rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 ${ODAK_HALKASI}`}
        >
          <option value="">Tür: Genel</option>
          {PAYLASIM_TURLERI.map((t) => (
            <option key={t.deger} value={t.deger}>{t.etiket}</option>
          ))}
        </select>
    </>
  );

  const gorunurluk = (
    <p className={`flex min-w-0 items-start gap-1.5 text-[13px] leading-snug text-gray-600 ${siki ? '' : 'flex-1 basis-48'}`}>
      {kulupId ? <Lock aria-hidden className="mt-px h-4 w-4 shrink-0" /> : <Users aria-hidden className="mt-px h-4 w-4 shrink-0" />}
      {!kulupId && sirketIzni === true ? SIRKETE_ACIK_GORUNURLUK_NOTU : kulupId ? KULUP_GORUNURLUK_NOTU : PROFIL_GORUNURLUK_NOTU}
    </p>
  );

  const fotograf = (
    <FotografPaylasGirisi
      hazirMi={hazirMi}
      paylasabilirMi={paylasabilirMi}
      onOnKosulEksik={onOnKosulEksik}
      kulupId={kulupId}
      varsayilanTur={sade ? tur || null : null}
      onTamamlandi={onTamamlandi}
      ikon={ImageIcon}
      dugmeSinifi={sade ? KISAYOL : `inline-flex cursor-pointer items-center rounded-xl text-sm font-bold text-gray-700 hover:bg-blue-50 hover:text-blue-700 ${
        siki ? 'h-11 w-11 shrink-0 justify-center' : 'min-h-11 gap-1.5 px-3'
      } ${RENK_GECISI} ${ODAK_HALKASI}`}
      ikonSinifi={sade ? 'h-5 w-5 text-emerald-600' : siki ? 'h-6 w-6 text-blue-600' : 'h-5 w-5 text-blue-600'}
      etiket={siki ? undefined : 'Fotoğraf'}
      erisilebilirAd="Fotoğraflı paylaşım: fotoğraf seç"
    />
  );

  const sayac = metin.length > 0 && (
    <span aria-live="polite" className={`${sade ? 'text-[13px]' : 'text-xs'} font-semibold ${asti ? 'text-rose-700' : 'text-gray-500'}`}>
      {metin.length}/{sinir}
    </span>
  );

  const paylasDugmesi = (
    <button
      type="submit"
      disabled={!hazirMi || gonderiliyor || uzunluk === 0 || asti}
      className={`inline-flex ${siki ? 'min-h-11 shrink-0 px-3.5' : 'min-h-11 px-5'} cursor-pointer items-center rounded-full bg-blue-600 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
    >
      {gonderiliyor ? 'Paylaşılıyor…' : 'Paylaş'}
    </button>
  );

  const acik = acildi || metin.length > 0 || alinti !== null;
  const metinKutusu = (
    <textarea
      ref={metinRef}
      id={metinKimligi}
      value={metin}
      onChange={(e) => setMetin(e.target.value)}
      onFocus={() => setAcildi(true)}
      rows={metin || (sade && acik) ? 3 : 1}
      placeholder={alinti ? 'Cevabını yaz…' : (sade && acik && KISAYOLLAR.find((k) => k.tur === tur)?.yerTutucu) || yerTutucu}
      className={`block w-full resize-none border border-gray-200 bg-gray-50 px-4 leading-relaxed text-gray-900 placeholder:text-gray-500 focus:bg-white ${
        sade ? `py-2 text-base ${acik ? 'rounded-2xl' : 'rounded-[22px]'}` : siki ? 'rounded-2xl py-2 text-base' : 'rounded-2xl py-3 text-[15px]'
      } ${ODAK_HALKASI}`}
    />
  );

  return (
    <form onSubmit={gonder} className="min-w-0 flex-1 space-y-2">
      <label htmlFor={metinKimligi} className="sr-only">Yazı paylaş</label>
      {sade ? (
        <>
          <div className="flex items-start gap-3">
            {avatar}
            <div className="min-w-0 flex-1">{metinKutusu}</div>
          </div>
          {acik ? (
            <>
              {alinti && (
                <SoruAlintisi
                  soru={alinti}
                  onKaldir={() => {
                    setAlinti(null);
                    /* Düğme kalkıyor; odak sayfanın başına düşmesin. */
                    metinRef.current?.focus();
                  }}
                />
              )}
              {gorunurluk}
              <div className="flex flex-wrap items-center gap-2">
                {fotograf}
                {secimler}
                <span className="ml-auto flex items-center gap-3">
                  {sayac}
                  {paylasDugmesi}
                </span>
              </div>
            </>
          ) : (
            <div className="flex justify-between border-t border-gray-100 pt-1 sm:justify-around">
              {fotograf}
              {KISAYOLLAR.map((k) => (
                <button key={k.tur} type="button" disabled={!hazirMi} onClick={() => kisayolAc(k.tur)} className={KISAYOL}>
                  <k.ikon aria-hidden className={`h-5 w-5 ${k.renk}`} />
                  {k.etiket}
                </button>
              ))}
            </div>
          )}
        </>
      ) : siki ? (
        <>
          <div className="flex items-start gap-2.5">
            {avatar}
            <div className="min-w-0 flex-1">{metinKutusu}</div>
            {fotograf}
          </div>
          {secimlerGorunur && (
            <div className="flex items-center gap-1.5">
              {secimler}
              {paylasDugmesi}
            </div>
          )}
          {secimlerGorunur && gorunurluk}
          {/* Sayaç kendi satırında: seçimlerin satırına girseydi 360 pikselde "Tür" kırpılırdı. */}
          {sayac && <p className="text-right leading-none">{sayac}</p>}
        </>
      ) : (
        <>
          {metinKutusu}
          <div className="flex flex-wrap items-center gap-2">
            {fotograf}
            {secimler}
            {gorunurluk}
            <span className="ml-auto flex items-center gap-3">
              {sayac}
              {paylasDugmesi}
            </span>
          </div>
        </>
      )}
      {hata && (
        <p role="alert" className="text-[13px] font-semibold text-rose-700">{hata}</p>
      )}
    </form>
  );
};
