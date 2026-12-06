import React from 'react';
import { AlertTriangle, ArrowLeft, Download, Pause, Play, RotateCw, X } from 'lucide-react';
import {
  fetchKaynakDetayi, fetchKaynakHatalari, fetchKaynakSagligi, kaynakIslemi,
  type KaynakDetayi, type KaynakHatasi, type KaynakIslemi, type KaynakKosusu, type KaynakSagligi,
} from '../../lib/queries/kaynak-sagligi';
import {
  DURUM_ETIKETI, DURUMLAR, KALICI_SINIFLAR, SINIF_ETIKETI, basariOrani, csv, durumSayilari,
  kaynaklariSirala, kaynaklariSuz,
} from '../../lib/kaynak-sagligi.mjs';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, Iskelet } from './Grafikler';
import {
  KM_GIRDI, KmAlan, KmBaglanti, KmBant, KmDugme, KmKart, KmRozet, KmSayfaBasligi, KmSecici, KmTablo,
  type KmSutun, type KmTon,
} from './km';

/**
 * KAYNAK SAĞLIĞI MERKEZİ — /yonetim/tarama (20270211010000)
 *
 * Durum, hata sınıfı ve bekleme kuralı veritabanında tek yerde
 * (`kaynak_saglik_tablosu`); bu sayfa sunucunun verdiği durumu gösteriyor.
 *
 * Yönetici işlemleri (duraklat, devam, tarama iste, isteği iptal)
 * `yonetim_kaynak_islemi` ile ve her biri işlem kaydına yazılıyor. Tarama
 * GitHub Actions’ta saatlik çalışıyor: “tarama iste” anında tetikleme
 * değil, bir sonraki saatlik koşuda beklemeyi atlatıyor — ekranda böyle
 * yazıyor. Kaynak hiçbir zaman otomatik duraklatılmıyor ve kaynak hatası
 * ilan kapatmıyor.
 *
 * Panel telefonda da okunuyor: hiçbir bilgi yalnız hover’da değil;
 * telefonda tablolar kart listesine dönüyor (KmTablo).
 */

const YOL = '/yonetim/tarama';
const TARIH = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
const tarih = (x: string | null | undefined) => (x ? TARIH.format(new Date(x)) : '—');
const once = (x: string | null | undefined) => {
  if (!x) return '—';
  const dk = Math.round((Date.now() - Date.parse(x)) / 60000);
  if (dk < 60) return `${Math.max(dk, 0)} dk önce`;
  if (dk < 48 * 60) return `${Math.round(dk / 60)} sa önce`;
  return `${Math.round(dk / 1440)} gün önce`;
};
const yuzdeMetni = (b: number, k: number) => {
  const o = basariOrani(b, k);
  return o === null ? '—' : `%${o.toLocaleString('tr-TR')}`;
};

