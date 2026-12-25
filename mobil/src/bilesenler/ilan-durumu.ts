import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { onayliSirketler } from '../veri/ana-sayfa';
import { basvuruKayitlari, type BasvuruKaydi } from '../veri/basvurular';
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
export function useKayitlar(kullaniciId: string | null) {
  const [kayit, setKayit] = useState<{ kullaniciId: string; idler: Set<string> } | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!kullaniciId) return;
      let canli = true;
      kayitliKimlikler(kullaniciId).then(
        (idler) => canli && setKayit({ kullaniciId, idler }),
        () => canli && setKayit(null),
      );
      return () => {
        canli = false;
      };
    }, [kullaniciId]),
  );
  const bilinen = kullaniciId && kayit?.kullaniciId === kullaniciId ? kayit.idler : null;
  const bilinenRef = useRef(bilinen);
  bilinenRef.current = bilinen;
  const mesgul = useRef(false);

  /* Kimlik değişmeyen işlev: listedeki memo'lu satırlar kaydet'e basılınca topluca yeniden çizilmesin. */
  const degistir = useCallback(
    async (ilanId: string) => {
      if (!kullaniciId) {
        giriseGit();
        return;
      }
      if (!bilinenRef.current || mesgul.current) return;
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
        if (kayitliydi) await kaydiKaldir(kullaniciId, ilanId);
        else await ilaniKaydet(kullaniciId, ilanId);
      } catch {
        /* İstek düştü: görünüm geri alınır. */
        yaz(kayitliydi);
      } finally {
        mesgul.current = false;
      }
    },
    [kullaniciId],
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
