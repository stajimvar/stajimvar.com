import React, { useEffect, useRef, useState } from 'react';
import { SayfaKabugu } from './SayfaKabugu';
import { SadeIlanKarti, type SadeIlan } from './SadeIlanKarti';
import { KaydedilenYanAyrintiliIlanlar } from './YanAyrintiliIlanlar';
import { useCokGenisEkran } from '../lib/ekran-genisligi';
import { supabase } from '../lib/supabase';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import { ARSIV_SAYFA_BOYU, arsivSayfaNumaralari } from '../lib/seo/ilan-arsivi.mjs';
import { SEHIR_ILAN_SECIMI, listeMetni, listeSecicisi, listeTanimi, sehirIlanlari, sehirYolu } from '../lib/seo/sehir-ilanlari.mjs';
import { ilkVeriKullanildi, ilkVeriyiBekle } from '../lib/ilk-veri';

/** Yayındaki ilanların tamamı tek sorguda; süzme ve sıralama ortak kuralda. */
async function sehirIlanlariniGetir(secici: ReturnType<typeof listeSecicisi>): Promise<SadeIlan[]> {
  const { data, error } = await supabase.from('listings').select(SEHIR_ILAN_SECIMI).eq('status', 'published');
  if (error) throw error;
  return sehirIlanlari((data ?? []) as unknown[], secici) as SadeIlan[];
}

/**
 * /staj-ilanlari/<şehir>(/sayfa/<n>) — şehir sayfaları (14 Ekim 2026) ve
 * konu sayfaları (yaz stajı, 12 Aralık 2026). Başlık, h1 ve giriş cümlesi
 * listeMetni'nden: ön render ve kenarla aynı cümle.
 *
 * Seçim ön render ve kenar çizimiyle ORTAK (lib/seo/sehir-ilanlari):
 * yayındaki ilanların tamamı tek sorguda okunuyor (24'lük katalog sayfası
 * değil), ilanIli ile süzülüyor, 30'arlı sayfalanıyor.
 */
