import React from 'react';
import { EyeOff, Flag, ImageOff, RotateCcw, X } from 'lucide-react';
import { KM_GIRDI, KmAlan, KmBant, KmBos, KmDugme, KmIskelet, KmKart, KmRozet, KmSayfaBasligi, type KmTon } from './km';
import { SEBEPLER } from '../mesaj/MesajSikayet';
import { tarihSaatMetni } from '../../lib/tarih.mjs';
import {
  HEDEF_ETIKETI,
  KALDIRMA_GEREKCESI_EN_AZ,
  KALDIRMA_GEREKCESI_EN_COK,
  SAYFA_ADEDI,
  SIKAYET_DURUM_ETIKETI,
  kaldirmaGerekcesiGecerli,
  paylasimKaldirmasiniGeriAl,
  paylasimiKaldir,
  sikayetDurumunuDegistir,
  sikayetGorseliIndir,
  sikayetleriGetir,
  type PaylasimOnizleme,
  type Sikayet,
  type SikayetDurumu,
} from '../../lib/queries/sikayet-moderasyonu';

/**
 * ŞİKÂYET MODERASYONU — /yonetim/sikayetler (Y2)
 *
 * Paylaşım, mesaj ve profil şikâyetleri tek kuyrukta. Yetki sunucuda:
 * dört RPC de `is_admin()` istiyor; bu ekran yalnız yöneticiye çiziliyor
 * (App: YENI_PANEL_YOLLARI kapısı). Ekranı açan yönetici değilse liste
 * isteği 42501 döner ve "yetki" cümlesi görünür — boş kuyruk gibi
 * görünmez.
 *
 * Telefonda okunuyor: her bilgi kartın içinde düz metin; ipucu balonu,
 * üstüne gelince beliren düğme yok. Durum süzgeci açılır liste — yatay
 * çip satırı istenmiyor (kullanıcı kuralı) ve beş seçenek 390 pikselde
 * tek satıra sığmayıp kayardı.
 *
 * Paylaşımı kaldırmak yazar dahil herkesten gizliyor ve açık şikâyetleri
 * kapatıyor; bu yüzden gerekçe (5–1000, sunucuyla aynı sınır) ve ayrıca
 * bir onay kutusu istiyor. Geri alma da iki adımlı: yanlış karta basmak
 * tek tıkla bir paylaşımı yeniden yayına sokmasın.
 */

type Suzgec = SikayetDurumu | 'tumu';

const SUZGECLER: { deger: Suzgec; etiket: string }[] = [
  { deger: 'yeni', etiket: 'Yeni' },
  { deger: 'inceleniyor', etiket: 'İnceleniyor' },
  { deger: 'islem_yapildi', etiket: 'İşlem yapıldı' },
  { deger: 'reddedildi', etiket: 'Reddedildi' },
  { deger: 'tumu', etiket: 'Tümü' },
];

const DURUM_TONU: Record<SikayetDurumu, KmTon> = {
  yeni: 'uyari',
  inceleniyor: 'vurgu',
  islem_yapildi: 'iyi',
  reddedildi: 'notr',
};

/* Kullanıcının şikâyet ederken gördüğü etiketlerin aynısı (MesajSikayet). */
const sebepEtiketi = (sebep: string) => SEBEPLER.find((s) => s.deger === sebep)?.etiket ?? sebep;
const zaman = (d: string | null) => (d ? tarihSaatMetni(d) ?? '—' : '—');
const kisi = (kullaniciAdi: string | null, gorunenAd?: string | null) =>
  gorunenAd && kullaniciAdi ? `${gorunenAd} (@${kullaniciAdi})` : gorunenAd ?? (kullaniciAdi ? `@${kullaniciAdi}` : 'Bilinmeyen hesap');

