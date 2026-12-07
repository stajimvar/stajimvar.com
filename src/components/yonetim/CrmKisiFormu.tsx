import React from 'react';
import { AYDINLATMALAR, DAYANAKLAR, EPOSTA_TURLERI, IYS_DURUMLARI, SINIFLAR } from '../../lib/crm.mjs';
import { crmEkle, crmGuncelle, type CrmKisi } from '../../lib/queries/crm';
import { KmBant, KmDugme } from './km';
import { CrmGirdi, CrmSecim } from './CrmOrtak';

/**
 * İLETİŞİM KİŞİSİ FORMU — ekleme ve düzenleme (20270221010000)
 *
 * KİŞİSEL VERİ AYRI TUTULUYOR
 * ---------------------------
 * Bir çalışanın adı, iş adresi ve telefonu `crm_contacts`'ta, şirketin
 * ortak bilgisi `crm_companies`'te. Kişinin veri kaynağı zorunlu;
 * hukuki dayanak ve aydınlatma durumu kişi başına tutuluyor.
 *
 * KİŞİ KENDİLİĞİNDEN TACİR SAYILMIYOR
 * ----------------------------------
 * Varsayılan sınıf "doğrulanmadı". Çalışanın kişisel iş adresi için
 * sunucu, sınıf ne seçilirse seçilsin onay kanıtı ve aydınlatma istiyor
 * (crm_uygunluk); form bunu yöneticiye açıkça yazıyor.
 */

type Taslak = {
  ad: string; pozisyon: string; eposta: string; eposta_turu: string; telefon: string; linkedin_url: string;
  veri_kaynagi: string; hukuki_dayanak: string; aydinlatma_durumu: string; alici_sinifi: string;
  statu_kaniti: string; iys_durumu: string; iys_notu: string; onay_kaniti: string;
};

const BOS: Taslak = {
  ad: '', pozisyon: '', eposta: '', eposta_turu: 'kisisel_is', telefon: '', linkedin_url: '', veri_kaynagi: '',
  hukuki_dayanak: 'mesru_menfaat', aydinlatma_durumu: 'yapilmadi', alici_sinifi: 'dogrulanmadi', statu_kaniti: '',
  iys_durumu: 'kontrol_yapilmadi', iys_notu: '', onay_kaniti: '',
};

function kisidenTaslak(k: CrmKisi): Taslak {
  return {
    ad: k.ad, pozisyon: k.pozisyon ?? '', eposta: k.eposta ?? '', eposta_turu: k.epostaTuru, telefon: k.telefon ?? '',
    linkedin_url: k.linkedinUrl ?? '', veri_kaynagi: k.veriKaynagi, hukuki_dayanak: k.hukukiDayanak,
    aydinlatma_durumu: k.aydinlatma, alici_sinifi: k.aliciSinifi, statu_kaniti: k.statuKaniti ?? '',
    iys_durumu: k.iysDurumu, iys_notu: k.iysNotu ?? '', onay_kaniti: k.onayKaniti ?? '',
  };
}

