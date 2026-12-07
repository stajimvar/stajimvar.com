import React from 'react';
import { Archive, ArchiveRestore, ArrowLeft, Building2, DownloadCloud, ExternalLink, Plus, RefreshCw, Trash2 } from 'lucide-react';
import {
  ASAMALAR, ASAMA_ADI, AYDINLATMA_ADI, DAYANAK_ADI, EPOSTA_TURU_ADI, GOREV_DURUMLARI, IYS_ADI, IYS_DURUMLARI,
  ONCELIKLER, ONCELIK_ADI, SINIFLAR, SINIF_ADI, UYGUNLUK, asamaTonu, benzersiz, sirketleriSuz,
} from '../../lib/crm.mjs';
import {
  crmEkle, crmGuncelle, crmPlatformAktar, crmSil, fetchCrmKisileri, fetchCrmSirketleri, fetchSirketGecmisi,
  fetchSirketGorevleri, fetchSirketNotlari, type CrmKisi, type CrmSirket,
} from '../../lib/queries/crm';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { KM_GIRDI, KmAlan, KmBant, KmBaglanti, KmBos, KmDugme, KmIskelet, KmKart, KmRozet, KmSayfaBasligi, KmSecici, KmTablo, type KmSutun, type KmTon } from './km';
import { CrmGirdi, CrmSecim, UygunlukRozeti, crmTarih, crmTarihSaat, useCrmYukle } from './CrmOrtak';
import { CrmKisiFormu } from './CrmKisiFormu';
import { CrmVeriSekmesi } from './CrmVeriSekmesi';
import { DOLULUK_ARALIKLARI, VERI_ALANLARI, dolulukAraligindaMi } from '../../lib/crm-veri.mjs';
import { fetchVeriListesi, type VeriSatiri } from '../../lib/queries/crm-veri';

/**
 * CRM ŞİRKETLER — /yonetim/crmsirketler ve /yonetim/crmsirketler/<id>
 *
 * Liste: arama, aşama, sektör, şehir, uygunluk ve platform süzgeçleri;
 * telefonda her satır kart (KmTablo). Detay: Genel, Kişiler, Görevler,
 * Notlar, İlanlar, İşlem Geçmişi sekmeleri.
 *
 * MEVCUT ŞİRKETLER KORUNUYOR
 * --------------------------
 * CRM kaydı platformdaki `companies` satırından AYRI. "Platform
 * şirketlerini aktar" yalnız CRM'e yeni satır ekliyor; platformdaki
 * şirketin adı, profili ve ilanları değişmiyor. CRM'den şirket silmek
 * de platformdaki şirkete dokunmuyor.
 */

const YOL = '/yonetim/crmsirketler';

export const CrmSirketlerSayfasi: React.FC<{ yol: string; onNavigate: (y: string) => void }> = ({ yol, onNavigate }) => {
  /* /yonetim/crmsirketler/<id> ya da /yonetim/crmsirketler/<id>/veri (zenginleştirme sekmesiyle açılır). */
  const parca = yol.startsWith(`${YOL}/`) ? yol.slice(YOL.length + 1).split('/') : [];
  return parca[0]
    ? <CrmSirketDetay key={parca[0]} id={parca[0]} ilkSekme={parca[1] === 'veri' ? 'veri' : 'genel'} onNavigate={onNavigate} />
    : <CrmSirketListesi onNavigate={onNavigate} />;
};

/* ------------------------------------------------------------------ */
/*  LİSTE                                                               */
/* ------------------------------------------------------------------ */

