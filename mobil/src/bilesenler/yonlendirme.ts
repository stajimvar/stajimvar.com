import * as Linking from 'expo-linking';
import { router, type Href } from 'expo-router';
import { uygulamaHedefi } from '../veri/web-adresi';

/*
  İLANLAR SEKMESİNE GİDİŞ (Ana Sayfa ve birleşik arama ortak).
  `an`: her dokunuşta yeni değer; İlanlar aynı parametrelerle ikinci gelişte de uygular.
  `odak` ve `q` her seferinde açık gönderilir: sekmeye dönüşte parametreler
  birleşirse önceki 'arama' odağı ya da önceki sorgu kalıp yeni gelişe karışmasın.
  `q`: birleşik aramadaki "Tümünü gör", şirket ve şehir satırı; İlanlar
  kutuya yazar ve kendi (web'le aynı) aramasını çalıştırır.
  `bolge`: verilmezse web'deki gibi Türkiye; aramayla gelişte Tümü, çünkü
  birleşik arama bütün katalogda sayıyor ("Tümünü gör" daha azını gösteremez).
*/
export function ilanlaraGit(secenek: { odak?: 'arama' | ''; q?: string; bolge?: 'tumu' | 'turkiye' | 'yurtdisi' } = {}) {
  router.navigate({
    pathname: '/ilanlar',
    params: {
      bolge: secenek.bolge ?? (secenek.q ? 'tumu' : 'turkiye'),
      odak: secenek.odak ?? '',
      q: secenek.q ?? '',
      an: String(Date.now()),
    },
  });
}

/** Web adresini uygulamadaki karşılığında, yoksa tarayıcıda açar. Sekmeye navigate: yığına kopya eklemez. */
export function webAdresineGit(href: string) {
  const h = uygulamaHedefi(href);
  if (h.tur === 'ilanlar') ilanlaraGit();
  else if (h.tur === 'sekme') router.navigate(h.yol as Href);
  else if (h.tur === 'yigin') router.push(h.yol as Href);
  else Linking.openURL(h.adres).catch(() => undefined);
}

export const giriseGit = () => router.push({ pathname: '/giris', params: { don: '1' } });
export const ilaniAc = (id: string) => router.push({ pathname: '/ilan/[id]', params: { id } });
