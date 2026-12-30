import { UYE_GIRISI_ACIK } from '../lib/acik-site.mjs';
import React from 'react';
import { BookmarkPlus, Check, ChevronRight } from 'lucide-react';
import {
  aramayiKaydet,
  fetchEslesmeIcinIlanlar,
  tabanKayitlariniYaz,
} from '../lib/queries';
import {
  FILTRE_SURUMU,
  KAYDEDILMEYEN_FILTRELER,
  RIZA_METNI,
  RIZA_METNI_SURUMU,
  aramaEslesiyorMu,
  filtreBosMu,
  filtreleriDogrula,
  ilaniNormalize,
} from '../lib/kayitli-arama.mjs';

/**
 * "BU ARAMAYI KAYDET"
 *
 * Yalnız filtre uygulanmışken görünüyor: boş bir aramayı kaydetmek
 * "bütün ilanlar" demek ve her gün her ilanı e-postalamak olurdu.
 *
 * E-POSTA VARSAYILAN KAPALI. Açılırsa rıza metni AÇIK biçimde
 * gösteriliyor ve sürümü kaydediliyor.
 *
 * İLK KAYITTA GEÇMİŞ GÖNDERİLMİYOR
 * --------------------------------
 * Kaydettiği anda eşleşen ilanlar TABAN olarak işaretleniyor
 * (`reason='baseline'`). Bu kayıtlar "gönderilmiş e-posta" sayılmıyor;
 * yalnız aday listesinin dışında kalıyorlar. Böylece ilk özet
 * geçmişin tamamını değil, bundan sonra gelenleri gönderiyor.
 */

/**
 * KAYDEDİLEN FİLTRELERİN OKUNABİLİR LİSTESİ
 *
 * Kullanıcı neyin kaydedildiğini görmeden kaydetmesin: ekranda beş
 * filtre uygulanmışken üçünün kaydedildiğini fark etmemek, e-postanın
 * beklediğinden farklı sonuç göndermesi demek.
 */
export function kaydedilenler(filtreler: unknown): string[] {
  const f = filtreleriDogrula(filtreler);
  const liste: string[] = [];
  if (f.q) liste.push(`Arama: “${f.q}”`);
  if (f.country === 'remote') liste.push('Uzaktan (Remote)');
  else if (f.country !== 'all') liste.push(`Ülke: ${f.country === 'TR' ? 'Türkiye' : f.country}`);
  if (f.bolge) liste.push('Yurt dışındaki ilanlar');
  if (f.city !== 'all') liste.push(`Şehir: ${f.city}`);
  if (f.workTypes.length) liste.push(`Çalışma biçimi: ${f.workTypes.join(', ')}`);
  if (f.companies.length) liste.push(`Şirket: ${f.companies.join(', ')}`);
  if (f.postedWithinDays !== null) liste.push(`Son ${f.postedWithinDays} günde eklenen`);
  if (f.departments.length) liste.push(`Bölüm: ${f.departments.join(', ')}`);
  if (f.pay === 'paid') liste.push('Ücretli');
  if (f.pay === 'unpaid') liste.push('Ücretsiz');
  if (f.mandatory) liste.push('Zorunlu staj kabul ediliyor');
  if (f.voluntary) liste.push('Gönüllü staj kabul ediliyor');
  return liste;
}

interface AramayiKaydetProps {
  /** Listede o an uygulanmış filtreler (kanonik sözleşme). */
  filtreler: Record<string, unknown>;
  studentId: string | null;
  onToast: (mesaj: string) => void;
  /** Giriş yoksa çağrılıyor: kapı burada değil, çağıranda. */
  onGirisGerekli: () => void;
  /** Masaüstünde vurgusuz düğme (/staj-ilanlari panelinin altı); telefonda fark yok. */
  sade?: boolean;
  /** Liste başlığındaki hap ("N ilan" satırı, /staj-ilanlari geniş ekran). */
  hap?: boolean;
  /** Şu an seçili olan ama kayıtlı aramanın taşıyamadığı süzgeçlerin adları. */
  kaydedilemeyen?: readonly string[];
  /** Verilirse kaydın ardından Ayarlar'daki listeye bağlantı çiziliyor. */
  onNavigate?: (yol: string) => void;
}

const KAYITLILAR_YOLU = '/ayarlar/bildirimler';

