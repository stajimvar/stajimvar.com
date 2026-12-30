/*
  KAMPÜS ELÇİLERİ (28 Aralık 2026) — /kampus-elcisi
  Metin lib/kampus-elcisi.mjs'te (ön render aynı metni yazıyor).
  Form yalnız öğrenci hesabıyla; kabul edilen elçi kodunu ve sayısını
  burada görüyor.
*/
import React, { useEffect, useState } from 'react';
import { Check, Copy, Megaphone } from 'lucide-react';
import { UYE_GIRISI_ACIK } from '../lib/acik-site.mjs';
import { SayfaKabugu } from './SayfaKabugu';
import { sayfaMetaAyarla } from '../lib/sayfa-meta';
import {
  ELCI_BASLIGI,
  ELCI_BOLUMLERI,
  ELCI_H1,
  ELCI_OZETI,
  ELCI_SSS,
  ELCI_BASVURU_METNI,
  ELCI_EPOSTASI,
  ELCI_YOLU,
  SINIFLAR,
  elciBaglantisi,
} from '../lib/kampus-elcisi.mjs';
import {
  elciBasvurusuGonder,
  elciDurumumuGetir,
  type ElciBasvuruGirdisi,
  type ElciDurumu,
} from '../lib/queries/kampus-elcisi';

const GIRDI =
  'w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200';
const ETIKET = 'block text-sm font-semibold text-gray-800';

const Kopyala: React.FC<{ metin: string }> = ({ metin }) => {
  const [oldu, setOldu] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(metin).then(() => {
          setOldu(true);
          setTimeout(() => setOldu(false), 2000);
        });
      }}
      className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
    >
      {oldu ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      {oldu ? 'Kopyalandı' : 'Bağlantıyı kopyala'}
    </button>
  );
};

const BOS: ElciBasvuruGirdisi = { universite: '', bolum: '', sinif: '', kulupler: '', tanitimPlani: '', sosyalHesap: '' };