export const SikayetlerSayfasi: React.FC = () => {
  const [suzgec, setSuzgec] = React.useState<Suzgec>('yeni');
  const [liste, setListe] = React.useState<Sikayet[]>([]);
  const [durum, setDurum] = React.useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  const [hata, setHata] = React.useState('');
  const [devamVar, setDevamVar] = React.useState(false);
  const [dahaYukleniyor, setDahaYukleniyor] = React.useState(false);
  const [dahaHatasi, setDahaHatasi] = React.useState('');

  React.useEffect(() => {
    let iptal = false;
    setDurum('yukleniyor');
    setListe([]);
    setDahaHatasi('');
    sikayetleriGetir(suzgec === 'tumu' ? null : suzgec, null)
      .then((s) => {
        if (iptal) return;
        setListe(s);
        setDevamVar(s.length === SAYFA_ADEDI);
        setDurum('hazir');
      })
      .catch((e) => {
        if (iptal) return;
        setHata(e instanceof Error ? e.message : 'Şikâyetler alınamadı.');
        setDurum('hata');
      });
    return () => {
      iptal = true;
    };
  }, [suzgec]);

  const dahaFazla = async () => {
    const son = liste[liste.length - 1];
    if (!son || dahaYukleniyor) return;
    setDahaYukleniyor(true);
    setDahaHatasi('');
    try {
      const yeni = await sikayetleriGetir(suzgec === 'tumu' ? null : suzgec, son.olusturma);
      setListe((l) => [...l, ...yeni.filter((y) => !l.some((x) => x.id === y.id))]);
      setDevamVar(yeni.length === SAYFA_ADEDI);
    } catch (e) {
      setDahaHatasi(e instanceof Error ? e.message : 'Devamı alınamadı.');
    } finally {
      setDahaYukleniyor(false);
    }
  };

  /* Kaldırma ve geri alma aynı paylaşımın bütün şikâyet kartlarını etkiliyor. */
  const guncelle = (id: string, degisim: Partial<Sikayet>) =>
    setListe((l) => l.map((s) => (s.id === id ? { ...s, ...degisim } : s)));
  const paylasimiGuncelle = (postId: string, onizleme: Partial<PaylasimOnizleme>, kapandi?: string) =>
    setListe((l) =>
      l.map((s) => {
        if (s.hedefTur !== 'paylasim' || s.hedefId !== postId) return s;
        const yeni: Sikayet = s.onizleme?.tur === 'paylasim' ? { ...s, onizleme: { ...s.onizleme, ...onizleme } } : s;
        if (kapandi && (s.durum === 'yeni' || s.durum === 'inceleniyor')) {
          return { ...yeni, durum: 'islem_yapildi', incelenme: kapandi };
        }
        return yeni;
      }),
    );

  return (
    <div className="space-y-5">
      <KmSayfaBasligi
        baslik="Şikâyetler"
        aciklama="Paylaşım, mesaj ve profil şikâyetleri, en yenisi üstte. Durumu değiştirebilir, paylaşımı gerekçeyle kaldırabilirsin."
      />

      <div className="max-w-xs">
        <KmAlan etiket="Durum">
          <select value={suzgec} onChange={(e) => setSuzgec(e.target.value as Suzgec)} className={KM_GIRDI}>
            {SUZGECLER.map((s) => (
              <option key={s.deger} value={s.deger}>{s.etiket}</option>
            ))}
          </select>
        </KmAlan>
      </div>

      {durum === 'yukleniyor' && <KmIskelet yukseklik="h-48" />}
      {durum === 'hata' && <KmBant ton="kritik" rol="alert">{hata}</KmBant>}
      {durum === 'hazir' && liste.length === 0 && (
        <KmBos
          ikon={Flag}
          mesaj={suzgec === 'tumu' ? 'Henüz şikâyet yok.' : `"${SUZGECLER.find((s) => s.deger === suzgec)?.etiket}" durumunda şikâyet yok.`}
        />
      )}

      {liste.length > 0 && (
        <ul className="space-y-4">
          {liste.map((s) => (
            <li key={s.id}>
              <SikayetKarti sikayet={s} guncelle={guncelle} paylasimiGuncelle={paylasimiGuncelle} />
            </li>
          ))}
        </ul>
      )}

      {durum === 'hazir' && devamVar && (
        <div className="space-y-2">
          <KmDugme varyant="ikincil" onClick={() => void dahaFazla()} disabled={dahaYukleniyor} aria-busy={dahaYukleniyor}>
            {dahaYukleniyor ? 'Yükleniyor…' : 'Daha fazla'}
          </KmDugme>
          {dahaHatasi && <KmBant ton="kritik" rol="alert">{dahaHatasi}</KmBant>}
        </div>
      )}
    </div>
  );
};

