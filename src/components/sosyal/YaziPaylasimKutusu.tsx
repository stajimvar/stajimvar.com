import React from 'react';
import { CircleHelp, Image as ImageIcon, Lock, PenLine, Users } from 'lucide-react';
import { SIRKETE_ACIK_GORUNURLUK_NOTU } from '../../lib/kulup-kurallari.mjs';
import { useSirketIzni } from '../../lib/useSirketIzni';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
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

/**
 * Kapalı kutunun altındaki kısayollar. Türü bunlar veriyor, ekranda seçici
 * yok (28 Aralık 2026): kullanıcı "Tür: Genel" kutusunun ne işe yaradığını
 * anlamadı.
 */
const KISAYOLLAR = [
  { tur: 'soru', etiket: 'Soru sor', ikon: CircleHelp, renk: 'text-orange-600', yerTutucu: 'Sorunu yaz…' },
  { tur: 'deneyim', etiket: 'Deneyim yaz', ikon: PenLine, renk: 'text-violet-600', yerTutucu: 'Deneyimini yaz…' },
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
   * fotoğraf simgesi). Kimin göreceği, fotoğraf ve Paylaş kutuya dokununca
   * altta açılıyor.
   */
  siki?: boolean;
  /**
   * Yalnız `siki`de. Avatar kutunun içinde, çünkü açılan satır onun ALTINDAN
   * başlıyor ve satırın tamamını kullanıyor.
   */
  avatar?: React.ReactNode;
  /**
   * Topluluk akışı (28 Aralık 2026, kullanıcı tasarımı): kapalıyken avatar, tek
   * satır metin kutusu ve üç yazılı kısayol. Kimin göreceği ve Paylaş kutu
   * açılınca kısayolların yerine geliyor.
   */
  sade?: boolean;
  /**
   * Yalnız `sade`de, telefonda (28 Aralık 2026, kullanıcı tasarımı): kapalıyken
   * tek satır; fotoğraf kutunun sağında ayrı düğme. "Soru sor" ve "Deneyim yaz"
   * kutu açılınca içeride seçiliyor.
   */
  tekSatir?: boolean;
  /** Yalnız `sade`de: günün sorusu kutuyu bu soruyu alıntılayarak açıyor. `no` her basışta değişiyor. */
  soruIstegi?: { soru: string; no: number } | null;
  /**
   * Yarım yazının saklandığı yer. Topluluk'ta kulüp değişince kutu yeniden
   * kuruluyor (yazı yanlış kulübe gitmesin); geri dönünce yazı yerinde olsun.
   */
  taslak?: YaziTaslagi;
}> = ({ hazirMi, paylasabilirMi, onOnKosulEksik, onTamamlandi, kulupId, yerTutucu = 'Ne düşünüyorsun?', metinId, siki = false, avatar, sade = false, tekSatir = false, soruIstegi = null, taslak }) => {
  const sirketIzni = useSirketIzni();
  const [metin, setMetin] = React.useState(taslak?.metin ?? '');
  /* Alıntılanan soru kutuya YAZILMIYOR: altında kart olarak duruyor, gönderirken ekleniyor. */
  const [alinti, setAlinti] = React.useState<string | null>(taslak?.alinti ?? null);
  /* Kısayoldan geliyor. Boş taslakta tür taşınmıyor: kutu kapalı açılıyor, düz tıklama türsüz. */
  const [tur, setTur] = React.useState<PaylasimTuru | ''>(taslak?.metin ? (taslak.tur ?? '') : '');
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
    setTur('');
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

  /*
    BOŞ KUTU DIŞARI TIKLANINCA KAPANIYOR: kapanmasaydı "Soru sor"dan vazgeçip
    sonra yazan kişinin yazısı, ekranda hiçbir iz olmadan soru sayılırdı.
    `click` dinleniyor, `blur` değil: blur'da kapanan kutu alttaki düğmeyi
    parmağın altından kaydırır, dokunuş boşa giderdi. `composedPath`, çünkü
    basılan kısayol o sırada DOM'dan kalkmış oluyor. Fotoğraf ekranı `body`de
    ama bu kutunun parçası: kutu kapansaydı o ekran da giderdi.
  */
  const formRef = React.useRef<HTMLFormElement>(null);
  const bosAcik = sade && acildi && metin.length === 0 && alinti === null;
  const kapat = () => {
    setTur('');
    setAcildi(false);
  };
  React.useEffect(() => {
    if (!bosAcik) return;
    const disTik = (olay: MouseEvent) => {
      const icinde = olay
        .composedPath()
        .some((d) => d === formRef.current || (d instanceof HTMLElement && 'fotografEkrani' in d.dataset));
      if (!icinde) kapat();
    };
    document.addEventListener('click', disTik);
    return () => document.removeEventListener('click', disTik);
  }, [bosAcik]);

  const uzunluk = metin.trim().length;
  /* Sunucudaki 280 sınırı soruyu da sayıyor; sayaç cevaba kalan yeri gösteriyor. */
  const sinir = cevapSiniri(alinti, YAZI_EN_FAZLA);
  const asti = metin.length > sinir;

  const bosalt = () => {
    anahtar.current = crypto.randomUUID();
    /* Kutu bu arada kapandıysa effect çalışmıyor; gönderilmiş yazı taslakta kalmasın. */
    if (taslak) Object.assign(taslak, { metin: '', alinti: null, tur: '', anahtar: anahtar.current });
    setMetin('');
    setAlinti(null);
    kapat();
  };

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
      bosalt();
      onTamamlandi();
    } catch (sorun) {
      setHata(sorun instanceof SosyalHata ? sorun.message : 'Paylaşılamadı. Bağlantını kontrol edip yeniden dene.');
    } finally {
      kilit.current = false;
      setGonderiliyor(false);
    }
  };

  const gorunurluk = (
    <p className="flex min-w-0 items-start gap-1.5 text-[13px] leading-snug text-gray-600">
      {kulupId ? <Lock aria-hidden className="mt-px h-4 w-4 shrink-0" /> : <Users aria-hidden className="mt-px h-4 w-4 shrink-0" />}
      {!kulupId && sirketIzni === true ? SIRKETE_ACIK_GORUNURLUK_NOTU : kulupId ? KULUP_GORUNURLUK_NOTU : PROFIL_GORUNURLUK_NOTU}
    </p>
  );

  const acik = acildi || metin.length > 0 || alinti !== null;
  const kapaliTekSatir = sade && tekSatir && !acik;

  const fotograf = (
    <FotografPaylasGirisi
      hazirMi={hazirMi}
      paylasabilirMi={paylasabilirMi}
      onOnKosulEksik={onOnKosulEksik}
      kulupId={kulupId}
      varsayilanTur={tur || null}
      baslangicAciklama={metin}
      alinti={alinti}
      onTamamlandi={() => {
        bosalt();
        onTamamlandi();
      }}
      ikon={ImageIcon}
      dugmeSinifi={kapaliTekSatir ? `absolute right-0.5 top-0 grid h-11 w-11 cursor-pointer place-items-center rounded-full ${ODAK_HALKASI}` : sade ? KISAYOL : `inline-flex cursor-pointer items-center rounded-xl text-sm font-bold text-gray-700 hover:bg-blue-50 hover:text-blue-700 ${
        siki ? 'h-11 w-11 shrink-0 justify-center' : 'min-h-11 gap-1.5 px-3'
      } ${RENK_GECISI} ${ODAK_HALKASI}`}
      ikonSinifi={sade ? `${kapaliTekSatir ? 'h-6 w-6' : 'h-5 w-5'} text-emerald-600` : siki ? 'h-6 w-6 text-blue-600' : 'h-5 w-5 text-blue-600'}
      etiket={siki || kapaliTekSatir ? undefined : 'Fotoğraf'}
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

  /* Fotoğraf solda, sayaç ve Paylaş sağda; üç yerleşimde de aynı satır. */
  const altSatir = (
    <div className={`flex items-center justify-between gap-3 ${sade ? 'pb-2' : ''}`}>
      {/* Eksi boşluk: düğmenin iç boşluğu simgeyi üstteki satırdan içeride gösteriyordu. */}
      <span className={sade ? '-ml-2 sm:-ml-3' : siki ? '-ml-2.5' : '-ml-3'}>{fotograf}</span>
      <span className="flex items-center gap-3">
        {sayac}
        {paylasDugmesi}
      </span>
    </div>
  );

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
        sade ? `py-2 text-base ${acik ? 'rounded-2xl' : 'rounded-[22px]'} ${kapaliTekSatir ? 'pr-12' : ''}` : siki ? 'rounded-2xl py-2 text-base' : 'rounded-2xl py-3 text-[15px]'
      } ${ODAK_HALKASI}`}
    />
  );

  return (
    <form
      ref={formRef}
      onSubmit={gonder}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && bosAcik) kapat();
      }}
      className="min-w-0 flex-1 space-y-2"
    >
      <label htmlFor={metinKimligi} className="sr-only">Yazı paylaş</label>
      {sade ? (
        <>
          <div className="flex items-start gap-3">
            {avatar}
            <div className="relative min-w-0 flex-1">
              {metinKutusu}
              {kapaliTekSatir && fotograf}
            </div>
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
              {/* Cevapta tür yok: günün sorusuna yanıt ayrıca soru ya da deneyim sayılmıyor. */}
              {tekSatir && !alinti && (
                <div role="group" aria-label="Paylaşımın türü" className="flex gap-2">
                  {KISAYOLLAR.map((k) => {
                    const secili = tur === k.tur;
                    return (
                      <button
                        key={k.tur}
                        type="button"
                        disabled={!hazirMi}
                        aria-pressed={secili}
                        onClick={() => (secili ? setTur('') : kisayolAc(k.tur))}
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-semibold ${
                          secili ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-700'
                        } ${RENK_GECISI} ${ODAK_HALKASI}`}
                      >
                        <k.ikon aria-hidden className={`h-5 w-5 ${secili ? '' : k.renk}`} />
                        {k.etiket}
                      </button>
                    );
                  })}
                </div>
              )}
              {gorunurluk}
              {altSatir}
            </>
          ) : tekSatir ? null : (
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
            {!secimlerGorunur && fotograf}
          </div>
          {secimlerGorunur && gorunurluk}
          {secimlerGorunur && altSatir}
        </>
      ) : (
        <>
          {metinKutusu}
          {gorunurluk}
          {altSatir}
        </>
      )}
      {hata && (
        <p role="alert" className="text-[13px] font-semibold text-rose-700">{hata}</p>
      )}
    </form>
  );
};
