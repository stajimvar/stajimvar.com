import React from 'react';
import { Flag, MessageSquareQuote, PenLine, ShieldCheck, Star, Trash2 } from 'lucide-react';
import {
  benimDeneyimim, deneyimHatalari, deneyimKaydet, deneyimleriGetir, deneyimSikayetEt, deneyimSil, ILISKI_ETIKETI,
  SIKAYET_NEDENLERI, type BenimDeneyimim, type DeneyimGirdisi, type DeneyimIliskisi, type DeneyimOzeti,
  type SikayetNedeni, type YayindakiDeneyim,
} from '../../lib/sirket-deneyimleri';

/**
 * ÇALIŞAN DENEYİMLERİ SEKMESİ (20270212010000)
 *
 * - Yayında yalnız yönetici onayından geçmiş deneyimler; isim YOK.
 * - Ortalama ve adet yalnız yayındakilerden; deneyim yoksa sayı da yok.
 * - Yazabilen: öğrenci hesabı (sunucu da denetliyor). Misafire giriş,
 *   işveren hesabına düğme yok.
 * - Şikâyet: oturum açmış herkes, deneyim başına bir kez.
 */

const LACIVERT = 'text-[#0B1B3F]';
const KART = 'rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
const ODAK = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
const GIRDI = `w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-blue-500 ${ODAK}`;
const TARIH = new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });

const Yildizlar: React.FC<{ puan: number; boyut?: string }> = ({ puan, boyut = 'h-4 w-4' }) => (
  <span className="inline-flex items-center gap-0.5" aria-label={`5 üzerinden ${puan}`} role="img">
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} aria-hidden className={`${boyut} ${i <= Math.round(puan) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'}`} />
    ))}
  </span>
);

const BOS: DeneyimGirdisi = { iliski: 'eski_stajyer', pozisyon: '', yil: '', puan: 0, baslik: '', metin: '', surec: '' };

