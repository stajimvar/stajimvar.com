import React from 'react';
import { FileUp, Upload } from 'lucide-react';
import { ICE_AKTARMA_ALANLARI, iceAktarmaSatirlari } from '../../lib/crm.mjs';
import { crmIceAktar, type IceAktarmaSonucu } from '../../lib/queries/crm';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { KmBant, KmBos, KmDugme, KmKart, KmRozet, KmSayfaBasligi, KmStat, KmTablo, type KmSutun, type KmTon } from './km';

/**
 * CRM ŞİRKET İÇE AKTARMA — /yonetim/crmaktar (20270221010000)
 *
 * İki adım: önce ÖN İZLEME (sunucu hiçbir şey yazmadan her satırı
 * yeni / mevcut / dosyada mükerrer / eksik diye ayırıyor), sonra
 * yöneticinin onayıyla yalnız "yeni" satırlar ekleniyor. Mevcut CRM
 * kayıtları ve platformdaki şirketler değişmiyor.
 *
 * Dosya CSV. Excel dosyası "Farklı kaydet → CSV" ile verilebiliyor;
 * Türkçe Excel'in ";" ayracı da tanınıyor. İçe aktarılan kişiye veri
 * kaynağı olarak dosyanın "kaynak" sütunu yazılıyor.
 */

const DURUM: Record<string, { ad: string; ton: KmTon }> = {
  yeni: { ad: 'Eklenecek', ton: 'iyi' },
  mevcut: { ad: 'Zaten kayıtlı', ton: 'notr' },
  dosyada_mukerrer: { ad: 'Dosyada tekrar', ton: 'uyari' },
  eksik: { ad: 'Eksik bilgi', ton: 'kritik' },
};

type Satir = IceAktarmaSonucu['satirlar'][number];

export const CrmAktarSayfasi: React.FC = () => {
  const [dosya, setDosya] = React.useState<string | null>(null);
  const [satirlar, setSatirlar] = React.useState<Record<string, string>[]>([]);
  const [eslesme, setEslesme] = React.useState<{ eslesen: Record<string, string>; eslesmeyen: string[] } | null>(null);
  const [onizleme, setOnizleme] = React.useState<IceAktarmaSonucu | null>(null);
  const [sonuc, setSonuc] = React.useState<IceAktarmaSonucu | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [calisiyor, setCalisiyor] = React.useState(false);

  const oku = async (f: File | undefined) => {
    setHata(null); setOnizleme(null); setSonuc(null);
    if (!f) return;
    if (!/\.(csv|txt)$/i.test(f.name)) { setHata('CSV dosyası seç. Excel dosyasını “Farklı kaydet → CSV” ile kaydedebilirsin.'); return; }
    if (f.size > 5 * 1024 * 1024) { setHata('Dosya 5 MB’tan büyük.'); return; }
    const { satirlar: s, eslesen, eslesmeyen } = iceAktarmaSatirlari(await f.text());
    setDosya(f.name);
    setEslesme({ eslesen, eslesmeyen });
    if (!Object.values(eslesen).includes('company_name')) { setHata('Dosyada şirket adı sütunu bulunamadı (ör. “company_name” ya da “Şirket adı”).'); setSatirlar([]); return; }
    if (s.length > 2000) { setHata('Bir seferde en fazla 2000 satır aktarılabilir; dosyayı böl.'); setSatirlar([]); return; }
    setSatirlar(s);
    setCalisiyor(true);
    try { setOnizleme(await crmIceAktar(s, false)); } catch (e) { setHata((e as Error).message); } finally { setCalisiyor(false); }
  };

  const uygula = async () => {
    setCalisiyor(true); setHata(null);
    try { setSonuc(await crmIceAktar(satirlar, true)); setOnizleme(null); } catch (e) { setHata((e as Error).message); } finally { setCalisiyor(false); }
  };

  const sablon = () => {
    const metin = `${ICE_AKTARMA_ALANLARI.join(',')}\r\n`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿', metin], { type: 'text/csv;charset=utf-8' }));
    a.download = 'crm-sirket-sablonu.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const say = (d: string) => onizleme?.satirlar.filter((s) => s.durum === d).length ?? 0;
  const sutunlar: KmSutun<Satir>[] = [
    { baslik: 'Satır', hucre: (s) => <span className="tabular-nums">{s.satir}</span> },
    { baslik: 'Şirket', ana: true, hucre: (s) => <span className="font-semibold">{s.ad ?? '—'}<span className="block text-xs font-normal text-[var(--km-ikincil)]">{s.alanAdi ?? 'alan adı yok'}</span></span> },
    { baslik: 'Sonuç', ust: true, hucre: (s) => <KmRozet ton={DURUM[s.durum]?.ton ?? 'notr'}>{DURUM[s.durum]?.ad ?? s.durum}</KmRozet> },
    { baslik: 'Not', genis: true, hucre: (s) => <span className="text-xs">{s.nedenler.join(' · ') || '—'}</span> },
  ];

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Şirket İçe Aktarma"
        aciklama="CSV dosyasından toplu şirket ekleme. Önce ön izleme gösterilir; onay vermeden hiçbir kayıt eklenmez."
        sag={<KmDugme kucuk ikon={FileUp} onClick={sablon}>Boş şablon indir</KmDugme>}
      />
      <KmKart baslik="Dosya" aciklama={`Tanınan sütunlar: ${ICE_AKTARMA_ALANLARI.join(', ')} (Türkçe adlar da olur: Şirket adı, Web sitesi, E-posta, Sektör, Şehir…).`}>
        <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--km-kenar-guclu)] bg-[var(--km-yuzey-2)] p-4 text-center text-sm text-[var(--km-ikincil)] hover:border-[var(--km-vurgu)]">
          <Upload aria-hidden className="h-5 w-5" />
          <span>{dosya ? `${dosya} · ${sayi(satirlar.length)} satır` : 'CSV dosyası seç'}</span>
          <input type="file" accept=".csv,.txt,text/csv" className="sr-only" onChange={(e) => { oku(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {eslesme && (
          <p className="mt-3 text-xs text-[var(--km-ikincil)]">
            Eşleşen sütunlar: {Object.entries(eslesme.eslesen).map(([k, v]) => `${k} → ${v}`).join(', ') || 'yok'}
            {eslesme.eslesmeyen.length > 0 && <> · Kullanılmayan: {eslesme.eslesmeyen.join(', ')}</>}
          </p>
        )}
      </KmKart>
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {calisiyor && <KmBant ton="notr" rol="status">Sunucu dosyayı denetliyor…</KmBant>}

      {sonuc && (
        <KmBant ton="iyi" rol="status">
          {sayi(sonuc.eklenen)} şirket CRM’e eklendi. Diğer satırlar atlandı; mevcut kayıtlar değişmedi.
        </KmBant>
      )}

      {onizleme && (
        <KmKart baslik="Ön izleme" aciklama="Henüz hiçbir şey eklenmedi."
          sag={<KmDugme varyant="birincil" disabled={calisiyor || say('yeni') === 0} onClick={uygula}>{sayi(say('yeni'))} şirketi ekle</KmDugme>}>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Object.entries(DURUM).map(([k, v]) => <KmStat key={k} etiket={v.ad} deger={sayi(say(k))} ton={v.ton} />)}
          </div>
          {onizleme.satirlar.length === 0
            ? <KmBos mesaj="Dosyada satır yok." />
            : <KmTablo satirlar={onizleme.satirlar} sutunlar={sutunlar} anahtar={(s) => String(s.satir)} etiket="İçe aktarma ön izlemesi" />}
        </KmKart>
      )}
    </div>
  );
};
