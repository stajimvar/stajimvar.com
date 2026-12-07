import React from 'react';
import { ExternalLink, Pencil, Sparkles, Upload } from 'lucide-react';
import {
  KAYNAK_ADI, KAYNAK_TURLERI, VERI_ALANLARI, VERI_ALAN_ADI, VERI_DURUMLARI, VERI_DURUM_ADI, VERI_DURUM_TONU,
  bicimHatasi, epostaTuru, sadeDeger,
} from '../../lib/crm-veri.mjs';
import { fetchVeriSirket, veriKaydet, veriUygula, type VeriAlani } from '../../lib/queries/crm-veri';
import { KM_GIRDI, KmAlan, KmBant, KmDugme, KmIskelet, KmKart, KmRozet, type KmTon } from './km';
import { CrmGirdi, CrmSecim, crmTarihSaat, useCrmYukle } from './CrmOrtak';

/**
 * ŞİRKET DETAYI — VERİ ZENGİNLEŞTİRME SEKMESİ (20270222010000)
 *
 * Her alan bir kart: şirket kaydındaki değer, bulunan değer, durum,
 * kaynak, kaynak bağlantısı, kontrol tarihi ve kontrol eden. Hepsi
 * görünür metin (panel telefonda okunuyor, hover yok).
 *
 * İKİ ADIM, İKİ ONAY
 * ------------------
 * "Kaydet" yalnız zenginleştirme kaydını yazar, şirket kaydına dokunmaz.
 * "Şirket kaydına uygula" ayrı bir düğme. Şirket kaydında farklı bir
 * değer varsa çakışma gösterilir ve "üzerine yaz" kutusu işaretlenmeden
 * düğme çalışmaz (sunucu da reddeder). Öneriler (kendi ilan verimizden)
 * yalnız formu doldurur; yönetici kaydetmeden hiçbir yere yazılmaz.
 */

type Taslak = { deger: string; durum: string; kaynakTuru: string; kaynakUrl: string; notu: string };

export const CrmVeriSekmesi: React.FC<{ sirketId: string; degisti: () => void; kisilereGit: () => void }> = ({ sirketId, degisti, kisilereGit }) => {
  const getir = React.useCallback(() => fetchVeriSirket(sirketId), [sirketId]);
  const { veri, hata, yukle } = useCrmYukle(getir);
  const yenile = () => { yukle(); degisti(); };

  return (
    <KmKart
      baslik="Veri zenginleştirme"
      aciklama="Bilgiyi bulduğun kaynağıyla kaydet. Şirket kaydı yalnız “Şirket kaydına uygula” ile değişir."
    >
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {!veri && !hata && <KmIskelet yukseklik="h-64" />}
      {veri && (
        <ul className="grid gap-3 lg:grid-cols-2">
          {VERI_ALANLARI.map(([kod]: string[]) => {
            const a = veri.find((x) => x.alan === kod);
            return a ? <AlanKarti key={kod} sirketId={sirketId} a={a} yenile={yenile} kisilereGit={kisilereGit} /> : null;
          })}
        </ul>
      )}
    </KmKart>
  );
};

