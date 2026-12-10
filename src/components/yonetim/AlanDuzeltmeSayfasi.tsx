import React from 'react';
import { History, Search, ShieldAlert } from 'lucide-react';
import { KM_GIRDI, KmAlan, KmBant, KmBos, KmDugme, KmIskelet, KmKart, KmSayfaBasligi } from './km';
import { bolumleriGetir, type SosyalBolum } from '../../lib/queries/sosyal';
import {
  UST_KATEGORI_ADI,
  profilinMeslekiAlani,
  tumMeslekiAlanlar,
  type AlanKaynagi,
  type MeslekiAlan,
} from '../../lib/queries/mesleki-alan';
import {
  denetimKayitlari,
  duzeltmeAdaylariniAra,
  duzeltmeAyrintisi,
  yoneticiAlanDuzelt,
  yoneticiBolumDuzelt,
  type DenetimKaydi,
  type DuzeltmeAdayi,
  type DuzeltmeAyrintisi,
} from '../../lib/queries/alan-duzeltme';

/**
 * BÖLÜM VE MESLEKİ ALAN DÜZELTME — /yonetim/alanduzelt (Faz B-2)
 *
 * Kullanıcı kararı (8 Aralık 2026): öğrenci bölümünü bir kez seçer,
 * sonrasını yönetici GEREKÇEYLE düzeltir ve her değişiklik denetim
 * kaydına işlenir. Yetki sunucuda: iki RPC de `is_admin()` istiyor; bu
 * ekran yalnız yöneticiye çiziliyor (App: YENI_PANEL_YOLLARI kapısı).
 *
 * Telefonda okunuyor: bilgi yalnız fareyle üstüne gelince görünmüyor.
 * Alan düzeltmesi yalnız ortak program öğrencisinde (alan bölümden
 * gelmiyorsa); bölümden gelen alan bölüm düzeltilerek değişir.
 */

const TARIH = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

const ALAN_ETIKETI: Record<string, string> = {
  department_id: 'Bölüm',
  sector_id: 'Eski ilan alanı',
  mesleki_alan: 'Mesleki alan',
  bolum_secimi: 'Bölüm seçimi',
};

