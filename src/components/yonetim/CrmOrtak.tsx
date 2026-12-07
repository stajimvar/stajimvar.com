import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { UYGUNLUK } from '../../lib/crm.mjs';
import type { Uygunluk } from '../../lib/queries/crm';
import { KM_GIRDI, KmAlan, KmBant, KmRozet, type KmTon } from './km';

/**
 * CRM EKRANLARININ ORTAK PARÇALARI (7 Aralık 2026)
 *
 * Uygunluk rozeti nedenleri GÖRÜNÜR metin olarak yazıyor, ipucu olarak
 * değil: panel telefonda okunuyor ve orada hover yok.
 */

const GUN = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Istanbul' });
const GUN_SAAT = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul',
});
export const crmTarih = (x: string | null | undefined) => (x ? GUN.format(new Date(x)) : '—');
export const crmTarihSaat = (x: string | null | undefined) => (x ? GUN_SAAT.format(new Date(x)) : '—');

export const UygunlukRozeti: React.FC<{ u: Uygunluk | null | undefined; nedenler?: boolean }> = ({ u, nedenler }) => {
  if (!u) return null;
  const t = UYGUNLUK[u.durum as keyof typeof UYGUNLUK] ?? { ad: u.durum, ton: 'notr' };
  return (
    <span className="block min-w-0">
      <KmRozet ton={t.ton as KmTon}>{t.ad}</KmRozet>
      {nedenler && u.nedenler.length > 0 && (
        <span className="mt-1 block text-xs leading-snug text-[var(--km-ikincil)]">{u.nedenler.join(' · ')}</span>
      )}
    </span>
  );
};

/** Kod → ad çiftlerinden açılır liste. */
export const CrmSecim: React.FC<{
  etiket: string;
  deger: string;
  sec: (d: string) => void;
  secenekler: string[][];
  bos?: string;
  className?: string;
}> = ({ etiket, deger, sec, secenekler, bos, className }) => (
  <KmAlan etiket={etiket} className={className}>
    <select className={KM_GIRDI} value={deger} onChange={(e) => sec(e.target.value)}>
      {bos !== undefined && <option value="">{bos}</option>}
      {secenekler.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
    </select>
  </KmAlan>
);

export const CrmGirdi: React.FC<{
  etiket: string;
  deger: string | null | undefined;
  sec: (d: string) => void;
  tur?: string;
  ipucu?: string;
  className?: string;
  zorunlu?: boolean;
}> = ({ etiket, deger, sec, tur = 'text', ipucu, className, zorunlu }) => (
  <KmAlan etiket={zorunlu ? `${etiket} *` : etiket} className={className}>
    <input
      type={tur}
      className={KM_GIRDI}
      value={deger ?? ''}
      placeholder={ipucu}
      required={zorunlu}
      onChange={(e) => sec(e.target.value)}
    />
  </KmAlan>
);

/** Hukuki uyum ekranlarının sabit uyarısı: sistem uygunluğu garanti etmiyor. */
export const UyumNotu: React.FC = () => (
  <KmBant ton="notr" ikon={ShieldAlert}>
    Bu bölüm yöneticinin girdiği kayıtları gösterir ve eksikleri sayar. Hukuki uygunluğu otomatik olarak sağlamaz ya da
    garanti etmez. İYS ile bağlantı yoktur: İYS durumları elle girilen değerlendirmelerdir. Toplu ticari e-posta gönderimi
    bu panelde yoktur.
  </KmBant>
);

/** Basit yükleme/hata durumu. */
export function useCrmYukle<T>(getir: () => Promise<T>) {
  const [veri, setVeri] = React.useState<T | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const getirRef = React.useRef(getir);
  getirRef.current = getir;
  const yukle = React.useCallback(() => {
    setHata(null);
    getirRef.current().then(setVeri).catch((e: Error) => setHata(e.message || 'Veri alınamadı.'));
  }, []);
  React.useEffect(yukle, [yukle]);
  return { veri, hata, yukle, setVeri };
}