const Form: React.FC<{
  sirketAdi: string;
  baslangic: DeneyimGirdisi;
  duzenleme: boolean;
  onGonder: (g: DeneyimGirdisi) => Promise<void>;
  onVazgec: () => void;
}> = ({ sirketAdi, baslangic, duzenleme, onGonder, onVazgec }) => {
  const [g, setG] = React.useState<DeneyimGirdisi>(baslangic);
  const [denendi, setDenendi] = React.useState(false);
  const [gonderiliyor, setGonderiliyor] = React.useState(false);
  const [sunucuHatasi, setSunucuHatasi] = React.useState<string | null>(null);
  const hatalar = deneyimHatalari(g);
  const yaz = <K extends keyof DeneyimGirdisi>(k: K) => (v: DeneyimGirdisi[K]) => setG((x) => ({ ...x, [k]: v }));
  const hata = (k: keyof DeneyimGirdisi) =>
    denendi && hatalar[k] ? <p role="alert" className="mt-1 text-sm font-semibold text-rose-700">{hatalar[k]}</p> : null;

  const gonder = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setDenendi(true);
    if (Object.keys(hatalar).length) return;
    setGonderiliyor(true);
    setSunucuHatasi(null);
    try { await onGonder(g); } catch (er) { setSunucuHatasi(er instanceof Error ? er.message : 'Gönderilemedi.'); }
    setGonderiliyor(false);
  };

  return (
    <form onSubmit={gonder} className={`${KART} space-y-5 p-5 sm:p-6`} noValidate>
      <div>
        <h3 className={`text-lg font-extrabold ${LACIVERT}`}>{duzenleme ? 'Deneyimini düzenle' : `${sirketAdi} deneyimini paylaş`}</h3>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-600">
          <ShieldCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          Adın yayınlanmaz. Deneyimin yönetici incelemesinden sonra görünür; kişisel bilgi ve hakaret içeren deneyimler yayınlanmaz.
        </p>
      </div>

      <fieldset>
        <legend className={`mb-2 text-[15px] font-bold ${LACIVERT}`}>Şirketle ilişkin</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(ILISKI_ETIKETI) as DeneyimIliskisi[]).map((k) => (
            <label key={k} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-semibold ${g.iliski === k ? 'border-blue-500 bg-blue-50 text-blue-800' : 'border-slate-300 text-slate-700'}`}>
              <input type="radio" name="iliski" value={k} checked={g.iliski === k} onChange={() => yaz('iliski')(k)} className="h-4 w-4 text-blue-600" />
              {ILISKI_ETIKETI[k]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <label className="block">
          <span className={`mb-1 block text-sm font-bold ${LACIVERT}`}>Pozisyon <span className="font-normal text-slate-500">(isteğe bağlı)</span></span>
          <input value={g.pozisyon} onChange={(e) => yaz('pozisyon')(e.target.value)} maxLength={80} placeholder="Ör. Yazılım stajyeri" className={GIRDI} />
          {hata('pozisyon')}
        </label>
        <label className="block">
          <span className={`mb-1 block text-sm font-bold ${LACIVERT}`}>Yıl <span className="font-normal text-slate-500">(isteğe bağlı)</span></span>
          <input value={g.yil} onChange={(e) => yaz('yil')(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={4} placeholder="2026" className={GIRDI} />
          {hata('yil')}
        </label>
      </div>

      <fieldset>
        <legend className={`mb-1 text-[15px] font-bold ${LACIVERT}`}>Genel puanın</legend>
        <div className="flex gap-1" role="radiogroup" aria-label="Puan">
          {[1, 2, 3, 4, 5].map((i) => (
            <label key={i} className="cursor-pointer p-1">
              <input type="radio" name="puan" value={i} checked={g.puan === i} onChange={() => yaz('puan')(i)} className="peer sr-only" aria-label={`${i} yıldız`} />
              <Star aria-hidden className={`h-8 w-8 rounded peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-blue-600 ${i <= g.puan ? 'fill-amber-400 text-amber-400' : 'fill-slate-100 text-slate-300'}`} />
            </label>
          ))}
        </div>
        {hata('puan')}
      </fieldset>

      <label className="block">
        <span className={`mb-1 block text-sm font-bold ${LACIVERT}`}>Başlık</span>
        <input value={g.baslik} onChange={(e) => yaz('baslik')(e.target.value)} maxLength={100} placeholder="Ör. Gerçek projelerde çalışma fırsatı" className={GIRDI} />
        {hata('baslik')}
      </label>

      <label className="block">
        <span className={`mb-1 flex justify-between text-sm font-bold ${LACIVERT}`}>
          Deneyimin <span className="font-normal text-slate-500">{g.metin.trim().length}/2000</span>
        </span>
        <textarea value={g.metin} onChange={(e) => yaz('metin')(e.target.value)} maxLength={2000} rows={5} placeholder="Neler öğrendin, ekip nasıldı, sana ne kattı?" className={`${GIRDI} py-2`} />
        {hata('metin')}
      </label>

      <label className="block">
        <span className={`mb-1 block text-sm font-bold ${LACIVERT}`}>Staj süreci <span className="font-normal text-slate-500">(isteğe bağlı)</span></span>
        <textarea value={g.surec} onChange={(e) => yaz('surec')(e.target.value)} maxLength={1000} rows={3} placeholder="Başvuru, mülakat, ilk gün, geri bildirim nasıldı?" className={`${GIRDI} py-2`} />
        {hata('surec')}
      </label>

      {sunucuHatasi && <p role="alert" className="text-sm font-semibold text-rose-700">{sunucuHatasi}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={gonderiliyor} className={`inline-flex min-h-11 items-center rounded-xl bg-blue-600 px-5 text-[15px] font-bold text-white hover:bg-blue-700 disabled:opacity-50 ${ODAK}`}>
          {gonderiliyor ? 'Gönderiliyor…' : duzenleme ? 'Değişikliği incelemeye gönder' : 'İncelemeye gönder'}
        </button>
        <button type="button" onClick={onVazgec} className={`inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700 hover:border-slate-400 ${ODAK}`}>
          Vazgeç
        </button>
      </div>
    </form>
  );
};

const DeneyimKarti: React.FC<{
  d: YayindakiDeneyim;
  sikayetEdebilir: boolean;
  onGiris: () => void;
}> = ({ d, sikayetEdebilir, onGiris }) => {
  const [sikayetAcik, setSikayetAcik] = React.useState(false);
  const [neden, setNeden] = React.useState<SikayetNedeni>('yaniltici');
  const [not, setNot] = React.useState('');
  const [sonuc, setSonuc] = React.useState<string | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const meta = [ILISKI_ETIKETI[d.iliski], d.pozisyon, d.yil ? String(d.yil) : null].filter(Boolean).join(' · ');

  const gonder = async () => {
    setHata(null);
    try {
      await deneyimSikayetEt(d.id, neden, not);
      setSonuc('Şikâyetin alındı, yönetici inceleyecek.');
      setSikayetAcik(false);
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Şikâyet gönderilemedi.');
    }
  };

  return (
    <li className={`${KART} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Yildizlar puan={d.puan} />
        <span className="text-sm text-slate-500">{TARIH.format(new Date(d.tarih))}</span>
      </div>
      <h3 className={`mt-2 break-words text-base font-extrabold ${LACIVERT}`}>{d.baslik}</h3>
      <p className="mt-0.5 text-sm text-slate-600">{meta}</p>
      <p className="mt-3 whitespace-pre-line break-words text-[15px] leading-relaxed text-slate-700">{d.metin}</p>
      {d.surec && (
        <div className="mt-3 rounded-xl bg-slate-50 p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Staj süreci</p>
          <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-700">{d.surec}</p>
        </div>
      )}
      <div className="mt-3">
        {sonuc ? (
          <p role="status" className="text-sm font-semibold text-emerald-700">{sonuc}</p>
        ) : sikayetAcik ? (
          <div className="space-y-2 rounded-xl border border-slate-200 p-3">
            <label className="block text-sm font-bold text-slate-800">
              Neden?
              <select value={neden} onChange={(e) => setNeden(e.target.value as SikayetNedeni)} className={`${GIRDI} mt-1`}>
                {SIKAYET_NEDENLERI.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="block text-sm font-bold text-slate-800">
              Açıklama <span className="font-normal text-slate-500">(isteğe bağlı)</span>
              <input value={not} onChange={(e) => setNot(e.target.value)} maxLength={500} className={`${GIRDI} mt-1`} />
            </label>
            {hata && <p role="alert" className="text-sm font-semibold text-rose-700">{hata}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => void gonder()} className={`min-h-11 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white ${ODAK}`}>Şikâyeti gönder</button>
              <button type="button" onClick={() => setSikayetAcik(false)} className={`min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700 ${ODAK}`}>Vazgeç</button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => (sikayetEdebilir ? setSikayetAcik(true) : onGiris())}
            className={`inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-rose-700 ${ODAK}`}
          >
            <Flag aria-hidden className="h-4 w-4" />
            Şikâyet et
          </button>
        )}
      </div>
    </li>
  );
};

