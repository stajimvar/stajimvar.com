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
import { AkisKarti } from './AkisKarti';

/**
 * PROFİLDE PAYLAŞIM LİSTESİ (20 Aralık 2026, kullanıcı tasarımı)
 *
 * "Paylaşımlar" sekmesi X gibi alt alta kartlar; fotoğraf ızgarası
 * "Medya" sekmesinde aynen duruyor (arşivleme orada). Kart akıştaki
 * `AkisKarti`nin kendisi: beğeni, yorum ve kaydetme aynı yoldan; durumlar
 * toplu okunuyor.
 */
export const ProfilPaylasimListesi: React.FC<{
  paylasimlar: SosyalPaylasim[];
  profil: SosyalProfil;
  onNavigate: (yol: string) => void;
  bosMetin?: string;
}> = ({ paylasimlar, profil, onNavigate, bosMetin = 'Henüz paylaşımın yok. Yukarıdaki kutudan ilk paylaşımını yap.' }) => {
  const [begeniler, setBegeniler] = React.useState<Map<string, BegeniDurumu>>(new Map());
  const [kayitlilar, setKayitlilar] = React.useState<Set<string>>(new Set());
  const [yorumlar, setYorumlar] = React.useState<Map<string, number>>(new Map());

  const anahtar = paylasimlar.map((p) => p.id).join(',');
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
      <p className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
        {bosMetin}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {paylasimlar.map((p) => (
        <AkisKarti
          key={p.id}
          paylasim={{ ...p, yazarId: profil.profilId, resmiMi: false, yazar }}
          begeni={begeniler.get(p.id)}
          kayitliMi={kayitlilar.has(p.id)}
          yorumAdedi={yorumlar.get(p.id) ?? 0}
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
