import React from 'react';
import { ExternalLink } from 'lucide-react';
import {
  fetchPanelIlanlari,
  ilanYayindanKaldir,
  type PanelIlani,
  type PanelIlanListesi,
} from '../../lib/queries';
import { basvuruEpostasiGetir, basvuruEpostasiYaz } from '../../lib/basvuru-epostasi';
import { GerekceliKarar } from './GerekceliKarar';
import { sayi } from '../../lib/yonetim-bicim.mjs';
import { BosDurum, Iskelet } from './Grafikler';
import { KM_GIRDI, KmAlan, KmBant, KmDugme, KmKart, KmRozet, KmSayfaBasligi, type KmTon } from './km';

/**
 * İLANLAR
 *
 * DURUM VE KAYNAK AYRI SÜZGEÇ
 * ---------------------------
 * "Yayında" ile "taranan" aynı eksen değil: bir ilan hem yayında hem
 * taranan olabiliyor. Tek bir listeye sıkıştırmak, başvuru
 * alabildiğimiz ilan sayısını olduğundan büyük gösterirdi.
 *
 * SAYIMLAR SÜZGEÇTEN BAĞIMSIZ
 * ---------------------------
 * Süzgeç seçeneklerindeki sayı, o seçeneği seçince kaç satır göreceğini
 * söylüyor. Süzülmüş kümeden saymak, seçili olan dışındaki her sayıyı
 * sıfır gösterirdi ve süzgeç işe yaramaz hâle gelirdi.
 *
 * SAYFALAMA SUNUCUDA
 * ------------------
 * 189 ilanın tamamını indirip tarayıcıda süzmek bugün çalışırdı ama
 * ilan sayısı arttıkça sessizce yavaşlardı.
 */

const DURUMLAR = [
  { deger: null, etiket: 'Tümü' },
  { deger: 'published', etiket: 'Yayında' },
  { deger: 'draft', etiket: 'Taslak' },
  { deger: 'closed', etiket: 'Kapalı' },
  { deger: 'archived', etiket: 'Arşiv' },
];

const KAYNAKLAR = [
  { deger: null, etiket: 'Her kaynak' },
  { deger: 'manual', etiket: 'Elle' },
  { deger: 'scraped', etiket: 'Taranan' },
  { deger: 'employer_posted', etiket: 'Şirket açtı' },
];

const SAYFA = 50;

const DURUM_TONU: Record<string, KmTon> = {
  published: 'iyi',
  draft: 'uyari',
  closed: 'notr',
  archived: 'notr',
};

const DURUM_ADI: Record<string, string> = {
  published: 'yayında',
  draft: 'taslak',
  closed: 'kapalı',
  archived: 'arşiv',
};

const KAYNAK_ADI: Record<string, string> = {
  manual: 'elle',
  scraped: 'taranan',
  employer_posted: 'şirket açtı',
  internal: 'site içi',
};

/**
 * Başvuru e-postası: şirketin gönderdiği adres ilan sayfasında herkese açık
 * görünüyor (20270420010000). Yalnız site içi yöntemli ilanda; dış ilan
 * zaten şirketin sayfasına gidiyor. Boş kaydetmek adresi kaldırıyor.
 */
const BasvuruEpostasi: React.FC<{ ilanId: string }> = ({ ilanId }) => {
  const [deger, setDeger] = React.useState('');
  const [durum, setDurum] = React.useState('');
  const [mesgul, setMesgul] = React.useState(false);
  React.useEffect(() => {
    let iptal = false;
    void basvuruEpostasiGetir(ilanId).then((e) => !iptal && setDeger(e ?? ''));
    return () => {
      iptal = true;
    };
  }, [ilanId]);
  return (
    <form
      className="mt-3 flex flex-wrap items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (mesgul) return;
        setMesgul(true);
        try {
          await basvuruEpostasiYaz(ilanId, deger);
          setDurum(deger.trim() ? 'Kaydedildi, ilanda görünüyor.' : 'Adres kaldırıldı.');
        } catch (hata) {
          setDurum(hata instanceof Error ? hata.message : 'Kaydedilemedi.');
        } finally {
          setMesgul(false);
        }
      }}
    >
      <label className="flex min-w-0 flex-1 basis-56 items-center gap-2 text-[13px] text-[var(--km-ikincil)]">
        Başvuru e-postası
        <input
          type="email"
          value={deger}
          onChange={(e) => {
            setDeger(e.target.value);
            setDurum('');
          }}
          placeholder="ik@sirket.com"
          className={`${KM_GIRDI} min-w-0 flex-1`}
        />
      </label>
      <KmDugme kucuk type="submit" disabled={mesgul}>
        Kaydet
      </KmDugme>
      {durum && (
        <p role="status" className="basis-full text-[12px] text-[var(--km-ikincil)]">
          {durum}
        </p>
      )}
    </form>
  );
};