function indir(ad: string, icerik: string) {
  const url = URL.createObjectURL(new Blob([icerik], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = ad;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const DURUM_TONU: Record<string, KmTon> = {
  saglikli: 'iyi', uyarili: 'uyari', hatali: 'kritik', erisilemiyor: 'kritik', duraklatildi: 'notr', yetersiz_veri: 'notr',
};

const DurumHapi: React.FC<{ durum: string }> = ({ durum }) => (
  <KmRozet ton={DURUM_TONU[durum] ?? 'notr'}>{DURUM_ETIKETI[durum as keyof typeof DURUM_ETIKETI] ?? durum}</KmRozet>
);

const SinifEtiketi: React.FC<{ sinif: string | null }> = ({ sinif }) =>
  sinif ? (
    <span className={`whitespace-nowrap text-xs font-semibold ${KALICI_SINIFLAR.has(sinif) ? 'text-[var(--km-kritik)]' : 'text-[var(--km-uyari)]'}`}>
      {SINIF_ETIKETI[sinif as keyof typeof SINIF_ETIKETI] ?? sinif}
      <span className="font-normal text-[var(--km-soluk)]"> · {KALICI_SINIFLAR.has(sinif) ? 'kalıcı' : 'geçici'}</span>
    </span>
  ) : (
    <span className="text-[var(--km-soluk)]">—</span>
  );

const SAGLIK_SUTUNLARI = [
  { baslik: 'Kaynak', deger: (k: KaynakSagligi) => k.ad },
  { baslik: 'Slug', deger: (k: KaynakSagligi) => k.slug },
  { baslik: 'Tür', deger: (k: KaynakSagligi) => k.adapter },
  { baslik: 'Durum', deger: (k: KaynakSagligi) => DURUM_ETIKETI[k.durum] },
  { baslik: 'Neden', deger: (k: KaynakSagligi) => k.durum_nedeni ?? '' },
  { baslik: 'Toplam tarama', deger: (k: KaynakSagligi) => k.toplam },
  { baslik: 'Başarılı', deger: (k: KaynakSagligi) => k.basarili },
  { baslik: 'Başarısız', deger: (k: KaynakSagligi) => k.basarisiz },
  { baslik: '24 saat başarı %', deger: (k: KaynakSagligi) => basariOrani(k.basarili_24s, k.kosu_24s) ?? '' },
  { baslik: '7 gün başarı %', deger: (k: KaynakSagligi) => basariOrani(k.basarili_7g, k.kosu_7g) ?? '' },
  { baslik: 'Ardışık hata', deger: (k: KaynakSagligi) => k.ardisik },
  { baslik: 'Son başarılı', deger: (k: KaynakSagligi) => k.son_basari_at ?? '' },
  { baslik: 'Son başarısız', deger: (k: KaynakSagligi) => k.son_hata_at ?? '' },
  { baslik: 'Ortalama süre (sn)', deger: (k: KaynakSagligi) => k.ortalama_sure_sn ?? '' },
  { baslik: 'Üretilen ilan', deger: (k: KaynakSagligi) => k.yeni_ilan },
  { baslik: 'Yayında ilan', deger: (k: KaynakSagligi) => k.yayinda_ilan },
  { baslik: 'Kapanan ilan', deger: (k: KaynakSagligi) => k.kapanan_ilan },
  { baslik: 'Hata sınıfı', deger: (k: KaynakSagligi) => k.son_hata_sinifi ?? '' },
  { baslik: 'Son hata', deger: (k: KaynakSagligi) => k.son_hata ?? '' },
  { baslik: 'Sonraki deneme', deger: (k: KaynakSagligi) => k.sonraki_deneme_at ?? '' },
];

/* --------------------------------------------------------------- detay */

const IslemPaneli: React.FC<{ k: KaynakSagligi; onBitti: (m: string) => void }> = ({ k, onBitti }) => {
  const [not, setNot] = React.useState('');
  const [hata, setHata] = React.useState<string | null>(null);
  const [mesgul, setMesgul] = React.useState(false);
  const yap = async (islem: KaynakIslemi, mesaj: string) => {
    setHata(null);
    setMesgul(true);
    try {
      await kaynakIslemi(k.kaynak_id, islem, not);
      setNot('');
      onBitti(mesaj);
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'İşlem yapılamadı.');
    }
    setMesgul(false);
  };
  return (
    <KmKart
      baslik="Yönetici işlemleri"
      aciklama="Her işlem kayda geçer. Tarama saatlik çalışıyor: “Tarama iste” anında başlatmaz, bir sonraki saatlik koşuda beklemeyi atlayarak tarar. Duraklatma ilanları kapatmaz."
    >
      <KmAlan etiket={`Not ${k.duraklatildi_at ? '' : '(duraklatmak için zorunlu)'}`}>
        <input
          value={not}
          onChange={(e) => setNot(e.target.value)}
          maxLength={500}
          className={KM_GIRDI}
          placeholder="Ör. Ölü adres, sources.json’dan çıkarılacak"
        />
      </KmAlan>
      {hata && <div className="mt-3"><KmBant ton="kritik" rol="alert">{hata}</KmBant></div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {k.duraklatildi_at ? (
          <KmDugme varyant="birincil" ikon={Play} disabled={mesgul} onClick={() => yap('devam', 'Kaynak devam ettirildi.')}>Devam ettir</KmDugme>
        ) : (
          <KmDugme varyant="ikincil" ikon={Pause} disabled={mesgul} onClick={() => yap('duraklat', 'Kaynak duraklatıldı.')}>Duraklat</KmDugme>
        )}
        {!k.duraklatildi_at && !k.manuel_istendi_at && (
          <KmDugme varyant="birincil" ikon={RotateCw} disabled={mesgul} onClick={() => yap('tarama_iste', 'Tarama istendi; bir sonraki saatlik koşuda taranacak.')}>Tarama iste</KmDugme>
        )}
        {k.manuel_istendi_at && (
          <KmDugme varyant="ikincil" ikon={X} disabled={mesgul} onClick={() => yap('istegi_iptal', 'Tarama isteği iptal edildi.')}>İsteği iptal et</KmDugme>
        )}
      </div>
    </KmKart>
  );
};

const KOSU_SUTUNLARI: KmSutun<KaynakKosusu>[] = [
  { baslik: 'Zaman', ana: true, hucre: (r) => <span className="whitespace-nowrap tabular-nums">{tarih(r.baslangic)}</span> },
  {
    baslik: 'Sonuç', ust: true,
    hucre: (r) => (
      <KmRozet ton={r.durum === 'failed' ? 'kritik' : r.durum === 'partial' ? 'uyari' : 'iyi'}>
        {r.durum === 'failed' ? 'başarısız' : r.durum === 'partial' ? 'kısmi' : 'başarılı'}
      </KmRozet>
    ),
  },
  { baslik: 'Süre', sag: true, hucre: (r) => (r.sure_sn != null ? `${r.sure_sn} sn` : '—') },
  { baslik: 'Bulunan', sag: true, hucre: (r) => r.bulunan ?? '—' },
  { baslik: 'Yeni', sag: true, hucre: (r) => r.yeni ?? '—' },
  { baslik: 'Hata', hucre: (r) => <SinifEtiketi sinif={r.sinif} /> },
];

const KaynakDetay: React.FC<{ kaynakId: string; onNavigate: (y: string) => void }> = ({ kaynakId, onNavigate }) => {
  const [gun, setGun] = React.useState(7);
  const [veri, setVeri] = React.useState<KaynakDetayi | null>(null);
  const [hata, setHata] = React.useState(false);
  const [bilgi, setBilgi] = React.useState<string | null>(null);
  const [surum, setSurum] = React.useState(0);

  React.useEffect(() => {
    let iptal = false;
    setVeri(null);
    setHata(false);
    fetchKaynakDetayi(kaynakId, gun).then((d) => { if (!iptal) setVeri(d); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [kaynakId, gun, surum]);

  const k = veri?.kaynak ?? null;
  const geri = (
    <KmBaglanti
      yol={YOL}
      onNavigate={onNavigate}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[var(--km-ikincil)] hover:text-[var(--km-metin)]"
    >
      <ArrowLeft aria-hidden className="h-4 w-4" /> Kaynak sağlığına dön
    </KmBaglanti>
  );
  if (hata) return <div className="space-y-3">{geri}<BosDurum mesaj="Kaynak ayrıntısı alınamadı" /></div>;
  if (!veri) return <div className="space-y-3">{geri}<Iskelet /></div>;
  if (!k) return <div className="space-y-3">{geri}<BosDurum mesaj="Böyle bir kaynak yok" /></div>;

  const olcu = (etiket: string, deger: React.ReactNode) => (
    <div className="min-w-0 rounded-xl border border-[var(--km-kenar)] bg-[var(--km-yuzey)] p-3.5 shadow-[var(--km-golge)]">
      <p className="text-xs text-[var(--km-ikincil)]">{etiket}</p>
      <p className="mt-1 text-base font-semibold tabular-nums text-[var(--km-metin)]">{deger}</p>
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        {geri}
        <KmSayfaBasligi
          baslik={k.ad}
          aciklama={<span className="inline-flex flex-wrap items-center gap-2"><DurumHapi durum={k.durum} /><span>{k.slug} · {k.adapter}</span></span>}
        />
      </div>
      {k.durum_nedeni && <p className="text-sm text-[var(--km-ikincil)]">{k.durum_nedeni}</p>}
      {k.duraklatildi_at && (
        <KmBant>{tarih(k.duraklatildi_at)} tarihinde duraklatıldı{k.duraklatma_notu ? `: ${k.duraklatma_notu}` : ''}</KmBant>
      )}
      {k.manuel_istendi_at && (
        <KmBant ton="vurgu">Tarama {tarih(k.manuel_istendi_at)} tarihinde istendi; bir sonraki saatlik koşuda taranacak.</KmBant>
      )}
      {bilgi && <KmBant ton="iyi" rol="status">{bilgi}</KmBant>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {olcu('Toplam tarama', sayi(k.toplam))}
        {olcu('Başarılı / başarısız', `${sayi(k.basarili)} / ${sayi(k.basarisiz)}`)}
        {olcu('Son 24 saat başarı', `${yuzdeMetni(k.basarili_24s, k.kosu_24s)} (${k.kosu_24s} tarama)`)}
        {olcu('Son 7 gün başarı', `${yuzdeMetni(k.basarili_7g, k.kosu_7g)} (${k.kosu_7g} tarama)`)}
        {olcu('Ardışık hata', sayi(k.ardisik))}
        {olcu('Son başarılı', `${once(k.son_basari_at)}`)}
        {olcu('Son başarısız', `${once(k.son_hata_at)}`)}
        {olcu('Ortalama süre (7 gün)', k.ortalama_sure_sn != null ? `${Number(k.ortalama_sure_sn).toLocaleString('tr-TR')} sn` : '—')}
        {olcu('Üretilen ilan (toplam)', sayi(Number(k.yeni_ilan)))}
        {olcu('Yayında / kapanan ilan', `${sayi(Number(k.yayinda_ilan))} / ${sayi(Number(k.kapanan_ilan))}`)}
        {olcu('Sonraki deneme', k.sonraki_deneme_at ? tarih(k.sonraki_deneme_at) : 'her saatlik koşu')}
        {olcu('Son hata sınıfı', <SinifEtiketi sinif={k.son_hata_sinifi} />)}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <IslemPaneli k={k} onBitti={(m) => { setBilgi(m); setSurum((s) => s + 1); }} />
        <KmKart baslik="Son hata">
          {k.son_hata ? (
            <p className="break-words rounded-lg bg-[var(--km-yuzey-2)] p-3 font-mono text-xs text-[var(--km-ikincil)]">{k.son_hata}</p>
          ) : (
            <p className="text-sm text-[var(--km-ikincil)]">Kayıtlı hata yok.</p>
          )}
        </KmKart>
      </div>

      <KmKart
        baslik="Tarama geçmişi"
        govdeSinifi="py-1"
        sag={
          <>
            <KmSecici
              etiket="Tarama geçmişi aralığı"
              deger={String(gun)}
              sec={(g) => setGun(Number(g))}
              secenekler={[1, 7, 30, 90].map((g) => ({ deger: String(g), etiket: g === 1 ? '24 saat' : `${g} gün` }))}
            />
            <KmDugme
              varyant="ikincil"
              kucuk
              ikon={Download}
              onClick={() => indir(`${k.slug}-taramalar-${gun}g.csv`, csv(veri.kosular, [
                { baslik: 'Başlangıç', deger: (r: KaynakKosusu) => r.baslangic }, { baslik: 'Durum', deger: (r: KaynakKosusu) => r.durum },
                { baslik: 'Süre (sn)', deger: (r: KaynakKosusu) => r.sure_sn ?? '' }, { baslik: 'Bulunan', deger: (r: KaynakKosusu) => r.bulunan ?? '' },
                { baslik: 'Yeni', deger: (r: KaynakKosusu) => r.yeni ?? '' }, { baslik: 'Sınıf', deger: (r: KaynakKosusu) => r.sinif ?? '' },
                { baslik: 'Hata', deger: (r: KaynakKosusu) => r.hata ?? '' },
              ]))}
            >
              CSV
            </KmDugme>
          </>
        }
      >
        {veri.kosular.length === 0 ? (
          <div className="p-4"><BosDurum mesaj="Bu aralıkta tarama yok" /></div>
        ) : (
          <KmTablo satirlar={veri.kosular} sutunlar={KOSU_SUTUNLARI} anahtar={(r) => r.id} minGenislik={560} etiket="Tarama geçmişi" />
        )}
      </KmKart>

      <KmKart baslik="İşlem kaydı">
        {veri.islemler.length === 0 ? (
          <p className="text-sm text-[var(--km-ikincil)]">Bu kaynak için yönetici işlemi yok.</p>
        ) : (
          <ul className="-my-2 divide-y divide-[var(--km-kenar)] text-sm">
            {veri.islemler.map((i, n) => (
              <li key={n} className="py-2 text-[var(--km-metin)]">
                <span className="tabular-nums text-[var(--km-soluk)]">{tarih(i.tarih)}</span> · {i.islem.replace('kaynak_', '').replace('_', ' ')}
                {i.not ? ` — ${i.not}` : ''}
              </li>
            ))}
          </ul>
        )}
      </KmKart>
    </div>
  );
};

/* ------------------------------------------------------------ genel bakış */

type Sekme = 'saglik' | 'hatalar' | 'duraklatilmis' | 'kuyruk';

const SaglikTablosu: React.FC<{ kaynaklar: KaynakSagligi[]; onNavigate: (y: string) => void; bos: string }> = ({ kaynaklar, onNavigate, bos }) => {
  const sutunlar: KmSutun<KaynakSagligi>[] = [
    {
      baslik: 'Kaynak', ana: true,
      hucre: (k) => (
        <>
          <KmBaglanti yol={`${YOL}/${k.kaynak_id}`} onNavigate={onNavigate}>{k.ad}</KmBaglanti>
          <span className="block text-[11px] font-normal text-[var(--km-soluk)]">{k.adapter}</span>
        </>
      ),
    },
    {
      baslik: 'Durum', ust: true,
      hucre: (k) => (
        <span className="inline-flex flex-col items-start gap-0.5 max-md:items-end">
          <DurumHapi durum={k.durum} />
          {k.manuel_istendi_at && <span className="text-[11px] text-[var(--km-vurgu)]">tarama istendi</span>}
        </span>
      ),
    },
    {
      baslik: 'Ardışık', sag: true,
      hucre: (k) => (
        <span className={`font-semibold ${k.ardisik >= 6 ? 'text-[var(--km-kritik)]' : k.ardisik > 0 ? 'text-[var(--km-uyari)]' : 'text-[var(--km-ikincil)]'}`}>{k.ardisik}</span>
      ),
    },
    { baslik: '24 sa', sag: true, hucre: (k) => yuzdeMetni(k.basarili_24s, k.kosu_24s) },
    { baslik: '7 gün', sag: true, hucre: (k) => yuzdeMetni(k.basarili_7g, k.kosu_7g) },
    { baslik: 'Son başarılı', hucre: (k) => <span className="whitespace-nowrap">{once(k.son_basari_at)}</span> },
    { baslik: 'Son hata', hucre: (k) => <SinifEtiketi sinif={k.ardisik > 0 ? k.son_hata_sinifi : null} /> },
    { baslik: 'Yayında', sag: true, hucre: (k) => sayi(Number(k.yayinda_ilan)) },
    { baslik: 'Sonraki deneme', hucre: (k) => <span className="whitespace-nowrap">{k.sonraki_deneme_at ? tarih(k.sonraki_deneme_at) : '—'}</span> },
  ];
  return kaynaklar.length === 0 ? (
    <div className="p-4"><BosDurum mesaj={bos} /></div>
  ) : (
    <KmTablo satirlar={kaynaklar} sutunlar={sutunlar} anahtar={(k) => k.kaynak_id} minGenislik={820} etiket="Kaynaklar" />
  );
};

const HataKayitlari: React.FC = () => {
  const [gun, setGun] = React.useState(7);
  const [sinif, setSinif] = React.useState('');
  const [veri, setVeri] = React.useState<KaynakHatasi[] | null>(null);
  const [hata, setHata] = React.useState(false);
  React.useEffect(() => {
    let iptal = false;
    setVeri(null);
    setHata(false);
    fetchKaynakHatalari(gun, sinif || null).then((d) => { if (!iptal) setVeri(d); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [gun, sinif]);
  const sutunlar: KmSutun<KaynakHatasi>[] = [
    { baslik: 'Kaynak', ana: true, hucre: (r) => r.kaynak },
    { baslik: 'Zaman', ust: true, hucre: (r) => <span className="whitespace-nowrap text-xs tabular-nums text-[var(--km-ikincil)]">{tarih(r.tarih)}</span> },
    { baslik: 'Sınıf', hucre: (r) => <SinifEtiketi sinif={r.sinif} /> },
    { baslik: 'Hata', genis: true, sinif: 'max-w-[420px]', hucre: (r) => <span className="break-words font-mono text-[11px] text-[var(--km-ikincil)]">{r.hata}</span> },
  ];
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 border-b border-[var(--km-kenar)] p-4 sm:px-5">
        <KmAlan etiket="Dönem" className="w-32">
          <select value={gun} onChange={(e) => setGun(Number(e.target.value))} className={KM_GIRDI}>
            <option value={1}>24 saat</option><option value={7}>7 gün</option><option value={30}>30 gün</option><option value={90}>90 gün</option>
          </select>
        </KmAlan>
        <KmAlan etiket="Sınıf" className="w-48">
          <select value={sinif} onChange={(e) => setSinif(e.target.value)} className={KM_GIRDI}>
            <option value="">Hepsi</option>
            {Object.entries(SINIF_ETIKETI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </KmAlan>
        {veri && veri.length > 0 && (
          <KmDugme
            varyant="ikincil"
            kucuk
            ikon={Download}
            onClick={() => indir(`kaynak-hatalari-${gun}g.csv`, csv(veri, [
              { baslik: 'Zaman', deger: (r: KaynakHatasi) => r.tarih }, { baslik: 'Kaynak', deger: (r: KaynakHatasi) => r.kaynak },
              { baslik: 'Sınıf', deger: (r: KaynakHatasi) => r.sinif ?? '' }, { baslik: 'Hata', deger: (r: KaynakHatasi) => r.hata ?? '' },
            ]))}
          >
            CSV
          </KmDugme>
        )}
        {veri && <span className="pb-2.5 text-xs text-[var(--km-soluk)]">{sayi(veri.length)} kayıt{veri.length === 1000 ? ' (ilk 1.000)' : ''}</span>}
      </div>
      {hata ? <div className="p-4"><BosDurum mesaj="Hata kayıtları alınamadı" /></div> : !veri ? <div className="p-4"><Iskelet /></div> : veri.length === 0 ? <div className="p-4"><BosDurum mesaj="Bu dönemde hata yok" /></div> : (
        <>
          <KmTablo satirlar={veri.slice(0, 300)} sutunlar={sutunlar} anahtar={(_, i) => String(i)} minGenislik={600} etiket="Hata kayıtları" />
          {veri.length > 300 && <p className="px-4 pb-3 text-xs text-[var(--km-soluk)] sm:px-5">Ekranda ilk 300; tamamı CSV’de.</p>}
        </>
      )}
    </div>
  );
};

export const TaramaSayfasi: React.FC<{ yol?: string; onNavigate?: (y: string) => void }> = ({ yol = YOL, onNavigate = () => undefined }) => {
  const detay = /^\/yonetim\/tarama\/([0-9a-f-]{36})$/i.exec(yol.split('?')[0]);
  const [veri, setVeri] = React.useState<KaynakSagligi[] | null>(null);
  const [hata, setHata] = React.useState(false);
  const [sekme, setSekme] = React.useState<Sekme>('saglik');
  const [arama, setArama] = React.useState('');
  const [durum, setDurum] = React.useState('');
  const [tur, setTur] = React.useState('');
  const [sira, setSira] = React.useState('oncelik');

  React.useEffect(() => {
    if (detay) return;
    let iptal = false;
    fetchKaynakSagligi().then((d) => { if (!iptal) setVeri(d); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [detay?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  if (detay) return <KaynakDetay kaynakId={detay[1]} onNavigate={onNavigate} />;

  const sayilar = veri ? durumSayilari(veri) : null;
  const turler = veri ? [...new Set(veri.map((k) => k.adapter))].sort() : [];
  const gorunen = veri ? kaynaklariSirala(kaynaklariSuz(veri, { arama, durum, tur }), sira) : [];
  const duraklatilmis = veri ? veri.filter((k) => k.durum === 'duraklatildi') : [];
  const kuyruk = veri
    ? veri.filter((k) => k.manuel_istendi_at || k.sonraki_deneme_at).sort((a, b) => Date.parse(a.sonraki_deneme_at ?? a.manuel_istendi_at ?? '') - Date.parse(b.sonraki_deneme_at ?? b.manuel_istendi_at ?? ''))
    : [];
  const kritikYayinda = veri ? veri.filter((k) => (k.durum === 'hatali' || k.durum === 'erisilemiyor') && Number(k.yayinda_ilan) > 0).length : 0;

  const SEKMELER: [Sekme, string, number | null][] = [
    ['saglik', 'Sağlık tablosu', veri ? veri.length : null],
    ['hatalar', 'Hata kayıtları', null],
    ['duraklatilmis', 'Duraklatılmış', duraklatilmis.length],
    ['kuyruk', 'Yeniden deneme', kuyruk.length],
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Kaynak sağlığı"
        aciklama={
          <>
            Tarama saatlik çalışıyor. Ardışık hatada kaynak otomatik olarak daha seyrek denenir (geçici hata 3/12 saat, kalıcı
            6/24 saat); hiçbir kaynak kendiliğinden duraklatılmaz ve kaynak hatası ilan kapatmaz. Panelden anında tetikleme henüz yok: “Tarama iste” bir sonraki saatlik koşuda işlenir.
          </>
        }
      />

      {hata ? <BosDurum mesaj="Kaynak sağlığı alınamadı" /> : !veri || !sayilar ? <Iskelet /> : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {DURUMLAR.map((d) => {
              const secili = durum === d;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={secili}
                  onClick={() => { setSekme('saglik'); setDurum(secili ? '' : d); }}
                  className={`min-w-0 cursor-pointer rounded-xl border bg-[var(--km-yuzey)] p-4 text-left shadow-[var(--km-golge)] transition-colors ${
                    secili ? 'border-[var(--km-vurgu)] ring-2 ring-[var(--km-vurgu-zemin)]' : 'border-[var(--km-kenar)] hover:border-[var(--km-kenar-guclu)]'
                  }`}
                >
                  <DurumHapi durum={d} />
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-[var(--km-metin)]">{sayilar[d as keyof typeof sayilar]}</p>
                  <p className="mt-0.5 text-xs text-[var(--km-soluk)]">{secili ? 'süzülüyor · kaldırmak için dokun' : 'kaynak'}</p>
                </button>
              );
            })}
          </div>
          {kritikYayinda > 0 && (
            <KmBant ton="kritik" ikon={AlertTriangle}>
              {kritikYayinda} kritik kaynağın yayında ilanı var. İlanlar otomatik kapatılmıyor; kaynak detayından inceleyin.
            </KmBant>
          )}

          <KmSecici<Sekme>
            etiket="Kaynak sağlığı bölümleri"
            deger={sekme}
            sec={setSekme}
            secenekler={SEKMELER.map(([s, ad, adet]) => ({ deger: s, etiket: `${ad}${adet !== null ? ` (${adet})` : ''}` }))}
          />

          <KmKart govdeSinifi="">
            {sekme === 'saglik' && (
              <div>
                <div className="grid grid-cols-2 items-end gap-3 border-b border-[var(--km-kenar)] p-4 sm:px-5 md:flex md:flex-wrap">
                  <KmAlan etiket="Ara" className="col-span-2 md:w-56">
                    <input value={arama} onChange={(e) => setArama(e.target.value)} placeholder="Kaynak adı" className={KM_GIRDI} />
                  </KmAlan>
                  <KmAlan etiket="Durum" className="md:w-40">
                    <select value={durum} onChange={(e) => setDurum(e.target.value)} className={KM_GIRDI}>
                      <option value="">Hepsi</option>
                      {DURUMLAR.map((d) => <option key={d} value={d}>{DURUM_ETIKETI[d as keyof typeof DURUM_ETIKETI]}</option>)}
                    </select>
                  </KmAlan>
                  <KmAlan etiket="Tür" className="md:w-40">
                    <select value={tur} onChange={(e) => setTur(e.target.value)} className={KM_GIRDI}>
                      <option value="">Hepsi</option>
                      {turler.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </KmAlan>
                  <KmAlan etiket="Sırala" className="md:w-56">
                    <select value={sira} onChange={(e) => setSira(e.target.value)} className={KM_GIRDI}>
                      <option value="oncelik">Önce sorunlu</option><option value="ardisik">Ardışık hata</option>
                      <option value="basari7g">7 gün başarı (düşük önce)</option><option value="son_basari">Son başarı (eski önce)</option>
                      <option value="yayinda">Yayında ilan</option><option value="ad">Ad</option>
                    </select>
                  </KmAlan>
                  <KmDugme varyant="ikincil" kucuk ikon={Download} className="md:ml-auto" onClick={() => indir('kaynak-sagligi.csv', csv(gorunen, SAGLIK_SUTUNLARI))}>
                    CSV ({gorunen.length})
                  </KmDugme>
                </div>
                <SaglikTablosu kaynaklar={gorunen} onNavigate={onNavigate} bos="Bu süzgece uyan kaynak yok" />
              </div>
            )}
            {sekme === 'hatalar' && <HataKayitlari />}
            {sekme === 'duraklatilmis' && (
              <div>
                <p className="border-b border-[var(--km-kenar)] p-4 text-xs text-[var(--km-ikincil)] sm:px-5">Yönetici duraklattığı ya da yapılandırmada (sources.json) kapalı kaynaklar. Duraklatılmış kaynak taranmaz, ilanları kapanmaz.</p>
                <SaglikTablosu kaynaklar={kaynaklariSirala(duraklatilmis, 'ad')} onNavigate={onNavigate} bos="Duraklatılmış kaynak yok" />
              </div>
            )}
            {sekme === 'kuyruk' && (
              <div>
                <p className="border-b border-[var(--km-kenar)] p-4 text-xs text-[var(--km-ikincil)] sm:px-5">Ardışık hatası olan ve bekleme süresinde olan kaynaklar ile yöneticinin tarama istediği kaynaklar, sıradaki deneme zamanına göre.</p>
                <SaglikTablosu kaynaklar={kuyruk} onNavigate={onNavigate} bos="Bekleyen yeniden deneme yok" />
              </div>
            )}
          </KmKart>
        </>
      )}
    </div>
  );
};
