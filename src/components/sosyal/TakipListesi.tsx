import React from 'react';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import { TAKIP_SAYFA_BOYU, takibiBirak, type TakipKisisi } from '../../lib/queries/sosyal';
import { sohbetYolu } from '../mesaj/SohbetListesi';
import { katla } from '../../lib/il-bul.mjs';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { ProfilFotografi } from './ProfilFotografi';

/**
 * TAKİP LİSTELERİ — ÜÇ EKRAN, TEK SATIR BİÇİMİ
 *
 * Öğrenci Ağım'ında "Takip ettiğin şirketler", şirket Ağım'ında "Seni
 * takip edenler" ve "Takip ettiğin şirketler": üçü de aynı RPC biçimini
 * (`TakipKisisi`) okuyor ve aynı satırı çiziyor. Satır `KisiListesi`nin
 * (arama/keşif) kalıbı: fotoğraf ya da baş harf, ad, `@kullanıcıadı`;
 * gerçek `<a href="/profil/<ad>">`. Ad yoksa uydurulmuyor, `@ad` geçiyor.
 *
 * SAYFALI, SONSUZ DEĞİL
 * ---------------------
 * RPC en çok 100 satır veriyor; istemci `TAKIP_SAYFA_BOYU` (50) istiyor
 * ve TAM sayfa geldiyse "Daha fazla göster" çiziyor. Tam sayfa "daha
 * var" demek değil — tam 50 takipçisi olan sayfada düğme bir kez daha
 * basılır ve boş döner; bu dürüst: sunucu toplamı ayrıca vermiyor ve
 * bir sayaç için ikinci RPC atmak, listenin sayaçla eşit olmadığı
 * durumlarda (engelli ya da yayından kalkmış takipçi süzülüyor) yanlış
 * bir "N kişi daha" yazdırırdı.
 *
 * DÖRT DURUM AYRI: yükleniyor (iskelet satırlar), alınamadı (cümle,
 * `role="alert"`), gerçek sıfır (çağıranın verdiği cümle; bölümü hiç
 * çizmemek de çağıranın kararı, `liste.satirlar`a bakarak), dolu.
 */

type Durum = 'yukleniyor' | 'hazir' | 'hata';

interface TakipListesiDurumu {
  satirlar: TakipKisisi[];
  durum: Durum;
  /** Son sayfa tam geldi: bir sayfa daha istenebilir. */
  dahaVar: boolean;
  dahaYukleniyor: boolean;
  dahaFazla: () => void;
}

/**
 * Listeyi sayfalı okuyan kanca. `yukle` (offset) → satırlar; RPC'nin
 * hangisi olduğunu çağıran seçiyor, kanca sayfalamayı biliyor.
 *
 * `anahtar` değişince liste sıfırdan okunuyor (ör. takibi bıraktıktan
 * sonra tazeleme).
 */