const AlanKarti: React.FC<{ sirketId: string; a: VeriAlani; yenile: () => void; kisilereGit: () => void }> = ({ sirketId, a, yenile, kisilereGit }) => {
  const k = a.kayit;
  const durum = k?.durum ?? (a.mevcut ? 'bulundu' : 'eksik');
  const [form, setForm] = React.useState<Taslak | null>(null);
  const [uzerineYaz, setUzerineYaz] = React.useState(false);
  const [mesaj, setMesaj] = React.useState<{ ton: KmTon; metin: string } | null>(null);
  const [calisiyor, setCalisiyor] = React.useState(false);

  const ayni = sadeDeger(a.alan, a.mevcut) === sadeDeger(a.alan, k?.deger);
  const uygulanabilir = !!k?.deger && (k.durum === 'bulundu' || k.durum === 'dogrulandi') && !ayni;
  const cakisma = uygulanabilir && !!a.mevcut;
  /* Şirket kaydındakiyle aynı öneri gösterilmiyor. */
  const oneriler = a.oneriler.filter((o) => sadeDeger(a.alan, o.deger) !== sadeDeger(a.alan, a.mevcut));

  const ac = (t?: Partial<Taslak>) => {
    setMesaj(null);
    setForm({
      deger: k?.deger ?? a.mevcut ?? '', durum: k?.durum ?? 'arastiriliyor', kaynakTuru: k?.kaynakTuru && KAYNAK_ADI[k.kaynakTuru] && KAYNAK_TURLERI.some(([x]: string[]) => x === k.kaynakTuru) ? k.kaynakTuru : 'sirket_sitesi',
      kaynakUrl: k?.kaynakUrl ?? '', notu: k?.notu ?? '', ...t,
    });
  };

  const uygula = async () => {
    setCalisiyor(true); setMesaj(null);
    try {
      const r = await veriUygula(sirketId, a.alan, cakisma && uzerineYaz);
      setMesaj({ ton: 'iyi', metin: r.sonuc === 'uzerine_yazildi' ? 'Şirket kaydındaki değer değiştirildi; eski değer işlem geçmişinde.' : 'Şirket kaydına eklendi.' });
      setUzerineYaz(false);
      yenile();
    } catch (e) { setMesaj({ ton: 'kritik', metin: (e as Error).message }); } finally { setCalisiyor(false); }
  };

  return (
    <li className="min-w-0 rounded-lg border border-[var(--km-kenar)] p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-semibold text-[var(--km-metin)]">{VERI_ALAN_ADI[a.alan]}</p>
        <KmRozet ton={VERI_DURUM_TONU[durum] as KmTon}>{VERI_DURUM_ADI[durum]}</KmRozet>
      </div>

      <dl className="mt-2 space-y-1 text-xs">
        <div className="flex gap-1"><dt className="shrink-0 text-[var(--km-soluk)]">Şirket kaydında:</dt>
          <dd className="min-w-0 break-words font-medium text-[var(--km-metin)]">{a.mevcut ?? 'boş'}</dd></div>
        {k?.deger && !ayni && (
          <div className="flex gap-1"><dt className="shrink-0 text-[var(--km-soluk)]">Bulunan:</dt>
            <dd className="min-w-0 break-words font-medium text-[var(--km-metin)]">{k.deger}</dd></div>
        )}
        {k && (
          <>
            <div><dt className="inline text-[var(--km-soluk)]">Kaynak: </dt><dd className="inline">{k.kaynakTuru ? KAYNAK_ADI[k.kaynakTuru] ?? k.kaynakTuru : '—'}</dd></div>
            {k.kaynakUrl && (
              <div className="min-w-0"><dt className="inline text-[var(--km-soluk)]">Kaynak URL: </dt>
                <dd className="inline break-all"><a href={k.kaynakUrl} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-[var(--km-vurgu)] hover:underline">
                  {k.kaynakUrl}<ExternalLink aria-hidden className="ml-0.5 inline h-3 w-3" /></a></dd></div>
            )}
            <div><dt className="inline text-[var(--km-soluk)]">Kontrol: </dt>
              <dd className="inline">{k.kontrolAt ? `${crmTarihSaat(k.kontrolAt)} · ${k.kontrolEden ?? 'Yönetici'}` : 'kontrol edilmedi'}</dd></div>
            {k.uygulandiAt && <div><dt className="inline text-[var(--km-soluk)]">Şirket kaydına uygulandı: </dt><dd className="inline">{crmTarihSaat(k.uygulandiAt)}</dd></div>}
            {k.notu && <div><dt className="inline text-[var(--km-soluk)]">Not: </dt><dd className="inline">{k.notu}</dd></div>}
          </>
        )}
      </dl>

      {cakisma && (
        <div className="mt-2">
          <KmBant ton="uyari">
            Çakışma: şirket kaydında farklı bir değer var. Uygulamak için üzerine yazmayı ayrıca onayla.
            <label className="mt-1.5 flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
              <input type="checkbox" className="h-4 w-4" checked={uzerineYaz} onChange={(e) => setUzerineYaz(e.target.checked)} />
              Şirket kaydındaki değerin üzerine yaz
            </label>
          </KmBant>
        </div>
      )}

      {oneriler.length > 0 && !form && (
        <div className="mt-2 rounded-md bg-[var(--km-yuzey-2)] p-2 text-xs">
          <p className="mb-1 font-semibold text-[var(--km-ikincil)]">StajımVar ilanlarından öneri (onaylamadan yazılmaz)</p>
          <ul className="space-y-1">
            {oneriler.map((o) => (
              <li key={o.deger} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-all">{o.deger}{o.adet ? ` · ${o.adet} ilan` : ''}</span>
                <KmDugme kucuk varyant="hayalet" ikon={Sparkles}
                  onClick={() => ac({ deger: o.deger, durum: 'bulundu', kaynakTuru: 'stajimvar_ilani', kaynakUrl: o.kaynakUrl ?? '' })}>
                  Forma al
                </KmDugme>
              </li>
            ))}
          </ul>
        </div>
      )}

      {mesaj && <div className="mt-2"><KmBant ton={mesaj.ton} rol={mesaj.ton === 'kritik' ? 'alert' : 'status'}>{mesaj.metin}</KmBant></div>}

      {form ? (
        <AlanFormu sirketId={sirketId} alan={a.alan} t={form} setT={setForm} kapat={() => setForm(null)}
          bitti={(uyari) => { setForm(null); setMesaj(uyari ? { ton: 'uyari', metin: `Kaydedildi. ${uyari}` } : { ton: 'iyi', metin: 'Kaydedildi. Şirket kaydı değişmedi.' }); yenile(); }}
          kisilereGit={kisilereGit} />
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <KmDugme kucuk ikon={Pencil} onClick={() => ac()}>{k ? 'Düzenle' : 'Kayıt ekle'}</KmDugme>
          {uygulanabilir && (
            <KmDugme kucuk varyant="birincil" ikon={Upload} disabled={calisiyor || (cakisma && !uzerineYaz)} onClick={uygula}>
              Şirket kaydına uygula
            </KmDugme>
          )}
        </div>
      )}
    </li>
  );
};