export const SehirIlanlari: React.FC<{
  slug: string;
  sayfa: number;
  ogrenciId: string | null;
  onGirisGerekli: () => void;
  onBack: () => void;
  onNavigate: (yol: string) => void;
}> = ({ slug, sayfa, ogrenciId, onGirisGerekli, onBack, onNavigate }) => {
  const cokGenis = useCokGenisEkran();
  const tanim = listeTanimi(slug);
  const secici = listeSecicisi(slug);
  /*
    İLK AÇILIŞTA VERİ ÖN RENDER EKRANDAYKEN BEKLENİYOR (lib/ilk-veri)

    Eskiden burada önce "Yükleniyor…" çiziliyordu; sayfa kısa kalınca alt
    bilgi ekranın ortasına çıkıyor, ilanlar gelince aşağı itiliyordu
    (ölçüldü: CLS 0,55). Artık ilk açılışta ön render edilen sayfa veri
    gelene kadar ekranda kalıyor ve sayfa ilanlarla birlikte çiziliyor.
  */
  const ilk = ilkVeriyiBekle(`sehir:${slug}`, () => sehirIlanlariniGetir(secici));
  const [ilanlar, setIlanlar] = useState<SadeIlan[] | null>(ilk?.deger ?? null);
  const [hata, setHata] = useState(Boolean(ilk?.hata));
  const ilkSlug = useRef<string | null>(ilk ? slug : null);

  useEffect(() => {
    ilkVeriKullanildi();
  }, []);

  useEffect(() => {
    /* İlk çizim veriyle geldi: aynı sorguyu ikinci kez açma. */
    if (ilkSlug.current === slug) {
      ilkSlug.current = null;
      return;
    }
    ilkSlug.current = null;
    let iptal = false;
    setIlanlar(null);
    setHata(false);
    sehirIlanlariniGetir(secici).then(
      (liste) => {
        if (!iptal) setIlanlar(liste);
      },
      () => {
        if (!iptal) setHata(true);
      },
    );
    return () => {
      iptal = true;
    };
    /* secici slug'dan türüyor; her çizimde yeni fonksiyon olduğu için bağımlılıkta yok. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const toplamSayfa = ilanlar ? Math.max(1, Math.ceil(ilanlar.length / ARSIV_SAYFA_BOYU)) : null;
  const gecerli = toplamSayfa !== null && sayfa >= 1 && sayfa <= toplamSayfa;
  const bu = ilanlar && gecerli ? ilanlar.slice((sayfa - 1) * ARSIV_SAYFA_BOYU, sayfa * ARSIV_SAYFA_BOYU) : [];
  const metin = listeMetni(slug, { sayfa, toplamSayfa: toplamSayfa ?? 1, liste: ilanlar ?? [] });

  useEffect(() => {
    if (!metin || !toplamSayfa || !gecerli || !ilanlar) return;
    return sayfaMetaAyarla({
      baslik: metin.baslik,
      aciklama: metin.aciklama,
      yol: sehirYolu(slug, sayfa),
    });
  }, [slug, sayfa, toplamSayfa, gecerli, ilanlar, metin?.baslik, metin?.aciklama]);

  const git = (e: React.MouseEvent<HTMLAnchorElement>, yol: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(yol);
  };

  if (!tanim || !metin) return null;
  const listeAlti = gecerli && (
    <>
      {toplamSayfa! > 1 && (
        <nav aria-label="Sayfalar" className="flex flex-wrap items-center gap-3 text-sm font-bold">
          {sayfa > 1 && (
            <a href={sehirYolu(slug, sayfa - 1)} onClick={(e) => git(e, sehirYolu(slug, sayfa - 1))} className="inline-flex min-h-11 items-center text-blue-700 hover:underline">
              ← Önceki sayfa
            </a>
          )}
          {arsivSayfaNumaralari(sayfa, toplamSayfa!).map((k, i) =>
            k === null ? (
              <span key={`b-${i}`} aria-hidden="true" className="text-gray-500">…</span>
            ) : k === sayfa ? (
              <span key={k} aria-current="page" className="inline-flex min-h-11 min-w-11 items-center justify-center text-gray-900">{k}</span>
            ) : (
              <a key={k} href={sehirYolu(slug, k)} onClick={(e) => git(e, sehirYolu(slug, k))} className="inline-flex min-h-11 min-w-11 items-center justify-center text-blue-700 hover:underline">
                {k}
              </a>
            ),
          )}
          {sayfa < toplamSayfa! && (
            <a href={sehirYolu(slug, sayfa + 1)} onClick={(e) => git(e, sehirYolu(slug, sayfa + 1))} className="inline-flex min-h-11 items-center text-blue-700 hover:underline">
              Sonraki sayfa →
            </a>
          )}
        </nav>
      )}
      <p>
        <a href="/staj-ilanlari" onClick={(e) => git(e, '/staj-ilanlari')} className="text-sm font-bold text-blue-700 hover:underline">
          Türkiye'deki tüm staj ilanları →
        </a>
      </p>
    </>
  );
  return (
    /* 1280 px üstünde geniş: 430 px liste + ~626 px kutu; kutunun satırı okunur uzunlukta kalıyor. */
    <SayfaKabugu onBack={onBack} icerikGenisligi="max-w-3xl xl:max-w-6xl">
      <div className="space-y-5">
        <nav aria-label="Sayfa yolu" className="text-sm text-gray-600">
          <a href="/staj-ilanlari" onClick={(e) => git(e, '/staj-ilanlari')} className="font-semibold hover:text-blue-700">
            Staj ilanları
          </a>
          {' › '}
          {metin.kirinti}
        </nav>
        <h1 className="text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">{metin.h1}</h1>
        {hata && <p className="text-sm text-gray-600">İlanlar şu an yüklenemedi. Sayfayı yenilemeyi dene.</p>}
        {!hata && ilanlar === null && (
          <p className="text-sm text-gray-500" role="status">Yükleniyor…</p>
        )}
        {ilanlar && !gecerli && (
          <p className="text-sm text-gray-600">
            Bu sayfa yok.{' '}
            <a href={sehirYolu(slug)} onClick={(e) => git(e, sehirYolu(slug))} className="font-bold text-blue-700">
              İlk sayfaya dön
            </a>
          </p>
        )}
        {gecerli && (
          <>
            <p className="text-sm text-gray-600">{metin.giris}</p>
            {metin.rehber && (
              <p className="text-sm text-gray-600">
                {metin.rehber.map(([once, bag, adres]) => (
                  <React.Fragment key={once}>
                    {once}
                    {adres && (
                      <a href={adres} onClick={(e) => git(e, adres)} className="font-semibold text-blue-700 hover:underline">
                        {bag}
                      </a>
                    )}
                  </React.Fragment>
                ))}
              </p>
            )}
            {cokGenis && bu.length > 0 ? (
              /* `key`: geri tuşuyla başka sayfa numarasına dönünce o kaydın seçimi okunsun. */
              <KaydedilenYanAyrintiliIlanlar
                key={`${slug}-${sayfa}`}
                ilanlar={bu}
                onNavigate={onNavigate}
                ogrenciId={ogrenciId}
                onGirisGerekli={onGirisGerekli}
              >
                <div className="mt-5 space-y-5">{listeAlti}</div>
              </KaydedilenYanAyrintiliIlanlar>
            ) : (
              <>
                <ul className="space-y-1.5 sm:space-y-3">
                  {bu.map((ilan) => (
                    <SadeIlanKarti key={ilan.id} ilan={ilan} onNavigate={onNavigate} />
                  ))}
                </ul>
                {listeAlti}
              </>
            )}
          </>
        )}
      </div>
    </SayfaKabugu>
  );
};
