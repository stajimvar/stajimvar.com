import React from 'react';
import { RefreshCw, Users } from 'lucide-react';
import { AYDINLATMA_ADI, DAYANAK_ADI, EPOSTA_TURLERI, EPOSTA_TURU_ADI, IYS_ADI, SINIF_ADI, UYGUNLUK, kisileriSuz } from '../../lib/crm.mjs';
import { fetchCrmGorevleri, fetchCrmKisileri, fetchCrmSirketleri, type CrmKisi } from '../../lib/queries/crm';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { KM_GIRDI, KmAlan, KmBant, KmBaglanti, KmBos, KmDugme, KmIskelet, KmKart, KmSayfaBasligi, KmTablo, type KmSutun } from './km';
import { CrmSecim, UygunlukRozeti, useCrmYukle } from './CrmOrtak';
import { CrmKisiFormu } from './CrmKisiFormu';
import { GorevListesi } from './CrmSirketlerSayfasi';

/**
 * CRM İLETİŞİM KİŞİLERİ — /yonetim/crmkisiler (20270221010000)
 *
 * Bütün şirketlerin kişileri tek listede; her satır gönderim kontrol
 * durumunu ve eksik kalan kayıtları görünür metinle yazıyor. Düzenleme
 * aynı kişi formuyla (CrmKisiFormu): KVKK alanları ve ticari ileti
 * değerlendirmesi kişi başına.
 */

export const CrmKisilerSayfasi: React.FC<{ onNavigate: (y: string) => void }> = ({ onNavigate }) => {
  const { veri, hata, yukle } = useCrmYukle(fetchCrmKisileri);
  const [s, setS] = React.useState({ arama: '', uygunluk: '', tur: '' });
  const [duzenle, setDuzenle] = React.useState<CrmKisi | null>(null);
  const liste = veri ?? [];
  const gorunen = kisileriSuz(liste, s) as CrmKisi[];

  const sutunlar: KmSutun<CrmKisi>[] = [
    {
      baslik: 'Kişi', ana: true,
      hucre: (k) => (
        <span className="block min-w-0">
          <span className="font-semibold text-[var(--km-metin)]">{k.ad}</span>
          <span className="block text-xs text-[var(--km-ikincil)]">{[k.pozisyon, k.eposta].filter(Boolean).join(' · ') || '—'}</span>
        </span>
      ),
    },
    { baslik: 'Şirket', hucre: (k) => <KmBaglanti yol={`/yonetim/crmsirketler/${k.sirketId}`} onNavigate={onNavigate}>{k.sirket}</KmBaglanti> },
    { baslik: 'Adres türü', hucre: (k) => <span className="text-xs">{EPOSTA_TURU_ADI[k.epostaTuru]}</span> },
    {
      baslik: 'KVKK',
      hucre: (k) => <span className="text-xs">{DAYANAK_ADI[k.hukukiDayanak]} · aydınlatma {AYDINLATMA_ADI[k.aydinlatma].toLocaleLowerCase('tr-TR')}<span className="block text-[var(--km-soluk)]">Kaynak: {k.veriKaynagi}</span></span>,
    },
    { baslik: 'Sınıf / İYS', hucre: (k) => <span className="text-xs">{SINIF_ADI[k.aliciSinifi]} · {IYS_ADI[k.iysDurumu]}</span> },
    { baslik: 'Gönderim kontrolü', genis: true, hucre: (k) => <UygunlukRozeti u={k.uygunluk} nedenler /> },
    { baslik: '', hucre: (k) => <KmDugme kucuk onClick={() => setDuzenle(k)}>Düzenle</KmDugme> },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="İletişim Kişileri"
        aciklama="Şirket çalışanlarının kişisel verileri. Kişi eklemek için şirketin detay sayfasındaki “Kişiler” sekmesini kullan."
        sag={<KmDugme kucuk ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme>}
      />
      {duzenle && (
        <KmKart baslik={`${duzenle.ad} · ${duzenle.sirket}`}>
          <CrmKisiFormu key={duzenle.id} sirketId={duzenle.sirketId} kisi={duzenle}
            bitti={() => { setDuzenle(null); yukle(); }} vazgec={() => setDuzenle(null)} />
        </KmKart>
      )}
      <KmKart govdeSinifi="p-0">
        <div className="grid gap-3 border-b border-[var(--km-kenar)] p-4 sm:grid-cols-3 sm:p-5">
          <KmAlan etiket="Ara">
            <input className={KM_GIRDI} value={s.arama} onChange={(e) => setS((o) => ({ ...o, arama: e.target.value }))} placeholder="Ad, şirket, e-posta" />
          </KmAlan>
          <CrmSecim etiket="Gönderim kontrolü" deger={s.uygunluk} sec={(v) => setS((o) => ({ ...o, uygunluk: v }))}
            secenekler={Object.entries(UYGUNLUK).map(([k, v]) => [k, v.ad])} bos="Tümü" />
          <CrmSecim etiket="Adres türü" deger={s.tur} sec={(v) => setS((o) => ({ ...o, tur: v }))} secenekler={EPOSTA_TURLERI} bos="Tümü" />
        </div>
        {hata && <div className="p-4"><KmBant ton="kritik" rol="alert">{hata}</KmBant></div>}
        {!veri && !hata && <div className="p-4"><KmIskelet /></div>}
        {veri && (
          <>
            <p className="px-4 pt-3 text-xs text-[var(--km-ikincil)] sm:px-5">{sayi(gorunen.length)} / {sayi(liste.length)} kişi</p>
            {gorunen.length === 0
              ? <div className="p-4"><KmBos ikon={Users} mesaj={liste.length ? 'Süzgece uyan kişi yok.' : 'Kayıtlı iletişim kişisi yok.'} /></div>
              : <KmTablo satirlar={gorunen} sutunlar={sutunlar} anahtar={(k) => k.id} minGenislik={1000} etiket="İletişim kişileri" />}
          </>
        )}
      </KmKart>
    </div>
  );
};