export const DeneyimlerSekmesi: React.FC<{
  companyId: string;
  sirketAdi: string;
  /** Oturumdaki kullanıcı; yoksa null. */
  kullaniciId: string | null;
  /** Öğrenci hesabı mı (yazma yalnız öğrenciye). */
  ogrenciMi: boolean;
  onGiris: () => void;
}> = ({ companyId, sirketAdi, kullaniciId, ogrenciMi, onGiris }) => {
  const [veri, setVeri] = React.useState<{ ozet: DeneyimOzeti; deneyimler: YayindakiDeneyim[] } | null>(null);
  const [hata, setHata] = React.useState(false);
  const [benim, setBenim] = React.useState<BenimDeneyimim | null>(null);
  const [formAcik, setFormAcik] = React.useState(false);
  const [bilgi, setBilgi] = React.useState<string | null>(null);
  const [silOnay, setSilOnay] = React.useState(false);

  const yukle = React.useCallback(() => {
    deneyimleriGetir(companyId).then(setVeri).catch(() => setHata(true));
  }, [companyId]);
  React.useEffect(yukle, [yukle]);
  React.useEffect(() => {
    if (!kullaniciId || !ogrenciMi) { setBenim(null); return; }
    benimDeneyimim(companyId, kullaniciId).then(setBenim).catch(() => undefined);
  }, [companyId, kullaniciId, ogrenciMi]);

  const gonder = async (g: DeneyimGirdisi) => {
    await deneyimKaydet(companyId, g, benim?.id ?? null);
    setFormAcik(false);
    setBilgi('Deneyimin incelemeye gönderildi. Onaylanınca bu sayfada isimsiz yayınlanacak.');
    if (kullaniciId) setBenim(await benimDeneyimim(companyId, kullaniciId));
    yukle();
  };

  const sil = async () => {
    if (!benim) return;
    try {
      await deneyimSil(benim.id);
      setBenim(null);
      setSilOnay(false);
      setBilgi('Deneyimin silindi.');
      yukle();
    } catch (e) {
      setBilgi(e instanceof Error ? e.message : 'Deneyim silinemedi.');
    }
  };

  /* İşveren hesabı (oturum var, öğrenci değil) yazamıyor: düğme yok. */
  const yazabilir = !kullaniciId || ogrenciMi;
  const ozet = veri?.ozet;

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6">
      <aside className="space-y-4 self-start lg:sticky lg:top-24">
        <div className={`${KART} p-5`}>
          {ozet && ozet.adet > 0 && ozet.ortalama !== null ? (
            <>
              <p className={`text-4xl font-extrabold ${LACIVERT}`}>{ozet.ortalama.toLocaleString('tr-TR', { minimumFractionDigits: 1 })}</p>
              <div className="mt-1"><Yildizlar puan={ozet.ortalama} boyut="h-5 w-5" /></div>
              <p className="mt-1 text-sm text-slate-600">{ozet.adet} onaylı deneyim</p>
            </>
          ) : (
            <p className={`text-base font-bold ${LACIVERT}`}>Henüz yayınlanmış deneyim yok</p>
          )}
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Deneyimler isimsiz yayınlanır ve her biri yayından önce yönetici tarafından incelenir. Puan yalnız onaylı deneyimlerden hesaplanır.
          </p>
          {yazabilir && !benim && !formAcik && (
            <button
              type="button"
              onClick={() => (kullaniciId ? setFormAcik(true) : onGiris())}
              className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-[15px] font-bold text-white hover:bg-blue-700 ${ODAK}`}
            >
              <PenLine aria-hidden className="h-4 w-4" />
              Deneyimini paylaş
            </button>
          )}
        </div>

        {benim && !formAcik && (
          <div className={`${KART} p-5`}>
            <p className={`text-sm font-bold ${LACIVERT}`}>Senin deneyimin</p>
            <p className={`mt-1 text-sm font-semibold ${benim.durum === 'yayinda' ? 'text-emerald-700' : benim.durum === 'reddedildi' ? 'text-rose-700' : 'text-amber-700'}`}>
              {benim.durum === 'yayinda' ? 'Yayında' : benim.durum === 'reddedildi' ? 'Yayınlanmadı' : 'İnceleniyor'}
            </p>
            {benim.durum === 'reddedildi' && benim.redNotu && <p className="mt-1 text-sm text-slate-700">Gerekçe: {benim.redNotu}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setFormAcik(true)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-sm font-bold text-slate-800 ${ODAK}`}>
                <PenLine aria-hidden className="h-4 w-4" /> Düzenle
              </button>
              {silOnay ? (
                <button type="button" onClick={() => void sil()} className={`min-h-11 rounded-xl bg-rose-600 px-3 text-sm font-bold text-white ${ODAK}`}>Evet, sil</button>
              ) : (
                <button type="button" onClick={() => setSilOnay(true)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-sm font-bold text-slate-800 ${ODAK}`}>
                  <Trash2 aria-hidden className="h-4 w-4" /> Sil
                </button>
              )}
            </div>
          </div>
        )}
      </aside>

      <div className="min-w-0 space-y-4">
        {bilgi && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">{bilgi}</p>}
        {formAcik && (
          <Form
            sirketAdi={sirketAdi}
            baslangic={benim ? { iliski: benim.iliski, pozisyon: benim.pozisyon, yil: benim.yil, puan: benim.puan, baslik: benim.baslik, metin: benim.metin, surec: benim.surec } : BOS}
            duzenleme={Boolean(benim)}
            onGonder={gonder}
            onVazgec={() => setFormAcik(false)}
          />
        )}
        {hata ? (
          <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-700">Deneyimler yüklenemedi.</p>
        ) : veri === null ? (
          <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-slate-100" />)}</div>
        ) : veri.deneyimler.length === 0 ? (
          !formAcik && (
            <div className={`${KART} flex flex-col items-center px-6 py-12 text-center`}>
              <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <MessageSquareQuote className="h-7 w-7" />
              </span>
              <p className={`mt-4 text-base font-bold ${LACIVERT}`}>Bu şirket için henüz paylaşılmış bir deneyim yok</p>
              {yazabilir && <p className="mt-1 text-sm text-slate-600">Burada staj yaptıysan ya da başvurduysan, ilk deneyimi sen paylaşabilirsin.</p>}
            </div>
          )
        ) : (
          <ul className="space-y-3">
            {veri.deneyimler.map((d) => <DeneyimKarti key={d.id} d={d} sikayetEdebilir={Boolean(kullaniciId)} onGiris={onGiris} />)}
          </ul>
        )}
      </div>
    </div>
  );
};