const CrmSirketListesi: React.FC<{ onNavigate: (y: string) => void }> = ({ onNavigate }) => {
  const { veri, hata, yukle: sirketleriYukle } = useCrmYukle(fetchCrmSirketleri);
  const { veri: dolulukVerisi, yukle: dolulukYukle } = useCrmYukle(fetchVeriListesi);
  const yukle = () => { sirketleriYukle(); dolulukYukle(); };
  const [s, setS] = React.useState({ arama: '', asama: '', sektor: '', sehir: '', uygunluk: '', platform: '', arsiv: false, doluluk: '', eksik: '', sira: 'guncel' });
  const dol = React.useMemo(() => new Map<string, VeriSatiri>((dolulukVerisi ?? []).map((x) => [x.id, x])), [dolulukVerisi]);
  const [ekle, setEkle] = React.useState(false);
  const [aktariliyor, setAktariliyor] = React.useState(false);
  const [mesaj, setMesaj] = React.useState<{ ton: KmTon; metin: string } | null>(null);

  const liste = veri ?? [];
  /* Doluluk süzgeci ve sıralaması zenginleştirme ucundan (crm_veri_listesi). */
  const gorunen = (sirketleriSuz(liste, s) as CrmSirket[])
    .filter((x) => !s.doluluk || (dol.has(x.id) && dolulukAraligindaMi(dol.get(x.id)!.doluluk, s.doluluk)))
    .filter((x) => !s.eksik || !!dol.get(x.id)?.eksik.includes(s.eksik))
    .sort((a, b) => {
      const da = dol.get(a.id); const db = dol.get(b.id);
      if (s.sira === 'oncelik') return (db?.oncelik ?? 0) - (da?.oncelik ?? 0) || a.ad.localeCompare(b.ad, 'tr');
      if (s.sira === 'doluluk') return (da?.doluluk ?? 0) - (db?.doluluk ?? 0) || a.ad.localeCompare(b.ad, 'tr');
      if (s.sira === 'ad') return a.ad.localeCompare(b.ad, 'tr');
      return 0;
    });
  const d = (k: keyof typeof s) => (v: string) => setS((o) => ({ ...o, [k]: v }));

  const aktar = async () => {
    setAktariliyor(true);
    setMesaj(null);
    try {
      const n = await crmPlatformAktar();
      setMesaj({ ton: 'iyi', metin: n > 0 ? `${sayi(n)} platform şirketi CRM’e eklendi. Platformdaki kayıtlar değişmedi.` : 'Aktarılacak yeni platform şirketi yok.' });
      yukle();
    } catch (e) {
      setMesaj({ ton: 'kritik', metin: (e as Error).message });
    } finally {
      setAktariliyor(false);
    }
  };

  const sutunlar: KmSutun<CrmSirket>[] = [
    {
      baslik: 'Şirket', ana: true,
      hucre: (x) => (
        <span className="block min-w-0">
          <KmBaglanti yol={`${YOL}/${x.id}`} onNavigate={onNavigate}>{x.ad}</KmBaglanti>
          <span className="block text-xs font-normal text-[var(--km-ikincil)]">
            {[x.alanAdi, x.sektor, x.sehir].filter(Boolean).join(' · ') || '—'}
          </span>
        </span>
      ),
    },
    { baslik: 'Aşama', ust: true, hucre: (x) => <KmRozet ton={asamaTonu(x.asama) as KmTon}>{ASAMA_ADI[x.asama] ?? x.asama}</KmRozet> },
    { baslik: 'Kişi / görev', hucre: (x) => <span className="tabular-nums">{sayi(x.kisiSayisi)} kişi · {sayi(x.acikGorev)} açık görev</span> },
    {
      baslik: 'Platform',
      hucre: (x) => x.platform ? (
        <span className="text-xs">
          {x.platform.uyelik ? 'Üye' : 'Profil var'} · {sayi(x.platform.aktifIlan)} aktif ilan
          {x.platform.tahmini && <span className="block text-[var(--km-soluk)]">alan adından eşleşti</span>}
        </span>
      ) : <span className="text-xs text-[var(--km-soluk)]">Kayıtlı değil</span>,
    },
    { baslik: 'Gönderim kontrolü', genis: true, hucre: (x) => <UygunlukRozeti u={x.uygunluk} /> },
    {
      baslik: 'Veri doluluğu',
      hucre: (x) => {
        const v = dol.get(x.id);
        return v ? <span className="whitespace-nowrap text-xs tabular-nums">%{v.doluluk} ({v.dolu}/9) · öncelik {v.oncelik}</span> : <span className="text-xs text-[var(--km-soluk)]">—</span>;
      },
    },
    { baslik: 'Güncellendi', hucre: (x) => <span className="whitespace-nowrap tabular-nums text-xs">{crmTarih(x.guncellendi)}</span> },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Şirketler"
        aciklama="İletişim kurulacak ve kurulan şirketler. Platformdaki şirket profillerinden ayrı tutulur."
        sag={
          <>
            <KmDugme kucuk ikon={DownloadCloud} onClick={aktar} disabled={aktariliyor}>Platform şirketlerini aktar</KmDugme>
            <KmDugme kucuk varyant="birincil" ikon={Plus} onClick={() => setEkle((x) => !x)}>Şirket ekle</KmDugme>
          </>
        }
      />
      {mesaj && <KmBant ton={mesaj.ton} rol="status">{mesaj.metin}</KmBant>}
      {ekle && (
        <KmKart baslik="Yeni şirket" aciklama="Ad ve web sitesi ya da e-posta yeterli; diğer alanlar sonra doldurulabilir.">
          <CrmSirketFormu bitti={() => { setEkle(false); yukle(); }} vazgec={() => setEkle(false)} />
        </KmKart>
      )}

      <KmKart govdeSinifi="p-0">
        <div className="grid gap-3 border-b border-[var(--km-kenar)] p-4 sm:grid-cols-2 lg:grid-cols-4 sm:p-5">
          <KmAlan etiket="Ara" className="sm:col-span-2 lg:col-span-1">
            <input className={KM_GIRDI} value={s.arama} onChange={(e) => d('arama')(e.target.value)} placeholder="Ad, alan adı, e-posta" />
          </KmAlan>
          <CrmSecim etiket="Aşama" deger={s.asama} sec={d('asama')} secenekler={ASAMALAR} bos="Tümü" />
          <CrmSecim etiket="Sektör" deger={s.sektor} sec={d('sektor')} secenekler={benzersiz(liste, 'sektor').map((x: string) => [x, x])} bos="Tümü" />
          <CrmSecim etiket="Şehir" deger={s.sehir} sec={d('sehir')} secenekler={benzersiz(liste, 'sehir').map((x: string) => [x, x])} bos="Tümü" />
          <CrmSecim etiket="Gönderim kontrolü" deger={s.uygunluk} sec={d('uygunluk')}
            secenekler={Object.entries(UYGUNLUK).map(([k, v]) => [k, v.ad])} bos="Tümü" />
          <CrmSecim etiket="Platform" deger={s.platform} sec={d('platform')} bos="Tümü"
            secenekler={[['kayitli', 'Üye olan'], ['ilanli', 'Aktif ilanı olan'], ['yok', 'Platformda yok']]} />
          <KmAlan etiket="Kayıtlar">
            <select className={KM_GIRDI} value={s.arsiv ? '1' : ''} onChange={(e) => setS((o) => ({ ...o, arsiv: e.target.value === '1' }))}>
              <option value="">Etkin</option>
              <option value="1">Arşiv</option>
            </select>
          </KmAlan>
          <CrmSecim etiket="Veri doluluğu" deger={s.doluluk} sec={d('doluluk')} secenekler={DOLULUK_ARALIKLARI} bos="Tümü" />
          <CrmSecim etiket="Eksik alan" deger={s.eksik} sec={d('eksik')} secenekler={VERI_ALANLARI.map(([k, ad]: string[]) => [k, ad])} bos="Tümü" />
          <CrmSecim etiket="Sıralama" deger={s.sira} sec={d('sira')}
            secenekler={[['guncel', 'Son güncellenen'], ['oncelik', 'Araştırma önceliği'], ['doluluk', 'Doluluk (azdan çoğa)'], ['ad', 'Ada göre']]} />
          <div className="flex items-end">
            <KmDugme kucuk varyant="hayalet" ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme>
          </div>
        </div>
        <div className="p-0">
          {hata && <div className="p-4"><KmBant ton="kritik" rol="alert">{hata}</KmBant></div>}
          {!veri && !hata && <div className="p-4"><KmIskelet /></div>}
          {veri && (
            <>
              <p className="px-4 pt-3 text-xs text-[var(--km-ikincil)] sm:px-5">{sayi(gorunen.length)} / {sayi(liste.filter((x) => x.arsiv === s.arsiv).length)} şirket</p>
              {gorunen.length === 0 ? (
                <div className="p-4"><KmBos ikon={Building2} mesaj={liste.length === 0 ? 'CRM’de şirket yok. Platform şirketlerini aktarabilir ya da şirket ekleyebilirsin.' : 'Süzgece uyan şirket yok.'} /></div>
              ) : (
                <KmTablo satirlar={gorunen} sutunlar={sutunlar} anahtar={(x) => x.id} minGenislik={900} etiket="CRM şirketleri" />
              )}
            </>
          )}
        </div>
      </KmKart>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  ŞİRKET FORMU                                                        */
/* ------------------------------------------------------------------ */

type SirketTaslak = Record<
  'ad' | 'sektor' | 'web_sitesi' | 'genel_eposta' | 'ik_eposta' | 'telefon' | 'sehir' | 'linkedin_url' | 'buyukluk'
  | 'calisan_sayisi' | 'aciklama' | 'kaynak' | 'notlar' | 'asama' | 'alici_sinifi' | 'statu_kaniti' | 'iys_durumu' | 'iys_notu' | 'onay_kaniti',
  string
>;

function sirkettenTaslak(x?: CrmSirket | null): SirketTaslak {
  return {
    ad: x?.ad ?? '', sektor: x?.sektor ?? '', web_sitesi: x?.webSitesi ?? '', genel_eposta: x?.genelEposta ?? '',
    ik_eposta: x?.ikEposta ?? '', telefon: x?.telefon ?? '', sehir: x?.sehir ?? '', linkedin_url: x?.linkedinUrl ?? '',
    buyukluk: x?.buyukluk ?? '', calisan_sayisi: x?.calisanSayisi ?? '', aciklama: x?.aciklama ?? '', kaynak: x?.kaynak ?? '',
    notlar: x?.notlar ?? '', asama: x?.asama ?? 'yeni', alici_sinifi: x?.aliciSinifi ?? 'dogrulanmadi',
    statu_kaniti: x?.statuKaniti ?? '', iys_durumu: x?.iysDurumu ?? 'kontrol_yapilmadi', iys_notu: x?.iysNotu ?? '',
    onay_kaniti: x?.onayKaniti ?? '',
  };
}

const CrmSirketFormu: React.FC<{ sirket?: CrmSirket | null; bitti: () => void; vazgec?: () => void }> = ({ sirket, bitti, vazgec }) => {
  const [t, setT] = React.useState<SirketTaslak>(sirkettenTaslak(sirket));
  const [hata, setHata] = React.useState<string | null>(null);
  const [yaziyor, setYaziyor] = React.useState(false);
  const d = (k: keyof SirketTaslak) => (v: string) => setT((o) => ({ ...o, [k]: v }));

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setHata(null);
    if (!t.web_sitesi.trim() && !t.genel_eposta.trim()) { setHata('Web sitesi ya da şirket e-postası gerekli.'); return; }
    setYaziyor(true);
    const simdi = new Date().toISOString();
    const r: Record<string, unknown> = { ...t };
    if (!sirket || sirket.iysDurumu !== t.iys_durumu) r.iys_kontrol_at = t.iys_durumu === 'kontrol_yapilmadi' ? null : simdi;
    if (!sirket || (sirket.statuKaniti ?? '') !== t.statu_kaniti) r.statu_dogrulandi_at = t.statu_kaniti.trim() ? simdi : null;
    if (!sirket || (sirket.onayKaniti ?? '') !== t.onay_kaniti) r.onay_at = t.onay_kaniti.trim() ? simdi : null;
    if (!sirket && !t.kaynak.trim()) r.kaynak = 'Elle eklendi';
    if (sirket) delete r.asama;
    try {
      if (sirket) await crmGuncelle('crm_companies', sirket.id, r);
      else await crmEkle('crm_companies', r);
      bitti();
    } catch (x) {
      setHata((x as Error).message);
    } finally {
      setYaziyor(false);
    }
  };

  return (
    <form onSubmit={kaydet} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <CrmGirdi etiket="Şirket adı" deger={t.ad} sec={d('ad')} zorunlu />
        <CrmGirdi etiket="Web sitesi" deger={t.web_sitesi} sec={d('web_sitesi')} ipucu="https://…" />
        <CrmGirdi etiket="Şirket e-postası (genel)" tur="email" deger={t.genel_eposta} sec={d('genel_eposta')} ipucu="info@, kariyer@" />
        <CrmGirdi etiket="İK e-postası (genel)" tur="email" deger={t.ik_eposta} sec={d('ik_eposta')} ipucu="ik@, hr@" />
        <CrmGirdi etiket="Sektör" deger={t.sektor} sec={d('sektor')} />
        <CrmGirdi etiket="Şehir" deger={t.sehir} sec={d('sehir')} />
        <CrmGirdi etiket="Telefon" deger={t.telefon} sec={d('telefon')} />
        <CrmGirdi etiket="LinkedIn" deger={t.linkedin_url} sec={d('linkedin_url')} />
        <CrmGirdi etiket="Büyüklük" deger={t.buyukluk} sec={d('buyukluk')} ipucu="KOBİ, kurumsal…" />
        <CrmGirdi etiket="Çalışan sayısı" deger={t.calisan_sayisi} sec={d('calisan_sayisi')} ipucu="ör. 50-200" />
        <CrmGirdi etiket="Kaynak" deger={t.kaynak} sec={d('kaynak')} ipucu="Bu şirketi nereden bulduk" />
        {/* Düzenlemede aşama sayfanın üstündeki tek seçiciden değişiyor. */}
        {!sirket && <CrmSecim etiket="Aşama" deger={t.asama} sec={d('asama')} secenekler={ASAMALAR} />}
      </div>
      <KmAlan etiket="Açıklama">
        <textarea className={`${KM_GIRDI} min-h-20 py-2`} value={t.aciklama} onChange={(e) => d('aciklama')(e.target.value)} />
      </KmAlan>
      <fieldset className="space-y-3 rounded-lg border border-[var(--km-kenar)] p-3">
        <legend className="px-1 text-xs font-semibold text-[var(--km-metin)]">Kurumsal adreslerin ticari ileti değerlendirmesi</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <CrmSecim etiket="Alıcı sınıfı" deger={t.alici_sinifi} sec={d('alici_sinifi')} secenekler={SINIFLAR} />
          <CrmGirdi etiket="Statü kanıtı" deger={t.statu_kaniti} sec={d('statu_kaniti')} ipucu="Ör. ticaret sicil gazetesi, MERSİS" />
          <CrmSecim etiket="İYS durumu (elle)" deger={t.iys_durumu} sec={d('iys_durumu')} secenekler={IYS_DURUMLARI} />
          <CrmGirdi etiket="İYS notu" deger={t.iys_notu} sec={d('iys_notu')} />
          <CrmGirdi etiket="Onay kanıtı" deger={t.onay_kaniti} sec={d('onay_kaniti')} className="sm:col-span-2" />
        </div>
        <p className="text-xs leading-snug text-[var(--km-ikincil)]">
          Tacir/esnaf istisnası kendiliğinden uygulanmaz: sınıf seçilse bile statü kanıtı girilmeden kontrol tamamlanmış
          sayılmaz. Bu değerlendirme yalnız şirketin genel adreslerini kapsar; çalışanların adresleri kişi kaydında ayrıca
          değerlendirilir.
        </p>
      </fieldset>
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      <div className="flex flex-wrap gap-2">
        <KmDugme type="submit" varyant="birincil" disabled={yaziyor}>{sirket ? 'Kaydet' : 'Şirketi ekle'}</KmDugme>
        {vazgec && <KmDugme varyant="hayalet" onClick={vazgec}>Vazgeç</KmDugme>}
      </div>
    </form>
  );
};

/* ------------------------------------------------------------------ */
/*  DETAY                                                               */
/* ------------------------------------------------------------------ */

type Sekme = 'genel' | 'veri' | 'kisiler' | 'gorevler' | 'notlar' | 'ilanlar' | 'gecmis';

const CrmSirketDetay: React.FC<{ id: string; ilkSekme: Sekme; onNavigate: (y: string) => void }> = ({ id, ilkSekme, onNavigate }) => {
  const { veri, hata, yukle } = useCrmYukle(fetchCrmSirketleri);
  const [sekme, setSekme] = React.useState<Sekme>(ilkSekme);
  const [islemHatasi, setIslemHatasi] = React.useState<string | null>(null);
  const sirket = veri?.find((x) => x.id === id) ?? null;

  const guncelle = async (r: Record<string, unknown>) => {
    if (!sirket) return;
    setIslemHatasi(null);
    try { await crmGuncelle('crm_companies', sirket.id, r); yukle(); } catch (e) { setIslemHatasi((e as Error).message); }
  };
  const sil = async () => {
    if (!sirket) return;
    if (!window.confirm(`“${sirket.ad}” CRM kaydı, kişileri, görevleri ve notlarıyla birlikte kalıcı olarak silinecek. Platformdaki şirket profili ve ilanları etkilenmez. Devam edilsin mi?`)) return;
    try { await crmSil('crm_companies', sirket.id); onNavigate(YOL); } catch (e) { setIslemHatasi((e as Error).message); }
  };

  return (
    <div className="space-y-5">
      <KmBaglanti yol={YOL} onNavigate={onNavigate} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[var(--km-ikincil)] hover:text-[var(--km-metin)]">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Şirketler
      </KmBaglanti>
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {!veri && !hata && <KmIskelet yukseklik="h-64" />}
      {veri && !sirket && <KmBos mesaj="Bu CRM kaydı bulunamadı; silinmiş olabilir." />}
      {sirket && (
        <>
          <KmSayfaBasligi
            baslik={sirket.ad}
            aciklama={[sirket.alanAdi, sirket.sektor, sirket.sehir].filter(Boolean).join(' · ') || undefined}
            sag={
              <>
                <KmDugme kucuk ikon={sirket.arsiv ? ArchiveRestore : Archive}
                  onClick={() => guncelle({ arsiv_at: sirket.arsiv ? null : new Date().toISOString() })}>
                  {sirket.arsiv ? 'Arşivden çıkar' : 'Arşivle'}
                </KmDugme>
                <KmDugme kucuk varyant="tehlike" ikon={Trash2} onClick={sil}>Sil</KmDugme>
              </>
            }
          />
          {islemHatasi && <KmBant ton="kritik" rol="alert">{islemHatasi}</KmBant>}
          <div className="grid gap-3 sm:grid-cols-3">
            <KmAlan etiket="Aşama">
              <select className={KM_GIRDI} value={sirket.asama} onChange={(e) => guncelle({ asama: e.target.value })}>
                {ASAMALAR.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
              </select>
            </KmAlan>
            <div className="min-w-0">
              <span className="mb-1 block text-xs font-medium text-[var(--km-ikincil)]">Gönderim kontrolü (kurumsal adres)</span>
              <UygunlukRozeti u={sirket.uygunluk} nedenler />
            </div>
            <div className="min-w-0 text-xs text-[var(--km-ikincil)]">
              <span className="mb-1 block font-medium">Kayıt</span>
              Eklendi {crmTarih(sirket.olusturuldu)} · güncellendi {crmTarih(sirket.guncellendi)}
              {sirket.kaynak && <span className="block">Kaynak: {sirket.kaynak}</span>}
            </div>
          </div>
          <KmSecici<Sekme>
            etiket="Şirket bölümleri"
            deger={sekme}
            sec={setSekme}
            secenekler={[
              { deger: 'genel', etiket: 'Genel' },
              { deger: 'veri', etiket: 'Veri zenginleştirme' },
              { deger: 'kisiler', etiket: `Kişiler (${sirket.kisiSayisi})` },
              { deger: 'gorevler', etiket: `Görevler (${sirket.acikGorev})` },
              { deger: 'notlar', etiket: 'Notlar' },
              { deger: 'ilanlar', etiket: 'İlanlar' },
              { deger: 'gecmis', etiket: 'İşlem geçmişi' },
            ]}
          />
          {sekme === 'genel' && (
            <KmKart baslik="Şirket bilgileri">
              <CrmSirketFormu key={sirket.guncellendi} sirket={sirket} bitti={yukle} />
            </KmKart>
          )}
          {sekme === 'kisiler' && <KisilerSekmesi sirketId={sirket.id} degisti={yukle} />}
          {sekme === 'gorevler' && <GorevlerSekmesi sirketId={sirket.id} degisti={yukle} />}
          {sekme === 'notlar' && <NotlarSekmesi sirketId={sirket.id} />}
          {sekme === 'ilanlar' && <IlanlarSekmesi sirket={sirket} onNavigate={onNavigate} />}
          {sekme === 'gecmis' && <GecmisSekmesi sirketId={sirket.id} />}
          {sekme === 'veri' && <CrmVeriSekmesi sirketId={sirket.id} degisti={yukle} kisilereGit={() => setSekme('kisiler')} />}
        </>
      )}
    </div>
  );
};

const KisilerSekmesi: React.FC<{ sirketId: string; degisti: () => void }> = ({ sirketId, degisti }) => {
  const { veri, hata, yukle } = useCrmYukle(fetchCrmKisileri);
  const [form, setForm] = React.useState<CrmKisi | 'yeni' | null>(null);
  const kisiler = (veri ?? []).filter((k) => k.sirketId === sirketId);
  const bitti = () => { setForm(null); yukle(); degisti(); };
  const sil = async (k: CrmKisi) => {
    if (!window.confirm(`${k.ad} kişi kaydı kalıcı olarak silinecek. Ret ya da engel kaydı varsa engel listesinde kalır. Devam edilsin mi?`)) return;
    try { await crmSil('crm_contacts', k.id); bitti(); } catch (e) { window.alert((e as Error).message); }
  };

  return (
    <KmKart baslik="İletişim kişileri" aciklama="Çalışanların kişisel verileri; şirket kaydından ayrı tutulur."
      sag={!form && <KmDugme kucuk varyant="birincil" ikon={Plus} onClick={() => setForm('yeni')}>Kişi ekle</KmDugme>}>
      {form && (
        <div className="mb-4 rounded-lg border border-[var(--km-kenar)] p-3">
          <CrmKisiFormu key={form === 'yeni' ? 'yeni' : form.id} sirketId={sirketId} kisi={form === 'yeni' ? null : form} bitti={bitti} vazgec={() => setForm(null)} />
        </div>
      )}
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {!veri && !hata && <KmIskelet />}
      {veri && kisiler.length === 0 && !form && <KmBos mesaj="Bu şirkette kayıtlı kişi yok." />}
      <ul className="space-y-3">
        {kisiler.map((k) => (
          <li key={k.id} className="rounded-lg border border-[var(--km-kenar)] p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-[var(--km-metin)]">{k.ad}</p>
                <p className="text-xs text-[var(--km-ikincil)]">{[k.pozisyon, k.eposta, k.telefon].filter(Boolean).join(' · ') || '—'}</p>
              </div>
              <div className="flex gap-1">
                <KmDugme kucuk onClick={() => setForm(k)}>Düzenle</KmDugme>
                <KmDugme kucuk varyant="hayalet" ikon={Trash2} aria-label={`${k.ad} kişisini sil`} onClick={() => sil(k)} />
              </div>
            </div>
            <dl className="mt-2 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
              <div><dt className="inline text-[var(--km-soluk)]">Adres türü: </dt><dd className="inline">{EPOSTA_TURU_ADI[k.epostaTuru]}</dd></div>
              <div><dt className="inline text-[var(--km-soluk)]">Veri kaynağı: </dt><dd className="inline">{k.veriKaynagi}</dd></div>
              <div><dt className="inline text-[var(--km-soluk)]">Hukuki dayanak: </dt><dd className="inline">{DAYANAK_ADI[k.hukukiDayanak]}</dd></div>
              <div><dt className="inline text-[var(--km-soluk)]">Aydınlatma: </dt><dd className="inline">{AYDINLATMA_ADI[k.aydinlatma]}</dd></div>
              <div><dt className="inline text-[var(--km-soluk)]">Sınıf: </dt><dd className="inline">{SINIF_ADI[k.aliciSinifi]}</dd></div>
              <div><dt className="inline text-[var(--km-soluk)]">İYS (elle): </dt><dd className="inline">{IYS_ADI[k.iysDurumu]}</dd></div>
            </dl>
            <div className="mt-2"><UygunlukRozeti u={k.uygunluk} nedenler /></div>
          </li>
        ))}
      </ul>
    </KmKart>
  );
};

const GorevlerSekmesi: React.FC<{ sirketId: string; degisti: () => void }> = ({ sirketId, degisti }) => {
  const getir = React.useCallback(() => fetchSirketGorevleri(sirketId), [sirketId]);
  const { veri, hata, yukle } = useCrmYukle(getir);
  return <GorevListesi gorevler={veri} hata={hata} sirketId={sirketId} degisti={() => { yukle(); degisti(); }} />;
};

/** Görev listesi ve ekleme formu: şirket detayında ve Görevler ekranında aynı. */
export const GorevListesi: React.FC<{
  gorevler: import('../../lib/queries/crm').CrmGorev[] | null;
  hata: string | null;
  sirketId?: string;
  sirketAdi?: (id: string | null) => React.ReactNode;
  degisti: () => void;
}> = ({ gorevler, hata, sirketId, sirketAdi, degisti }) => {
  const [t, setT] = React.useState({ baslik: '', son_tarih: '', oncelik: 'orta', aciklama: '' });
  const [formHatasi, setFormHatasi] = React.useState<string | null>(null);
  const bugun = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormHatasi(null);
    try {
      await crmEkle('crm_tasks', { ...t, crm_company_id: sirketId ?? null });
      setT({ baslik: '', son_tarih: '', oncelik: 'orta', aciklama: '' });
      degisti();
    } catch (x) { setFormHatasi((x as Error).message); }
  };
  const durum = async (id: string, d: string) => {
    try {
      await crmGuncelle('crm_tasks', id, { durum: d, tamamlandi_at: d === 'tamamlandi' ? new Date().toISOString() : null });
      degisti();
    } catch (x) { setFormHatasi((x as Error).message); }
  };

  return (
    <KmKart baslik="Görevler">
      <form onSubmit={ekle} className="mb-4 grid gap-3 sm:grid-cols-[1fr_10rem_8rem_auto] sm:items-end">
        <CrmGirdi etiket="Yeni görev" deger={t.baslik} sec={(v) => setT((o) => ({ ...o, baslik: v }))} ipucu="Ör. İK müdürünü ara" zorunlu />
        <CrmGirdi etiket="Son tarih" tur="date" deger={t.son_tarih} sec={(v) => setT((o) => ({ ...o, son_tarih: v }))} />
        <CrmSecim etiket="Öncelik" deger={t.oncelik} sec={(v) => setT((o) => ({ ...o, oncelik: v }))} secenekler={ONCELIKLER} />
        <KmDugme type="submit" varyant="birincil" ikon={Plus}>Ekle</KmDugme>
      </form>
      {formHatasi && <div className="mb-3"><KmBant ton="kritik" rol="alert">{formHatasi}</KmBant></div>}
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {!gorevler && !hata && <KmIskelet />}
      {gorevler && gorevler.length === 0 && <KmBos mesaj="Görev yok." />}
      <ul className="divide-y divide-[var(--km-kenar)]">
        {(gorevler ?? []).map((g) => {
          const acik = g.durum === 'bekliyor' || g.durum === 'devam_ediyor';
          const geciken = acik && g.son_tarih && g.son_tarih < bugun;
          return (
            <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className={`text-sm font-semibold ${acik ? 'text-[var(--km-metin)]' : 'text-[var(--km-soluk)] line-through'}`}>{g.baslik}</p>
                <p className="text-xs text-[var(--km-ikincil)]">
                  {sirketAdi && <>{sirketAdi(g.crm_company_id)} · </>}
                  {g.son_tarih ? `Son tarih ${crmTarih(g.son_tarih)}` : 'Son tarih yok'} · {ONCELIK_ADI[g.oncelik]} öncelik
                  {geciken && <span className="font-semibold text-[var(--km-kritik)]"> · gecikti</span>}
                </p>
              </div>
              <select aria-label={`${g.baslik} durumu`} className={`${KM_GIRDI} w-auto`} value={g.durum} onChange={(e) => durum(g.id, e.target.value)}>
                {GOREV_DURUMLARI.map(([k, ad]) => <option key={k} value={k}>{ad}</option>)}
              </select>
            </li>
          );
        })}
      </ul>
    </KmKart>
  );
};

const NotlarSekmesi: React.FC<{ sirketId: string }> = ({ sirketId }) => {
  const getir = React.useCallback(() => fetchSirketNotlari(sirketId), [sirketId]);
  const { veri, hata, yukle } = useCrmYukle(getir);
  const [metin, setMetin] = React.useState('');
  const [formHatasi, setFormHatasi] = React.useState<string | null>(null);
  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormHatasi(null);
    try { await crmEkle('crm_notes', { crm_company_id: sirketId, metin }); setMetin(''); yukle(); } catch (x) { setFormHatasi((x as Error).message); }
  };
  return (
    <KmKart baslik="Notlar" aciklama="Görüşme özetleri ve iç notlar. Kişiler hakkında gereksiz kişisel veri yazma.">
      <form onSubmit={ekle} className="mb-4 space-y-2">
        <KmAlan etiket="Yeni not">
          <textarea className={`${KM_GIRDI} min-h-20 py-2`} value={metin} onChange={(e) => setMetin(e.target.value)} required />
        </KmAlan>
        <KmDugme type="submit" varyant="birincil" kucuk>Not ekle</KmDugme>
      </form>
      {formHatasi && <KmBant ton="kritik" rol="alert">{formHatasi}</KmBant>}
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {veri && veri.length === 0 && <KmBos mesaj="Not yok." />}
      <ul className="space-y-3">
        {(veri ?? []).map((n) => (
          <li key={n.id} className="rounded-lg bg-[var(--km-yuzey-2)] p-3">
            <p className="whitespace-pre-wrap text-sm text-[var(--km-metin)]">{n.metin}</p>
            <p className="mt-1 text-xs text-[var(--km-soluk)]">{crmTarihSaat(n.created_at)}</p>
          </li>
        ))}
      </ul>
    </KmKart>
  );
};