export const AramayiKaydet: React.FC<AramayiKaydetProps> = ({
  filtreler,
  studentId,
  onToast,
  onGirisGerekli,
  sade = false,
  hap = false,
  kaydedilemeyen = [],
  onNavigate,
}) => {
  const adKimligi = React.useId();
  /* Kaydedilen süzgeçlerin imzası: süzgeç değişince "Kaydedildi" kalkıyor. */
  const imza = JSON.stringify([filtreleriDogrula(filtreler), kaydedilemeyen]);
  const [kaydedilenImza, setKaydedilenImza] = React.useState<string | null>(null);
  const [acik, setAcik] = React.useState(false);
  const [ad, setAd] = React.useState('');
  /* VARSAYILAN KAPALI. */
  const [eposta, setEposta] = React.useState(false);
  const [kaydediliyor, setKaydediliyor] = React.useState(false);

  /* Arama özeti hesaba ve e-postaya bağlı; üye girişi kapalıyken çizilmiyor. */
  if (!UYE_GIRISI_ACIK && !studentId) return null;
  /* Filtre yoksa işlem hiç çizilmiyor. */
  if (filtreBosMu(filtreler) && !(hap && kaydedilemeyen.length > 0)) return null;

  const kaydet = async () => {
    if (!studentId) {
      onGirisGerekli();
      return;
    }
    setKaydediliyor(true);
    try {
      const dogrulanmis = filtreleriDogrula(filtreler);
      const arama = await aramayiKaydet({
        studentId,
        name: ad,
        filters: dogrulanmis,
        filtersVersion: FILTRE_SURUMU,
        emailEnabled: eposta,
        consentTextVersion: RIZA_METNI_SURUMU,
      });

      /*
        TABAN: aynı kanonik eşleşme fonksiyonu kullanılıyor — işçi ile
        aynı sonucu vermesi böyle garanti ediliyor.
      */
      try {
        const ilanlar = await fetchEslesmeIcinIlanlar();
        const eslesenler = ilanlar
          .filter((i) => aramaEslesiyorMu(ilaniNormalize(i), dogrulanmis))
          .map((i) => String(i.id));
        const yazilan = await tabanKayitlariniYaz(arama.id, eslesenler);
        onToast(
          eposta
            ? `Arama kaydedildi. Bugünkü ${yazilan} ilan taban sayıldı; yarından itibaren yeni eşleşmeleri e-postayla alacaksın.`
            : 'Arama kaydedildi. Günlük özet kapalı; ayarlardan açabilirsin.'
        );
      } catch {
        /*
          TABAN YAZILAMAZSA ARAMA YİNE KAYITLI

          Kullanıcı aramasını kaybetmesin. Ama bu durumda ilk özet
          geçmişi de içerebilir; mesaj bunu saklamıyor.
        */
        onToast('Arama kaydedildi. Taban işaretlenemedi; ilk özet eski ilanları da içerebilir.');
      }

      setKaydedilenImza(imza);
      setAcik(false);
      setAd('');
      setEposta(false);
    } catch (hata) {
      onToast(hata instanceof Error ? hata.message : 'Arama kaydedilemedi.');
    } finally {
      setKaydediliyor(false);
    }
  };

  /* Yalnız ülke seçiliyse kaydedilecek bir arama yok: süzgeçlerin hepsi dışarıda kalırdı. */
  const kaydedilecekVar = kaydedilenler({ ...filtreler, country: 'all' }).length > 0 || Boolean(filtreleriDogrula(filtreler).bolge);
  const bosKayit = !kaydedilecekVar && kaydedilemeyen.length > 0;

  if (kaydedilenImza === imza) {
    return (
      <p role="status" className="inline-flex min-h-11 flex-wrap items-center gap-x-2 text-[13px] font-semibold text-emerald-800">
        <span className="inline-flex items-center gap-1">
          <Check aria-hidden className="h-4 w-4" /> Kaydedildi
        </span>
        {onNavigate && (
          <a
            href={KAYITLILAR_YOLU}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              onNavigate(KAYITLILAR_YOLU);
            }}
            className="inline-flex min-h-11 items-center rounded-sm text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Aramalarım
          </a>
        )}
      </p>
    );
  }

  if (!acik) {
    return (
      <button
        type="button"
        /* Misafir formu doldurup sonra geri çevrilmiyor: önce giriş. */
        onClick={() => (studentId ? setAcik(true) : onGirisGerekli())}
        /*
          MASAÜSTÜ (10 Ekim 2026, referans tasarım): tam genişlik, açık mavi
          zemin, ince mavi kenarlık ve sağda ok. Telefonda düğme olduğu gibi
          — bütün yeni sınıflar `lg:` önekli.
        */
        className={hap ? 'inline-flex min-h-11 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-blue-300 bg-white px-3 text-[13px] font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600' : `inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-sm font-bold text-gray-700 hover:bg-gray-50 cursor-pointer ${
          sade
            ? 'lg:border-transparent lg:px-2 lg:font-semibold lg:text-gray-600'
            : 'lg:flex lg:w-full lg:min-h-12 lg:gap-2 lg:border-blue-200 lg:bg-blue-50/60 lg:px-3 lg:text-gray-900 xl:gap-2.5 xl:px-4 lg:hover:bg-blue-50'
        }`}
      >
        <BookmarkPlus className={sade || hap ? 'h-4 w-4' : 'h-4 w-4 lg:h-5 lg:w-5 lg:text-blue-600'} aria-hidden="true" />
        Bu aramayı kaydet
        {!sade && !hap && <ChevronRight className="ml-auto hidden h-4 w-4 shrink-0 text-blue-600 xl:block" aria-hidden="true" />}
      </button>
    );
  }

  return (
    <div className="w-full space-y-3 rounded-2xl border border-gray-200 bg-white p-4">
      {/*
        NE KAYDEDİLİYOR, NE KAYDEDİLMİYOR — AÇIKÇA

        Aktif bir filtrenin sessizce yok sayılması, kullanıcının
        kaydettiğini sandığı aramadan farklı bir e-posta almasıydı.
        Dışarıda kalanlar da yazılıyor: ikisi sunum kararı (uyum eşiği,
        görünüm sekmesi), biri listeye özel bir kova (şehirde "diğer").
      */}
      <div className="rounded-xl bg-gray-50 p-3">
        {!bosKayit && (
          <>
            <p className="text-[13px] font-bold text-gray-700">
              Kaydedilecek filtreler
            </p>
            <ul className="mb-2 mt-1 space-y-0.5 text-[13px] text-gray-800">
              {kaydedilenler(filtreler).map((satir) => (
                <li key={satir} className="break-words">
                  · {satir}
                </li>
              ))}
            </ul>
          </>
        )}
        {kaydedilemeyen.length > 0 ? (
          <p className="text-[13px] font-semibold leading-relaxed text-amber-800">
            Seçili ama kaydedilemeyen: {kaydedilemeyen.join(', ')}.{' '}
            {bosKayit
              ? 'Geriye kaydedilecek bir filtre kalmıyor; önce şehir, bölüm ya da arama metni gibi bir filtre ekle.'
              : 'Kayıtlı arama bunlara bakmaz, bu yüzden daha çok ilan gösterir.'}
          </p>
        ) : (
          <p className="text-[13px] leading-relaxed text-gray-600">
            Kaydedilmeyenler: {KAYDEDILMEYEN_FILTRELER.join(', ')}. Bunlar listeyi nasıl
            sıraladığını/gösterdiğini belirliyor, hangi ilanların uyduğunu değil.
          </p>
        )}
      </div>

      <label className="block text-sm font-semibold text-gray-800" htmlFor={adKimligi}>
        Aramaya bir ad ver <span className="font-normal text-gray-600">(isteğe bağlı)</span>
      </label>
      <input
        id={adKimligi}
        value={ad}
        onChange={(o) => setAd(o.target.value)}
        placeholder="Örn. İstanbul yazılım stajı"
        className="w-full min-h-11 rounded-xl border border-gray-200 bg-white px-3 text-[15px] text-gray-900"
      />

      {/*
        RIZA — VARSAYILAN KAPALI, METİN AÇIKÇA YAZILI

        Kutu işaretli gelseydi kullanıcı istemediği bir aboneliği
        farkında olmadan açardı.
      */}
      <label className="flex items-start gap-2.5 text-[13px] leading-relaxed text-gray-700">
        <input
          type="checkbox"
          checked={eposta}
          onChange={(o) => setEposta(o.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300"
        />
        <span>{RIZA_METNI}</span>
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={kaydet}
          disabled={kaydediliyor || bosKayit}
          className="inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
        >
          {kaydediliyor ? 'Kaydediliyor…' : 'Aramayı kaydet'}
        </button>
        <button
          type="button"
          onClick={() => setAcik(false)}
          className="inline-flex min-h-11 items-center rounded-xl border border-gray-200 px-4 text-sm font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          Vazgeç
        </button>
      </div>
    </div>
  );
};