const Form: React.FC<{ kullaniciId: string; gonderildi: () => void }> = ({ kullaniciId, gonderildi }) => {
  const [g, setG] = useState<ElciBasvuruGirdisi>(BOS);
  const [hata, setHata] = useState<string | null>(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const ayarla = (k: keyof ElciBasvuruGirdisi) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setG({ ...g, [k]: e.target.value });
  const eksik =
    g.universite.trim().length < 2 || g.bolum.trim().length < 2 || !g.sinif || g.tanitimPlani.trim().length < 30;

  return (
    <form
      className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (eksik) return;
        setGonderiliyor(true);
        setHata(null);
        try {
          await elciBasvurusuGonder(kullaniciId, g);
          gonderildi();
        } catch (h) {
          setHata((h as Error).message);
        } finally {
          setGonderiliyor(false);
        }
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={ETIKET}>
          Üniversite
          <input className={`${GIRDI} mt-1`} maxLength={120} value={g.universite} onChange={ayarla('universite')} required />
        </label>
        <label className={ETIKET}>
          Bölüm
          <input className={`${GIRDI} mt-1`} maxLength={120} value={g.bolum} onChange={ayarla('bolum')} required />
        </label>
      </div>
      <label className={ETIKET}>
        Sınıf
        <select className={`${GIRDI} mt-1`} value={g.sinif} onChange={ayarla('sinif')} required>
          <option value="">Seç</option>
          {SINIFLAR.map(([v, ad]) => (
            <option key={v} value={v}>
              {ad}
            </option>
          ))}
        </select>
      </label>
      <label className={ETIKET}>
        Üyesi olduğun ya da yakın olduğun kulüpler (isteğe bağlı)
        <input className={`${GIRDI} mt-1`} maxLength={500} value={g.kulupler} onChange={ayarla('kulupler')} />
      </label>
      <label className={ETIKET}>
        StajımVar’ı okulunda nasıl tanıtırdın?
        <textarea
          className={`${GIRDI} mt-1 min-h-[7rem]`}
          maxLength={1500}
          value={g.tanitimPlani}
          onChange={ayarla('tanitimPlani')}
          required
        />
        <span className="mt-1 block text-xs font-normal text-gray-500">En az 30 karakter.</span>
      </label>
      <label className={ETIKET}>
        Instagram ya da LinkedIn hesabın (isteğe bağlı)
        <input className={`${GIRDI} mt-1`} maxLength={200} value={g.sosyalHesap} onChange={ayarla('sosyalHesap')} />
      </label>
      {hata && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{hata}</p>}
      <button
        type="submit"
        disabled={eksik || gonderiliyor}
        className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {gonderiliyor ? 'Gönderiliyor…' : 'Başvur'}
      </button>
    </form>
  );
};

const Durum: React.FC<{ d: ElciDurumu }> = ({ d }) => {
  if (d.durum === 'bekliyor') {
    return (
      <p className="rounded-2xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-900">
        Başvurun alındı ve sırada. Sonucu bu sayfada göreceksin.
      </p>
    );
  }
  if (d.durum === 'red') {
    return (
      <div className="space-y-2 rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-800">
        <p>Başvurun bu dönem kabul edilmedi. Bir sonraki dönem yeniden başvurabilirsin.</p>
        {d.kararAciklamasi && <p className="text-gray-600">{d.kararAciklamasi}</p>}
      </div>
    );
  }
  const baglanti = elciBaglantisi(d.davetKodu ?? '');
  return (
    <div className="space-y-3 rounded-2xl border border-green-200 bg-green-50 p-5 text-sm text-green-950">
      <p className="font-bold">StajımVar kampüs elçisisin. Davet kodun: {d.davetKodu}</p>
      {d.kararAciklamasi && <p>{d.kararAciklamasi}</p>}
      <p className="break-all rounded-lg bg-white px-3 py-2 font-mono text-gray-900">{baglanti}</p>
      <Kopyala metin={baglanti} />
      <p>
        Bu ay bağlantınla gelen yeni öğrenci: <strong>{d.buAy}</strong> · Toplam: <strong>{d.toplam}</strong>
      </p>
    </div>
  );
};

export const KampusElcisiSayfasi: React.FC<{
  onBack: () => void;
  kullaniciId: string | null;
  ogrenciMi: boolean;
  onLogin: () => void;
}> = ({ onBack, kullaniciId, ogrenciMi, onLogin }) => {
  useEffect(() => sayfaMetaAyarla({ baslik: ELCI_BASLIGI, aciklama: ELCI_OZETI, yol: ELCI_YOLU }), []);
  const [durum, setDurum] = useState<ElciDurumu | null | 'yukleniyor'>('yukleniyor');
  const [yenile, setYenile] = useState(0);

  useEffect(() => {
    if (!kullaniciId || !ogrenciMi) {
      setDurum(null);
      return;
    }
    let iptal = false;
    setDurum('yukleniyor');
    elciDurumumuGetir()
      .then((d) => !iptal && setDurum(d))
      .catch(() => !iptal && setDurum(null));
    return () => {
      iptal = true;
    };
  }, [kullaniciId, ogrenciMi, yenile]);

  let basvuru: React.ReactNode;
  if (!kullaniciId && !UYE_GIRISI_ACIK) {
    basvuru = (
      <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-800">
        <p>{ELCI_BASVURU_METNI}</p>
        <a
          href={`mailto:${ELCI_EPOSTASI}?subject=${encodeURIComponent('Kampüs elçisi')}`}
          className="inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700"
        >
          {ELCI_EPOSTASI}
        </a>
      </div>
    );
  } else if (!kullaniciId) {
    basvuru = (
      <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-800">
        <p>Başvuru öğrenci hesabınla yapılıyor. Giriş yap ya da ücretsiz hesap aç, form burada açılsın.</p>
        <button
          type="button"
          onClick={onLogin}
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        >
          Giriş yap ya da kaydol
        </button>
      </div>
    );
  } else if (!ogrenciMi) {
    basvuru = <p className="text-sm text-gray-700">Elçilik başvurusu yalnız öğrenci hesaplarıyla yapılabiliyor.</p>;
  } else if (durum === 'yukleniyor') {
    basvuru = <p className="text-sm text-gray-500">Yükleniyor…</p>;
  } else if (durum && durum.durum !== 'red') {
    basvuru = <Durum d={durum} />;
  } else {
    basvuru = (
      <div className="space-y-4">
        {durum && <Durum d={durum} />}
        <Form kullaniciId={kullaniciId} gonderildi={() => setYenile((n) => n + 1)} />
      </div>
    );
  }

  return (
    <SayfaKabugu onBack={onBack} icerikGenisligi="max-w-3xl">
      <article className="space-y-8">
        <header className="space-y-3">
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            <Megaphone className="h-8 w-8 shrink-0 text-blue-600" aria-hidden />
            {ELCI_H1}
          </h1>
          <p className="text-base leading-relaxed text-gray-600 sm:text-lg">{ELCI_OZETI}</p>
        </header>
        {ELCI_BOLUMLERI.map((b) => (
          <section key={b.baslik} className="space-y-2">
            <h2 className="text-xl font-bold text-gray-900">{b.baslik}</h2>
            <ul className="list-disc space-y-1 pl-5 text-gray-700">
              {b.maddeler.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </section>
        ))}
        <section id="basvuru" className="space-y-3">
          <h2 className="text-xl font-bold text-gray-900">Başvuru</h2>
          {basvuru}
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-gray-900">Sık sorulanlar</h2>
          {ELCI_SSS.map(([s, c]) => (
            <div key={s}>
              <h3 className="font-semibold text-gray-900">{s}</h3>
              <p className="text-gray-700">{c}</p>
            </div>
          ))}
        </section>
      </article>
    </SayfaKabugu>
  );
};