const Satir: React.FC<{ etiket: string; children: React.ReactNode }> = ({ etiket, children }) => (
  <div className="min-w-0">
    <dt className="text-xs text-[var(--km-ikincil)]">{etiket}</dt>
    <dd className="break-words text-sm font-medium text-[var(--km-metin)]">{children}</dd>
  </div>
);

const SikayetKarti: React.FC<{
  sikayet: Sikayet;
  guncelle: (id: string, degisim: Partial<Sikayet>) => void;
  paylasimiGuncelle: (postId: string, onizleme: Partial<PaylasimOnizleme>, kapandi?: string) => void;
}> = ({ sikayet: s, guncelle, paylasimiGuncelle }) => {
  const [not, setNot] = React.useState(s.yoneticiNotu ?? '');
  const [islemde, setIslemde] = React.useState(false);
  const [sonuc, setSonuc] = React.useState<{ ton: 'iyi' | 'kritik'; metin: string } | null>(null);
  const kilit = React.useRef(false);

  const durumDegistir = async (yeni: SikayetDurumu) => {
    if (kilit.current) return;
    kilit.current = true;
    setIslemde(true);
    setSonuc(null);
    /* Not değişmediyse null: sunucu mevcut notu koruyor. Boşaltılmışsa '' notu siliyor. */
    const notDegeri = not.trim() === (s.yoneticiNotu ?? '').trim() ? null : not.trim();
    try {
      const r = await sikayetDurumunuDegistir(s.id, yeni, notDegeri);
      guncelle(s.id, r);
      setNot(r.yoneticiNotu ?? '');
      setSonuc({ ton: 'iyi', metin: `Durum "${SIKAYET_DURUM_ETIKETI[r.durum]}" olarak kaydedildi.` });
    } catch (e) {
      setSonuc({ ton: 'kritik', metin: e instanceof Error ? e.message : 'Kaydedilemedi.' });
    } finally {
      kilit.current = false;
      setIslemde(false);
    }
  };

  const durumlar: { deger: SikayetDurumu; etiket: string }[] = [
    { deger: 'inceleniyor', etiket: 'İnceleniyor' },
    { deger: 'reddedildi', etiket: 'Reddet' },
    { deger: 'islem_yapildi', etiket: 'İşlem yapıldı' },
  ];

  return (
    <KmKart
      baslik={`${HEDEF_ETIKETI[s.hedefTur]} şikâyeti · ${sebepEtiketi(s.sebep)}`}
      aciklama={zaman(s.olusturma)}
      sag={<KmRozet ton={DURUM_TONU[s.durum]}>{SIKAYET_DURUM_ETIKETI[s.durum]}</KmRozet>}
    >
      <div className="space-y-4">
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Satir etiket="Şikâyet eden">{s.sikayetciKullaniciAdi ? `@${s.sikayetciKullaniciAdi}` : 'Sosyal profili yok'}</Satir>
          <Satir etiket="Aynı hedefe">{`${s.ayniHedefSayisi} şikâyet`}</Satir>
          <Satir etiket="Şikâyetçinin açıklaması">{s.aciklama?.trim() || 'Açıklama yazılmamış.'}</Satir>
          <Satir etiket="İnceleme">{s.incelenme ? zaman(s.incelenme) : 'Henüz incelenmedi.'}</Satir>
          {s.yoneticiNotu && <Satir etiket="Yönetici notu">{s.yoneticiNotu}</Satir>}
        </dl>

        <div className="rounded-lg border border-[var(--km-kenar)] bg-[var(--km-yuzey-2)] p-3">
          <p className="mb-2 text-xs font-semibold text-[var(--km-ikincil)]">Şikâyet edilen {HEDEF_ETIKETI[s.hedefTur].toLocaleLowerCase('tr')}</p>
          {!s.onizleme ? (
            <p className="text-sm text-[var(--km-ikincil)]">Hedef artık yok; silinmiş olabilir.</p>
          ) : s.onizleme.tur === 'paylasim' ? (
            <PaylasimOnizlemesi
              postId={s.hedefId}
              o={s.onizleme}
              paylasimiGuncelle={paylasimiGuncelle}
            />
          ) : s.onizleme.tur === 'mesaj' ? (
            <dl className="space-y-2">
              <Satir etiket="Gönderen">{kisi(s.onizleme.gonderenKullaniciAdi, s.onizleme.gonderenGorunenAd)}</Satir>
              <Satir etiket="Gönderildi">{zaman(s.onizleme.gonderildi)}</Satir>
              <Satir etiket="Mesaj">
                <span className="whitespace-pre-wrap">{s.onizleme.metin?.trim() || 'Metin yok.'}</span>
              </Satir>
            </dl>
          ) : (
            <dl className="space-y-2">
              <Satir etiket="Profil">
                {s.onizleme.kullaniciAdi ? (
                  <a
                    href={`/profil/${s.onizleme.kullaniciAdi}`}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-11 items-center text-[var(--km-vurgu)] underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {kisi(s.onizleme.kullaniciAdi, s.onizleme.gorunenAd)}
                  </a>
                ) : (
                  kisi(null, s.onizleme.gorunenAd)
                )}
              </Satir>
            </dl>
          )}
        </div>

        <div className="space-y-2">
          <KmAlan etiket="Yönetici notu (isteğe bağlı; yalnız yöneticiler görür)">
            <textarea
              value={not}
              onChange={(e) => setNot(e.target.value)}
              rows={2}
              maxLength={1000}
              className={`${KM_GIRDI} py-2`}
            />
          </KmAlan>
          <div className="flex flex-wrap gap-2">
            {durumlar
              .filter((d) => d.deger !== s.durum)
              .map((d) => (
                <KmDugme
                  key={d.deger}
                  varyant={d.deger === 'islem_yapildi' ? 'birincil' : 'ikincil'}
                  disabled={islemde}
                  onClick={() => void durumDegistir(d.deger)}
                >
                  {d.etiket}
                </KmDugme>
              ))}
          </div>
          {sonuc && <KmBant ton={sonuc.ton} rol={sonuc.ton === 'kritik' ? 'alert' : 'status'}>{sonuc.metin}</KmBant>}
        </div>
      </div>
    </KmKart>
  );
};

