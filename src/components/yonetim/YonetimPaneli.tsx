import React from 'react';
import { CanliSayfasi } from './CanliSayfasi';
import { BasvurularSayfasi } from './BasvurularSayfasi';
import { IlanlarSayfasi } from './IlanlarSayfasi';
import { OgrencilerSayfasi } from './OgrencilerSayfasi';
import { OnaySayfasi } from './OnaySayfasi';
import { SirketlerSayfasi } from './SirketlerSayfasi';
import { TaramaSayfasi } from './TaramaSayfasi';
import { IlanKalitesiSayfasi } from './IlanKalitesiSayfasi';
import { GunlukOperasyonSayfasi } from './GunlukOperasyonSayfasi';
import { SeoSayfasi } from './SeoSayfasi';
import { OtomasyonlarSayfasi } from './OtomasyonlarSayfasi';
import { BildirimlerSayfasi } from './BildirimlerSayfasi';
import { GuvenlikSayfasi } from './GuvenlikSayfasi';
import { VeritabaniSayfasi } from './VeritabaniSayfasi';
import { RaporlarSayfasi } from './RaporlarSayfasi';
import { AyarlarSayfasi } from './AyarlarSayfasi';
import { OzetSayfasi } from './OzetSayfasi';
import { AnalitikSayfasi } from './AnalitikSayfasi';
import { CrmGenelBakisSayfasi } from './CrmGenelBakisSayfasi';
import { CrmSirketlerSayfasi } from './CrmSirketlerSayfasi';
import { CrmGorevlerSayfasi, CrmKisilerSayfasi } from './CrmKisilerSayfasi';
import { CrmAktarSayfasi } from './CrmAktarSayfasi';
import { CrmUyumSayfasi } from './CrmUyumSayfasi';
import { CrmVeriSayfasi } from './CrmVeriSayfasi';
import { AlanDuzeltmeSayfasi } from './AlanDuzeltmeSayfasi';
import { SikayetlerSayfasi } from './SikayetlerSayfasi';
import { YonetimKabuk, type YonetimSayfaKimlik } from './YonetimKabuk';

/**
 * YÖNETİM PANELİ — kabuk ve sayfa seçimi.
 *
 * ADRES SENKRONU
 * --------------
 * Seçili sayfa adreste taşınıyor (`/yonetim/trafik`). Yalnız bileşen
 * durumunda tutulsaydı sayfa yenilenince özete düşerdi ve bir ekranı
 * paylaşmak mümkün olmazdı. Tarayıcının geri düğmesi de çalışıyor.
 *
 * YER TUTUCU KALMADI
 * ------------------
 * Panelin her sayfası gerçek veriyle çalışıyor. Yazılmamış sayfalar için
 * "bu ekranda olacaklar" diyen kartlar vardı; hepsi kaldırıldı.
 *
 * Keşfet arşivi, bölüm talepleri, burs/fırsat ve gönderi paylaşma
 * ekranları bu panelden ÖNCE yazılmıştı ve kendi adreslerinde çalışıyor.
 * App.tsx onları `YonetimSarmal` ile aynı kabuğun içinde çiziyor.
 */

const YOL_ONEKI = '/yonetim';

const KIMLIK_YOL: Record<YonetimSayfaKimlik, string> = {
  ozet: `${YOL_ONEKI}`,
  trafik: `${YOL_ONEKI}/trafik`,
  canli: `${YOL_ONEKI}/canli`,
  ogrenciler: `${YOL_ONEKI}/ogrenciler`,
  ilanlar: `${YOL_ONEKI}/ilanlar`,
  basvurular: `${YOL_ONEKI}/basvurular`,
  sirketler: `${YOL_ONEKI}/sirketler`,
  onay: `${YOL_ONEKI}/onay`,
  tarama: `${YOL_ONEKI}/tarama`,
  kalite: `${YOL_ONEKI}/kalite`,
  gunluk: `${YOL_ONEKI}/gunluk`,
  seo: `${YOL_ONEKI}/seo`,
  otomasyonlar: `${YOL_ONEKI}/otomasyonlar`,
  bildirimler: `${YOL_ONEKI}/bildirimler`,
  guvenlik: `${YOL_ONEKI}/guvenlik`,
  veritabani: `${YOL_ONEKI}/veritabani`,
  raporlar: `${YOL_ONEKI}/raporlar`,
  ayarlar: `${YOL_ONEKI}/ayarlar`,
  kesfet: `${YOL_ONEKI}/kesfet`,
  bolum: `${YOL_ONEKI}/bolum-talepleri`,
  firsatlar: `${YOL_ONEKI}/firsatlar`,
  paylasim: `${YOL_ONEKI}/instagram`,
  /* CRM (20270221010000). Şirket detayı: /yonetim/crmsirketler/<id>. */
  crm: `${YOL_ONEKI}/crm`,
  crmsirketler: `${YOL_ONEKI}/crmsirketler`,
  crmkisiler: `${YOL_ONEKI}/crmkisiler`,
  crmgorevler: `${YOL_ONEKI}/crmgorevler`,
  crmaktar: `${YOL_ONEKI}/crmaktar`,
  crmuyum: `${YOL_ONEKI}/crmuyum`,
  crmveri: `${YOL_ONEKI}/crmveri`,
  alanduzelt: `${YOL_ONEKI}/alanduzelt`,
  sikayetler: `${YOL_ONEKI}/sikayetler`,
  /* Kampüs elçileri (28 Aralık 2026): eski ekran gibi YonetimSarmal içinde. */
  kampuselci: `${YOL_ONEKI}/kampus-elcileri`,
};