const AlanFormu: React.FC<{
  sirketId: string; alan: string; t: Taslak; setT: React.Dispatch<React.SetStateAction<Taslak | null>>;
  kapat: () => void; bitti: (uyari: string | null) => void; kisilereGit: () => void;
}> = ({ sirketId, alan, t, setT, kapat, bitti, kisilereGit }) => {
  const [hata, setHata] = React.useState<string | null>(null);
  const [yaziyor, setYaziyor] = React.useState(false);
  const d = (k: keyof Taslak) => (v: string) => setT((o) => (o ? { ...o, [k]: v } : o));
  const eposta = alan === 'genel_eposta' || alan === 'ik_eposta';
  const tur = eposta && t.deger.includes('@') ? epostaTuru(t.deger) : null;
  const degerGerekli = t.durum === 'bulundu' || t.durum === 'dogrulandi';
  const bicim = degerGerekli || t.deger.trim() ? bicimHatasi(alan, t.deger) : null;
  const urlGerekli = t.durum === 'dogrulandi';
  const urlEksik = urlGerekli && !/^https?:\/\/\S+$/i.test(t.kaynakUrl.trim());
  const engel = tur === 'kisisel' || (degerGerekli && !!bicim) || urlEksik;

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (engel) return;
    setHata(null); setYaziyor(true);
    try {
      const r = await veriKaydet({
        sirket: sirketId, alan, deger: t.deger.trim() || null, durum: t.durum,
        kaynakTuru: t.kaynakTuru || null, kaynakUrl: t.kaynakUrl.trim() || null, notu: t.notu.trim() || null,
      });
      bitti(r.uyari);
    } catch (x) { setHata((x as Error).message); } finally { setYaziyor(false); }
  };

  return (
    <form onSubmit={kaydet} className="mt-3 space-y-3 border-t border-[var(--km-kenar)] pt-3">
      <CrmGirdi etiket="Değer" deger={t.deger} sec={d('deger')} tur={eposta ? 'email' : 'text'} />
      {tur === 'kisisel' && (
        <KmBant ton="kritik" rol="alert">
          Bu bir kişinin iş adresi (ad.soyad). Şirket alanına kaydedilemez; kişi olarak ekle.
          <button type="button" onClick={kisilereGit} className="mt-1 block min-h-11 cursor-pointer font-semibold underline">Kişiler sekmesine git</button>
        </KmBant>
      )}
      {tur === 'belirsiz' && <KmBant ton="uyari">Bu adres bir kişiye ait olabilir. Kurumsal bir adres olduğunu (ör. şirket sitesinde ortak adres olarak yazıyor) kontrol et.</KmBant>}
      {bicim && tur !== 'kisisel' && <p className="text-xs font-medium text-[var(--km-kritik)]">{bicim}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <CrmSecim etiket="Durum" deger={t.durum} sec={d('durum')} secenekler={VERI_DURUMLARI} />
        <CrmSecim etiket="Kaynak" deger={t.kaynakTuru} sec={d('kaynakTuru')} secenekler={KAYNAK_TURLERI} />
      </div>
      <CrmGirdi etiket={urlGerekli ? 'Kaynak URL (doğrulandı için zorunlu)' : 'Kaynak URL'} deger={t.kaynakUrl} sec={d('kaynakUrl')} ipucu="https://…" tur="url" />
      {urlEksik && <p className="text-xs font-medium text-[var(--km-kritik)]">Doğrulandı durumu için bilginin görüldüğü sayfanın adresi (http/https) gerekli.</p>}
      <KmAlan etiket="Not">
        <input className={KM_GIRDI} value={t.notu} onChange={(e) => d('notu')(e.target.value)} maxLength={1000} />
      </KmAlan>
      <p className="text-xs text-[var(--km-ikincil)]">Kontrol tarihi ve kontrol eden olarak sen kaydedilirsin. Şirket kaydı değişmez.</p>
      {hata && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      <div className="flex flex-wrap gap-2">
        <KmDugme type="submit" varyant="birincil" kucuk disabled={yaziyor || engel}>Kaydet</KmDugme>
        <KmDugme kucuk varyant="hayalet" onClick={kapat}>Vazgeç</KmDugme>
      </div>
    </form>
  );
};