/*
  YAYINDAN KALDIRMA — yalnız yayındaki ŞİRKET ilanında

  Şirket ilanları otomatik kontrolle yönetici beklemeden yayına çıkıyor
  (20261120010000); acil durumda yöneticinin elinde bir fren olmalı.
  Gerekçe zorunlu ve şirkete aynen gösteriliyor; ikinci adım onay kutusu.
  Taranan ve elle girilen ilanlar bu yolla kaldırılmıyor: sunucudaki
  işlem yalnız şirket ilanını kabul ediyor, olmayan bir eylem çizilmiyor.

  Satır, tablo değil liste: kaldırma formu satırın altında açılıyor ve
  tablo hücresine sığmıyor. Masaüstünde iki sütunlu satır, telefonda
  alt alta.
*/
const Satir: React.FC<{ ilan: PanelIlani; onKaldirildi: (baslik: string) => void }> = ({ ilan, onKaldirildi }) => {
  const [acik, setAcik] = React.useState(false);
  const kaldirilabilir = ilan.durum === 'published' && ilan.kaynak === 'employer_posted';
  return (
    <li className="px-4 py-3.5 sm:px-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between md:gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-snug text-[var(--km-metin)]">{ilan.baslik}</p>
          <p className="mt-0.5 text-[13px] text-[var(--km-ikincil)]">
            {ilan.sirket ?? 'şirket bilinmiyor'}
            {ilan.sehir ? ` · ${ilan.sehir}` : ''}
            {ilan.ulke ? ` · ${ilan.ulke}` : ''}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <KmRozet ton={DURUM_TONU[ilan.durum] ?? 'notr'}>{DURUM_ADI[ilan.durum] ?? ilan.durum}</KmRozet>
            <KmRozet>{KAYNAK_ADI[ilan.kaynak] ?? ilan.kaynak}</KmRozet>
            {ilan.kaynakDurumu === 'erisilemedi' && <KmRozet ton="uyari">bağlantıya erişilemedi</KmRozet>}
            {/*
              Başvuru yolu ETİKET olarak duruyor: "external" olan ilan kariyer
              sayfasına yönlendiriyor ve başvuru kaydı oluşmuyor. Bu ayrım
              olmadan başvuru sayısının neden düşük olduğu anlaşılmaz.
            */}
            {ilan.basvuruYolu === 'external' && <KmRozet>yönlendirme</KmRozet>}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {ilan.adres && (
            <a
              href={ilan.adres}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-[var(--km-vurgu)] hover:bg-[var(--km-vurgu-zemin)] lg:min-h-9"
            >
              Kaynağında aç
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
          )}
          {kaldirilabilir && (
            <KmDugme varyant="tehlike" kucuk onClick={() => setAcik((a) => !a)} aria-expanded={acik}>
              Yayından kaldır
            </KmDugme>
          )}
        </div>
      </div>
      {ilan.durum === 'published' && ilan.basvuruYolu === 'internal' && <BasvuruEpostasi ilanId={ilan.id} />}

      {kaldirilabilir && acik && (
        <GerekceliKarar
          kimlik={`kaldir-${ilan.id}`}
          gonderEtiketi="Yayından kaldır"
          aciklama="İlan öğrencilerden hemen kalkar ve taslağa döner; şirket düzeltip yeniden gönderirse yayın yönetici onayına bağlı olur. Şirket bu metni kendi panelinde, ilanın altında aynen görecek. En az 10 karakter."
          onaySorusu="İlanın şimdi yayından kalkacağını ve gerekçenin şirkete gösterileceğini anladım."
          onGonder={async (g) => {
            await ilanYayindanKaldir(ilan.id, g);
            setAcik(false);
            onKaldirildi(ilan.baslik);
          }}
          onVazgec={() => setAcik(false)}
        />
      )}
    </li>
  );
};