export function yoldanKimlik(yol: string): YonetimSayfaKimlik {
  const temiz = (yol || '').split('?')[0].replace(/\/+$/, '') || YOL_ONEKI;
  const eslesen = (Object.entries(KIMLIK_YOL) as [YonetimSayfaKimlik, string][])
    .filter(([, y]) => y !== YOL_ONEKI)
    .find(([, y]) => temiz === y || temiz.startsWith(`${y}/`));
  return eslesen ? eslesen[0] : 'ozet';
}


/**
 * Kabukta sarılı eski ekran: Keşfet, bölüm talepleri, burs/fırsat ve
 * Instagram adresleri App.tsx'te bununla sarılıyor. Menü ve üst çubuk
 * duruyor, içerik eski bileşen. Yetki kapısı (AdminRouteGate) dışarıda
 * kalıyor: kabuk yöneticiye özgü bilgi (bildirimler) gösterdiği için
 * yönetici olmayana hiç çizilmiyor.
 */
export const YonetimSarmal: React.FC<{
  yol: string;
  onNavigate: (yol: string) => void;
  children: React.ReactNode;
}> = ({ yol, onNavigate, children }) => (
  <YonetimKabuk
    etkin={yoldanKimlik(yol)}
    sec={(k) => onNavigate(KIMLIK_YOL[k])}
    onSiteyeDon={() => onNavigate('/')}
    onNavigate={onNavigate}
    eskiEkran
  >
    {children}
  </YonetimKabuk>
);

export const YonetimPaneli: React.FC<{
  yol: string;
  onNavigate: (yol: string) => void;
}> = ({ yol, onNavigate }) => {
  const etkin = yoldanKimlik(yol);
  const git = React.useCallback(
    (k: YonetimSayfaKimlik) => onNavigate(KIMLIK_YOL[k]),
    [onNavigate],
  );

  return (
    <YonetimKabuk etkin={etkin} sec={git} onSiteyeDon={() => onNavigate('/')} onNavigate={onNavigate}>
      {etkin === 'ozet' && <OzetSayfasi onNavigate={onNavigate} git={git} />}
      {etkin === 'trafik' && <AnalitikSayfasi onNavigate={onNavigate} />}
      {etkin === 'canli' && <CanliSayfasi />}
      {etkin === 'onay' && <OnaySayfasi />}
      {etkin === 'ogrenciler' && <OgrencilerSayfasi />}
      {etkin === 'ilanlar' && <IlanlarSayfasi />}
      {etkin === 'basvurular' && <BasvurularSayfasi />}
      {etkin === 'sirketler' && <SirketlerSayfasi />}
      {etkin === 'tarama' && <TaramaSayfasi yol={yol} onNavigate={onNavigate} />}
      {etkin === 'kalite' && <IlanKalitesiSayfasi onNavigate={onNavigate} />}
      {etkin === 'gunluk' && <GunlukOperasyonSayfasi git={git} />}
      {etkin === 'seo' && <SeoSayfasi />}
      {etkin === 'otomasyonlar' && <OtomasyonlarSayfasi />}
      {etkin === 'bildirimler' && <BildirimlerSayfasi onNavigate={onNavigate} />}
      {etkin === 'guvenlik' && <GuvenlikSayfasi />}
      {etkin === 'veritabani' && <VeritabaniSayfasi />}
      {etkin === 'raporlar' && <RaporlarSayfasi />}
      {etkin === 'ayarlar' && <AyarlarSayfasi onNavigate={onNavigate} />}
      {etkin === 'crm' && <CrmGenelBakisSayfasi git={git} onNavigate={onNavigate} />}
      {etkin === 'crmsirketler' && <CrmSirketlerSayfasi yol={yol} onNavigate={onNavigate} />}
      {etkin === 'crmkisiler' && <CrmKisilerSayfasi onNavigate={onNavigate} />}
      {etkin === 'crmgorevler' && <CrmGorevlerSayfasi onNavigate={onNavigate} />}
      {etkin === 'crmaktar' && <CrmAktarSayfasi />}
      {etkin === 'crmuyum' && <CrmUyumSayfasi />}
      {etkin === 'crmveri' && <CrmVeriSayfasi onNavigate={onNavigate} />}
      {etkin === 'alanduzelt' && <AlanDuzeltmeSayfasi />}
      {etkin === 'sikayetler' && <SikayetlerSayfasi />}

    </YonetimKabuk>
  );
};
