import { router } from 'expo-router';

/*
  İLANLAR SEKMESİNE GİDİŞ (Ana Sayfa ve birleşik arama ortak).
  `an`: her dokunuşta yeni değer; İlanlar aynı parametrelerle ikinci gelişte de uygular.
  `odak` ve `q` her seferinde açık gönderilir: sekmeye dönüşte parametreler
  birleşirse önceki 'arama' odağı ya da önceki sorgu kalıp yeni gelişe karışmasın.
  `q`: birleşik aramadaki "Tümünü gör", şirket ve şehir satırı; İlanlar
  kutuya yazar ve kendi (web'le aynı) aramasını çalıştırır.
*/
export function ilanlaraGit(secenek: { odak?: 'arama' | ''; q?: string } = {}) {
  router.navigate({
    pathname: '/ilanlar',
    params: { kapsam: 'all', odak: secenek.odak ?? '', q: secenek.q ?? '', an: String(Date.now()) },
  });
}
