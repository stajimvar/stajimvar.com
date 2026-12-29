import React from 'react';
import { ChevronRight } from 'lucide-react';
import {
  akisiGetir,
  begeniDurumuGetir,
  kaydetmeDurumuGetir,
  yorumSayilariGetir,
  type AkisPaylasimi,
  type BegeniDurumu,
} from '../../lib/queries/sosyal';
import { SORU_CEVAPLA, gununSorusu } from '../../lib/gunun-sorusu.mjs';
import { bellegeYaz, bellektenOku } from '../../lib/oturum-bellegi.mjs';
import { ODAK_HALKASI } from '../../lib/renk-token';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { AkisKarti } from './AkisKarti';
import { GununSorusu } from './GununSorusu';

/**
 * TOPLULUKTAN — paylaşımı olmayan bir profilin altında (29 Aralık 2026,
 * kullanıcı onayı: yeni üyenin sayfası "boş arsa" gibi duruyordu).
 *
 * Bakanın KENDİ akışı: aynı sorgu, aynı sunucu kuralı, aynı kart; burada en
 * çok üç paylaşım. Başlık ve her karttaki yazar adı, bunların bakılan
 * kişinin olmadığını söylüyor.
 *
 * BEŞ DAKİKA BELLEKTE: art arda boş profil açan kişi aynı üç paylaşımı her
 * seferinde yeniden indirmesin. `akis` öneki: paylaşım, silme ve sessize
 * alma bu kaydı da düşürüyor.
 */
const ADET = 3;
const ANAHTAR = 'akis-profilde';
const OMUR = 5 * 60_000;

interface Kayit {
  an: number;
  liste: AkisPaylasimi[];
  begeniler: Map<string, BegeniDurumu>;
  /** null: okunmadı ya da okunamadı; kaydet düğmesi pasif. */
  kayitlilar: Set<string> | null;
  yorumlar: Map<string, number>;
}

export const ProfildeTopluluk: React.FC<{
  kullaniciId: string;
  /** Yalnız bakanın kendi paylaşımında yedek fotoğraf. */
  ogrenciAvatarAdresi: string | null;
  onNavigate: (yol: string) => void;
}> = ({ kullaniciId, ogrenciAvatarAdresi, onNavigate }) => {
  const [kayit, setKayit] = React.useState<Kayit | null>(() => {
    const eski = bellektenOku(kullaniciId, ANAHTAR) as Kayit | undefined;
    return eski && Date.now() - eski.an < OMUR ? eski : null;
  });
  const [dolu] = React.useState(kayit !== null);
  const [alinamadi, setAlinamadi] = React.useState(false);

  React.useEffect(() => {
    if (dolu) return;
    let iptal = false;
    let ekler: Promise<[Map<string, BegeniDurumu>, Set<string> | null, Map<string, number>]> | null = null;
    akisiGetir({
      kullaniciId,
      limit: ADET,
      onKimlikler: (idler) => {
        ekler = Promise.all([
          begeniDurumuGetir(idler).catch(() => new Map<string, BegeniDurumu>()),
          kaydetmeDurumuGetir(idler).catch(() => null),
          yorumSayilariGetir(idler).catch(() => new Map<string, number>()),
        ]);
      },
    })
      .then(async (liste) => {
        const [begeniler, kayitlilar, yorumlar] = (await ekler) ?? [new Map(), null, new Map()];
        if (!iptal) setKayit({ an: Date.now(), liste, begeniler, kayitlilar, yorumlar });
      })
      /* Akış alınamadıysa soru ve "Topluluğa git" yeter; burada ikinci bir hata kutusu yok. */
      .catch(() => !iptal && setAlinamadi(true));
    return () => {
      iptal = true;
    };
  }, [kullaniciId, dolu]);

  /* Beğeni ve kaydetme de işlensin diye durumdan yazılıyor. */
  React.useEffect(() => {
    if (kayit) bellegeYaz(kullaniciId, ANAHTAR, kayit);
  }, [kullaniciId, kayit]);

  const profilAc = (ad: string) => onNavigate(profilYolu(ad));
  /* Paylaşımlar gelene kadar ekran boyu ayrılıyor: alt bilgi görünüp aşağı kaçmasın. */
  return (
    <section aria-labelledby="profilde-topluluk" className={`space-y-3 pt-2 sm:space-y-4${kayit || alinamadi ? '' : ' min-h-dvh'}`}>
      <div className="flex items-center justify-between gap-3 max-sm:px-4">
        <h2 id="profilde-topluluk" className="text-lg font-extrabold text-gray-900">Topluluktan</h2>
        <a
          href="/agim"
          onClick={(olay) => {
            if (olay.metaKey || olay.ctrlKey || olay.shiftKey || olay.altKey || olay.button !== 0) return;
            olay.preventDefault();
            onNavigate('/agim');
          }}
          className={`inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-bold text-blue-700 hover:underline ${ODAK_HALKASI}`}
        >
          Topluluğa git <ChevronRight aria-hidden className="h-4 w-4" />
        </a>
      </div>
      {/* `sm`-`lg` arası kap, kartın kendi yan boşluğunu geri alıyor (ProfilPaylasimListesi'ndeki kural). */}
      <div className="space-y-2.5 max-sm:bg-gray-50 max-sm:py-2.5 sm:max-md:-mx-2.5 md:max-lg:mx-auto md:max-lg:max-w-[560px] lg:space-y-4">
      <GununSorusu
        soru={gununSorusu()}
        onProfilAc={profilAc}
        onCevapla={() => {
          bellegeYaz(kullaniciId, SORU_CEVAPLA, true);
          onNavigate('/agim');
        }}
      />
      {kayit?.liste.map((p) => (
        <AkisKarti
          key={p.id}
          paylasim={p}
          begeni={kayit.begeniler.get(p.id)}
          kayitliMi={kayit.kayitlilar?.has(p.id) ?? false}
          kayitBilinmiyor={kayit.kayitlilar === null}
          yedekAvatarAdresi={p.yazarId === kullaniciId ? ogrenciAvatarAdresi : null}
          yorumAdedi={kayit.yorumlar.get(p.id) ?? 0}
          telefonKarti
          yazili
          onProfilAc={profilAc}
          onBegeniDegisti={(id, yeni) => setKayit((k) => k && { ...k, begeniler: new Map(k.begeniler).set(id, yeni) })}
          onKayitDegisti={(id, kayitli) =>
            setKayit((k) => {
              if (!k) return k;
              const kayitlilar = new Set(k.kayitlilar ?? []);
              if (kayitli) kayitlilar.add(id);
              else kayitlilar.delete(id);
              return { ...k, kayitlilar };
            })
          }
        />
      ))}
      </div>
    </section>
  );
};
