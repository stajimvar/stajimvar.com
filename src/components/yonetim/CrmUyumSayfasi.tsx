import React from 'react';
import { MailX, RefreshCw, ShieldBan, Trash2 } from 'lucide-react';
import {
  ENGEL_NEDENLERI, ENGEL_NEDEN_ADI, GONDERIM_KAYIT_ALANLARI, KVKK_TURLERI, KVKK_TUR_ADI, RET_KANALLARI, RET_KANAL_ADI, SAKLAMA_AY,
} from '../../lib/crm.mjs';
import {
  crmEkle, crmGuncelle, crmRetKaydet, crmSil, fetchCrmGenelBakis, fetchCrmKisileri, fetchEngelListesi, fetchKvkkTalepleri,
  fetchRetTalepleri, type CrmEngel, type CrmKvkk, type CrmRet,
} from '../../lib/queries/crm';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { KM_GIRDI, KmAlan, KmBant, KmBos, KmDugme, KmIskelet, KmKart, KmRozet, KmSayfaBasligi, KmSecici, KmStat, KmTablo, type KmSutun } from './km';
import { CrmGirdi, CrmSecim, UyumNotu, crmTarih, crmTarihSaat, useCrmYukle } from './CrmOrtak';

/**
 * HUKUKİ UYUM — /yonetim/crmuyum (20270221010000)
 *
 * Ret bildirimleri, merkezi engel listesi, KVKK talepleri ve saklama
 * politikası. Bu ekran kayıt tutar ve süreleri sayar; hukuki
 * uygunluğu sağladığını İDDİA ETMEZ (UyumNotu her sekmenin üstünde).
 *
 * RET: kayıt anında adres engel listesine giriyor ve kişinin İYS
 * durumu "ret alındı" oluyor (crm_ret_kaydet, tek işlem). Yasal süre
 * 3 iş günü; son tarih sunucuda hafta sonu atlanarak hesaplanıyor
 * (resmî tatiller hesaba katılmıyor — bant bunu yazıyor).
 */

type Sekme = 'ret' | 'engel' | 'kvkk' | 'politika';

export const CrmUyumSayfasi: React.FC = () => {
  const [sekme, setSekme] = React.useState<Sekme>('ret');
  const { veri: ozet, yukle: ozetYukle } = useCrmYukle(fetchCrmGenelBakis);
  const u = ozet?.uyum;

  return (
    <div className="space-y-5">
      <KmSayfaBasligi baslik="Hukuki Uyum" aciklama="Ret bildirimleri, engel listesi, KVKK talepleri ve saklama politikası." />
      <UyumNotu />
      {u && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KmStat etiket="İşlenmemiş ret" deger={sayi(u.retIslenmemis)} alt={`${sayi(u.retGeciken)} tanesi süreyi geçti`} ton={u.retGeciken ? 'kritik' : 'notr'} />
          <KmStat etiket="Engel listesi" deger={sayi(u.engelListesi)} alt="Adres ve alan adı" />
          <KmStat etiket="Açık KVKK talebi" deger={sayi(u.kvkkAcik)} alt={`${sayi(u.kvkkGeciken)} tanesi 30 günü geçti`} ton={u.kvkkGeciken ? 'kritik' : u.kvkkAcik ? 'uyari' : 'notr'} />
          <KmStat etiket="Saklama süresi dolan" deger={sayi(u.saklamaSuresiDolan)} alt={`${SAKLAMA_AY} aydır işlem görmeyen kişi`} ton={u.saklamaSuresiDolan ? 'uyari' : 'notr'} />
        </div>
      )}
      <KmSecici<Sekme>
        etiket="Uyum bölümleri"
        deger={sekme}
        sec={setSekme}
        secenekler={[
          { deger: 'ret', etiket: 'Ret bildirimleri' },
          { deger: 'engel', etiket: 'Engel listesi' },
          { deger: 'kvkk', etiket: 'KVKK talepleri' },
          { deger: 'politika', etiket: 'Politika ve kontroller' },
        ]}
      />
      {sekme === 'ret' && <RetSekmesi degisti={ozetYukle} />}
      {sekme === 'engel' && <EngelSekmesi degisti={ozetYukle} />}
      {sekme === 'kvkk' && <KvkkSekmesi degisti={ozetYukle} />}
      {sekme === 'politika' && <PolitikaSekmesi />}
    </div>
  );
};

