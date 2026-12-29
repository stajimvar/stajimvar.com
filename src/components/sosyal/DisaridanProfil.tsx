import React from 'react';
import { ArrowLeft, Info, Lock } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import {
  kendiSosyalProfiliGetir,
  paylasimlariGetir,
  profilVitriniGetir,
  sosyalOkullariniGetir,
  sosyalSayaclariGetir,
  type ProfilVitrini,
  type SosyalPaylasim,
  type SosyalProfil,
  type SosyalSayaclar,
} from '../../lib/queries/sosyal';
import { profilinMeslekiAlani } from '../../lib/queries/mesleki-alan';
import { disaridanGorunenler } from '../../lib/disaridan-gorunum.mjs';
import { ProfilHakkinda } from './ProfilYanParcalari';
import type { HakkindaEki } from './ZiyaretciYanSutun';
import { ProfilSayfaDuzeni } from './ProfilSayfaDuzeni';
import { SosyalProfilGorunumu } from './SosyalProfilGorunumu';
import { SM_SORGUSU, useGenisEkran } from './useGenisEkran';

/**
 * "BAŞKASI GİBİ GÖR" — kendi profilin, ziyaretçi görünümüyle
 *
 * Görünüm `/profil/<ad>`ın bileşeni (`SosyalProfilGorunumu`,
 * `sahibiMi={false}`); ikinci bir ziyaretçi ekranı yazılmadı.
 *
 * VERİ SAHİBİN OTURUMUYLA OKUNUYOR, bu yüzden bakana göre değişen her şey
 * burada açıkça ele alınıyor:
 *   · Paylaşımlar görünürlük kuralıyla süzülüyor (`disaridanGorunenler`) ve
 *     paylaşım sayısı süzülen listeden geliyor; RPC sahibe hepsini sayıyor.
 *   · Profil gizliyse (`yayinda_mi` false) kimse göremiyor: profil hiç
 *     çizilmiyor, ziyaretçinin gördüğü cümle yazılıyor.
 *   · Mesaj, bağlantı, engelleme ve paylaş düğmeleri yok: `bakanId`
 *     verilmiyor. Kulüpler de yok: üyelik yalnız ortak kulübün üyesine
 *     okunuyor, "genel bir ziyaretçi" için cevabı olmayan bir soru.
 * Üçü de ekrandaki notta yazılı; önizleme eksiğini saklamıyor.
 */

type Bakis = 'alan' | 'diger' | 'sirket';

interface Veri {
  profil: SosyalProfil;
  paylasimlar: SosyalPaylasim[] | null;
  sayaclar: SosyalSayaclar | null;
  okul: string | null;
  alanVar: boolean;
  vitrin: ProfilVitrini | null;
}

const KART = 'rounded-2xl border border-gray-200 bg-white p-5';
/** Profil kartıyla (`OGRENCI_SUTUNU`) aynı genişlik ve hiza. */
const SUTUN = 'sm:mx-auto sm:max-w-[600px]';

const SIRKET_CUMLESI =
  "StajımVar'dan başvurduğun ve kaydettiğin doğrulanmış şirketler profil paylaşımlarındaki fotoğrafları görebilir. Yazdıklarını ve kulüp paylaşımlarını göremezler.";
const cizilmeyenler = (bakis: Bakis) =>
  `${
    bakis === 'sirket'
      ? 'Fotoğrafların şirketin ekranında başka bir düzenle görünebilir.'
      : 'Bakan kişi bağlantın değil sayılır. Mesaj, bağlantı ve paylaş düğmelerini o görür, burada çizilmez.'
  } Kulüplerini yalnız aynı kulübün üyeleri görür; kulüpte yazdıkların profilinde hiç çıkmaz. Giriş yapmayanlar profilini göremez.`;

/**
 * Açıklama, sayfanın ÜSTÜNDE açılan bir kutuda: satır içinde açılsaydı
 * önizlenen profil aşağı kayardı. Esc ve dışarı basış kapatıyor.
 */
