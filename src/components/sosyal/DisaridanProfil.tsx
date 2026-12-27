import React from 'react';
import { ArrowLeft, Eye } from 'lucide-react';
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
import { ZiyaretciYetenekleri } from './ProfilYetenekleri';
import { ProfilSayfaDuzeni } from './ProfilSayfaDuzeni';
import { SosyalProfilGorunumu } from './SosyalProfilGorunumu';

/**
 * "BAŞKASI GİBİ GÖR" — kendi profilin, ziyaretçi görünümüyle
 *
 * Görünüm `/profil/<ad>`ın bileşeni (`SosyalProfilGorunumu`,
 * `sahibiMi={false}`); ikinci bir ziyaretçi ekranı yazılmadı.
 *
 * VERİ SAHİBİN OTURUMUYLA OKUNUYOR, bu yüzden bakana göre değişen her şey
 * burada açıkça ele alınıyor:
 *   · Paylaşımlar kitle kuralıyla süzülüyor (`disaridanGorunenler`) ve
 *     paylaşım sayısı süzülen listeden geliyor; RPC sahibe hepsini sayıyor.
 *   · Profil gizliyse (`yayinda_mi` false) kimse göremiyor: profil hiç
 *     çizilmiyor, ziyaretçinin gördüğü cümle yazılıyor.
 *   · Mesaj, bağlantı, engelleme ve paylaş düğmeleri yok: `bakanId`
 *     verilmiyor. Kulüpler de yok: üyelik yalnız ortak kulübün üyesine
 *     okunuyor, "genel bir ziyaretçi" için cevabı olmayan bir soru.
 * Üçü de ekrandaki notta yazılı; önizleme eksiğini saklamıyor.
 */

type Bakis = 'alan' | 'diger';

interface Veri {
  profil: SosyalProfil;
  paylasimlar: SosyalPaylasim[] | null;
  sayaclar: SosyalSayaclar | null;
  okul: string | null;
  alanVar: boolean;
  vitrin: ProfilVitrini | null;
}

const KART = 'rounded-2xl border border-gray-200 bg-white p-5';

export const DisaridanProfil: React.FC<{
  kullaniciId: string;
  onKapat: () => void;
  onNavigate: (yol: string) => void;
}> = ({ kullaniciId, onKapat, onNavigate }) => {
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
  const secilen: Bakis = veri?.alanVar ? bakis : 'diger';
  const gorunenler = React.useMemo(
    () => (veri?.paylasimlar ? disaridanGorunenler(veri.paylasimlar, secilen, { resmiMi: veri.profil.resmiMi }) : []),
    [veri, secilen],
  );
  const gizliMi = Boolean(veri && !veri.profil.yayindaMi);

  const aciklama = gizliMi
    ? 'Profilin gizli: başkaları profilini ve paylaşımlarını göremez, aşağıdaki cümleyi görür.'
    : secilen === 'alan'
      ? 'Bağlantın olmayan ama seninle aynı mesleki alandaki bir üye profilini böyle görür. Yalnız bağlantılarına açık paylaşımların görünmez.'
      : 'Bağlantın ve alan arkadaşın olmayan bir üye profilini böyle görür. Bağlantılarına ya da alan grubuna açık paylaşımların görünmez.';

  const ustBilgi = (
    <section aria-label="Başkası gibi gör" className="mb-4 rounded-2xl border border-blue-200 bg-blue-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-gray-900">
          <Eye aria-hidden className="h-5 w-5 shrink-0 text-blue-700" /> Profilin dışarıdan
        </h2>
        <button
          type="button"
          onClick={onKapat}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 text-sm font-bold text-gray-900 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          <ArrowLeft aria-hidden className="h-4 w-4" /> Profilime dön
        </button>
      </div>
      {/* Notun yeri baştan ayrılıyor: metin gelince alttaki profil kaymasın. */}
      {durum === 'yukleniyor' && <div aria-hidden className="mt-3 h-[142px] animate-pulse rounded-xl bg-blue-100/60" />}
      {durum === 'hazir' && (
        <>
          {!gizliMi && veri?.alanVar && (
            <div role="group" aria-label="Kimin gözünden" className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  { id: 'alan', etiket: 'Alanındaki bir üye' },
                  { id: 'diger', etiket: 'Başka alandan bir üye' },
                ] as const
              ).map((b) => (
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
          <p className="mt-3 text-sm leading-relaxed text-gray-800">{aciklama}</p>
          {!gizliMi && (
            <p className="mt-1 text-[13px] leading-relaxed text-gray-600">
              Mesaj, bağlantı ve paylaş düğmeleri burada çizilmez. Kulüplerini yalnız aynı kulübün üyeleri görür. Giriş
              yapmayanlar profilini göremez.
            </p>
          )}
        </>
      )}
    </section>
  );

  const yetenekler = veri?.vitrin?.yetenekler ?? [];
  const hakkinda = veri && (
    <ProfilHakkinda
      sehir={veri.profil.sehir ?? null}
      linkedin={null}
      portfolyo={null}
      yetenekBolumu={yetenekler.length > 0 ? <ZiyaretciYetenekleri yetenekler={yetenekler} /> : undefined}
    />
  );

  let govde: React.ReactNode;
  if (durum === 'yukleniyor') {
    govde = <div aria-busy="true" className="h-80 animate-pulse rounded-2xl bg-gray-100" />;
  } else if (durum === 'hata' || !veri) {
    govde = (
      <div role="alert" className={`${KART} space-y-3 text-center`}>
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
      <div className={`${KART} space-y-2 text-center`}>
        <h1 className="text-lg font-extrabold text-gray-900">Bu profil şu anda görüntülenemiyor</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Adres yanlış olabilir ya da bu profil sana kapalı olabilir.
        </p>
      </div>
    );
  } else {
    govde = (
      <SosyalProfilGorunumu
        /* Bakış değişince sekme başa dönüyor ve kart durumları taşınmıyor. */
        key={secilen}
        profil={veri.profil}
        sahibiMi={false}
        okul={veri.okul}
        /* Liste okunamadıysa sayı da bilinmiyor: RPC'nin sayısı sahibinkidir, yazılmaz. */
        sayaclar={veri.sayaclar && veri.paylasimlar ? { ...veri.sayaclar, paylasim: gorunenler.length } : null}
        sayacDurumu="hazir"
        paylasimlar={gorunenler}
        /* Sahibin oturumu hepsini okuyor; süzülen listede yoksa kart etiketi de yok. */
        oneCikanId={veri.vitrin?.oneCikanId ?? null}
        hakkindaIcerigi={hakkinda}
        paylasimDurumu={veri.paylasimlar ? 'hazir' : 'hata'}
        onPaylasimlariYenile={() => setDeneme((n) => n + 1)}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <ProfilSayfaDuzeni
      yanSutun={
        veri && durum === 'hazir' && !gizliMi ? (
          hakkinda
        ) : durum === 'yukleniyor' ? (
          /* Sütun sonradan açılsaydı ortadaki profil yana kayardı. */
          <div aria-hidden className="h-[102px] animate-pulse rounded-2xl bg-gray-100" />
        ) : undefined
      }
    >
      {ustBilgi}
      {govde}
    </ProfilSayfaDuzeni>
  );
};