const IlanlarSekmesi: React.FC<{ sirket: CrmSirket; onNavigate: (y: string) => void }> = ({ sirket, onNavigate }) => {
  const p = sirket.platform;
  if (!p) {
    return (
      <KmKart baslik="Platformdaki durum">
        <KmBos mesaj="Bu şirket StajımVar’da kayıtlı değil; web sitesinin alan adıyla eşleşen bir şirket profili de yok." />
      </KmKart>
    );
  }
  return (
    <KmKart baslik="Platformdaki durum" aciklama={p.tahmini ? 'CRM kaydı platform şirketine web sitesinin alan adından eşlendi.' : 'CRM kaydı platform şirketine bağlı.'}
      sag={p.slug && <KmBaglanti yol={`/sirket/${p.slug}`} onNavigate={onNavigate} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[var(--km-vurgu)] hover:underline">
        Şirket sayfası <ExternalLink aria-hidden className="h-3.5 w-3.5" />
      </KmBaglanti>}>
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <div><dt className="text-xs text-[var(--km-ikincil)]">Platformdaki ad</dt><dd className="font-semibold">{p.ad ?? '—'}</dd></div>
        <div><dt className="text-xs text-[var(--km-ikincil)]">Üyelik</dt><dd className="font-semibold">{p.uyelik ? crmTarih(p.uyelik) : 'Üye yok'}</dd></div>
        <div><dt className="text-xs text-[var(--km-ikincil)]">Sahiplenme</dt><dd className="font-semibold">{p.sahiplenildi ? crmTarih(p.sahiplenildi) : '—'}</dd></div>
        <div><dt className="text-xs text-[var(--km-ikincil)]">Toplam ilan</dt><dd className="font-semibold tabular-nums">{sayi(p.toplamIlan)}</dd></div>
        <div><dt className="text-xs text-[var(--km-ikincil)]">Aktif ilan</dt><dd className="font-semibold tabular-nums">{sayi(p.aktifIlan)}</dd></div>
        <div><dt className="text-xs text-[var(--km-ikincil)]">Şirketin kendi açtığı</dt><dd className="font-semibold tabular-nums">{sayi(p.kendiIlani)}</dd></div>
        <div><dt className="text-xs text-[var(--km-ikincil)]">Son ilan</dt><dd className="font-semibold">{crmTarih(p.sonIlan)}</dd></div>
      </dl>
    </KmKart>
  );
};

