import React from 'react';
import {
  begeniDurumuGetir,
  kaydetmeDurumuGetir,
  yorumSayilariGetir,
  type AkisPaylasimi,
  type BegeniDurumu,
  type SosyalPaylasim,
  type SosyalProfil,
} from '../../lib/queries/sosyal';
import { profilYolu } from '../../lib/sosyal-kullanici-adi.mjs';
import { oneCikaniBasaAl } from '../../lib/profil-vitrini.mjs';
import { AkisKarti } from './AkisKarti';
import { OGRENCI_PAYLASIM_AKISI } from './ProfilKimlikKalibi';

/**
 * PROFİLDE PAYLAŞIM LİSTESİ (20 Aralık 2026, kullanıcı tasarımı)
 *
 * "Paylaşımlar" sekmesi X gibi alt alta kartlar; fotoğraflar ayrıca
 * "Medya" sekmesindeki ızgarada. Kart akıştaki
 * `AkisKarti`nin kendisi: beğeni, yorum ve kaydetme aynı yoldan; durumlar
 * toplu okunuyor.
 *
 * Telefonda Topluluk akışıyla aynı kart ve aynı açık gri zemin (23 Aralık
 * 2026, kullanıcı isteği). `sm` ile `lg` arasında kap kartın yan boşluğunu
 * geri alıyor: orada liste profil kartıyla aynı hizada.
 */
export const ProfilPaylasimListesi: React.FC<{
  paylasimlar: SosyalPaylasim[];
  profil: SosyalProfil;
  onNavigate: (yol: string) => void;
  bosMetin?: string;
  /** Öne çıkan paylaşımın kimliği; bakanın listesinde yoksa hiçbir şey çizilmiyor. */
  oneCikanId?: string | null;
  /** Yalnız sahibinde: seçilen kimlik ya da kaldırmak için `null`. */
  onOneCikar?: (postId: string | null) => Promise<void>;
  /** Yalnız sahibinde: eski paylaşımı alanındakilere de aç. */
  onAlanaAc?: (postId: string) => Promise<void>;
  /** Yalnız sahibinde: paylaşım silindikten ya da arşivlendikten sonra. */
  onKaldirildi?: (postId: string, eylem: 'sil' | 'arsivle') => void;
}> = ({ paylasimlar: gelen, profil, onNavigate, oneCikanId = null, onOneCikar, onAlanaAc, onKaldirildi, bosMetin = 'Henüz paylaşımın yok. Yukarıdaki kutudan ilk paylaşımını yap.' }) => {
  const [begeniler, setBegeniler] = React.useState<Map<string, BegeniDurumu>>(new Map());
  const [kayitlilar, setKayitlilar] = React.useState<Set<string>>(new Set());
  const [yorumlar, setYorumlar] = React.useState<Map<string, number>>(new Map());

  const { liste: paylasimlar, oneCikanId: basta } = oneCikaniBasaAl(gelen, oneCikanId);
  /* Anahtar sıradan bağımsız: öne çıkarınca beğeni ve yorum sayıları yeniden sorulmasın. */
  const anahtar = gelen.map((p) => p.id).join(',');
  React.useEffect(() => {
    const idler = anahtar ? anahtar.split(',') : [];
    if (!idler.length) return;
    let iptal = false;
    void Promise.all([
      begeniDurumuGetir(idler).catch(() => new Map<string, BegeniDurumu>()),
      kaydetmeDurumuGetir(idler).catch(() => new Set<string>()),
      yorumSayilariGetir(idler).catch(() => new Map<string, number>()),
    ]).then(([b, k, y]) => {
      if (iptal) return;
      setBegeniler(b);
      setKayitlilar(k);
      setYorumlar(y);
    });
    return () => {
      iptal = true;
    };
  }, [anahtar]);

  const yazar: AkisPaylasimi['yazar'] = {
    kullaniciAdi: profil.kullaniciAdi,
    gorunenAd: profil.gorunenAd,
    sektorAdi: profil.sektorAdi,
    bolumAdi: profil.bolumAdi,
    avatarYolu: profil.avatarYolu ?? null,
    resmiMi: false,
    sirketId: null,
    logoAdresi: null,
  };

  if (!paylasimlar.length) {
    return (
      <p className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600 max-sm:mx-2.5 sm:border-0">
        {bosMetin}
      </p>
    );
  }

  return (
    <div className={`max-sm:space-y-2.5 max-sm:bg-gray-50 max-sm:py-2.5 max-sm:[&_.text-xs]:text-[13px] ${OGRENCI_PAYLASIM_AKISI}`}>
      {paylasimlar.map((p) => (
        <AkisKarti
          key={p.id}
          paylasim={{ ...p, yazarId: profil.profilId, resmiMi: false, yazar }}
          begeni={begeniler.get(p.id)}
          kayitliMi={kayitlilar.has(p.id)}
          yorumAdedi={yorumlar.get(p.id) ?? 0}
          telefonKarti
          oneCikan={p.id === basta}
          onOneCikar={onOneCikar ? () => onOneCikar(p.id === basta ? null : p.id) : undefined}
          onAlanaAc={onAlanaAc ? () => onAlanaAc(p.id) : undefined}
          onKaldirildi={onKaldirildi}
          onProfilAc={(ad) => onNavigate(profilYolu(ad))}
          onBegeniDegisti={(id, yeni) => setBegeniler((o) => new Map(o).set(id, yeni))}
          onKayitDegisti={(id, k) =>
            setKayitlilar((o) => {
              const y = new Set(o);
              if (k) y.add(id);
              else y.delete(id);
              return y;
            })
          }
        />
      ))}
    </div>
  );
};
