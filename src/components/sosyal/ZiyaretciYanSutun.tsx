import React from 'react';
import {
  kurucuRozetleriGetir,
  ortakKulupleriGetir,
  sosyalTopluluklariGetir,
  type AlanToplulugu,
  type SosyalProfil,
} from '../../lib/queries/sosyal';
import { ProfilHakkinda, ProfilKulupleri } from './ProfilYanParcalari';
import { ProfilOnerileri } from './ProfilOnerileri';
import { SutunYerTutucu } from './ProfilSayfaDuzeni';

/**
 * BAŞKASININ PROFİLİNDE SAĞ SÜTUN (20 Aralık 2026, kullanıcı isteği:
 * "kendi profilim gibi olsun"). Kendi profilindeki Hakkında ve Kulüpler
 * kartlarının aynısı; yalnız bakana açık olan veriyle:
 *   · Hakkında: bakılan kişinin şehri (sosyal profil). LinkedIn gibi CV
 *     alanları başkasına açık değil, yazılmıyor.
 *   · Ortak kulüpler: üyelik yalnız aynı kulübün üyesine okunuyor.
 *   · CV & Kariyer kartı yok (kişiye özel).
 */
/** Telefonda başlıkta yeri olmayan, "Hakkında" kartına inen satırlar. */
export interface HakkindaEki {
  katilma?: string | null;
  satirlar?: string[];
}

export const ZiyaretciYanSutun: React.FC<{
  profil: SosyalProfil;
  onNavigate: (yol: string) => void;
  /**
   * Bakan öğrenciyse, yalnız sağ sütunda (29 Aralık 2026, kullanıcı onayı):
   * bakanın kişi önerileri. "Hakkında" sekmesinde verilmiyor.
   */
  bakan?: { kullaniciId: string; bolumId: string | null };
  hakkindaEki?: HakkindaEki;
  /** "Hakkında" sekmesinin içeriği (sağ sütun değil). */
  sekmede?: boolean;
  /** Rozetler zaten okunduysa (telefon başlığı); verilirse burada sorulmuyor. */
  kurucuAdlari?: string[];
}> = ({ profil, onNavigate, bakan, hakkindaEki, sekmede = false, kurucuAdlari }) => {
  const [kulupler, setKulupler] = React.useState<AlanToplulugu[] | null>(null);
  /* Kulüp okuması bitti mi — hata da bitiş: öneriler sonsuza dek beklemesin. */
  const [kulupBitti, setKulupBitti] = React.useState(false);
  const rozetHazir = kurucuAdlari !== undefined;
  const [kurucular, setKurucular] = React.useState<string[]>([]);

  React.useEffect(() => {
    let iptal = false;
    Promise.all([sosyalTopluluklariGetir(), ortakKulupleriGetir(profil.profilId)])
      .then(([hepsi, ortak]) => {
        if (!iptal) setKulupler(hepsi.filter((k) => ortak.has(k.sektorId)).map((k) => ({ ...k, uyeMiyim: true })));
      })
      .catch(() => !iptal && setKulupler(null))
      .finally(() => !iptal && setKulupBitti(true));
    if (!rozetHazir) kurucuRozetleriGetir(profil.profilId)
      .then((r) => !iptal && setKurucular(r.map((x) => x.sektorAdi).filter(Boolean)))
      .catch(() => undefined);
    return () => {
      iptal = true;
    };
  }, [profil.profilId, rozetHazir]);

  return (
    <>
      {/* Boş kart yok; yalnız kulüpler okunamadıysa duruyor ki "Hakkında" sekmesi bomboş kalmasın. */}
      <ProfilHakkinda
        sehir={profil.sehir ?? null}
        linkedin={null}
        portfolyo={null}
        katilma={hakkindaEki?.katilma}
        ekSatirlar={hakkindaEki?.satirlar}
        bossaYok={!(sekmede && kulupBitti && kulupler === null)}
      />
      {!kulupBitti && <SutunYerTutucu />}
      <ProfilKulupleri
        kulupler={kulupler}
        kurucuAdlari={kurucuAdlari ?? kurucular}
        onNavigate={onNavigate}
        baslik="Ortak kulüpler"
        bosMetin="Ortak bir kulübünüz yok."
      />
      {/* Kulüpler bitmeden çizilseydi, kulüp kartı gelince aşağı kayardı. */}
      {bakan && kulupBitti && <ProfilOnerileri kullaniciId={bakan.kullaniciId} bolumId={bakan.bolumId} bakilanId={profil.profilId} onNavigate={onNavigate} />}
    </>
  );
};