const GecmisSekmesi: React.FC<{ sirketId: string }> = ({ sirketId }) => {
  const getir = React.useCallback(() => fetchSirketGecmisi(sirketId), [sirketId]);
  const { veri, hata } = useCrmYukle(getir);
  return (
    <KmKart baslik="İşlem geçmişi" aciklama="Sunucu tarafından yazılır; düzenlenemez.">
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {!veri && !hata && <KmIskelet />}
      {veri && veri.length === 0 && <KmBos mesaj="Kayıt yok." />}
      <ol className="space-y-2">
        {(veri ?? []).map((a) => (
          <li key={a.id} className="flex flex-wrap justify-between gap-x-3 border-b border-[var(--km-kenar)] pb-2 text-sm last:border-0">
            <span className="min-w-0">
              <span className="font-medium text-[var(--km-metin)]">{a.ozet}</span>
              {a.tur === 'asama_degisti' && (
                <span className="block text-xs text-[var(--km-ikincil)]">
                  {ASAMA_ADI[String(a.ayrinti.eski)] ?? String(a.ayrinti.eski)} → {ASAMA_ADI[String(a.ayrinti.yeni)] ?? String(a.ayrinti.yeni)}
                </span>
              )}
            </span>
            <span className="whitespace-nowrap text-xs tabular-nums text-[var(--km-soluk)]">{crmTarihSaat(a.created_at)}</span>
          </li>
        ))}
      </ol>
    </KmKart>
  );
};
