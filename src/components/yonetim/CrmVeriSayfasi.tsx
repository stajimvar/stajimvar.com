import React from 'react';
import { FileUp, RefreshCw, Upload } from 'lucide-react';
import {
  DOLULUK_ARALIKLARI, ONCELIK_ACIKLAMA, TOPLU_SONUC, VERI_ALANLARI, VERI_ALAN_ADI, VERI_DURUM_ADI,
  dolulukAraligindaMi, guncellemeSablonu, guncellemeSatirlari,
} from '../../lib/crm-veri.mjs';
import { fetchVeriListesi, veriToplu, type TopluHucre, type TopluSonuc, type VeriSatiri } from '../../lib/queries/crm-veri';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import {
  KM_GIRDI, KmAlan, KmBant, KmBaglanti, KmBos, KmDugme, KmIskelet, KmKart, KmRozet, KmSayfaBasligi, KmSecici, KmStat, KmTablo,
  type KmSutun, type KmTon,
} from './km';
import { CrmSecim, crmTarih, useCrmYukle } from './CrmOrtak';

/**
 * CRM VERİ ZENGİNLEŞTİRME — /yonetim/crmveri (20270222010000)
 *
 * Araştırma kuyruğu: şirketler araştırma önceliğine göre (formül
 * ekranda yazıyor), doluluk aralığı ve eksik alan süzgeçleriyle.
 *
 * CSV ile toplu güncelleme: ön izleme sunucuda ve HİÇBİR ŞEY YAZMIYOR.
 * Hiçbir hücre baştan seçili değil: yönetici seçtiği hücreleri
 * uyguluyor. Çakışan hücre ayrıca "üzerine yaz" işareti istiyor.
 * Dış siteler taranmıyor; bilgiyi yönetici bulup dosyaya yazıyor.
 */

type Sekme = 'kuyruk' | 'toplu';

export const CrmVeriSayfasi: React.FC<{ onNavigate: (y: string) => void }> = ({ onNavigate }) => {
  const [sekme, setSekme] = React.useState<Sekme>('kuyruk');
  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Veri Zenginleştirme"
        aciklama="Şirketlerin resmî site, iletişim, İK, telefon, LinkedIn, sektör ve şehir bilgilerini kaynağıyla tamamlama."
      />
      <KmSecici<Sekme> etiket="Veri zenginleştirme bölümleri" deger={sekme} sec={setSekme}
        secenekler={[{ deger: 'kuyruk', etiket: 'Araştırma kuyruğu' }, { deger: 'toplu', etiket: 'CSV ile toplu güncelleme' }]} />
      {sekme === 'kuyruk' ? <Kuyruk onNavigate={onNavigate} /> : <Toplu />}
    </div>
  );
};

/* ------------------------------------------------------------------ */

