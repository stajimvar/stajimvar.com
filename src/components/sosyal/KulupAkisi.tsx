import React from 'react';
import { Users } from 'lucide-react';
import {
  begeniDurumuGetir,
  kaydetmeDurumuGetir,
  kulupAkisiGetir,
  yorumSayilariGetir,
  type AkisPaylasimi,
  type AlanToplulugu,
  type BegeniDurumu,
} from '../../lib/queries/sosyal';
import { KULUP_GORSELI_OLANLAR } from '../../lib/kulup-kategorileri.mjs';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { KULUP_IKONLARI } from './SektorKulupleri';
import { AkisKarti } from './AkisKarti';
import { AkisIskeleti } from './AkisIskeleti';
import { bellegeYaz, bellektenOku } from '../../lib/oturum-bellegi.mjs';
import { KulupPaylasimMenusu } from './KulupPaylasimMenusu';
import { HAP } from './ProfilKimlikKalibi';
import { useKulupBakisi } from './useKulupHareketleri';

/**
 * KULÜBÜN PAYLAŞIMLARI: kulüp sayfasında ve Topluluk'ta (kulübe geçince)
 * aynı sorgu, aynı kart, aynı ⋯ menüsü.
 */

/*
  KULÜP GÖRSELİNİN YAZISIZ KISMI

  `kart-<slug>` görsellerinin SOLUNDA ikon, ALT YARISINDA kulüp adı gömülü;
  ad en uzun kulüpte görselin sağ kenarına kadar geliyor. 24 görselin
  hepsinde yazısız kalan ortak bölge sağ üst şerit (yatayda %35'ten sonra,
  dikeyde %43'e kadar). Kapak ve küçük kare yalnız o şeridi gösteriyor.
  Kutuların en-boy oranı sabit: oran değişirse yazı kadraja girer.
*/
export const KulupFotografi: React.FC<{ slug: string; tur: 'kapak' | 'kare' }> = ({ slug, tur }) => (
  <picture aria-hidden>
    <source type="image/avif" srcSet={`/kulup-gorselleri/kart-${slug}.avif`} />
    <img
      src={`/kulup-gorselleri/kart-${slug}.webp`}
      alt=""
      className={
        tur === 'kapak'
          ? 'absolute -right-[4%] -top-[6%] h-auto w-[160%] max-w-none'
          : 'absolute -left-[307%] -top-[6%] h-auto w-[459%] max-w-none'
      }
    />
  </picture>
);

