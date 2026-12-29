import React from 'react';
import { Plus, LayoutGrid, Users } from 'lucide-react';
import type { AlanToplulugu, BaglantiKisisi } from '../../lib/queries/sosyal';
import { hareketCumlesi, rozetYazisi, toplamHareket } from '../../lib/kulup-hareketleri.mjs';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { YUVA_SAYISI, kisaKulupAdi, seritYuvalari } from '../../lib/topluluk-seridi.mjs';
import { KulupKaresi } from './KulupAkisi';
import { ProfilFotografi } from './ProfilFotografi';
import { KulupPenceresi, kulupAkisYolu, uyeOlunanKulupler, type KulupVerisi } from './ToplulukKulupleri';

/**
 * TOPLULUK'UN TELEFON ŞERİDİ: Bağlantılar, üye olduğun kulüpler, kişiler.
 *
 * KULÜPLER ŞERİTTE (28 Aralık 2026, kullanıcı tasarımı): altındaki ayrı
 * "Akış" seçici satırı kalktı. Kare = kulüp, daire = kişi. Kulübe dokununca
 * sayfadan çıkmadan onun paylaşımları açılıyor.
 *
 * YANA KAYDIRMA YOK (kullanıcı kuralı): beş eşit yuva; hangi yuvada ne
 * olacağı `lib/topluluk-seridi`nde.
 *
 * KİŞİ KÜRESİ PROFİLE GÖTÜRÜR (kullanıcı kararı, 24 Eylül 2026): önce akışı
 * o kişiye süzüyordu ve paylaşımı olmayanda ekran boş kalıyordu. Küre gerçek
 * `<a href>`: orta tuş ve "yeni sekmede aç" çalışıyor.
 *
 * Dar yuvada yalnız ilk ad yazıyor; tam ad bağlantının adında.
 *
 * AD UYDURULMUYOR: profili RLS'e takılan bağlantı şeritte çizilmiyor
 * (`profil === null`). Kullanıcı adı boşsa gidilecek adres yok; küre düz öğe.
 */

export function kisiAdi(kisi: BaglantiKisisi): string {
  return kisi.profil?.gorunenAd?.trim() || kisi.profil?.kullaniciAdi || '';
}

/* 56 piksel kare + ad satırı: 44 piksellik dokunma hedefinin üstünde. */
const OGE = `flex w-full min-w-0 flex-col items-center gap-1.5 rounded-xl ${ODAK_HALKASI}`;
const KURE = 'h-14 w-14';
const AD = 'block w-full truncate text-center text-[13px] font-medium leading-tight tracking-tight text-slate-700';
const KUTU = `${KURE} flex items-center justify-center rounded-2xl bg-gray-100 text-slate-800`;
const SERIT_KABI = '-mx-4 border-b border-gray-200 bg-white px-1.5 py-3 sm:mx-0 sm:rounded-2xl sm:border';
const YUVALAR = 'grid grid-cols-5 gap-x-0.5';

/** Rozet GERÇEK sayı; sıfırken hiç çizilmiyor. Anlamı bağlantının adında. */
const Rozet: React.FC<{ adet: number }> = ({ adet }) =>
  adet > 0 ? (
    <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[13px] font-bold leading-none tabular-nums text-white">
      {rozetYazisi(adet)}
    </span>
  ) : null;

const KisiKuresi: React.FC<{ kisi: BaglantiKisisi }> = ({ kisi }) => (
  <span aria-hidden className={`${KURE} block rounded-full bg-gray-200 p-[2.5px]`}>
    <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white">
      <ProfilFotografi
        ad={kisiAdi(kisi) || '?'}
        yol={kisi.profil?.avatarYolu ?? null}
        className="h-full w-full rounded-full"
      />
    </span>
  </span>
);

/**
 * Bağlantılar ya da kulüpler okunurken şeridin yeri. Ölçüler şeritle aynı
 * sabitlerden: içerik gelince alttakiler kaymıyor.
 */
export const BaglantiSeridiIskeleti: React.FC = () => (
  <div aria-hidden data-iskelet="baglanti-seridi" className={SERIT_KABI}>
    <div className={YUVALAR}>
      {Array.from({ length: YUVA_SAYISI }, (_, i) => (
        <div key={i} className={`${OGE} animate-pulse`}>
          <span className={`${KURE} block rounded-2xl bg-gray-100`} />
          <span className={AD}>
            <span className="inline-block h-2.5 w-10 rounded bg-gray-100" />
          </span>
        </div>
      ))}
    </div>
  </div>
);

