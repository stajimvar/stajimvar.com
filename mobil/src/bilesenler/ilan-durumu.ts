import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { onayliSirketler } from '../veri/ana-sayfa';
import { basvuruKayitlari, type BasvuruKaydi } from '../veri/basvurular';
import { firsatKaydet, firsatKaydiniKaldir, kayitliFirsatKimlikleri } from '../veri/firsat';
import { supabaseAl } from '../veri/istemci';
import { ilaniKaydet, kaydiKaldir, kayitliKimlikler } from '../veri/kayitli';
import { giriseGit } from './yonlendirme';

/*
  KARTLARIN KULLANICIYA BAĞLI DURUMU (ana sayfa ve İlanlar ortak).
  Hepsi ekrana her dönüşte yeniden okunur: ayrıntıda kaydedilen ya da
  başvurulan ilan geri dönünce doğru görünür. Sonuç kullanıcı kimliğine bağlı
  tutulur; hesap değişince öncekinin kaydı görünmez.
*/
export type KayitGorunumu = 'misafir' | 'kayitli' | 'kayitsiz' | 'bilinmiyor';

/*
  KAYDET: web'le aynı saved_listings. Durum okunamadıysa girişli kullanıcıda
  simge çizilmez ('bilinmiyor'): bilinmeyen durum "kaydedilmemiş" gibi
  gösterilmez. Misafirde simge girişe götürür.
*/
type KayitDeposu = {
  oku: (kullaniciId: string) => Promise<Set<string>>;
  ekle: (kullaniciId: string, id: string) => Promise<unknown>;
  kaldir: (kullaniciId: string, id: string) => Promise<unknown>;
};
const ILANLAR: KayitDeposu = { oku: (k) => kayitliKimlikler(k), ekle: (k, id) => ilaniKaydet(k, id), kaldir: (k, id) => kaydiKaldir(k, id) };
const FIRSATLAR: KayitDeposu = {
  oku: async (k) => new Set(await kayitliFirsatKimlikleri(k)),
  ekle: (k, id) => firsatKaydet(k, id),
  kaldir: (k, id) => firsatKaydiniKaldir(k, id),
};

/** Fırsat kartları: aynı kural, saved_opportunities tablosu. */
export const useFirsatKayitlari = (kullaniciId: string | null) => useKayitlar(kullaniciId, FIRSATLAR);

export function useKayitlar(kullaniciId: string | null, depo: KayitDeposu = ILANLAR) {
  const [kayit, setKayit] = useState<{ kullaniciId: string; idler: Set<string> } | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!kullaniciId) return;
      let canli = true;
      depo.oku(kullaniciId).then(
        (idler) => canli && setKayit({ kullaniciId, idler }),
        () => canli && setKayit(null),
      );
      return () => {
        canli = false;
      };
    }, [kullaniciId, depo]),
  );
  const bilinen = kullaniciId && kayit?.kullaniciId === kullaniciId ? kayit.idler : null;
  const bilinenRef = useRef(bilinen);
  bilinenRef.current = bilinen;
  const mesgul = useRef(false);

  /* false yalnız istek düştüğünde: ayrıntı ekranı nedenini yazıyor. Kimlik değişmeyen işlev: listedeki memo'lu satırlar kaydet'e basılınca topluca yeniden çizilmesin. */
  const degistir = useCallback(
    async (ilanId: string): Promise<boolean> => {
      if (!kullaniciId) {
        giriseGit();
        return true;
      }
      if (!bilinenRef.current || mesgul.current) return true;
      const kayitliydi = bilinenRef.current.has(ilanId);
      const yaz = (ekle: boolean) =>
        setKayit((o) => {
          if (!o || o.kullaniciId !== kullaniciId) return o;
          const idler = new Set(o.idler);
          if (ekle) idler.add(ilanId);
          else idler.delete(ilanId);
          return { kullaniciId, idler };
        });
      mesgul.current = true;
      yaz(!kayitliydi);
      try {
        if (kayitliydi) await depo.kaldir(kullaniciId, ilanId);
        else await depo.ekle(kullaniciId, ilanId);
        return true;
      } catch {
        /* İstek düştü: görünüm geri alınır. */
        yaz(kayitliydi);
        return false;
      } finally {
        mesgul.current = false;
      }
    },
    [kullaniciId, depo],
  );

  const gorunum = (id: string): KayitGorunumu => (!kullaniciId ? 'misafir' : !bilinen ? 'bilinmiyor' : bilinen.has(id) ? 'kayitli' : 'kayitsiz');
  return { gorunum, degistir };
}

const BOS: BasvuruKaydi[] = [];

/** Öğrencinin başvuru kayıtları; yüklenirken ya da okunamazsa boş, "Başvuruldu" çizilmez. */
export function useBasvurular(ogrenciId: string | null): BasvuruKaydi[] {
  const [sonuc, setSonuc] = useState<{ ogrenciId: string; kayitlar: BasvuruKaydi[] } | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!ogrenciId) return;
      let canli = true;
      basvuruKayitlari(ogrenciId).then(
        (kayitlar) => canli && setSonuc({ ogrenciId, kayitlar }),
        () => canli && setSonuc(null),
      );
      return () => {
        canli = false;
      };
    }, [ogrenciId]),
  );
  return ogrenciId && sonuc?.ogrenciId === ogrenciId ? sonuc.kayitlar : BOS;
}

export function useOnayliSirketler(): Set<string> {
  const [idler, setIdler] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    let canli = true;
    onayliSirketler(supabaseAl()).then((v) => canli && setIdler(v));
    return () => {
      canli = false;
    };
  }, []);
  return idler;
}