/**
 * CRM GÖREVLER — /yonetim/crmgorevler
 * Bütün şirketlerin görevleri; şirketsiz genel görev de eklenebiliyor.
 */
export const CrmGorevlerSayfasi: React.FC<{ onNavigate: (y: string) => void }> = ({ onNavigate }) => {
  const { veri, hata, yukle } = useCrmYukle(fetchCrmGorevleri);
  const { veri: sirketler } = useCrmYukle(fetchCrmSirketleri);
  const [durum, setDurum] = React.useState('acik');
  const ad = React.useMemo(() => new Map((sirketler ?? []).map((x) => [x.id, x.ad])), [sirketler]);
  const gorunen = (veri ?? []).filter((g) =>
    durum === 'acik' ? g.durum === 'bekliyor' || g.durum === 'devam_ediyor' : durum === 'kapali' ? g.durum === 'tamamlandi' || g.durum === 'iptal' : true);

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Görevler"
        aciklama="Şirket takipleri ve genel CRM görevleri. Şirkete bağlı görev eklemek için şirketin detay sayfasını kullan."
        sag={
          <>
            <select aria-label="Görev durumu" className={`${KM_GIRDI} w-auto`} value={durum} onChange={(e) => setDurum(e.target.value)}>
              <option value="acik">Açık görevler</option>
              <option value="kapali">Kapananlar</option>
              <option value="">Tümü</option>
            </select>
            <KmDugme kucuk ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme>
          </>
        }
      />
      <GorevListesi
        gorevler={veri ? gorunen : null}
        hata={hata}
        degisti={yukle}
        sirketAdi={(id) => (id ? <KmBaglanti yol={`/yonetim/crmsirketler/${id}`} onNavigate={onNavigate}>{ad.get(id) ?? 'Şirket'}</KmBaglanti> : 'Genel görev')}
      />
    </div>
  );
};