/** Kulüp paylaşımları, sayfa sayfa. Kulüp ya da üyelik değişince baştan; ilk sayfa oturum belleğinden açılıyor. */
export function useKulupAkisi(kulupId: string, etkin: boolean, yalnizMedya: boolean, tazele: number, kullaniciId: string) {
  const anahtar = `kulup:${kulupId}`;
  const [bellek] = React.useState(() =>
    etkin && !yalnizMedya ? (bellektenOku(kullaniciId, anahtar) as Awaited<ReturnType<typeof kulupAkisiGetir>> | undefined) : undefined,
  );
  const [liste, setListe] = React.useState<AkisPaylasimi[] | null>(bellek?.paylasimlar ?? null);
  const [imlec, setImlec] = React.useState<string | null>(bellek?.sonrakiOncesi ?? null);
  const [durum, setDurum] = React.useState<'bosta' | 'okuyor' | 'hata'>('bosta');
  /* Listenin BAŞI ağdan kaç kez okundu; bellekten çizilen liste ve eski sayfalar sayılmıyor (bkz. useKulupBakisi). */
  const [okumaNo, setOkumaNo] = React.useState(0);
  /* Geç dönen eski istek yeni listenin üstüne yazmasın. */
  const istek = React.useRef(0);
  const listeRef = React.useRef(liste);
  listeRef.current = liste;

  const oku = React.useCallback(
    async (oncesi?: string) => {
      const sira = ++istek.current;
      setDurum('okuyor');
      try {
        const sayfa = await kulupAkisiGetir(kulupId, { oncesi, yalnizMedya });
        if (sira !== istek.current) return;
        if (!oncesi && !yalnizMedya) bellegeYaz(kullaniciId, anahtar, sayfa);
        setListe((onceki) => (oncesi ? [...(onceki ?? []), ...sayfa.paylasimlar] : sayfa.paylasimlar));
        setImlec(sayfa.sonrakiOncesi);
        setDurum('bosta');
        if (!oncesi) setOkumaNo((n) => n + 1);
      } catch {
        if (sira === istek.current) setDurum('hata');
      }
    },
    [kulupId, yalnizMedya, kullaniciId, anahtar],
  );

  /*
    Kulüp açıkken yeni bir şey yazılmış: liste yerinde kalıyor, yeniler başa
    geliyor. Kullanıcının açtığı eski sayfalar atılmıyor, yoksa okuduğu yer
    kayardı. Hata sessiz: ekrandaki liste hâlâ doğru.
  */
  const mesgul = React.useRef(false);
  mesgul.current = durum === 'okuyor';
  const bastanTazele = React.useCallback(async () => {
    if (mesgul.current) return;
    const sira = ++istek.current;
    try {
      const sayfa = await kulupAkisiGetir(kulupId, { yalnizMedya });
      if (sira !== istek.current) return;
      if (!yalnizMedya) bellegeYaz(kullaniciId, anahtar, sayfa);
      const son = sayfa.paylasimlar.at(-1)?.id;
      setListe((onceki) => {
        const yer = onceki?.findIndex((p) => p.id === son) ?? -1;
        return yer < 0 ? sayfa.paylasimlar : [...sayfa.paylasimlar, ...onceki!.slice(yer + 1)];
      });
      /* Eldeki listeyle kesişmiyorsa araya boşluk girerdi: baştan, yeni imleçle. */
      if (!listeRef.current?.some((p) => p.id === son)) setImlec(sayfa.sonrakiOncesi);
      setDurum('bosta');
      setOkumaNo((n) => n + 1);
    } catch {
      /* Rozet duruyor; bir sonraki sayımda yeniden deneniyor. */
    }
  }, [kulupId, yalnizMedya, kullaniciId, anahtar]);

  React.useEffect(() => {
    if (!etkin) return;
    void oku();
    return () => {
      istek.current += 1;
    };
  }, [etkin, oku, tazele]);

  return {
    liste,
    durum,
    okumaNo,
    bastanTazele,
    devamVar: imlec !== null,
    dahaFazla: () => void oku(imlec ?? undefined),
    yenidenDene: () => void oku(liste ? (imlec ?? undefined) : undefined),
    kaldir: (id: string) => setListe((onceki) => onceki?.filter((p) => p.id !== id) ?? null),
  };
}

/** Kulübün küçük karesi; görseli olmayanda ikon. `buyuk` telefon şeridinde (56 piksel). */
export const KulupKaresi: React.FC<{ slug: string; buyuk?: boolean }> = ({ slug, buyuk = false }) => {
  const Ikon = KULUP_IKONLARI[slug] ?? Users;
  return (
    <span aria-hidden className={`relative grid shrink-0 place-items-center overflow-hidden bg-slate-800 text-white ${buyuk ? 'h-14 w-14 rounded-2xl' : 'h-9 w-9 rounded-[10px]'}`}>
      {KULUP_GORSELI_OLANLAR.has(slug) ? <KulupFotografi slug={slug} tur="kare" /> : <Ikon className={buyuk ? 'h-6 w-6' : 'h-5 w-5'} />}
    </span>
  );
};

