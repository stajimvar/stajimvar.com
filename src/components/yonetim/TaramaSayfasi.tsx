import React from 'react';
import { ArrowLeft, Download, Pause, Play, RotateCw, X } from 'lucide-react';
import {
  fetchKaynakDetayi, fetchKaynakHatalari, fetchKaynakSagligi, kaynakIslemi,
  type KaynakDetayi, type KaynakHatasi, type KaynakIslemi, type KaynakKosusu, type KaynakSagligi,
} from '../../lib/queries/kaynak-sagligi';
import {
  DURUM_ETIKETI, DURUM_RENGI, DURUMLAR, KALICI_SINIFLAR, SINIF_ETIKETI, basariOrani, csv, durumSayilari,
  kaynaklariSirala, kaynaklariSuz,
} from '../../lib/kaynak-sagligi.mjs';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, Iskelet } from './Grafikler';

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
 * tablolar kartın içinde yatay kayıyor.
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

const DurumHapi: React.FC<{ durum: string }> = ({ durum }) => (
  <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${DURUM_RENGI[durum as keyof typeof DURUM_RENGI] ?? ''}`}>
    {DURUM_ETIKETI[durum as keyof typeof DURUM_ETIKETI] ?? durum}
  </span>
);

const SinifEtiketi: React.FC<{ sinif: string | null }> = ({ sinif }) =>
  sinif ? (
    <span className={`whitespace-nowrap text-[11px] font-semibold ${KALICI_SINIFLAR.has(sinif) ? 'text-rose-700' : 'text-orange-800'}`}>
      {SINIF_ETIKETI[sinif as keyof typeof SINIF_ETIKETI] ?? sinif}
      <span className="font-normal text-gray-500"> · {KALICI_SINIFLAR.has(sinif) ? 'kalıcı' : 'geçici'}</span>
    </span>
  ) : (
    <span className="text-gray-400">—</span>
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
  const dugme = 'inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold disabled:opacity-50';
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="kaynak-islem">
      <h2 id="kaynak-islem" className="text-sm font-bold text-gray-900">Yönetici işlemleri</h2>
      <p className="mt-1 text-xs text-gray-600">
        Her işlem kayda geçer. Tarama saatlik çalışıyor: “Tarama iste” anında başlatmaz, bir sonraki saatlik koşuda
        beklemeyi atlayarak tarar. Duraklatma ilanları kapatmaz.
      </p>
      <label className="mt-3 block text-xs font-semibold text-gray-700">
        Not {k.duraklatildi_at ? '' : '(duraklatmak için zorunlu)'}
        <input
          value={not}
          onChange={(e) => setNot(e.target.value)}
          maxLength={500}
          className="mt-1 min-h-11 w-full rounded-xl border border-gray-300 px-3 text-sm"
          placeholder="Ör. Ölü adres, sources.json’dan çıkarılacak"
        />
      </label>
      {hata && <p role="alert" className="mt-2 text-sm font-semibold text-rose-700">{hata}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {k.duraklatildi_at ? (
          <button type="button" disabled={mesgul} onClick={() => yap('devam', 'Kaynak devam ettirildi.')} className={`${dugme} bg-emerald-600 text-white hover:bg-emerald-700`}>
            <Play aria-hidden className="h-4 w-4" /> Devam ettir
          </button>
        ) : (
          <button type="button" disabled={mesgul} onClick={() => yap('duraklat', 'Kaynak duraklatıldı.')} className={`${dugme} border border-gray-300 text-gray-800 hover:bg-gray-50`}>
            <Pause aria-hidden className="h-4 w-4" /> Duraklat
          </button>
        )}
        {!k.duraklatildi_at && !k.manuel_istendi_at && (
          <button type="button" disabled={mesgul} onClick={() => yap('tarama_iste', 'Tarama istendi; bir sonraki saatlik koşuda taranacak.')} className={`${dugme} bg-blue-600 text-white hover:bg-blue-700`}>
            <RotateCw aria-hidden className="h-4 w-4" /> Tarama iste
          </button>
        )}
        {k.manuel_istendi_at && (
          <button type="button" disabled={mesgul} onClick={() => yap('istegi_iptal', 'Tarama isteği iptal edildi.')} className={`${dugme} border border-gray-300 text-gray-800 hover:bg-gray-50`}>
            <X aria-hidden className="h-4 w-4" /> İsteği iptal et
          </button>
        )}
      </div>
    </section>
  );
};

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
    <a
      href={YOL}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.button !== 0) return; e.preventDefault(); onNavigate(YOL); }}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-gray-900"
    >
      <ArrowLeft aria-hidden className="h-4 w-4" /> Kaynak sağlığına dön
    </a>
  );
  if (hata) return <div className="space-y-3">{geri}<BosDurum mesaj="Kaynak ayrıntısı alınamadı" /></div>;
  if (!veri) return <div className="space-y-3">{geri}<Iskelet /></div>;
  if (!k) return <div className="space-y-3">{geri}<BosDurum mesaj="Böyle bir kaynak yok" /></div>;

  const olcu = (etiket: string, deger: React.ReactNode) => (
    <div className="rounded-xl border border-gray-200 bg-white p-3">
      <p className="text-[11px] font-semibold text-gray-500">{etiket}</p>
      <p className="mt-0.5 text-base font-black tabular-nums text-gray-900">{deger}</p>
    </div>
  );

  return (
    <div className="space-y-4">
      {geri}
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-extrabold text-gray-900">{k.ad}</h1>
        <DurumHapi durum={k.durum} />
        <span className="text-xs text-gray-500">{k.slug} · {k.adapter}</span>
      </header>
      {k.durum_nedeni && <p className="text-sm text-gray-700">{k.durum_nedeni}</p>}
      {k.duraklatildi_at && (
        <p className="rounded-xl bg-slate-100 px-3 py-2 text-sm text-slate-800">
          {tarih(k.duraklatildi_at)} tarihinde duraklatıldı{k.duraklatma_notu ? `: ${k.duraklatma_notu}` : ''}
        </p>
      )}
      {k.manuel_istendi_at && (
        <p className="rounded-xl bg-blue-50 px-3 py-2 text-sm text-blue-900">
          Tarama {tarih(k.manuel_istendi_at)} tarihinde istendi; bir sonraki saatlik koşuda taranacak.
        </p>
      )}
      {bilgi && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">{bilgi}</p>}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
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
      {k.son_hata && (
        <section className="rounded-2xl border border-gray-200 bg-white p-4">
          <h2 className="text-sm font-bold text-gray-900">Son hata</h2>
          <p className="mt-1 break-words font-mono text-xs text-gray-700">{k.son_hata}</p>
        </section>
      )}

      <IslemPaneli k={k} onBitti={(m) => { setBilgi(m); setSurum((s) => s + 1); }} />

      <section className="rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="kosu-gecmisi">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 id="kosu-gecmisi" className="text-sm font-bold text-gray-900">Tarama geçmişi</h2>
          <div className="flex flex-wrap items-center gap-1">
            {[1, 7, 30, 90].map((g) => (
              <button key={g} type="button" aria-pressed={gun === g} onClick={() => setGun(g)} className={`min-h-9 rounded-lg px-2.5 text-xs font-bold ${gun === g ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
                {g === 1 ? '24 saat' : `${g} gün`}
              </button>
            ))}
            <button
              type="button"
              onClick={() => indir(`${k.slug}-taramalar-${gun}g.csv`, csv(veri.kosular, [
                { baslik: 'Başlangıç', deger: (r: KaynakKosusu) => r.baslangic }, { baslik: 'Durum', deger: (r: KaynakKosusu) => r.durum },
                { baslik: 'Süre (sn)', deger: (r: KaynakKosusu) => r.sure_sn ?? '' }, { baslik: 'Bulunan', deger: (r: KaynakKosusu) => r.bulunan ?? '' },
                { baslik: 'Yeni', deger: (r: KaynakKosusu) => r.yeni ?? '' }, { baslik: 'Sınıf', deger: (r: KaynakKosusu) => r.sinif ?? '' },
                { baslik: 'Hata', deger: (r: KaynakKosusu) => r.hata ?? '' },
              ]))}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-bold text-gray-800"
            >
              <Download aria-hidden className="h-3.5 w-3.5" /> CSV
            </button>
          </div>
        </div>
        {veri.kosular.length === 0 ? (
          <BosDurum mesaj="Bu aralıkta tarama yok" />
        ) : (
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[560px] text-xs tabular-nums">
              <thead>
                <tr className="text-left text-[11px] font-semibold text-gray-500">
                  <th className="px-1 py-1.5">Zaman</th><th className="px-1 py-1.5">Sonuç</th><th className="px-1 py-1.5 text-right">Süre</th>
                  <th className="px-1 py-1.5 text-right">Bulunan</th><th className="px-1 py-1.5 text-right">Yeni</th><th className="px-1 py-1.5">Hata</th>
                </tr>
              </thead>
              <tbody>
                {veri.kosular.map((r) => (
                  <tr key={r.id} className="border-t border-gray-100 align-top">
                    <td className="whitespace-nowrap px-1 py-1.5">{tarih(r.baslangic)}</td>
                    <td className={`px-1 py-1.5 font-bold ${r.durum === 'failed' ? 'text-rose-700' : r.durum === 'partial' ? 'text-amber-800' : 'text-emerald-700'}`}>
                      {r.durum === 'failed' ? 'başarısız' : r.durum === 'partial' ? 'kısmi' : 'başarılı'}
                    </td>
                    <td className="px-1 py-1.5 text-right">{r.sure_sn != null ? `${r.sure_sn} sn` : '—'}</td>
                    <td className="px-1 py-1.5 text-right">{r.bulunan ?? '—'}</td>
                    <td className="px-1 py-1.5 text-right">{r.yeni ?? '—'}</td>
                    <td className="px-1 py-1.5"><SinifEtiketi sinif={r.sinif} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="islem-kaydi">
        <h2 id="islem-kaydi" className="text-sm font-bold text-gray-900">İşlem kaydı</h2>
        {veri.islemler.length === 0 ? (
          <p className="mt-1 text-sm text-gray-600">Bu kaynak için yönetici işlemi yok.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {veri.islemler.map((i, n) => (
              <li key={n} className="text-gray-800">
                <span className="tabular-nums text-gray-500">{tarih(i.tarih)}</span> · {i.islem.replace('kaynak_', '').replace('_', ' ')}
                {i.not ? ` — ${i.not}` : ''}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

/* ------------------------------------------------------------ genel bakış */

type Sekme = 'saglik' | 'hatalar' | 'duraklatilmis' | 'kuyruk';

const SaglikTablosu: React.FC<{ kaynaklar: KaynakSagligi[]; onNavigate: (y: string) => void; bos: string }> = ({ kaynaklar, onNavigate, bos }) =>
  kaynaklar.length === 0 ? (
    <BosDurum mesaj={bos} />
  ) : (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full min-w-[760px] text-xs tabular-nums">
        <thead>
          <tr className="text-left text-[11px] font-semibold text-gray-500">
            <th className="px-1 py-1.5">Kaynak</th><th className="px-1 py-1.5">Durum</th>
            <th className="px-1 py-1.5 text-right">Ardışık</th><th className="px-1 py-1.5 text-right">24 sa</th>
            <th className="px-1 py-1.5 text-right">7 gün</th><th className="px-1 py-1.5">Son başarılı</th>
            <th className="px-1 py-1.5">Son hata</th><th className="px-1 py-1.5 text-right">Yayında</th>
            <th className="px-1 py-1.5">Sonraki deneme</th>
          </tr>
        </thead>
        <tbody>
          {kaynaklar.map((k) => (
            <tr key={k.kaynak_id} className="border-t border-gray-100 align-top">
              <td className="px-1 py-1.5">
                <a
                  href={`${YOL}/${k.kaynak_id}`}
                  onClick={(e) => { if (e.metaKey || e.ctrlKey || e.button !== 0) return; e.preventDefault(); onNavigate(`${YOL}/${k.kaynak_id}`); }}
                  className="font-bold text-blue-700 hover:underline"
                >
                  {k.ad}
                </a>
                <span className="block text-[11px] text-gray-500">{k.adapter}</span>
              </td>
              <td className="px-1 py-1.5"><DurumHapi durum={k.durum} />{k.manuel_istendi_at && <span className="mt-0.5 block text-[11px] text-blue-700">tarama istendi</span>}</td>
              <td className={`px-1 py-1.5 text-right font-bold ${k.ardisik >= 6 ? 'text-rose-700' : k.ardisik > 0 ? 'text-amber-800' : 'text-gray-700'}`}>{k.ardisik}</td>
              <td className="px-1 py-1.5 text-right">{yuzdeMetni(k.basarili_24s, k.kosu_24s)}</td>
              <td className="px-1 py-1.5 text-right">{yuzdeMetni(k.basarili_7g, k.kosu_7g)}</td>
              <td className="whitespace-nowrap px-1 py-1.5">{once(k.son_basari_at)}</td>
              <td className="px-1 py-1.5"><SinifEtiketi sinif={k.ardisik > 0 ? k.son_hata_sinifi : null} /></td>
              <td className="px-1 py-1.5 text-right">{sayi(Number(k.yayinda_ilan))}</td>
              <td className="whitespace-nowrap px-1 py-1.5">{k.sonraki_deneme_at ? tarih(k.sonraki_deneme_at) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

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
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs font-semibold text-gray-700">
          Dönem{' '}
          <select value={gun} onChange={(e) => setGun(Number(e.target.value))} className="min-h-9 rounded-lg border border-gray-300 px-2 text-xs">
            <option value={1}>24 saat</option><option value={7}>7 gün</option><option value={30}>30 gün</option><option value={90}>90 gün</option>
          </select>
        </label>
        <label className="text-xs font-semibold text-gray-700">
          Sınıf{' '}
          <select value={sinif} onChange={(e) => setSinif(e.target.value)} className="min-h-9 rounded-lg border border-gray-300 px-2 text-xs">
            <option value="">Hepsi</option>
            {Object.entries(SINIF_ETIKETI).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {veri && veri.length > 0 && (
          <button
            type="button"
            onClick={() => indir(`kaynak-hatalari-${gun}g.csv`, csv(veri, [
              { baslik: 'Zaman', deger: (r: KaynakHatasi) => r.tarih }, { baslik: 'Kaynak', deger: (r: KaynakHatasi) => r.kaynak },
              { baslik: 'Sınıf', deger: (r: KaynakHatasi) => r.sinif ?? '' }, { baslik: 'Hata', deger: (r: KaynakHatasi) => r.hata ?? '' },
            ]))}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-bold text-gray-800"
          >
            <Download aria-hidden className="h-3.5 w-3.5" /> CSV
          </button>
        )}
        {veri && <span className="text-xs text-gray-500">{sayi(veri.length)} kayıt{veri.length === 1000 ? ' (ilk 1.000)' : ''}</span>}
      </div>
      {hata ? <BosDurum mesaj="Hata kayıtları alınamadı" /> : !veri ? <Iskelet /> : veri.length === 0 ? <BosDurum mesaj="Bu dönemde hata yok" /> : (
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[560px] text-xs">
            <thead><tr className="text-left text-[11px] font-semibold text-gray-500"><th className="px-1 py-1.5">Zaman</th><th className="px-1 py-1.5">Kaynak</th><th className="px-1 py-1.5">Sınıf</th><th className="px-1 py-1.5">Hata</th></tr></thead>
            <tbody>
              {veri.slice(0, 300).map((r, i) => (
                <tr key={i} className="border-t border-gray-100 align-top">
                  <td className="whitespace-nowrap px-1 py-1.5 tabular-nums">{tarih(r.tarih)}</td>
                  <td className="px-1 py-1.5 font-semibold text-gray-800">{r.kaynak}</td>
                  <td className="px-1 py-1.5"><SinifEtiketi sinif={r.sinif} /></td>
                  <td className="max-w-[360px] break-words px-1 py-1.5 font-mono text-[11px] text-gray-600">{r.hata}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {veri.length > 300 && <p className="mt-1 text-[11px] text-gray-500">Ekranda ilk 300; tamamı CSV’de.</p>}
        </div>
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
    ['kuyruk', 'Yeniden deneme kuyruğu', kuyruk.length],
  ];

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-extrabold text-gray-900">Kaynak sağlığı</h1>
        <p className="mt-1 text-sm text-gray-600">
          Tarama saatlik çalışıyor. Ardışık hatada kaynak otomatik olarak daha seyrek denenir (geçici hata 3/12 saat, kalıcı
          6/24 saat); hiçbir kaynak kendiliğinden duraklatılmaz ve kaynak hatası ilan kapatmaz. Panelden anında tetikleme henüz yok: “Tarama iste” bir sonraki saatlik koşuda işlenir.
        </p>
      </header>

      {hata ? <BosDurum mesaj="Kaynak sağlığı alınamadı" /> : !veri || !sayilar ? <Iskelet /> : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {DURUMLAR.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={durum === d}
                onClick={() => { setSekme('saglik'); setDurum(durum === d ? '' : d); }}
                className={`rounded-2xl border bg-white p-3 text-left ${durum === d ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-200'}`}
              >
                <p className="text-2xl font-black tabular-nums text-gray-900">{sayilar[d as keyof typeof sayilar]}</p>
                <p className="mt-0.5"><DurumHapi durum={d} /></p>
              </button>
            ))}
          </div>
          {kritikYayinda > 0 && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800">
              {kritikYayinda} kritik kaynağın yayında ilanı var. İlanlar otomatik kapatılmıyor; kaynak detayından inceleyin.
            </p>
          )}

          <nav aria-label="Kaynak sağlığı bölümleri" className="-mx-1 overflow-x-auto">
            <div className="flex min-w-max gap-1 border-b border-gray-200 px-1">
              {SEKMELER.map(([s, ad, adet]) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={sekme === s}
                  onClick={() => setSekme(s)}
                  className={`-mb-px min-h-11 border-b-2 px-3 text-sm font-semibold ${sekme === s ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-600'}`}
                >
                  {ad}{adet !== null ? ` (${adet})` : ''}
                </button>
              ))}
            </div>
          </nav>

          <section className="rounded-2xl border border-gray-200 bg-white p-4">
            {sekme === 'saglik' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-end gap-2">
                  <label className="text-xs font-semibold text-gray-700">
                    Ara
                    <input value={arama} onChange={(e) => setArama(e.target.value)} placeholder="Kaynak adı" className="mt-1 block min-h-9 rounded-lg border border-gray-300 px-2 text-xs" />
                  </label>
                  <label className="text-xs font-semibold text-gray-700">
                    Durum
                    <select value={durum} onChange={(e) => setDurum(e.target.value)} className="mt-1 block min-h-9 rounded-lg border border-gray-300 px-2 text-xs">
                      <option value="">Hepsi</option>
                      {DURUMLAR.map((d) => <option key={d} value={d}>{DURUM_ETIKETI[d as keyof typeof DURUM_ETIKETI]}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-gray-700">
                    Tür
                    <select value={tur} onChange={(e) => setTur(e.target.value)} className="mt-1 block min-h-9 rounded-lg border border-gray-300 px-2 text-xs">
                      <option value="">Hepsi</option>
                      {turler.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-gray-700">
                    Sırala
                    <select value={sira} onChange={(e) => setSira(e.target.value)} className="mt-1 block min-h-9 rounded-lg border border-gray-300 px-2 text-xs">
                      <option value="oncelik">Önce sorunlu</option><option value="ardisik">Ardışık hata</option>
                      <option value="basari7g">7 gün başarı (düşük önce)</option><option value="son_basari">Son başarı (eski önce)</option>
                      <option value="yayinda">Yayında ilan</option><option value="ad">Ad</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => indir('kaynak-sagligi.csv', csv(gorunen, SAGLIK_SUTUNLARI))}
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-gray-300 px-2.5 text-xs font-bold text-gray-800"
                  >
                    <Download aria-hidden className="h-3.5 w-3.5" /> CSV ({gorunen.length})
                  </button>
                </div>
                <SaglikTablosu kaynaklar={gorunen} onNavigate={onNavigate} bos="Bu süzgece uyan kaynak yok" />
              </div>
            )}
            {sekme === 'hatalar' && <HataKayitlari />}
            {sekme === 'duraklatilmis' && (
              <div className="space-y-2">
                <p className="text-xs text-gray-600">Yönetici duraklattığı ya da yapılandırmada (sources.json) kapalı kaynaklar. Duraklatılmış kaynak taranmaz, ilanları kapanmaz.</p>
                <SaglikTablosu kaynaklar={kaynaklariSirala(duraklatilmis, 'ad')} onNavigate={onNavigate} bos="Duraklatılmış kaynak yok" />
              </div>
            )}
            {sekme === 'kuyruk' && (
              <div className="space-y-2">
                <p className="text-xs text-gray-600">Ardışık hatası olan ve bekleme süresinde olan kaynaklar ile yöneticinin tarama istediği kaynaklar, sıradaki deneme zamanına göre.</p>
                <SaglikTablosu kaynaklar={kuyruk} onNavigate={onNavigate} bos="Bekleyen yeniden deneme yok" />
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