/* ------------------------------------------------------------------ */

const RetSekmesi: React.FC<{ degisti: () => void }> = ({ degisti }) => {
  const { veri, hata, yukle } = useCrmYukle(fetchRetTalepleri);
  const [t, setT] = React.useState({ eposta: '', kanal: 'eposta_yaniti', alindi: '', aciklama: '' });
  const [mesaj, setMesaj] = React.useState<{ ton: 'iyi' | 'kritik'; metin: string } | null>(null);

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setMesaj(null);
    try {
      await crmRetKaydet(t.eposta, t.kanal, t.alindi ? new Date(t.alindi).toISOString() : null, t.aciklama.trim() || null);
      setMesaj({ ton: 'iyi', metin: `${t.eposta.trim().toLowerCase()} engel listesine alındı; kayıtlarındaki İYS durumu “ret alındı” oldu.` });
      setT({ eposta: '', kanal: 'eposta_yaniti', alindi: '', aciklama: '' });
      yukle(); degisti();
    } catch (x) { setMesaj({ ton: 'kritik', metin: (x as Error).message }); }
  };

  const simdi = Date.now();
  const sutunlar: KmSutun<CrmRet>[] = [
    { baslik: 'Adres', ana: true, hucre: (r) => <span className="font-semibold">{r.eposta}</span> },
    {
      baslik: 'Durum', ust: true,
      hucre: (r) => r.islendi_at
        ? <KmRozet ton="iyi">İşlendi</KmRozet>
        : <KmRozet ton={new Date(r.son_tarih).getTime() < simdi ? 'kritik' : 'uyari'}>{new Date(r.son_tarih).getTime() < simdi ? 'Süre geçti' : 'Bekliyor'}</KmRozet>,
    },
    { baslik: 'Kanal', hucre: (r) => RET_KANAL_ADI[r.kanal] ?? r.kanal },
    { baslik: 'Alındı', hucre: (r) => <span className="whitespace-nowrap tabular-nums">{crmTarihSaat(r.alindi_at)}</span> },
    { baslik: 'Son tarih', hucre: (r) => <span className="whitespace-nowrap tabular-nums">{crmTarih(r.son_tarih)}</span> },
    { baslik: 'İşlendi', hucre: (r) => <span className="whitespace-nowrap tabular-nums">{crmTarihSaat(r.islendi_at)}</span> },
    { baslik: 'Açıklama', genis: true, hucre: (r) => <span className="text-xs">{r.aciklama ?? '—'}</span> },
  ];

  return (
    <div className="space-y-4">
      <KmKart baslik="Ret bildirimi kaydet" aciklama="Kaydedilen adrese bundan sonra ticari ileti gönderilemez. Talep alındığı andan itibaren 3 iş günü içinde işlenmelidir.">
        <form onSubmit={kaydet} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <CrmGirdi etiket="E-posta" tur="email" deger={t.eposta} sec={(v) => setT((o) => ({ ...o, eposta: v }))} zorunlu />
          <CrmSecim etiket="Kanal" deger={t.kanal} sec={(v) => setT((o) => ({ ...o, kanal: v }))} secenekler={RET_KANALLARI} />
          <CrmGirdi etiket="Alındığı zaman (boşsa şimdi)" tur="datetime-local" deger={t.alindi} sec={(v) => setT((o) => ({ ...o, alindi: v }))} />
          <CrmGirdi etiket="Açıklama" deger={t.aciklama} sec={(v) => setT((o) => ({ ...o, aciklama: v }))} />
          <KmDugme type="submit" varyant="birincil" ikon={MailX} className="sm:col-span-2 lg:col-span-1">Reddi kaydet ve engelle</KmDugme>
        </form>
        {mesaj && <div className="mt-3"><KmBant ton={mesaj.ton} rol={mesaj.ton === 'kritik' ? 'alert' : 'status'}>{mesaj.metin}</KmBant></div>}
        <p className="mt-3 text-xs text-[var(--km-ikincil)]">Son tarih hafta sonları atlanarak hesaplanır; resmî tatiller hesaba katılmaz.</p>
      </KmKart>
      <KmKart baslik="Ret talepleri" govdeSinifi="p-0" sag={<KmDugme kucuk varyant="hayalet" ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme>}>
        {hata && <div className="p-4"><KmBant ton="kritik" rol="alert">{hata}</KmBant></div>}
        {!veri && !hata && <div className="p-4"><KmIskelet /></div>}
        {veri && (veri.length === 0
          ? <div className="p-4"><KmBos mesaj="Kayıtlı ret bildirimi yok." /></div>
          : <KmTablo satirlar={veri} sutunlar={sutunlar} anahtar={(r) => r.id} minGenislik={900} etiket="Ret talepleri" />)}
      </KmKart>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const EngelSekmesi: React.FC<{ degisti: () => void }> = ({ degisti }) => {
  const { veri, hata, yukle } = useCrmYukle(fetchEngelListesi);
  const [t, setT] = React.useState({ hedef: '', neden: 'yonetici_karari', aciklama: '' });
  const [mesaj, setMesaj] = React.useState<string | null>(null);

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    setMesaj(null);
    const h = t.hedef.trim().toLowerCase().replace(/^@/, '');
    const r = h.includes('@') ? { eposta: h } : { alan_adi: h.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '') };
    try { await crmEkle('crm_suppressions', { ...r, neden: t.neden, aciklama: t.aciklama }); setT({ hedef: '', neden: 'yonetici_karari', aciklama: '' }); yukle(); degisti(); }
    catch (x) { setMesaj((x as Error).message); }
  };
  /* Ret ve KVKK itirazından gelen engel ekrandan kaldırılamıyor: kişinin talebiydi. */
  const kaldirilabilir = (x: CrmEngel) => x.neden === 'hatali_adres' || x.neden === 'yonetici_karari';
  const kaldir = async (x: CrmEngel) => {
    if (!window.confirm(`${x.eposta ?? x.alan_adi} engel listesinden çıkarılsın mı?`)) return;
    try { await crmSil('crm_suppressions', x.id); yukle(); degisti(); } catch (e) { setMesaj((e as Error).message); }
  };

  const sutunlar: KmSutun<CrmEngel>[] = [
    { baslik: 'Adres / alan adı', ana: true, hucre: (x) => <span className="font-semibold">{x.eposta ?? `@${x.alan_adi}`}</span> },
    { baslik: 'Neden', ust: true, hucre: (x) => <KmRozet ton={kaldirilabilir(x) ? 'notr' : 'kritik'}>{ENGEL_NEDEN_ADI[x.neden] ?? x.neden}</KmRozet> },
    { baslik: 'Eklendi', hucre: (x) => <span className="whitespace-nowrap tabular-nums">{crmTarih(x.created_at)}</span> },
    { baslik: 'Açıklama', genis: true, hucre: (x) => <span className="text-xs">{x.aciklama ?? '—'}</span> },
    {
      baslik: 'İşlem',
      hucre: (x) => kaldirilabilir(x)
        ? <KmDugme kucuk varyant="hayalet" ikon={Trash2} onClick={() => kaldir(x)}>Çıkar</KmDugme>
        : <span className="text-xs text-[var(--km-soluk)]">Kişinin talebi; çıkarılamaz</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <KmKart baslik="Engel listesine ekle" aciklama="Tek bir adres (ad@alan.com) ya da bütün bir alan adı (alan.com) engellenebilir.">
        <form onSubmit={ekle} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <CrmGirdi etiket="Adres ya da alan adı" deger={t.hedef} sec={(v) => setT((o) => ({ ...o, hedef: v }))} zorunlu />
          <CrmSecim etiket="Neden" deger={t.neden} sec={(v) => setT((o) => ({ ...o, neden: v }))}
            secenekler={ENGEL_NEDENLERI.filter(([k]) => k !== 'ret_bildirimi')} />
          <CrmGirdi etiket="Açıklama" deger={t.aciklama} sec={(v) => setT((o) => ({ ...o, aciklama: v }))} />
          <KmDugme type="submit" varyant="birincil" ikon={ShieldBan}>Engelle</KmDugme>
        </form>
        <p className="mt-2 text-xs text-[var(--km-ikincil)]">Ret bildirimi için “Ret bildirimleri” sekmesini kullan; orada süre de takip edilir.</p>
        {mesaj && <div className="mt-3"><KmBant ton="kritik" rol="alert">{mesaj}</KmBant></div>}
      </KmKart>
      <KmKart baslik="Merkezi engel listesi" govdeSinifi="p-0">
        {hata && <div className="p-4"><KmBant ton="kritik" rol="alert">{hata}</KmBant></div>}
        {!veri && !hata && <div className="p-4"><KmIskelet /></div>}
        {veri && (veri.length === 0
          ? <div className="p-4"><KmBos mesaj="Engel listesi boş." /></div>
          : <KmTablo satirlar={veri} sutunlar={sutunlar} anahtar={(x) => x.id} minGenislik={800} etiket="Engel listesi" />)}
      </KmKart>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const KvkkSekmesi: React.FC<{ degisti: () => void }> = ({ degisti }) => {
  const { veri, hata, yukle } = useCrmYukle(fetchKvkkTalepleri);
  const [t, setT] = React.useState({ eposta: '', tur: 'silme' });
  const [mesaj, setMesaj] = React.useState<{ ton: 'iyi' | 'kritik'; metin: string } | null>(null);
  const [kapat, setKapat] = React.useState<{ id: string; durum: string; sonuc: string } | null>(null);

  const ekle = async (e: React.FormEvent) => {
    e.preventDefault();
    setMesaj(null);
    const ep = t.eposta.trim().toLowerCase();
    try {
      const kisi = (await fetchCrmKisileri()).find((k) => (k.eposta ?? '').toLowerCase() === ep) ?? null;
      await crmEkle('crm_kvkk_requests', { eposta: ep, tur: t.tur, crm_contact_id: kisi?.id ?? null });
      /* İtiraz: kişi bir daha ileti almasın diye kayıt anında engelleniyor. */
      if (t.tur === 'itiraz') {
        await crmEkle('crm_suppressions', { eposta: ep, neden: 'kvkk_itiraz' }).catch(() => undefined);
        if (kisi) await crmGuncelle('crm_contacts', kisi.id, { itiraz_at: new Date().toISOString() });
      }
      setMesaj({
        ton: 'iyi',
        metin: `${KVKK_TUR_ADI[t.tur]} talebi kaydedildi${kisi ? ` (${kisi.ad}, ${kisi.sirket})` : '; bu adresle kayıtlı kişi bulunamadı'}.${t.tur === 'itiraz' ? ' Adres engel listesine alındı.' : ''} Yanıt süresi 30 gün.`,
      });
      setT({ eposta: '', tur: 'silme' });
      yukle(); degisti();
    } catch (x) { setMesaj({ ton: 'kritik', metin: (x as Error).message }); }
  };

  const kapatKaydet = async () => {
    if (!kapat) return;
    try {
      await crmGuncelle('crm_kvkk_requests', kapat.id, { durum: kapat.durum, sonuc: kapat.sonuc, kapandi_at: new Date().toISOString() });
      setKapat(null); yukle(); degisti();
    } catch (x) { setMesaj({ ton: 'kritik', metin: (x as Error).message }); }
  };

  const simdi = Date.now();
  const sutunlar: KmSutun<CrmKvkk>[] = [
    { baslik: 'Adres', ana: true, hucre: (r) => <span className="font-semibold">{r.eposta ?? '—'}{!r.crm_contact_id && <span className="block text-xs font-normal text-[var(--km-soluk)]">CRM’de kişi kaydı yok</span>}</span> },
    { baslik: 'Tür', hucre: (r) => KVKK_TUR_ADI[r.tur] ?? r.tur },
    {
      baslik: 'Durum', ust: true,
      hucre: (r) => r.durum !== 'acik'
        ? <KmRozet ton={r.durum === 'tamamlandi' ? 'iyi' : 'notr'}>{r.durum === 'tamamlandi' ? 'Tamamlandı' : 'Reddedildi'}</KmRozet>
        : <KmRozet ton={new Date(r.son_tarih).getTime() < simdi ? 'kritik' : 'uyari'}>{new Date(r.son_tarih).getTime() < simdi ? 'Süre geçti' : 'Açık'}</KmRozet>,
    },
    { baslik: 'Alındı', hucre: (r) => <span className="whitespace-nowrap tabular-nums">{crmTarih(r.alindi_at)}</span> },
    { baslik: 'Son tarih', hucre: (r) => <span className="whitespace-nowrap tabular-nums">{crmTarih(r.son_tarih)}</span> },
    { baslik: 'Sonuç', genis: true, hucre: (r) => <span className="text-xs">{r.sonuc ?? '—'}</span> },
    {
      baslik: 'İşlem',
      hucre: (r) => r.durum === 'acik'
        ? <KmDugme kucuk onClick={() => setKapat({ id: r.id, durum: 'tamamlandi', sonuc: '' })}>Sonuçlandır</KmDugme>
        : <span className="text-xs text-[var(--km-soluk)]">{crmTarih(r.kapandi_at)}</span>,
    },
  ];

  return (
    <div className="space-y-4">
      <KmKart baslik="KVKK talebi kaydet" aciklama="Silme, düzeltme, itiraz ya da bilgi talebi. Yanıt süresi talep tarihinden itibaren 30 gün.">
        <form onSubmit={ekle} className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
          <CrmGirdi etiket="Talep eden e-posta" tur="email" deger={t.eposta} sec={(v) => setT((o) => ({ ...o, eposta: v }))} zorunlu />
          <CrmSecim etiket="Tür" deger={t.tur} sec={(v) => setT((o) => ({ ...o, tur: v }))} secenekler={KVKK_TURLERI} />
          <KmDugme type="submit" varyant="birincil">Talebi kaydet</KmDugme>
        </form>
        {mesaj && <div className="mt-3"><KmBant ton={mesaj.ton} rol={mesaj.ton === 'kritik' ? 'alert' : 'status'}>{mesaj.metin}</KmBant></div>}
      </KmKart>
      {kapat && (
        <KmKart baslik="Talebi sonuçlandır">
          <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
            <CrmSecim etiket="Sonuç" deger={kapat.durum} sec={(v) => setKapat((o) => o && { ...o, durum: v })}
              secenekler={[['tamamlandi', 'Tamamlandı'], ['reddedildi', 'Reddedildi']]} />
            <KmAlan etiket="Ne yapıldı">
              <input className={KM_GIRDI} value={kapat.sonuc} onChange={(e) => setKapat((o) => o && { ...o, sonuc: e.target.value })}
                placeholder="Ör. kişi kaydı silindi, telefon düzeltildi" />
            </KmAlan>
          </div>
          <p className="mt-2 text-xs text-[var(--km-ikincil)]">
            Silme talebinde kişi kaydını şirketin “Kişiler” sekmesinden sil; adres ret ya da itiraz nedeniyle engel listesindeyse
            orada kalır ki bir daha ileti gönderilmesin.
          </p>
          <div className="mt-3 flex gap-2">
            <KmDugme varyant="birincil" onClick={kapatKaydet} disabled={!kapat.sonuc.trim()}>Kaydet</KmDugme>
            <KmDugme varyant="hayalet" onClick={() => setKapat(null)}>Vazgeç</KmDugme>
          </div>
        </KmKart>
      )}
      <KmKart baslik="KVKK talepleri" govdeSinifi="p-0">
        {hata && <div className="p-4"><KmBant ton="kritik" rol="alert">{hata}</KmBant></div>}
        {!veri && !hata && <div className="p-4"><KmIskelet /></div>}
        {veri && (veri.length === 0
          ? <div className="p-4"><KmBos mesaj="Kayıtlı KVKK talebi yok." /></div>
          : <KmTablo satirlar={veri} sutunlar={sutunlar} anahtar={(r) => r.id} minGenislik={900} etiket="KVKK talepleri" />)}
      </KmKart>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const PolitikaSekmesi: React.FC = () => (
  <div className="grid gap-4 lg:grid-cols-2">
    <KmKart baslik="Gönderim öncesi kontroller" aciklama="Gönderim modülü yazıldığında her alıcı için sunucuda bu sırayla denetlenecek.">
      <ol className="list-decimal space-y-1.5 pl-5 text-sm text-[var(--km-metin)]">
        <li>Adres ya da alan adı engel listesinde değil; ret ve KVKK itirazı yok.</li>
        <li>Alıcının hukuki sınıfı belirlenmiş; tacir/esnaf ise statü kanıtı girilmiş.</li>
        <li>Çalışanın kişisel iş adresi ya da gerçek kişi ise önceden onay kanıtı var.</li>
        <li>İYS değerlendirmesi elle girilmiş ve “onay gerekli” ise onay kanıtı var.</li>
        <li>Kişisel adreste KVKK aydınlatması yapılmış ve hukuki dayanak belirlenmiş.</li>
        <li>Toplu gönderim için yöneticinin ayrı onayı alınmış.</li>
      </ol>
      <p className="mt-3 text-xs text-[var(--km-ikincil)]">
        Bu kontroller kayıtların eksiksizliğini denetler; hukuki uygunluğun yerine geçmez. Şu an panelde e-posta gönderimi yok.
      </p>
    </KmKart>
    <KmKart baslik="Gönderim kaydında tutulacak alanlar" aciklama="Gönderim yapıldığında her ileti için saklanacak.">
      <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--km-metin)]">
        {GONDERIM_KAYIT_ALANLARI.map((x: string) => <li key={x}>{x}</li>)}
      </ul>
    </KmKart>
    <KmKart baslik="Saklama ve imha" className="lg:col-span-2">
      <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--km-metin)]">
        <li>Kişi kayıtları, şirketle {SAKLAMA_AY} ay boyunca hiçbir CRM işlemi olmazsa “saklama süresi dolan” olarak sayılır ve gözden geçirilir.</li>
        <li>Gözden geçirilen kayıt ya güncellenir ya da silinir; silme yönetici kararıyla, tek tek yapılır. Otomatik toplu silme yoktur.</li>
        <li>Ret ve KVKK itirazı nedeniyle engellenen adresler, yeniden ileti gönderilmemesi için engel listesinde kalır; kişinin diğer verileri silinebilir.</li>
        <li>Silme talebinde kişinin CRM kaydı silinir; işlem KVKK talebinin sonucuna yazılır.</li>
        <li>Notlara yalnız iş ilişkisi için gerekli bilgi yazılır; özel nitelikli kişisel veri yazılmaz.</li>
      </ul>
    </KmKart>
  </div>
);
