import React from 'react';
import { Briefcase, Image as ImageIcon, Users } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';

/*
  Site sahibinin kendi tasarımının önü, yanı ve arkası; izniyle (29 Aralık
  2026). Kırpma hep üstten hizalı: tasarımın üstü kesilmesin.
*/
const FOTOGRAFLAR = [1, 2, 3].map((n) => `/anasayfa-gorselleri/okulda-${n}.webp`);

const FAYDALAR = [
  { ikon: ImageIcon, ad: 'Birikir', aciklama: 'Galeride kaybolmaz' },
  { ikon: Briefcase, ad: 'Şirket görür', aciklama: "StajımVar'dan başvurduğun" },
  { ikon: Users, ad: 'Çevren görür', aciklama: 'Alanın ve bağlantıların' },
];

/** Dosya inmezse kırık simge yerine kutunun açık zemini kalıyor. */
const Fotograf: React.FC<{ adres: string; sinif: string }> = ({ adres, sinif }) => {
  const [hata, setHata] = React.useState(false);
  return (
    <span className={`block min-h-0 min-w-0 overflow-hidden rounded-xl bg-blue-100 ${sinif}`}>
      {!hata && <img src={adres} alt="" decoding="async" onError={() => setHata(true)} className="h-full w-full object-cover object-top" />}
    </span>
  );
};

/**
 * "OKULDA YAPTIKLARIN GALERİDE KAYBOLMASIN" (29 Aralık 2026, kullanıcı kararı)
 *
 * Yalnız hiç paylaşımı olmayan öğrencide (useIlkPaylasimTesviki). Yazı
 * görselde değil HTML'de. Pano kutusu öteki afişlerle ortak ve boyu sabit;
 * yazı pencereye değil KUTUYA göre (`@container`) büyüyor. Kutu daralınca
 * önce fayda açıklamaları, sonra alt metin düşüyor: başlık, faydaların adı
 * ve düğme her genişlikte duruyor.
 */
export const OkuldaYaptiklarinSlayti: React.FC<{ gorunur: boolean; etiket: string; onPaylas: () => void }> = ({ gorunur, etiket, onPaylas }) => (
  <div
    role="group"
    aria-roledescription="slide"
    aria-label={`${etiket}: Okulda yaptıkların galeride kaybolmasın`}
    inert={!gorunur}
    className={`absolute inset-0 @container bg-[#edf3ff] transition-opacity duration-700 ease-out ${gorunur ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
  >
    <div className="flex h-full gap-3 pb-[34px] pl-4 pr-3 pt-3 @min-[560px]:gap-5 @min-[560px]:py-5 @min-[560px]:pl-14 @min-[560px]:pr-5">
      <div className="flex min-w-0 flex-1 flex-col items-start justify-center">
        <p className="text-[clamp(16px,5.8cqw,23px)] font-extrabold leading-[1.12] tracking-tight text-gray-900 @min-[560px]:text-[clamp(23px,3.7cqw,38px)]">
          Okulda yaptıkların
          <br />
          <span className="text-blue-600">galeride kaybolmasın</span>
        </p>
        <p className="mt-2 hidden max-w-[30rem] text-[13px] leading-normal text-gray-700 @min-[700px]:block @min-[960px]:text-[15px]">
          Diktiğin elbiseyi, yazdığın kodu, çizdiğin projeyi paylaş. CV'ne sığmayanı başvurduğun şirket de görsün.
        </p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 text-[13px] leading-snug text-gray-900 @min-[560px]:mt-2.5 @min-[560px]:gap-x-5">
          {FAYDALAR.map((f) => (
            <li key={f.ad} className="flex items-center gap-2">
              <f.ikon aria-hidden className="hidden h-5 w-5 shrink-0 text-blue-600 @min-[560px]:block" />
              <span>
                <b className="block font-bold">{f.ad}</b>
                <span className="hidden text-xs text-gray-600 @min-[960px]:block">{f.aciklama}</span>
              </span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={onPaylas}
          className={`mt-2 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 @min-[560px]:mt-3 ${RENK_GECISI} ${ODAK_HALKASI}`}
        >
          Yaptığını paylaş
        </button>
      </div>
      <div className="grid w-[25%] shrink-0 grid-cols-2 grid-rows-[1.7fr_1fr] gap-1.5 @min-[560px]:w-[35%] @min-[560px]:grid-cols-[1.6fr_1fr] @min-[560px]:grid-rows-2 @min-[560px]:gap-2">
        <Fotograf adres={FOTOGRAFLAR[0]} sinif="col-span-2 @min-[560px]:col-span-1 @min-[560px]:row-span-2" />
        <Fotograf adres={FOTOGRAFLAR[1]} sinif="" />
        <Fotograf adres={FOTOGRAFLAR[2]} sinif="" />
      </div>
    </div>
  </div>
);