const Kuyruk: React.FC<{ onNavigate: (y: string) => void }> = ({ onNavigate }) => {
  const { veri, hata, yukle } = useCrmYukle(fetchVeriListesi);
  const [s, setS] = React.useState({ doluluk: '', eksik: '', sira: 'oncelik', arastiriliyor: '' });
  const liste = (veri ?? []).filter((x) => !x.arsiv);
  const gorunen = liste
    .filter((x) => dolulukAraligindaMi(x.doluluk, s.doluluk))
    .filter((x) => !s.eksik || x.eksik.includes(s.eksik))
    .filter((x) => !s.arastiriliyor || Object.values(x.durumlar).includes('arastiriliyor'))
    .sort((a, b) => (s.sira === 'oncelik' ? b.oncelik - a.oncelik || a.doluluk - b.doluluk
      : s.sira === 'doluluk' ? a.doluluk - b.doluluk || b.oncelik - a.oncelik
        : a.ad.localeCompare(b.ad, 'tr')));
  const ort = liste.length ? Math.round(liste.reduce((t, x) => t + x.doluluk, 0) / liste.length) : 0;

  const sutunlar: KmSutun<VeriSatiri>[] = [
    {
      baslik: 'Şirket', ana: true,
      hucre: (x) => (
        <span className="block min-w-0">
          <KmBaglanti yol={`/yonetim/crmsirketler/${x.id}/veri`} onNavigate={onNavigate}>{x.ad}</KmBaglanti>
          <span className="block text-xs text-[var(--km-ikincil)]">
            {[x.aktifIlan ? `${x.aktifIlan} aktif ilan` : 'aktif ilan yok', x.turkiye ? 'Türkiye' : null, x.uye ? 'platform üyesi' : null].filter(Boolean).join(' · ')}
          </span>
        </span>
      ),
    },
    { baslik: 'Öncelik', ust: true, sag: true, hucre: (x) => <KmRozet ton={x.oncelik >= 9 ? 'vurgu' : 'notr'}>{x.oncelik} puan</KmRozet> },
    { baslik: 'Doluluk', hucre: (x) => <span className="tabular-nums">%{x.doluluk} ({x.dolu}/9)</span> },
    { baslik: 'Eksik alanlar', genis: true, hucre: (x) => <span className="text-xs">{x.eksik.map((e) => VERI_ALAN_ADI[e]).join(', ') || '—'}</span> },
    { baslik: 'Doğrulanan', sag: true, hucre: (x) => <span className="tabular-nums">{x.dogrulanan}</span> },
    { baslik: 'Son kontrol', hucre: (x) => <span className="whitespace-nowrap text-xs tabular-nums">{crmTarih(x.sonKontrol)}</span> },
  ];

  return (
    <div className="space-y-4">
      {veri && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KmStat etiket="Şirket" deger={sayi(liste.length)} alt="Arşivdekiler hariç" />
          <KmStat etiket="Ortalama doluluk" deger={`%${ort}`} alt="9 alan üzerinden" />
          <KmStat etiket="Tamamı dolu" deger={sayi(liste.filter((x) => x.dolu === 9).length)} alt="9 alanın hepsi" ton="iyi" />
          <KmStat etiket="Araştırılıyor" deger={sayi(liste.filter((x) => Object.values(x.durumlar).includes('arastiriliyor')).length)} alt="En az bir alanı araştırmada" ton="vurgu" />
        </div>
      )}
      <KmKart govdeSinifi="p-0">
        <div className="grid gap-3 border-b border-[var(--km-kenar)] p-4 sm:grid-cols-2 lg:grid-cols-5 sm:p-5">
          <CrmSecim etiket="Sıralama" deger={s.sira} sec={(v) => setS((o) => ({ ...o, sira: v }))}
            secenekler={[['oncelik', 'Araştırma önceliği'], ['doluluk', 'Doluluk (azdan çoğa)'], ['ad', 'Ada göre']]} />
          <CrmSecim etiket="Doluluk" deger={s.doluluk} sec={(v) => setS((o) => ({ ...o, doluluk: v }))} secenekler={DOLULUK_ARALIKLARI} bos="Tümü" />
          <CrmSecim etiket="Eksik alan" deger={s.eksik} sec={(v) => setS((o) => ({ ...o, eksik: v }))}
            secenekler={VERI_ALANLARI.map(([k, ad]: string[]) => [k, ad])} bos="Tümü" />
          <CrmSecim etiket="Durum" deger={s.arastiriliyor} sec={(v) => setS((o) => ({ ...o, arastiriliyor: v }))}
            secenekler={[['1', 'Araştırılan alanı olan']]} bos="Tümü" />
          <div className="flex items-end"><KmDugme kucuk varyant="hayalet" ikon={RefreshCw} onClick={yukle}>Yenile</KmDugme></div>
        </div>
        <p className="px-4 pt-3 text-xs text-[var(--km-ikincil)] sm:px-5">{ONCELIK_ACIKLAMA}</p>
        {hata && <div className="p-4"><KmBant ton="kritik" rol="alert">{hata}</KmBant></div>}
        {!veri && !hata && <div className="p-4"><KmIskelet /></div>}
        {veri && (
          <>
            <p className="px-4 pt-2 text-xs text-[var(--km-ikincil)] sm:px-5">{sayi(gorunen.length)} / {sayi(liste.length)} şirket</p>
            {gorunen.length === 0
              ? <div className="p-4"><KmBos mesaj="Süzgece uyan şirket yok." /></div>
              : <KmTablo satirlar={gorunen} sutunlar={sutunlar} anahtar={(x) => x.id} minGenislik={900} etiket="Araştırma kuyruğu" />}
          </>
        )}
      </KmKart>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const anahtar = (h: { satir: number; alan: string }) => `${h.satir}:${h.alan}`;
const SECILEBILIR = new Set(['doldur', 'ayni', 'kayit', 'cakisma']);

const Toplu: React.FC = () => {
  const [dosya, setDosya] = React.useState<string | null>(null);
  const [satirlar, setSatirlar] = React.useState<Record<string, string>[]>([]);
  const [eslesme, setEslesme] = React.useState<{ eslesen: Record<string, string>; eslesmeyen: string[] } | null>(null);
  const [onizleme, setOnizleme] = React.useState<TopluSonuc | null>(null);
  const [secili, setSecili] = React.useState<Set<string>>(new Set());
  const [uzerine, setUzerine] = React.useState<Set<string>>(new Set());
  const [suzgec, setSuzgec] = React.useState('');
  const [mesaj, setMesaj] = React.useState<{ ton: KmTon; metin: string } | null>(null);
  const [calisiyor, setCalisiyor] = React.useState(false);

  const onizle = async (s: Record<string, string>[]) => {
    setCalisiyor(true);
    try { setOnizleme(await veriToplu(s, null)); setSecili(new Set()); setUzerine(new Set()); }
    catch (e) { setMesaj({ ton: 'kritik', metin: (e as Error).message }); }
    finally { setCalisiyor(false); }
  };

  const oku = async (f: File | undefined) => {
    setMesaj(null); setOnizleme(null);
    if (!f) return;
    if (!/\.(csv|txt)$/i.test(f.name)) { setMesaj({ ton: 'kritik', metin: 'CSV dosyası seç. Excel dosyasını “Farklı kaydet → CSV” ile kaydedebilirsin.' }); return; }
    if (f.size > 5 * 1024 * 1024) { setMesaj({ ton: 'kritik', metin: 'Dosya 5 MB’tan büyük.' }); return; }
    const r = guncellemeSatirlari(await f.text()) as { satirlar: Record<string, string>[]; eslesen: Record<string, string>; eslesmeyen: string[] };
    setDosya(f.name);
    setEslesme({ eslesen: r.eslesen, eslesmeyen: r.eslesmeyen });
    const anahtarlar = Object.values(r.eslesen) as string[];
    if (!anahtarlar.some((a) => ['crm_id', 'alan_adi', 'sirket_adi'].includes(a))) {
      setMesaj({ ton: 'kritik', metin: 'Şirketi eşleştirecek sütun yok: crm_id, alan_adi ya da sirket_adi gerekli.' }); setSatirlar([]); return;
    }
    if (r.satirlar.length > 2000) { setMesaj({ ton: 'kritik', metin: 'Bir seferde en fazla 2000 satır; dosyayı böl.' }); setSatirlar([]); return; }
    setSatirlar(r.satirlar);
    await onizle(r.satirlar);
  };

  const uygula = async () => {
    const secim = [...secili].map((k) => {
      const [satir, alan] = k.split(':');
      return { satir: Number(satir), alan, uzerineYaz: uzerine.has(k) };
    });
    if (!secim.length) return;
    const cakisan = secim.filter((x) => x.uzerineYaz).length;
    if (!window.confirm(`${secim.length} hücre uygulanacak${cakisan ? `; ${cakisan} tanesi şirket kaydındaki farklı değerin ÜZERİNE yazacak` : ''}. Devam edilsin mi?`)) return;
    setCalisiyor(true); setMesaj(null);
    try {
      const r = await veriToplu(satirlar, secim);
      setMesaj({ ton: 'iyi', metin: `${sayi(r.uygulanan)} hücre uygulandı${r.atlanan ? `, ${sayi(r.atlanan)} hücre atlandı (çakışma onaysız ya da hatalı)` : ''}. Ön izleme güncellendi.` });
      await onizle(satirlar);
    } catch (e) { setMesaj({ ton: 'kritik', metin: (e as Error).message }); } finally { setCalisiyor(false); }
  };

  const sablon = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿', `${guncellemeSablonu().join(';')}\r\n`], { type: 'text/csv;charset=utf-8' }));
    a.download = 'crm-veri-guncelleme-sablonu.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const hucreler = onizleme?.hucreler ?? [];
  const gorunen = hucreler.filter((h) => !suzgec || h.sonuc === suzgec);
  const say = (s: string) => hucreler.filter((h) => h.sonuc === s).length;
  const degistir = (set: Set<string>, k: string, ac: boolean) => { const y = new Set(set); if (ac) y.add(k); else y.delete(k); return y; };
  const hepsiniSec = (sonuc: string) => setSecili((o) => { const y = new Set(o); hucreler.filter((h) => h.sonuc === sonuc).forEach((h) => y.add(anahtar(h))); return y; });

  const sutunlar: KmSutun<TopluHucre>[] = [
    {
      baslik: 'Seç',
      hucre: (h) => SECILEBILIR.has(h.sonuc) ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-2">
          <input type="checkbox" className="h-4 w-4" checked={secili.has(anahtar(h))}
            onChange={(e) => setSecili((o) => degistir(o, anahtar(h), e.target.checked))}
            aria-label={`Satır ${h.satir} ${VERI_ALAN_ADI[h.alan]} uygula`} />
          <span className="text-xs">Uygula</span>
        </label>
      ) : <span className="text-xs text-[var(--km-soluk)]">uygulanamaz</span>,
    },
    {
      baslik: 'Şirket / alan', ana: true,
      hucre: (h) => (
        <span className="block min-w-0">
          <span className="font-semibold">{h.sirket ?? 'eşleşmedi'}</span>
          <span className="block text-xs text-[var(--km-ikincil)]">Satır {h.satir} · {VERI_ALAN_ADI[h.alan]}{h.eslesme ? ` · ${h.eslesme === 'kimlik' ? 'CRM kimliğiyle' : h.eslesme === 'alan_adi' ? 'alan adıyla' : 'adla'} eşleşti` : ''}</span>
        </span>
      ),
    },
    { baslik: 'Sonuç', ust: true, hucre: (h) => <KmRozet ton={(TOPLU_SONUC[h.sonuc as keyof typeof TOPLU_SONUC]?.ton ?? 'notr') as KmTon}>{TOPLU_SONUC[h.sonuc as keyof typeof TOPLU_SONUC]?.ad ?? h.sonuc}</KmRozet> },
    { baslik: 'Şirket kaydında', hucre: (h) => <span className="break-all text-xs">{h.mevcut ?? '—'}</span> },
    {
      baslik: 'Dosyadaki', genis: true,
      hucre: (h) => (
        <span className="block break-all text-xs">
          {h.yeni ?? '—'}{h.durum ? ` · ${VERI_DURUM_ADI[h.durum] ?? h.durum}` : ''}
          {h.kaynakUrl && <span className="block text-[var(--km-soluk)]">Kaynak: {h.kaynakUrl}</span>}
          {h.hata && <span className="block font-semibold text-[var(--km-kritik)]">{h.hata}</span>}
          {h.uyari && <span className="block font-semibold text-[var(--km-uyari)]">{h.uyari}</span>}
          {h.sonuc === 'cakisma' && secili.has(anahtar(h)) && (
            <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-[var(--km-uyari)]">
              <input type="checkbox" className="h-4 w-4" checked={uzerine.has(anahtar(h))}
                onChange={(e) => setUzerine((o) => degistir(o, anahtar(h), e.target.checked))} />
              Şirket kaydındaki değerin üzerine yaz
            </label>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <KmKart baslik="Dosya" aciklama="Eşleştirme: crm_id, yoksa alan_adi, yoksa tek eşleşen sirket_adi. Her alan için <alan>, <alan>_durum, <alan>_kaynak_url sütunları; satır geneli için kaynak ve kaynak_url."
        sag={<KmDugme kucuk ikon={FileUp} onClick={sablon}>Boş şablon indir</KmDugme>}>
        <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--km-kenar-guclu)] bg-[var(--km-yuzey-2)] p-4 text-center text-sm text-[var(--km-ikincil)] hover:border-[var(--km-vurgu)]">
          <Upload aria-hidden className="h-5 w-5" />
          <span>{dosya ? `${dosya} · ${sayi(satirlar.length)} satır` : 'CSV dosyası seç'}</span>
          <input type="file" accept=".csv,.txt,text/csv" className="sr-only" onChange={(e) => { oku(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {eslesme && (
          <p className="mt-3 break-words text-xs text-[var(--km-ikincil)]">
            Eşleşen sütunlar: {Object.entries(eslesme.eslesen).map(([k, v]) => `${k} → ${v}`).join(', ') || 'yok'}
            {eslesme.eslesmeyen.length > 0 && <> · Kullanılmayan: {eslesme.eslesmeyen.join(', ')}</>}
          </p>
        )}
      </KmKart>
      {mesaj && <KmBant ton={mesaj.ton} rol={mesaj.ton === 'kritik' ? 'alert' : 'status'}>{mesaj.metin}</KmBant>}
      {calisiyor && <KmBant ton="notr" rol="status">Sunucu dosyayı denetliyor…</KmBant>}

      {onizleme && (
        <KmKart baslik="Ön izleme" aciklama="Henüz hiçbir şey yazılmadı. Uygulanacak hücreleri seç; hiçbiri baştan seçili değil."
          sag={<KmDugme varyant="birincil" disabled={calisiyor || secili.size === 0} onClick={uygula}>{sayi(secili.size)} hücreyi uygula</KmDugme>}>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {Object.entries(TOPLU_SONUC).map(([k, v]) => <KmStat key={k} etiket={v.ad} deger={sayi(say(k))} ton={v.ton as KmTon} />)}
          </div>
          <div className="mb-3 flex flex-wrap items-end gap-2">
            <KmAlan etiket="Göster" className="w-full sm:w-56">
              <select className={KM_GIRDI} value={suzgec} onChange={(e) => setSuzgec(e.target.value)}>
                <option value="">Tüm hücreler</option>
                {Object.entries(TOPLU_SONUC).map(([k, v]) => <option key={k} value={k}>{v.ad}</option>)}
              </select>
            </KmAlan>
            <KmDugme kucuk disabled={!say('doldur')} onClick={() => hepsiniSec('doldur')}>Boş alan doldurmalarının hepsini seç</KmDugme>
            <KmDugme kucuk varyant="hayalet" disabled={!secili.size} onClick={() => { setSecili(new Set()); setUzerine(new Set()); }}>Seçimi temizle</KmDugme>
          </div>
          {gorunen.length === 0
            ? <KmBos mesaj="Gösterilecek hücre yok." />
            : <KmTablo satirlar={gorunen.slice(0, 500)} sutunlar={sutunlar} anahtar={anahtar} minGenislik={1000} etiket="Toplu güncelleme ön izlemesi" />}
          {gorunen.length > 500 && <p className="mt-2 text-xs text-[var(--km-ikincil)]">İlk 500 hücre gösteriliyor; “Göster” süzgeciyle daralt.</p>}
        </KmKart>
      )}
    </div>
  );
};