const PaylasimOnizlemesi: React.FC<{
  postId: string;
  o: PaylasimOnizleme;
  paylasimiGuncelle: (postId: string, onizleme: Partial<PaylasimOnizleme>, kapandi?: string) => void;
}> = ({ postId, o, paylasimiGuncelle }) => {
  const [buyuk, setBuyuk] = React.useState<number | null>(null);
  const [adim, setAdim] = React.useState<'yok' | 'kaldir' | 'geriAl'>('yok');
  const [gerekce, setGerekce] = React.useState('');
  const [onay, setOnay] = React.useState(false);
  const [islemde, setIslemde] = React.useState(false);
  const [sonuc, setSonuc] = React.useState<{ ton: 'iyi' | 'kritik'; metin: string } | null>(null);
  const kilit = React.useRef(false);
  const gerekceUzunlugu = gerekce.trim().length;
  const kaldirHazir = kaldirmaGerekcesiGecerli(gerekce) && onay;

  const calistir = async (is: () => Promise<string>) => {
    if (kilit.current) return;
    kilit.current = true;
    setIslemde(true);
    setSonuc(null);
    try {
      const metin = await is();
      setSonuc({ ton: 'iyi', metin });
      setAdim('yok');
      setGerekce('');
      setOnay(false);
    } catch (e) {
      setSonuc({ ton: 'kritik', metin: e instanceof Error ? e.message : 'İşlem uygulanamadı.' });
    } finally {
      kilit.current = false;
      setIslemde(false);
    }
  };

  const kaldir = () =>
    calistir(async () => {
      const g = gerekce.trim();
      const r = await paylasimiKaldir(postId, g);
      paylasimiGuncelle(postId, { kaldirildi: r.kaldirildi, kaldirmaGerekcesi: g }, r.kaldirildi);
      return r.kapatilanSikayet > 0
        ? `Paylaşım kaldırıldı; ${r.kapatilanSikayet} açık şikâyet "İşlem yapıldı" oldu.`
        : 'Paylaşım kaldırıldı.';
    });

  const geriAl = () =>
    calistir(async () => {
      const kaldirilmisti = await paylasimKaldirmasiniGeriAl(postId);
      paylasimiGuncelle(postId, { kaldirildi: null, kaldirmaGerekcesi: null });
      return kaldirilmisti
        ? 'Kaldırma geri alındı; şikâyet durumları değişmedi.'
        : 'Paylaşım zaten kaldırılmış değildi.';
    });

  return (
    <div className="space-y-3">
      <dl className="space-y-2">
        <Satir etiket="Yazar">{kisi(o.yazarKullaniciAdi, o.yazarGorunenAd)}</Satir>
        <Satir etiket="Açıklama">
          <span className="whitespace-pre-wrap">{o.aciklama?.trim() || 'Açıklama yok.'}</span>
        </Satir>
        {o.arsivlendi && <Satir etiket="Yazar arşivledi">{zaman(o.arsivlendi)}</Satir>}
      </dl>

      {o.medya.length > 0 ? (
        <div>
          <ul className="flex flex-wrap gap-2">
            {o.medya.map((yol, i) => (
              <li key={yol}>
                <button
                  type="button"
                  onClick={() => setBuyuk(buyuk === i ? null : i)}
                  aria-pressed={buyuk === i}
                  aria-label={`Görsel ${i + 1} / ${o.medya.length}, büyüt`}
                  className="block h-20 w-20 cursor-pointer overflow-hidden rounded-lg border border-[var(--km-kenar)] bg-[var(--km-yuzey)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <SikayetGorseli yol={yol} alt="" className="h-full w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
          {buyuk !== null && o.medya[buyuk] && (
            <div className="mt-2 space-y-2">
              <SikayetGorseli
                yol={o.medya[buyuk]}
                alt={`Şikâyet edilen paylaşımın ${buyuk + 1}. görseli`}
                className="max-h-[70vh] w-full rounded-lg object-contain"
              />
              <KmDugme varyant="ikincil" ikon={X} onClick={() => setBuyuk(null)}>
                Büyük görseli kapat
              </KmDugme>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-[var(--km-ikincil)]">Paylaşımda görsel yok.</p>
      )}

      {o.kaldirildi ? (
        <KmBant ton="uyari" ikon={EyeOff}>
          <p>Yönetici kaldırdı: {zaman(o.kaldirildi)}</p>
          <p className="mt-1 font-normal">Gerekçe: {o.kaldirmaGerekcesi ?? '—'}</p>
        </KmBant>
      ) : null}

      {adim === 'yok' && (
        o.kaldirildi ? (
          <KmDugme varyant="ikincil" ikon={RotateCcw} disabled={islemde} onClick={() => setAdim('geriAl')}>
            Geri al
          </KmDugme>
        ) : (
          <KmDugme varyant="tehlike" ikon={EyeOff} disabled={islemde} onClick={() => setAdim('kaldir')}>
            Paylaşımı kaldır
          </KmDugme>
        )
      )}

      {adim === 'kaldir' && (
        <div className="space-y-2 rounded-lg border border-[var(--km-kenar)] bg-[var(--km-yuzey)] p-3">
          <KmAlan etiket="Kaldırma gerekçesi (yalnız yöneticiler görür)">
            <textarea
              value={gerekce}
              onChange={(e) => setGerekce(e.target.value)}
              rows={3}
              maxLength={KALDIRMA_GEREKCESI_EN_COK}
              className={`${KM_GIRDI} py-2`}
            />
          </KmAlan>
          <p className={`text-xs tabular-nums ${gerekceUzunlugu >= KALDIRMA_GEREKCESI_EN_AZ ? 'text-[var(--km-ikincil)]' : 'text-[var(--km-uyari)]'}`}>
            {gerekceUzunlugu} karakter · en az {KALDIRMA_GEREKCESI_EN_AZ}
          </p>
          <label className="flex min-h-11 cursor-pointer items-start gap-2 text-sm text-[var(--km-metin)]">
            <input type="checkbox" checked={onay} onChange={(e) => setOnay(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-red-600" />
            <span>Paylaşım yazarı dahil herkesten gizlenecek ve bu paylaşımın açık şikâyetleri kapanacak.</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <KmDugme varyant="tehlike" disabled={!kaldirHazir || islemde} aria-busy={islemde} onClick={() => void kaldir()}>
              {islemde ? 'Uygulanıyor…' : 'Kaldırmayı onayla'}
            </KmDugme>
            <KmDugme varyant="ikincil" disabled={islemde} onClick={() => setAdim('yok')}>
              Vazgeç
            </KmDugme>
          </div>
        </div>
      )}

      {adim === 'geriAl' && (
        <div className="space-y-2 rounded-lg border border-[var(--km-kenar)] bg-[var(--km-yuzey)] p-3">
          <p className="text-sm text-[var(--km-metin)]">
            Paylaşım yeniden görünür olacak. Şikâyet durumları değişmez; gerekirse ayrıca açarsın.
          </p>
          <div className="flex flex-wrap gap-2">
            <KmDugme varyant="birincil" ikon={RotateCcw} disabled={islemde} aria-busy={islemde} onClick={() => void geriAl()}>
              {islemde ? 'Uygulanıyor…' : 'Geri almayı onayla'}
            </KmDugme>
            <KmDugme varyant="ikincil" disabled={islemde} onClick={() => setAdim('yok')}>
              Vazgeç
            </KmDugme>
          </div>
        </div>
      )}

      {sonuc && <KmBant ton={sonuc.ton} rol={sonuc.ton === 'kritik' ? 'alert' : 'status'}>{sonuc.metin}</KmBant>}
    </div>
  );
};

/**
 * Özel kovadan oturumla inen görsel. Nesne adresi sökülünce bırakılıyor;
 * bırakılmasaydı uzun bir kuyrukta her açılan görsel bellekte kalırdı.
 */
const SikayetGorseli: React.FC<{ yol: string; alt: string; className: string }> = ({ yol, alt, className }) => {
  const [adres, setAdres] = React.useState<string | null>(null);
  const [durum, setDurum] = React.useState<'yukleniyor' | 'hazir' | 'yok'>('yukleniyor');

  React.useEffect(() => {
    let iptal = false;
    let nesneAdresi: string | null = null;
    setDurum('yukleniyor');
    sikayetGorseliIndir(yol)
      .then((blob) => {
        if (iptal) return;
        if (!blob) {
          setDurum('yok');
          return;
        }
        nesneAdresi = URL.createObjectURL(blob);
        setAdres(nesneAdresi);
        setDurum('hazir');
      })
      .catch(() => {
        if (!iptal) setDurum('yok');
      });
    return () => {
      iptal = true;
      if (nesneAdresi) URL.revokeObjectURL(nesneAdresi);
    };
  }, [yol]);

  if (durum === 'yukleniyor') return <span role="status" aria-label="Görsel yükleniyor" className="block h-full min-h-20 w-full animate-pulse bg-[var(--km-yuzey-2)]" />;
  if (durum === 'yok' || !adres) {
    return (
      <span className="flex h-full min-h-20 w-full flex-col items-center justify-center gap-1 p-1 text-center text-[11px] text-[var(--km-ikincil)]">
        <ImageOff aria-hidden className="h-4 w-4" />
        Görsel açılamadı
      </span>
    );
  }
  return <img src={adres} alt={alt} className={className} />;
};