export const IlanlarSayfasi: React.FC = () => {
  const [durum, setDurum] = React.useState<string | null>('published');
  const [kaynak, setKaynak] = React.useState<string | null>(null);
  const [arama, setArama] = React.useState('');
  const [sorgu, setSorgu] = React.useState('');
  const [ofset, setOfset] = React.useState(0);
  const [veri, setVeri] = React.useState<PanelIlanListesi | null>(null);
  const [asama, setAsama] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  /* Yayından kaldırmadan sonra liste sunucudan yeniden okunuyor. */
  const [yenile, setYenile] = React.useState(0);
  const [bilgi, setBilgi] = React.useState<string | null>(null);

  /*
    Arama yazarken her tuşta istek atılmıyor; yarım saniye beklenip
    gönderiliyor. Aksi hâlde "yazılım" yazan biri yedi istek attırırdı.
  */
  React.useEffect(() => {
    const z = window.setTimeout(() => {
      setSorgu(arama.trim());
      setOfset(0);
    }, 500);
    return () => window.clearTimeout(z);
  }, [arama]);

  React.useEffect(() => {
    let iptal = false;
    setAsama('yukleniyor');
    fetchPanelIlanlari({ durum, kaynak, arama: sorgu || null, limit: SAYFA, ofset })
      .then((d) => {
        if (iptal) return;
        setVeri(d);
        setAsama('hazir');
      })
      .catch(() => {
        if (!iptal) setAsama('hata');
      });
    return () => {
      iptal = true;
    };
  }, [durum, kaynak, sorgu, ofset, yenile]);

  const satirlar = veri?.satirlar ?? [];
  const toplam = veri?.toplam ?? 0;
  const sonSayfa = ofset + SAYFA >= toplam;
  const adet = (n: number | undefined) => (n !== undefined ? ` (${sayi(n)})` : '');

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="İlanlar"
        aciklama={
          veri?.durumSayimlari
            ? `${sayi(veri.durumSayimlari.published ?? 0)} yayında · ${sayi(veri.durumSayimlari.draft ?? 0)} taslak · ${sayi(veri.durumSayimlari.closed ?? 0)} kapalı`
            : 'Sitedeki bütün ilanlar'
        }
      />

      {bilgi && <KmBant ton="iyi" rol="status">{bilgi}</KmBant>}

      <KmKart govdeSinifi="">
        <div className="grid grid-cols-2 items-end gap-3 border-b border-[var(--km-kenar)] p-4 sm:px-5 md:flex md:flex-wrap">
          <KmAlan etiket="Ara" className="col-span-2 md:w-72">
            <input
              type="search"
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="İlan, şirket ya da şehir ara"
              aria-label="İlan, şirket ya da şehir ara"
              className={KM_GIRDI}
            />
          </KmAlan>
          <KmAlan etiket="Durum" className="md:w-44">
            <select
              value={durum ?? ''}
              onChange={(e) => { setDurum(e.target.value || null); setOfset(0); }}
              className={KM_GIRDI}
            >
              {DURUMLAR.map((d) => (
                <option key={d.etiket} value={d.deger ?? ''}>
                  {d.etiket}{d.deger ? adet(veri?.durumSayimlari?.[d.deger]) : ''}
                </option>
              ))}
            </select>
          </KmAlan>
          <KmAlan etiket="Kaynak" className="md:w-44">
            <select
              value={kaynak ?? ''}
              onChange={(e) => { setKaynak(e.target.value || null); setOfset(0); }}
              className={KM_GIRDI}
            >
              {KAYNAKLAR.map((k) => (
                <option key={k.etiket} value={k.deger ?? ''}>
                  {k.etiket}{k.deger ? adet(veri?.kaynakSayimlari?.[k.deger]) : ''}
                </option>
              ))}
            </select>
          </KmAlan>
          {asama === 'hazir' && (
            <span className="col-span-2 pb-2.5 text-xs text-[var(--km-soluk)] md:ml-auto">
              {sayi(toplam)} ilan
              {toplam > SAYFA ? ` · ${sayi(ofset + 1)}–${sayi(Math.min(ofset + SAYFA, toplam))} arası` : ''}
            </span>
          )}
        </div>

        {asama === 'yukleniyor' && <div className="p-4"><Iskelet yukseklik="h-40" /></div>}

        {asama === 'hata' && <div className="p-4"><KmBant ton="kritik" rol="alert">İlan listesi yüklenemedi</KmBant></div>}

        {asama === 'hazir' &&
          (satirlar.length ? (
            <ul className="divide-y divide-[var(--km-kenar)]">
              {satirlar.map((i) => (
                <Satir
                  key={i.id}
                  ilan={i}
                  onKaldirildi={(baslik) => {
                    setBilgi(`"${baslik}" yayından kaldırıldı; şirket gerekçeyi panelinde görecek.`);
                    setYenile((n) => n + 1);
                  }}
                />
              ))}
            </ul>
          ) : (
            <div className="p-4"><BosDurum mesaj="Bu süzgeçle ilan yok" /></div>
          ))}

        {asama === 'hazir' && toplam > SAYFA && (
          <div className="flex items-center justify-between gap-2 border-t border-[var(--km-kenar)] p-3 sm:px-5">
            <KmDugme varyant="ikincil" kucuk disabled={ofset === 0} onClick={() => setOfset(Math.max(ofset - SAYFA, 0))}>
              Önceki
            </KmDugme>
            <span className="text-xs tabular-nums text-[var(--km-soluk)]">
              {sayi(ofset + 1)}–{sayi(Math.min(ofset + SAYFA, toplam))} / {sayi(toplam)}
            </span>
            <KmDugme varyant="ikincil" kucuk disabled={sonSayfa} onClick={() => setOfset(ofset + SAYFA)}>
              Sonraki
            </KmDugme>
          </div>
        )}
      </KmKart>
    </div>
  );
};