export function useTakipListesi(
  yukle: (offset: number) => Promise<TakipKisisi[]>,
  etkin: boolean,
  anahtar = 0,
): TakipListesiDurumu {
  const [satirlar, setSatirlar] = React.useState<TakipKisisi[]>([]);
  const [durum, setDurum] = React.useState<Durum>('yukleniyor');
  const [dahaVar, setDahaVar] = React.useState(false);
  const [dahaYukleniyor, setDahaYukleniyor] = React.useState(false);

  React.useEffect(() => {
    if (!etkin) return;
    let iptal = false;
    setDurum('yukleniyor');
    setSatirlar([]);
    yukle(0)
      .then((liste) => {
        if (iptal) return;
        setSatirlar(liste);
        setDahaVar(liste.length >= TAKIP_SAYFA_BOYU);
        setDurum('hazir');
      })
      .catch(() => {
        if (!iptal) setDurum('hata');
      });
    return () => {
      iptal = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etkin, anahtar]);

  const dahaFazla = React.useCallback(() => {
    if (dahaYukleniyor || !dahaVar) return;
    setDahaYukleniyor(true);
    yukle(satirlar.length)
      .then((liste) => {
        /*
          Aynı kimlik iki kez gelmesin: sayfalar arasında yeni takipçi
          eklendiyse offset kayıyor ve bir satır tekrar gelebiliyor. Satırı
          iki kez çizmek "iki takipçi" gibi okunurdu.
        */
        setSatirlar((eski) => {
          const bilinen = new Set(eski.map((s) => s.profilId));
          return [...eski, ...liste.filter((s) => !bilinen.has(s.profilId))];
        });
        setDahaVar(liste.length >= TAKIP_SAYFA_BOYU);
      })
      .catch(() => {
        /* Ek sayfa alınamadı: eldeki liste duruyor, düğme yeniden basılabilir. */
      })
      .finally(() => setDahaYukleniyor(false));
  }, [dahaYukleniyor, dahaVar, satirlar.length, yukle]);

  return { satirlar, durum, dahaVar, dahaYukleniyor, dahaFazla };
}

const SATIR = `flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-2 hover:bg-gray-50 ${RENK_GECISI} ${ODAK_HALKASI}`;
const DAHA_FAZLA = `inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-bold text-gray-800 hover:bg-gray-50 disabled:opacity-40 ${RENK_GECISI} ${ODAK_HALKASI}`;

export const TakipListesi: React.FC<{
  liste: TakipListesiDurumu;
  /** Gerçek sıfırda yazılan cümle. */
  bosMetin: string;
  /** Alınamadığında yazılan cümle. */
  hataMetni: string;
  onNavigate: (yol: string) => void;
  /**
   * Satırın sağında "profile geç" oku — şirketin Takipçiler ekranı
   * (26 Eylül 2026). Öğrenci Ağım'ındaki liste değişmesin diye isteğe
   * bağlı; satırın kendisi zaten bağlantı, ok yalnız bunu gösteriyor.
   */
  okGoster?: boolean;
  /**
   * INSTAGRAM SATIRI (30 Kasım 2026, kullanıcı isteği): sağda "Mesaj gönder"
   * ve — kendi takip listende — "⋯" menüsünde "Takibi bırak". Bakanın kimliği
   * verilmezse eylemler çizilmiyor.
   */
  bakanId?: string | null;
  /** Bu liste bakanın TAKİP ETTİKLERİ mi (⋯ → Takibi bırak). */
  takipBirakilabilir?: boolean;
  /** Kullanıcı adı / görünen ad araması (Türkçe harf farkı yok). */
  arama?: string;
}> = ({ liste, bosMetin, hataMetni, onNavigate, okGoster = false, bakanId = null, takipBirakilabilir = false, arama = '' }) => {
  const [birakilan, setBirakilan] = React.useState<Set<string>>(() => new Set());
  const [acikMenu, setAcikMenu] = React.useState<string | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const birak = async (hedefId: string) => {
    if (!bakanId) return;
    setAcikMenu(null);
    setHata(null);
    setBirakilan((b) => new Set(b).add(hedefId));
    try {
      await takibiBirak(bakanId, hedefId);
    } catch {
      setBirakilan((b) => { const y = new Set(b); y.delete(hedefId); return y; });
      setHata('Takip bırakılamadı. Yeniden dene.');
    }
  };
  if (liste.durum === 'yukleniyor') {
    return (
      <ul aria-busy="true" className="space-y-0.5">
        {[0, 1].map((i) => (
          <li key={i} aria-hidden className="flex min-h-11 items-center gap-2.5 px-2 py-2">
            <span className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-gray-100" />
            <span className="h-3.5 w-32 animate-pulse rounded bg-gray-100" />
          </li>
        ))}
      </ul>
    );
  }
  if (liste.durum === 'hata') {
    return (
      <p role="alert" className="px-2 text-sm text-gray-600">
        {hataMetni}
      </p>
    );
  }
  if (liste.satirlar.length === 0) {
    return <p className="px-2 text-sm text-gray-600">{bosMetin}</p>;
  }
  return (
    <div className="space-y-2">
      {hata && <p role="alert" className="px-2 text-sm text-red-700">{hata}</p>}
      <ul className="space-y-1">
        {liste.satirlar
          .filter((k) => !birakilan.has(k.profilId))
          .filter((k) => {
            const a = katla(arama);
            return !a || katla(`${k.kullaniciAdi} ${k.gorunenAd ?? ''}`).includes(a);
          })
          .map((kisi) => {
          const yol = profilYolu(kisi.kullaniciAdi);
          const ad = kisi.gorunenAd ?? `@${kisi.kullaniciAdi}`;
          const mesajYolu = bakanId && bakanId !== kisi.profilId ? sohbetYolu(kisi.kullaniciAdi) : null;
          return (
            <li key={kisi.profilId} className="relative flex items-center gap-2">
              <a
                href={yol}
                onClick={(olay) => {
                  if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0)
                    return;
                  olay.preventDefault();
                  onNavigate(yol);
                }}
                className={`${SATIR} min-w-0 flex-1`}
              >
                {/*
                  Şirket logosu yedekte: sosyal profil fotoğrafı varsa o, yoksa
                  `companies.logo_url` (20 Eylül 2026). Tür `sirketId`den.
                */}
                <ProfilFotografi
                  ad={ad}
                  yol={kisi.avatarYolu}
                  yedekAdres={kisi.logoAdresi}
                  tur={kisi.sirketId ? 'kurum' : 'kisi'}
                  className="h-14 w-14 shrink-0 rounded-full text-base"
                />
                {/* Instagram sırası: üstte kalın kullanıcı adı, altında gri görünen ad. */}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-gray-900">{kisi.kullaniciAdi}</span>
                  {kisi.gorunenAd && (
                    <span className="block truncate text-sm text-gray-500">{kisi.gorunenAd}</span>
                  )}
                </span>
                {okGoster && !mesajYolu && <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-gray-400" />}
              </a>
              {mesajYolu && (
                <button
                  type="button"
                  onClick={() => onNavigate(mesajYolu)}
                  className={`min-h-9 shrink-0 rounded-lg bg-gray-100 px-3.5 text-sm font-semibold text-gray-900 hover:bg-gray-200 ${RENK_GECISI} ${ODAK_HALKASI}`}
                >
                  Mesaj gönder
                </button>
              )}
              {takipBirakilabilir && bakanId && (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    aria-label={`${ad} için seçenekler`}
                    aria-expanded={acikMenu === kisi.profilId}
                    onClick={() => setAcikMenu((m) => (m === kisi.profilId ? null : kisi.profilId))}
                    className={`inline-flex h-11 w-9 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 ${ODAK_HALKASI}`}
                  >
                    <MoreHorizontal className="h-5 w-5" />
                  </button>
                  {acikMenu === kisi.profilId && (
                    <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-40 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void birak(kisi.profilId)}
                        className="block min-h-11 w-full px-4 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                      >
                        Takibi bırak
                      </button>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {liste.dahaVar && (
        <button type="button" disabled={liste.dahaYukleniyor} onClick={liste.dahaFazla} className={DAHA_FAZLA}>
          {liste.dahaYukleniyor ? 'Yükleniyor…' : 'Daha fazla göster'}
        </button>
      )}
    </div>
  );
};