const BilgiDugmesi: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [acik, setAcik] = React.useState(false);
  const kap = React.useRef<HTMLDivElement>(null);
  const dugme = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (!acik) return;
    const disari = (olay: MouseEvent) => {
      if (!kap.current?.contains(olay.target as Node)) setAcik(false);
    };
    const kacis = (olay: KeyboardEvent) => {
      if (olay.key !== 'Escape') return;
      setAcik(false);
      dugme.current?.focus();
    };
    document.addEventListener('mousedown', disari);
    document.addEventListener('keydown', kacis);
    return () => {
      document.removeEventListener('mousedown', disari);
      document.removeEventListener('keydown', kacis);
    };
  }, [acik]);
  return (
    <div ref={kap} className="ml-auto">
      <button
        ref={dugme}
        type="button"
        aria-label="Bu görünüm hakkında bilgi"
        aria-expanded={acik}
        aria-controls="disaridan-bilgi"
        onClick={() => setAcik((a) => !a)}
        className={`grid h-11 w-11 cursor-pointer place-items-center rounded-full text-blue-800 hover:bg-blue-100 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        <Info aria-hidden className="h-5 w-5" />
      </button>
      <div
        id="disaridan-bilgi"
        hidden={!acik}
        className="absolute inset-x-0 top-full z-20 mt-1.5 space-y-2 rounded-2xl border border-gray-200 bg-white p-4 text-sm leading-relaxed text-gray-700 shadow-lg"
      >
        {children}
      </div>
    </div>
  );
};

export const DisaridanProfil: React.FC<{
  kullaniciId: string;
  onKapat: () => void;
  onNavigate: (yol: string) => void;
  /** /cv'nin sol sütunu; yalnız üç sütunlu genişlikte çiziliyor. */
  solSutun?: React.ReactNode;
  /** Profil okunana kadarki tahmin: sağ sütunun yeri baştan ayrılsın. */
  sehirVar?: boolean;
}> = ({ kullaniciId, onKapat, onNavigate, solSutun, sehirVar = false }) => {
  const telefonda = !useGenisEkran(SM_SORGUSU);
  const [veri, setVeri] = React.useState<Veri | null>(null);
  const [durum, setDurum] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  const [deneme, setDeneme] = React.useState(0);
  const [bakis, setBakis] = React.useState<Bakis>('alan');

  React.useEffect(() => {
    let iptal = false;
    setDurum('yukleniyor');
    (async () => {
      const profil = await kendiSosyalProfiliGetir(kullaniciId);
      if (!profil) throw new Error('Profil satırı yok');
      const [paylasimlar, sayaclar, okullar, alan, vitrin] = await Promise.all([
        paylasimlariGetir(profil.profilId).catch(() => null),
        sosyalSayaclariGetir(profil.profilId).catch(() => null),
        sosyalOkullariniGetir([profil.profilId]).catch(() => null),
        profilinMeslekiAlani(profil.profilId, profil.bolumId).catch(() => null),
        profilVitriniGetir(profil.profilId),
      ]);
      if (iptal) return;
      setVeri({ profil, paylasimlar, sayaclar, okul: okullar?.get(profil.profilId) ?? null, alanVar: Boolean(alan), vitrin });
      setDurum('hazir');
    })().catch(() => !iptal && setDurum('hata'));
    return () => {
      iptal = true;
    };
  }, [kullaniciId, deneme]);

  /* Mesleki alanı olmayanın alan paylaşımını kimse göremiyor; o bakış sunulmuyor. */
  const secilen: Bakis = bakis === 'alan' && !veri?.alanVar ? 'diger' : bakis;
  const bakislar: { id: Bakis; etiket: string; kisa: string }[] = [
    ...(veri?.alanVar ? [{ id: 'alan' as const, etiket: 'Alanındaki bir üye', kisa: 'Alanındaki' }] : []),
    { id: 'diger', etiket: 'Başka alandan bir üye', kisa: 'Başka alandan' },
    /* Şirket ve resmî hesap başvuru yapmıyor. */
    ...(veri && !veri.profil.resmiMi && !veri.profil.sirketId ? [{ id: 'sirket' as const, etiket: 'Başvurduğum şirket', kisa: 'Şirket' }] : []),
  ];
  const gorunenler = React.useMemo(
    () => (veri?.paylasimlar ? disaridanGorunenler(veri.paylasimlar, secilen, { resmiMi: veri.profil.resmiMi }) : []),
    [veri, secilen],
  );
  const gizliMi = Boolean(veri && !veri.profil.yayindaMi);

  /*
    GÖRÜNMEYENLERİN SAYISI gerçek listeden; sıfırsa cümle yok. İkinci bakışta
    alan paylaşımları da gizli: yalnız ilkini saymak eksiği saklamak olurdu.
  */
  const sayi = (kitle: string) => veri?.paylasimlar?.filter((p) => !p.arsivAni && p.kitle === kitle).length ?? 0;
  const baglantiya = sayi('baglantilarim');
  const gizliKumeler = (bakan: Bakis) => {
    const alana = bakan !== 'alan' ? sayi('alan-toplulugum') : 0;
    const profile = bakan === 'diger' ? sayi('profil') : 0;
    return [
      profile > 0 && `${profile} paylaşımın yalnız alanındakilere ve bağlantılarına`,
      baglantiya > 0 && `${baglantiya} paylaşımın yalnız bağlantılarına`,
      alana > 0 && `${alana} paylaşımın yalnız alanındaki üyelere`,
    ].filter(Boolean);
  };
  const gizliler = gizliKumeler(secilen);

  /* TELEFON DÜZENİ; `sm` ve üstünde aşağıdaki ince şerit. */
  const telefonBilgisi = (
    <section aria-label="Başkası gibi gör" className="mb-4 rounded-2xl border border-blue-200 bg-blue-50 px-4 pb-1 pt-3 sm:px-5">
      <button
        type="button"
        onClick={onKapat}
        className={`mb-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
      >
        <ArrowLeft aria-hidden className="h-4 w-4" /> Profilime dön
      </button>
      {/* Kutunun yeri baştan ayrılıyor: metin gelince alttaki profil kaymasın. */}
      {durum === 'yukleniyor' && <div aria-hidden className="mb-2 h-[118px] animate-pulse rounded-xl bg-blue-100/60" />}
      {durum === 'hazir' && (
        <>
          <div className="flex min-h-11 flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-bold text-gray-900">
              {gizliMi
                ? 'Profilin gizli: başkaları aşağıdaki cümleyi görür.'
                : bakislar.length > 1
                  ? 'Profilini böyle görüyor:'
                  : 'Bağlantın olmayan bir üye profilini böyle görüyor.'}
            </h2>
            {!gizliMi && bakislar.length > 1 && (
              <div role="group" aria-label="Kimin gözünden" className="flex flex-wrap gap-2">
                {bakislar.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={secilen === b.id}
                    onClick={() => setBakis(b.id)}
                    className={`min-h-11 cursor-pointer rounded-full border px-4 text-sm font-bold ${RENK_GECISI} ${ODAK_HALKASI} ${
                      secilen === b.id
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-gray-300 bg-white text-gray-800 hover:bg-gray-50'
                    }`}
                  >
                    {b.etiket}
                  </button>
                ))}
              </div>
            )}
          </div>
          {!gizliMi && secilen === 'sirket' && (
            <p className="mt-2 text-sm leading-relaxed text-blue-900">
              {SIRKET_CUMLESI}
            </p>
          )}
          {!gizliMi && gizliler.length > 0 && (
            <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-blue-900">
              <Lock aria-hidden className="mt-1 h-4 w-4 shrink-0" />
              <span>
                <b className="font-bold">{gizliler.join(', ')} açık,</b> burada görünmez. Bu notu yalnız sen görürsün.
              </span>
            </p>
          )}
          {!gizliMi && (
            <details className="text-[13px] leading-relaxed text-gray-700">
              <summary className={`flex min-h-11 w-fit cursor-pointer items-center font-semibold text-blue-800 hover:underline ${ODAK_HALKASI}`}>
                Burada çizilmeyenler
              </summary>
              <p className="pb-3">{cizilmeyenler(secilen)}</p>
            </details>
          )}
        </>
      )}
    </section>
  );

  const secenekli = durum === 'hazir' && !gizliMi;
  const genisSerit = (
    <section aria-label="Başkası gibi gör" className={`mb-3 ${SUTUN}`}>
      <div className="relative flex min-h-14 flex-wrap items-center gap-1.5 rounded-2xl border border-blue-200 bg-blue-50 px-1.5 py-[5px]">
        <button
          type="button"
          onClick={onKapat}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-bold text-gray-900 hover:bg-blue-100 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          <ArrowLeft aria-hidden className="h-4 w-4" /> Profilime dön
        </button>
        {durum === 'hazir' && (gizliMi || bakislar.length < 2) && (
          <h2 className="min-w-0 flex-1 text-sm font-semibold text-gray-900">
            {gizliMi ? 'Profilin gizli: başkaları aşağıdaki cümleyi görür.' : 'Bağlantın olmayan bir üye profilini böyle görüyor.'}
          </h2>
        )}
        {secenekli && bakislar.length > 1 && (
          <div role="group" aria-label="Profilini böyle görüyor" className="flex flex-wrap items-center gap-1.5">
            <span aria-hidden className="text-sm text-gray-600">Gören:</span>
            {/* Tam ad 600 pikselde sığmıyor; görünen kısaltma tam adın içinde geçiyor, sesle komut da çalışıyor. */}
            {bakislar.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-label={b.etiket}
                title={b.etiket}
                aria-pressed={secilen === b.id}
                onClick={() => setBakis(b.id)}
                className={`min-h-11 cursor-pointer rounded-full border px-3.5 text-sm font-bold ${RENK_GECISI} ${ODAK_HALKASI} ${
                  secilen === b.id ? 'border-blue-600 bg-blue-600 text-white' : 'border-gray-300 bg-white text-gray-800 hover:bg-gray-50'
                }`}
              >
                {b.kisa}
              </button>
            ))}
          </div>
        )}
        {secenekli && (
          <BilgiDugmesi>
            {secilen === 'sirket' && <p>{SIRKET_CUMLESI}</p>}
            <p>{cizilmeyenler(secilen)}</p>
            {gizliler.length > 0 && <p>Şeridin altındaki notu yalnız sen görürsün.</p>}
          </BilgiDugmesi>
        )}
      </div>
      {/*
        NOTLARIN HEPSİ AYNI HÜCREDE: yer en uzununa göre ayrılıyor, seçenek
        değişince alttaki profil kaymıyor. Seçili olmayan `invisible`, ekran
        okuyucuya da kapalı.
      */}
      {!gizliMi && durum !== 'hata' && (
        <div className="mt-1.5 grid min-h-5 px-3 text-[13px] leading-5 text-gray-700">
          {secenekli &&
            bakislar.map((b) => {
              const kumeler = gizliKumeler(b.id);
              return (
                <p key={b.id} className={`[grid-area:1/1] ${secilen === b.id ? '' : 'invisible'}`}>
                  {b.id === 'sirket' && 'Şirket yalnız fotoğraflarını görür; yazdıklarını ve kulüpleri görmez. '}
                  {kumeler.length > 0 && (
                    <>
                      <Lock aria-hidden className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
                      {kumeler.join(', ')} açık, burada görünmez.
                    </>
                  )}
                </p>
              );
            })}
        </div>
      )}
    </section>
  );

  const hakkinda = (ek: HakkindaEki = {}) => veri && (
    <ProfilHakkinda
      katilma={ek.katilma}
      ekSatirlar={ek.satirlar}
      sehir={veri.profil.sehir ?? null}
      linkedin={null}
      portfolyo={null}
    />
  );

  let govde: React.ReactNode;
  if (durum === 'yukleniyor') {
    govde = <div aria-busy="true" className={`h-80 animate-pulse rounded-2xl bg-gray-100 ${SUTUN}`} />;
  } else if (durum === 'hata' || !veri) {
    govde = (
      <div role="alert" className={`${KART} ${SUTUN} space-y-3 text-center`}>
        <p className="text-sm text-gray-700">Profilinin dışarıdan görünümü alınamadı.</p>
        <button
          type="button"
          onClick={() => setDeneme((n) => n + 1)}
          className={`min-h-11 cursor-pointer rounded-full border border-gray-300 px-4 text-sm font-bold text-gray-900 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          Yeniden dene
        </button>
      </div>
    );
  } else if (gizliMi) {
    /* `/profil/<ad>`ın güvenli ekranındaki cümlenin aynısı. */
    govde = (
      <div className={`${KART} ${SUTUN} space-y-2 text-center`}>
        <h1 className="text-lg font-extrabold text-gray-900">Bu profil şu anda görüntülenemiyor</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Adres yanlış olabilir ya da bu profil sana kapalı olabilir.
        </p>
      </div>
    );
  } else {
    govde = (
      /* Telefonda başlık ekranın iki kenarına yaslı; `/cv`nin yan dolgusu geri alınıyor. */
      <div className="max-sm:-mx-4">
      <SosyalProfilGorunumu
        /* `key` yok: yeniden kurulunca başlık iskelete dönüp sayfayı oynatıyordu; açık sekme de korunuyor. */
        profil={veri.profil}
        sahibiMi={false}
        okul={veri.okul}
        /* Liste okunamadıysa sayı da bilinmiyor: RPC'nin sayısı sahibinkidir, yazılmaz. */
        sayaclar={veri.sayaclar && veri.paylasimlar ? { ...veri.sayaclar, paylasim: gorunenler.length } : null}
        sayacDurumu="hazir"
        paylasimlar={gorunenler}
        /* Sahibin oturumu hepsini okuyor; süzülen listede yoksa kart etiketi de yok. */
        oneCikanId={veri.vitrin?.oneCikanId ?? null}
        /* Şehir yoksa söyleyecek bir şey yok, sekme de yok; telefonda katılma tarihi burada. */
        hakkindaIcerigi={telefonda || veri.profil.sehir ? hakkinda : undefined}
        paylasimDurumu={veri.paylasimlar ? 'hazir' : 'hata'}
        onPaylasimlariYenile={() => setDeneme((n) => n + 1)}
        onNavigate={onNavigate}
      />
      </div>
    );
  }

  /*
    SAĞ SÜTUN BOŞSA TEK SÜTUN, ORTADA: sol sütun (sahibin kendi önerileri)
    tek başına kalsaydı profil yana kayardı. Bakışa bağlı değil, seçenek
    değişince düzen aynı.
  */
  const yanVar = veri && durum === 'hazir' ? !gizliMi && Boolean(veri.profil.sehir) : durum === 'yukleniyor' && sehirVar;
  return (
    <ProfilSayfaDuzeni
      solSutun={yanVar ? solSutun : undefined}
      yanSutun={
        !yanVar ? undefined : durum === 'hazir' ? (
          hakkinda()
        ) : (
          /* Sütun sonradan açılsaydı ortadaki profil yana kayardı. */
          <div aria-hidden className="h-[102px] animate-pulse rounded-2xl bg-gray-100" />
        )
      }
    >
      {telefonda ? telefonBilgisi : genisSerit}
      {govde}
    </ProfilSayfaDuzeni>
  );
};