/** Kartlar ve etkileşimleri; beğeni, kayıt ve yorum sayısı toplu okunuyor. */
export const KulupKartlari: React.FC<{
  liste: AkisPaylasimi[];
  kullaniciId: string;
  ogrenciAvatarAdresi?: string | null;
  onNavigate: (yol: string) => void;
  onKaldirildi: (postId: string) => void;
  className?: string;
  /** Topluluk akışındaki kart görünümü; kulüp sayfasında verilmiyor. */
  akistaki?: { benimAvatarim: React.ReactNode };
  /** Değişince beğeni ve yorum sayıları yeniden okunuyor; aynı gönderiye yorum gelmiş olabilir. */
  okumaNo?: number;
}> = ({ liste, kullaniciId, ogrenciAvatarAdresi = null, onNavigate, onKaldirildi, className = '', akistaki, okumaNo = 0 }) => {
  const [begeniler, setBegeniler] = React.useState<Map<string, BegeniDurumu>>(new Map());
  const [kayitlilar, setKayitlilar] = React.useState<Set<string> | null>(null);
  const [yorumSayilari, setYorumSayilari] = React.useState<Map<string, number>>(new Map());
  const kimlikler = liste.map((p) => p.id).join(',');
  React.useEffect(() => {
    if (!kimlikler) return;
    const idler = kimlikler.split(',');
    let iptal = false;
    begeniDurumuGetir(idler).then((b) => !iptal && setBegeniler(b)).catch(() => undefined);
    kaydetmeDurumuGetir(idler).then((k) => !iptal && setKayitlilar(k)).catch(() => undefined);
    yorumSayilariGetir(idler).then((y) => !iptal && setYorumSayilari(y)).catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [kimlikler, okumaNo]);

  return (
    <div className={`space-y-4 md:max-lg:mx-auto md:max-lg:max-w-[540px] ${className}`}>
      {liste.map((p) => (
        <AkisKarti
          key={p.id}
          paylasim={p}
          begeni={begeniler.get(p.id)}
          kayitliMi={kayitlilar?.has(p.id) ?? false}
          kayitBilinmiyor={kayitlilar === null}
          yedekAvatarAdresi={p.yazarId === kullaniciId ? ogrenciAvatarAdresi : null}
          yorumAdedi={yorumSayilari.get(p.id) ?? 0}
          onProfilAc={(ad) => onNavigate(profilYolu(ad))}
          onBegeniDegisti={(id, yeni) => setBegeniler((o) => new Map(o).set(id, yeni))}
          onKayitDegisti={(id, k) =>
            setKayitlilar((o) => {
              const y = new Set(o ?? []);
              if (k) y.add(id);
              else y.delete(id);
              return y;
            })
          }
          {...(akistaki ? { telefonKarti: true, yazili: true, benimAvatarim: akistaki.benimAvatarim } : {})}
          menu={<KulupPaylasimMenusu postId={p.id} kullaniciId={kullaniciId} benimMi={p.yazarId === kullaniciId} onKaldirildi={onKaldirildi} />}
        />
      ))}
    </div>
  );
};

/**
 * Topluluk'tan çıkmadan bir kulübün paylaşımları (28 Aralık 2026, kullanıcı
 * isteği). Çağıran `key={sektorId}` vermeli: kulüp değişince eski liste ve
 * yoldaki isteği birlikte gidiyor.
 */
export const KulupAkisPaneli: React.FC<{
  kulup: AlanToplulugu;
  kullaniciId: string;
  ogrenciAvatarAdresi?: string | null;
  benimAvatarim: React.ReactNode;
  tazele: number;
  onNavigate: (yol: string) => void;
}> = ({ kulup, kullaniciId, ogrenciAvatarAdresi = null, benimAvatarim, tazele, onNavigate }) => {
  const akis = useKulupAkisi(kulup.sektorId, true, false, tazele, kullaniciId);
  useKulupBakisi(kulup.sektorId, kullaniciId, akis);
  const kutu = 'rounded-2xl border border-gray-200 bg-white p-6 text-center text-[15px] text-gray-600 max-lg:mx-2.5';
  if (akis.liste === null && akis.durum !== 'hata') {
    return <AkisIskeleti />;
  }
  return (
    <div className="space-y-4 max-lg:space-y-3">
      {akis.liste && akis.liste.length > 0 && (
        <KulupKartlari
          liste={akis.liste}
          kullaniciId={kullaniciId}
          ogrenciAvatarAdresi={ogrenciAvatarAdresi}
          onNavigate={onNavigate}
          onKaldirildi={akis.kaldir}
          okumaNo={akis.okumaNo}
          akistaki={{ benimAvatarim }}
        />
      )}
      {akis.durum === 'hata' ? (
        <div role="alert" className={`${kutu} space-y-3`}>
          <p>Kulüp paylaşımları alınamadı.</p>
          <button type="button" onClick={akis.yenidenDene} className={HAP}>
            Yeniden dene
          </button>
        </div>
      ) : akis.devamVar ? (
        <div className="text-center">
          <button type="button" onClick={akis.dahaFazla} disabled={akis.durum === 'okuyor'} className={`${HAP} disabled:opacity-60`}>
            {akis.durum === 'okuyor' ? 'Yükleniyor…' : 'Daha eski paylaşımlar'}
          </button>
        </div>
      ) : akis.liste?.length === 0 ? (
        <p className={kutu}>Bu kulüpte henüz paylaşım yok. İlkini sen yaz.</p>
      ) : null}
    </div>
  );
};