export const BaglantiSeridi: React.FC<{
  kisiler: BaglantiKisisi[];
  bekleyenIstek: number;
  /** Şirket hesabında null: kulüp ve katılma yuvası çizilmiyor. */
  kulupVerisi: KulupVerisi | null;
  hareketler: ReadonlyMap<string, number>;
  secili: AlanToplulugu | null;
  onBaglantilar: () => void;
  onNavigate: (yol: string) => void;
}> = ({ kisiler, bekleyenIstek, kulupVerisi, hareketler, secili, onBaglantilar, onNavigate }) => {
  const [pencereAcik, setPencereAcik] = React.useState(false);
  const pencereyiKapat = React.useCallback(() => setPencereAcik(false), []);
  /* Liste alınamadıysa "kulübün yok, katıl" denmiyor. */
  const kuluplerOkundu = kulupVerisi?.durum === 'hazir';
  const yuvalar = seritYuvalari({
    kulupler: kuluplerOkundu ? uyeOlunanKulupler(kulupVerisi.kulupler) : [],
    seciliSlug: secili?.slug ?? null,
    kisiler: kisiler.filter((k) => k.profil !== null),
    katilabilir: kuluplerOkundu,
  });
  const gizliHareket = toplamHareket(yuvalar.gizliler, hareketler);

  const git = (yol: string) => (olay: React.MouseEvent<HTMLAnchorElement>) => {
    if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
    olay.preventDefault();
    onNavigate(yol);
  };

  return (
    <nav aria-label="Bağlantılarım ve kulüplerim" className={SERIT_KABI}>
      <ul className={YUVALAR}>
        <li className="min-w-0">
          <button
            type="button"
            onClick={onBaglantilar}
            aria-label={bekleyenIstek > 0 ? `Bağlantılar, ${bekleyenIstek} bekleyen istek` : 'Bağlantılar'}
            className={`${OGE} cursor-pointer`}
          >
            <span aria-hidden className={`${KUTU} relative hover:bg-gray-200`}>
              <Users className="h-6 w-6" strokeWidth={1.75} />
              <Rozet adet={bekleyenIstek} />
            </span>
            <span aria-hidden className={AD}>Bağlantılar</span>
          </button>
        </li>

        {yuvalar.kulupler.map((k) => {
          const yol = kulupAkisYolu(k.slug);
          const adet = hareketler.get(k.sektorId) ?? 0;
          const burada = k.sektorId === secili?.sektorId;
          return (
            <li key={k.sektorId} className="min-w-0">
              <a
                href={yol}
                onClick={git(yol)}
                aria-current={burada ? 'true' : undefined}
                aria-label={`${k.ad} kulübü${adet > 0 ? `, ${hareketCumlesi(adet)}` : ''}`}
                className={OGE}
              >
                <span
                  aria-hidden
                  className={`relative block rounded-2xl ${burada ? 'ring-[3px] ring-blue-600' : 'ring-1 ring-gray-200'} ${RENK_GECISI}`}
                >
                  <KulupKaresi slug={k.slug} buyuk />
                  <Rozet adet={adet} />
                </span>
                <span aria-hidden className={`${AD} ${burada ? 'font-bold text-blue-700' : ''}`}>{kisaKulupAdi(k.ad)}</span>
              </a>
            </li>
          );
        })}

        {yuvalar.gizliler.length > 0 && (
          <li className="min-w-0">
            <button
              type="button"
              onClick={() => setPencereAcik(true)}
              aria-haspopup="dialog"
              aria-expanded={pencereAcik}
              aria-label={`Tümü: bütün kulüplerin${gizliHareket > 0 ? `, ${hareketCumlesi(gizliHareket)}` : ''}`}
              className={`${OGE} cursor-pointer`}
            >
              <span aria-hidden className={`${KUTU} relative hover:bg-gray-200`}>
                <LayoutGrid className="h-6 w-6" strokeWidth={1.75} />
                <Rozet adet={gizliHareket} />
              </span>
              <span aria-hidden className={AD}>Tümü</span>
            </button>
          </li>
        )}

        {yuvalar.kisiler.map((kisi) => {
          const ad = kisiAdi(kisi);
          const kullaniciAdi = kisi.profil?.kullaniciAdi ?? null;
          if (!kullaniciAdi) {
            return (
              <li key={kisi.kisiId} className="min-w-0">
                <div className={OGE}>
                  <KisiKuresi kisi={kisi} />
                  <span className={AD}>{ad.split(' ')[0]}</span>
                </div>
              </li>
            );
          }
          const yol = profilYolu(kullaniciAdi);
          return (
            <li key={kisi.kisiId} className="min-w-0">
              <a href={yol} onClick={git(yol)} aria-label={`${ad} profili`} className={`${OGE} group`}>
                <KisiKuresi kisi={kisi} />
                <span aria-hidden className={`${AD} group-hover:text-slate-900`}>{ad.split(' ')[0]}</span>
              </a>
            </li>
          );
        })}

        {yuvalar.katil && (
          <li className="min-w-0">
            <a href="/topluluklar" onClick={git('/topluluklar')} aria-label="Kulübe katıl" className={OGE}>
              <span aria-hidden className={`${KURE} flex items-center justify-center rounded-2xl border border-dashed border-blue-300 bg-blue-50 text-blue-700`}>
                <Plus className="h-6 w-6" />
              </span>
              <span aria-hidden className={AD}>Kulübe katıl</span>
            </a>
          </li>
        )}
      </ul>
      {kulupVerisi && (
        <KulupPenceresi
          acik={pencereAcik}
          onKapat={pencereyiKapat}
          veri={kulupVerisi}
          hareketler={hareketler}
          secili={secili}
          onNavigate={onNavigate}
        />
      )}
    </nav>
  );
};