export const CrmKisiFormu: React.FC<{
  sirketId: string;
  kisi?: CrmKisi | null;
  bitti: () => void;
  vazgec: () => void;
}> = ({ sirketId, kisi, bitti, vazgec }) => {
  const [t, setT] = React.useState<Taslak>(kisi ? kisidenTaslak(kisi) : BOS);
  const [hata, setHata] = React.useState<string | null>(null);
  const [yaziyor, setYaziyor] = React.useState(false);
  const d = (k: keyof Taslak) => (v: string) => setT((o) => ({ ...o, [k]: v }));
  const kisisel = t.eposta_turu === 'kisisel_is' || t.alici_sinifi === 'gercek_kisi';

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata(null);
    setYaziyor(true);
    const simdi = new Date().toISOString();
    const r: Record<string, unknown> = { ...t };
    /* Değerlendirmenin ZAMANI da kayıt: değer değiştiyse damga yenileniyor. */
    if (!kisi || kisi.iysDurumu !== t.iys_durumu) r.iys_kontrol_at = t.iys_durumu === 'kontrol_yapilmadi' ? null : simdi;
    if (!kisi || (kisi.onayKaniti ?? '') !== t.onay_kaniti) r.onay_at = t.onay_kaniti.trim() ? simdi : null;
    if (!kisi || kisi.aydinlatma !== t.aydinlatma_durumu) r.aydinlatma_at = t.aydinlatma_durumu === 'yapildi' ? simdi : null;
    try {
      if (kisi) await crmGuncelle('crm_contacts', kisi.id, r);
      else await crmEkle('crm_contacts', { ...r, crm_company_id: sirketId });
      bitti();
    } catch (x) {
      setHata((x as Error).message);
    } finally {
      setYaziyor(false);
    }
  };

  return (
    <form onSubmit={kaydet} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <CrmGirdi etiket="Ad soyad" deger={t.ad} sec={d('ad')} zorunlu />
        <CrmGirdi etiket="Pozisyon" deger={t.pozisyon} sec={d('pozisyon')} />
        <CrmGirdi etiket="E-posta" tur="email" deger={t.eposta} sec={d('eposta')} />
        <CrmSecim etiket="E-posta türü" deger={t.eposta_turu} sec={d('eposta_turu')} secenekler={EPOSTA_TURLERI} />
        <CrmGirdi etiket="Telefon" deger={t.telefon} sec={d('telefon')} />
        <CrmGirdi etiket="LinkedIn" deger={t.linkedin_url} sec={d('linkedin_url')} ipucu="https://www.linkedin.com/in/…" />
      </div>

      <fieldset className="space-y-3 rounded-lg border border-[var(--km-kenar)] p-3">
        <legend className="px-1 text-xs font-semibold text-[var(--km-metin)]">KVKK</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <CrmGirdi etiket="Veri kaynağı" deger={t.veri_kaynagi} sec={d('veri_kaynagi')} zorunlu ipucu="Ör. şirket web sitesi, kartvizit" />
          <CrmSecim etiket="Hukuki dayanak" deger={t.hukuki_dayanak} sec={d('hukuki_dayanak')} secenekler={DAYANAKLAR} />
          <CrmSecim etiket="Aydınlatma" deger={t.aydinlatma_durumu} sec={d('aydinlatma_durumu')} secenekler={AYDINLATMALAR} />
        </div>
      </fieldset>

      <fieldset className="space-y-3 rounded-lg border border-[var(--km-kenar)] p-3">
        <legend className="px-1 text-xs font-semibold text-[var(--km-metin)]">Ticari ileti değerlendirmesi</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <CrmSecim etiket="Alıcı sınıfı" deger={t.alici_sinifi} sec={d('alici_sinifi')} secenekler={SINIFLAR} />
          <CrmGirdi etiket="Statü kanıtı" deger={t.statu_kaniti} sec={d('statu_kaniti')} ipucu="Ör. ticaret sicil kaydı, vergi levhası" />
          <CrmSecim etiket="İYS durumu (elle)" deger={t.iys_durumu} sec={d('iys_durumu')} secenekler={IYS_DURUMLARI} />
          <CrmGirdi etiket="İYS notu" deger={t.iys_notu} sec={d('iys_notu')} />
          <CrmGirdi etiket="Onay kanıtı" deger={t.onay_kaniti} sec={d('onay_kaniti')} ipucu="Onayın nerede, ne zaman alındığı" className="sm:col-span-2" />
        </div>
        {kisisel && (
          <p className="text-xs leading-snug text-[var(--km-ikincil)]">
            Bu bir çalışanın kişisel iş adresi ya da gerçek kişi. Şirket tacir olsa bile çalışan kendiliğinden tacir
            sayılmaz: bu adres için onay kanıtı ve KVKK aydınlatması girilmeden kontroller tamamlanmış sayılmaz.
          </p>
        )}
      </fieldset>

      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      <div className="flex flex-wrap gap-2">
        <KmDugme type="submit" varyant="birincil" disabled={yaziyor}>{kisi ? 'Kaydet' : 'Kişi ekle'}</KmDugme>
        <KmDugme varyant="hayalet" onClick={vazgec}>Vazgeç</KmDugme>
      </div>
    </form>
  );
};
