import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

/*
  WEBİN SİMGELERİNİN KARŞILIĞI. Web Lucide kullanıyor; Lucide Feather'dan
  türedi, bu yüzden @expo/vector-icons içindeki Feather aynı çizgiyi veriyor.
  Feather'da olmayan (kep, kupa, dolu yer imi…) en yakın aileden geliyor.
  Yeni paket yok. Simge her yerde süs: anlam yanındaki metinde ya da
  düğmenin etiketinde, okuyucuya simge karakteri okunmuyor.
*/
const MCI = {
  kep: 'school-outline',
  kupa: 'trophy-outline',
  bina: 'office-building-outline',
  dizustu: 'laptop',
  onayli: 'check-decagram',
  suzgec: 'tune-variant',
  takvimSaat: 'calendar-clock-outline',
  tac: 'crown-outline',
} as const;
const ION = {
  ucak: 'airplane-outline',
  parilti: 'sparkles-outline',
  megafon: 'megaphone-outline',
  kayitliDolu: 'bookmark',
} as const;

type FeatherAdi = ComponentProps<typeof Feather>['name'];
export type SimgeAdi = FeatherAdi | keyof typeof MCI | keyof typeof ION;

export function Simge({ ad, boyut, renk }: { ad: SimgeAdi; boyut: number; renk: string }) {
  const ortak = { size: boyut, color: renk, accessible: false, importantForAccessibility: 'no' as const };
  if (ad in MCI) return <MaterialCommunityIcons name={MCI[ad as keyof typeof MCI]} {...ortak} />;
  if (ad in ION) return <Ionicons name={ION[ad as keyof typeof ION]} {...ortak} />;
  return <Feather name={ad as FeatherAdi} {...ortak} />;
}