export const AlanDuzeltmeSayfasi: React.FC = () => {
  const [sorgu, setSorgu] = React.useState('');
  const [adaylar, setAdaylar] = React.useState<DuzeltmeAdayi[]>([]);
  const [aramaDurumu, setAramaDurumu] = React.useState<'bos' | 'araniyor' | 'hazir' | 'hata'>('bos');
  const [secili, setSecili] = React.useState<string | null>(null);
  const [ayrinti, setAyrinti] = React.useState<DuzeltmeAyrintisi | null>(null);
  const [alanBilgisi, setAlanBilgisi] = React.useState<{ alan: MeslekiAlan; kaynak: AlanKaynagi } | null>(null);
  const [kayitlar, setKayitlar] = React.useState<DenetimKaydi[]>([]);
  const [ayrintiDurumu, setAyrintiDurumu] = React.useState<'yok' | 'yukleniyor' | 'hazir' | 'hata'>('yok');
  const [bolumler, setBolumler] = React.useState<SosyalBolum[]>([]);
  const [alanlar, setAlanlar] = React.useState<MeslekiAlan[]>([]);
  const [yenile, setYenile] = React.useState(0);

  const [yeniBolum, setYeniBolum] = React.useState('');
  const [yeniAlan, setYeniAlan] = React.useState('');
  const [gerekce, setGerekce] = React.useState('');
  const [islemde, setIslemde] = React.useState(false);
  const [sonuc, setSonuc] = React.useState<{ ton: 'iyi' | 'kritik'; metin: string } | null>(null);

  React.useEffect(() => {
    bolumleriGetir().then(setBolumler).catch(() => setBolumler([]));
    tumMeslekiAlanlar().then(setAlanlar).catch(() => setAlanlar([]));
  }, []);

  const ara = async (olay: React.FormEvent) => {
    olay.preventDefault();
    if (sorgu.trim().length < 3) return;
    setAramaDurumu('araniyor');
    try {
      setAdaylar(await duzeltmeAdaylariniAra(sorgu));
      setAramaDurumu('hazir');
    } catch {
      setAramaDurumu('hata');
    }
  };

  React.useEffect(() => {
    if (!secili) return;
    let iptal = false;
    setAyrintiDurumu('yukleniyor');
    (async () => {
      try {
        const a = await duzeltmeAyrintisi(secili);
        const [alanS, k] = await Promise.all([
          a ? profilinMeslekiAlani(a.profilId, a.bolumId).catch(() => null) : Promise.resolve(null),
          denetimKayitlari(secili),
        ]);
        if (iptal) return;
        setAyrinti(a);
        setAlanBilgisi(alanS);
        setKayitlar(k);
        setAyrintiDurumu('hazir');
      } catch {
        if (!iptal) setAyrintiDurumu('hata');
      }
    })();
    return () => {
      iptal = true;
    };
  }, [secili, yenile]);

  const bolumAdi = (id: string | null) => bolumler.find((b) => b.id === id)?.ad ?? id;
  const gerekceGecerli = gerekce.trim().length >= 5;
  /* Ortak program: bölüm var ama alan bölümden gelmiyor. */
  const ortakProgram = Boolean(ayrinti?.bolumId) && alanBilgisi?.kaynak !== 'bolum';

  const kaydet = async (tur: 'bolum' | 'alan') => {
    if (!ayrinti || !gerekceGecerli || islemde) return;
    setIslemde(true);
    setSonuc(null);
    try {
      if (tur === 'bolum') await yoneticiBolumDuzelt(ayrinti.profilId, yeniBolum, gerekce.trim());
      else await yoneticiAlanDuzelt(ayrinti.profilId, yeniAlan, gerekce.trim());
      setSonuc({ ton: 'iyi', metin: 'Değişiklik kaydedildi ve işlem kaydına işlendi.' });
      setGerekce('');
      setYeniBolum('');
      setYeniAlan('');
      setYenile((n) => n + 1);
    } catch (e) {
      setSonuc({ ton: 'kritik', metin: e instanceof Error ? e.message : 'Kaydedilemedi.' });
    } finally {
      setIslemde(false);
    }
  };

  const ad = (a: DuzeltmeAdayi) => a.gorunenAd ?? (a.kullaniciAdi ? `@${a.kullaniciAdi}` : 'Adsız profil');

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Bölüm ve Alan Düzeltme"
        aciklama="Öğrenci bölümünü bir kez seçer; sonrasını burada gerekçeyle düzeltirsin. Her değişiklik işlem kaydına işlenir."
      />

      <KmKart baslik="Öğrenci bul">
        <form onSubmit={ara} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <KmAlan etiket="Kullanıcı adı ya da görünen ad (en az 3 harf)" className="flex-1">
            <input value={sorgu} onChange={(e) => setSorgu(e.target.value)} className={KM_GIRDI} placeholder="örn. aylin" />
          </KmAlan>
          <KmDugme type="submit" varyant="birincil" ikon={Search} disabled={sorgu.trim().length < 3 || aramaDurumu === 'araniyor'}>
            Ara
          </KmDugme>
        </form>
        {aramaDurumu === 'hata' && <div className="mt-3"><KmBant ton="kritik" rol="alert">Arama yapılamadı.</KmBant></div>}
        {aramaDurumu === 'hazir' && adaylar.length === 0 && <div className="mt-3"><KmBos mesaj="Eşleşen öğrenci profili yok." /></div>}
        {adaylar.length > 0 && (
          <ul className="mt-3 divide-y divide-[var(--km-kenar)] rounded-lg border border-[var(--km-kenar)]">
            {adaylar.map((a) => (
              <li key={a.profilId}>
                <button
                  type="button"
                  onClick={() => {
                    setSecili(a.profilId);
                    setSonuc(null);
                  }}
                  aria-pressed={secili === a.profilId}
                  className={`flex min-h-11 w-full cursor-pointer flex-col items-start px-3 py-2 text-left hover:bg-[var(--km-yuzey-2)] ${
                    secili === a.profilId ? 'bg-[var(--km-vurgu-zemin)]' : ''
                  }`}
                >
                  <span className="text-sm font-semibold text-[var(--km-metin)]">{ad(a)}</span>
                  <span className="text-xs text-[var(--km-ikincil)]">
                    {a.kullaniciAdi ? `@${a.kullaniciAdi} · ` : ''}
                    {a.bolumAdi ?? 'Bölüm yok'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </KmKart>

      {ayrintiDurumu === 'yukleniyor' && <KmIskelet yukseklik="h-48" />}
      {ayrintiDurumu === 'hata' && <KmBant ton="kritik" rol="alert">Profil alınamadı.</KmBant>}

      {ayrintiDurumu === 'hazir' && ayrinti && (
        <>
          <KmKart baslik={ad(ayrinti)}>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-[var(--km-ikincil)]">Okul</dt><dd className="font-medium text-[var(--km-metin)]">{ayrinti.okul ?? '—'}</dd></div>
              <div><dt className="text-xs text-[var(--km-ikincil)]">Bölüm (katalog, profilde)</dt><dd className="font-medium text-[var(--km-metin)]">{ayrinti.bolumAdi ?? 'Bölüm yok'}</dd></div>
              <div><dt className="text-xs text-[var(--km-ikincil)]">CV'deki bölüm metni</dt><dd className="font-medium text-[var(--km-metin)]">{ayrinti.cvBolumMetni ?? '—'}</dd></div>
              <div>
                <dt className="text-xs text-[var(--km-ikincil)]">Mesleki alan</dt>
                <dd className="font-medium text-[var(--km-metin)]">
                  {alanBilgisi ? `${alanBilgisi.alan.ad} (${alanBilgisi.kaynak === 'bolum' ? 'bölümden' : 'seçilen'})` : 'Alan yok'}
                </dd>
              </div>
            </dl>
            {ayrinti.cvBolumMetni && ayrinti.bolumAdi && ayrinti.cvBolumMetni.toLocaleLowerCase('tr') !== ayrinti.bolumAdi.toLocaleLowerCase('tr') && (
              <div className="mt-3">
                <KmBant ton="uyari" ikon={ShieldAlert}>
                  CV'deki bölüm metni ile profildeki katalog bölümü farklı. Doğru olanı öğrenciyle teyit etmeden düzeltme yapma.
                </KmBant>
              </div>
            )}
          </KmKart>

          <KmKart baslik="Düzeltme" aciklama="Gerekçe zorunlu (en az 5 karakter). Gerekçe ve önceki değer işlem kaydına yazılır.">
            <div className="space-y-4">
              <KmAlan etiket="Gerekçe">
                <textarea
                  value={gerekce}
                  onChange={(e) => setGerekce(e.target.value)}
                  rows={2}
                  maxLength={500}
                  className={`${KM_GIRDI} py-2`}
                  placeholder="örn. Öğrencinin 8 Aralık tarihli e-posta talebi; transkriptte bölüm İktisat"
                />
              </KmAlan>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <KmAlan etiket="Yeni bölüm" className="flex-1">
                  <select value={yeniBolum} onChange={(e) => setYeniBolum(e.target.value)} className={KM_GIRDI}>
                    <option value="">Seç…</option>
                    {bolumler.map((b) => (
                      <option key={b.slug} value={b.slug}>{b.ad}</option>
                    ))}
                  </select>
                </KmAlan>
                <KmDugme
                  varyant="birincil"
                  disabled={!yeniBolum || yeniBolum === ayrinti.bolumSlug || !gerekceGecerli || islemde}
                  onClick={() => void kaydet('bolum')}
                >
                  Bölümü düzelt
                </KmDugme>
              </div>

              {ortakProgram ? (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <KmAlan etiket="Yeni mesleki alan (ortak program)" className="flex-1">
                    <select value={yeniAlan} onChange={(e) => setYeniAlan(e.target.value)} className={KM_GIRDI}>
                      <option value="">Seç…</option>
                      {Object.keys(UST_KATEGORI_ADI).map((k) => (
                        <optgroup key={k} label={UST_KATEGORI_ADI[k]}>
                          {alanlar.filter((a) => a.ustKategori === k).map((a) => (
                            <option key={a.slug} value={a.slug}>{a.ad}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </KmAlan>
                  <KmDugme
                    varyant="birincil"
                    disabled={!yeniAlan || yeniAlan === alanBilgisi?.alan.slug || !gerekceGecerli || islemde}
                    onClick={() => void kaydet('alan')}
                  >
                    Alanı düzelt
                  </KmDugme>
                </div>
              ) : (
                <p className="text-xs text-[var(--km-ikincil)]">
                  {ayrinti.bolumId
                    ? 'Alan bölümden geliyor; alanı değiştirmek için bölümü düzelt.'
                    : 'Bölüm yok; önce bölüm atanmalı (alan bölümden gelir).'}
                </p>
              )}

              {sonuc && <KmBant ton={sonuc.ton} rol={sonuc.ton === 'kritik' ? 'alert' : 'status'}>{sonuc.metin}</KmBant>}
            </div>
          </KmKart>

          <KmKart baslik="İşlem kaydı" aciklama="Bu profildeki bölüm ve alan değişiklikleri, en yenisi üstte.">
            {kayitlar.length === 0 ? (
              <KmBos mesaj="Bu profilde kayıtlı değişiklik yok." ikon={History} />
            ) : (
              <ul className="divide-y divide-[var(--km-kenar)]">
                {kayitlar.map((k) => (
                  <li key={k.id} className="py-2.5 text-sm">
                    <p className="font-semibold text-[var(--km-metin)]">
                      {ALAN_ETIKETI[k.alan] ?? k.alan}: {k.alan === 'department_id' ? bolumAdi(k.eskiDeger) ?? '—' : k.eskiDeger ?? '—'} →{' '}
                      {k.alan === 'department_id' ? bolumAdi(k.yeniDeger) : k.yeniDeger}
                    </p>
                    <p className="text-xs text-[var(--km-ikincil)]">
                      {TARIH.format(new Date(k.olusturmaAni))} · {k.yapan === ayrinti.profilId ? 'öğrencinin kendisi' : 'yönetici'} · {k.gerekce}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </KmKart>
        </>
      )}
    </div>
  );
};
