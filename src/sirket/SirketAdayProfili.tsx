import React from 'react';
import { ArrowLeft, CalendarCheck, ExternalLink, FileText, Github, Linkedin, MessageCircle } from 'lucide-react';
import { fetchAdayProfili, type AdayProfili } from '../lib/queries';
import { gorusmeDavetiGonder } from '../lib/queries/mesajlasma';
import { SosyalHata } from '../lib/queries/sosyal';
import { isOzeti, stajOzeti } from '../lib/arayis-tercihleri.mjs';
import type { AdayIlani } from './SirketAdaylar';
import { ProfilFotografi } from '../components/sosyal/ProfilFotografi';
import { guvenliDisAdres } from '../lib/guvenli-url.mjs';
import { ALAN, IKINCIL_DUGME, SIRKET_KENAR, SIRKET_METIN, SIRKET_METIN_IKINCIL, alanStil, ikincilStil } from './renk';

/**
 * ADAY PROFİLİ — işverenin gördüğü tek öğrenci sayfası.
 *
 * NE GÖSTERİLİYOR, NE GÖSTERİLMİYOR
 * ---------------------------------
 * Alanlar sunucuda tek tek sayılıyor (`aday_profili` RPC) ve öğrencinin
 * anahtarındaki rıza metniyle birebir aynı. Telefon, not ortalaması, CV
 * dosyasının kendisi ve çalışma tercihleri KASITLI olarak yok — o metin
 * bunları saymıyor.
 *
 * 12 Aralık 2026 (20270310010000): öğrencinin isteğe bağlı staj/iş
 * tercihleri de görünüyor — rıza metnine eklendikten sonra. Sunucu
 * kapalı arayışın tercihini göndermiyor.
 *
 * GÖRÜŞME DAVETİ: şirket yayındaki ilanlarından birini seçip davet
 * gönderiyor. Davet bir MESAJ (yeni tablo yok): `mesaj_gonder`
 * kurallarından geçiyor, öğrenci Mesajlar'da kabul ya da reddediyor.
 *
 * Boş alan boş kalıyor: "Belirtilmemiş" gibi bir yer tutucu yazılmıyor.
 * Öğrenci bir alanı doldurmadıysa orada bir şey olduğunu ima etmek
 * yanlış olurdu.
 *
 * ARAYIŞI KAPALI ÖĞRENCİ AÇILMIYOR
 * --------------------------------
 * Sunucu, anahtarı kapalı öğrenci için satır döndürmüyor. Kimliği bilen
 * bir şirket, öğrenci listeden düştükten sonra profili açamıyor.
 */

const KART = 'rounded-2xl border bg-white p-4';

function tarihYaz(deger: string | null): string {
  if (!deger) return '';
  return new Date(deger).toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

const Bolum: React.FC<{ baslik: string; children: React.ReactNode }> = ({ baslik, children }) => (
  <section className={KART} style={{ borderColor: SIRKET_KENAR }}>
    <h2 className="text-sm font-extrabold" style={{ color: SIRKET_METIN }}>
      {baslik}
    </h2>
    <div className="mt-2">{children}</div>
  </section>
);

const Etiketler: React.FC<{ liste: string[] }> = ({ liste }) => (
  <div className="flex flex-wrap gap-1.5">
    {liste.map((x) => (
      <span
        key={x}
        className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700"
      >
        {x}
      </span>
    ))}
  </div>
);

/**
 * Dış bağlantı — ADRES BURADA SÜZÜLÜYOR.
 *
 * Buradaki adreslerin hepsini ÖĞRENCİ giriyor (portföy, LinkedIn, proje
 * adresi). Ham değeri `href`'e koymak, `javascript:` yazan bir öğrencinin
 * kodunu tıklayan İŞVERENİN oturumunda çalıştırmak demekti.
 *
 * `guvenliDisAdres` yalnız mutlak HTTPS adrese izin veriyor; kimlik gömülü
 * adresleri ("https://kullanici@site") ve yerel/özel ağ adreslerini de
 * eliyor. Süzgeçten geçmeyen adres için bağlantı HİÇ çizilmiyor —
 * tıklanamayan bir bağlantı göstermek, orada bir şey olduğunu ima ederdi.
 */
const DisBaglanti: React.FC<{ adres: string; etiket: string; ikon: React.ReactNode }> = ({
  adres,
  etiket,
  ikon,
}) => {
  const guvenli = guvenliDisAdres(adres);
  if (!guvenli) return null;
  return (
  <a
    href={guvenli}
    target="_blank"
    rel="noopener noreferrer nofollow"
    className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
  >
    {ikon}
    {etiket}
    <ExternalLink aria-hidden className="h-3.5 w-3.5" />
    <span className="sr-only">(yeni sekmede açılır)</span>
  </a>
  );
};

/*
  GÖRÜŞME DAVETİ FORMU

  İlan seçimi zorunlu (davet bir ilana bağlı), not isteğe bağlı. Gönderim
  sonrası şirket sohbete yönlendirilebiliyor; davet orada "Yanıt
  bekleniyor" olarak duruyor ve öğrencinin yanıtı bildirimle geliyor.
*/
const DavetFormu: React.FC<{
  adayId: string;
  kullaniciAdi: string | null;
  ilanlar: AdayIlani[];
  onNavigate: (yol: string) => void;
}> = ({ adayId, kullaniciAdi, ilanlar, onNavigate }) => {
  const [acik, setAcik] = React.useState(false);
  const [ilanId, setIlanId] = React.useState('');
  const [not, setNot] = React.useState('');
  const [durum, setDurum] = React.useState<'bos' | 'gonderiliyor' | 'gonderildi'>('bos');
  const [hata, setHata] = React.useState<string | null>(null);

  if (ilanlar.length === 0) {
    return (
      <p className="mt-3 text-[13px] leading-relaxed" style={{ color: SIRKET_METIN_IKINCIL }}>
        Görüşme daveti göndermek için yayında bir ilanın olmalı.
      </p>
    );
  }

  if (!acik) {
    return (
      <button
        type="button"
        onClick={() => setAcik(true)}
        className={`${IKINCIL_DUGME} mt-2 w-full gap-1.5 bg-white px-4 sm:w-auto`}
        style={ikincilStil}
      >
        <CalendarCheck aria-hidden className="h-4 w-4" />
        Görüşme daveti gönder
      </button>
    );
  }

  if (durum === 'gonderildi') {
    return (
      <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3" role="status">
        <p className="text-sm font-semibold text-gray-900">Davet gönderildi.</p>
        <p className="mt-0.5 text-[13px] text-gray-700">
          Aday Mesajlar’da kabul ya da reddedebilir; yanıtı bildirim olarak gelir.
        </p>
        {kullaniciAdi && (
          <button
            type="button"
            onClick={() => onNavigate(`/mesajlar/${encodeURIComponent(kullaniciAdi)}`)}
            className="mt-2 inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-blue-700 hover:underline"
          >
            Sohbete git
          </button>
        )}
      </div>
    );
  }

  const gonder = async () => {
    if (!ilanId) {
      setHata('Önce bir ilan seç.');
      return;
    }
    setDurum('gonderiliyor');
    setHata(null);
    try {
      await gorusmeDavetiGonder(adayId, ilanId, not);
      setDurum('gonderildi');
    } catch (sorun) {
      setHata(sorun instanceof SosyalHata ? sorun.message : 'Davet gönderilemedi. Yeniden deneyebilirsin.');
      setDurum('bos');
    }
  };

  return (
    <div className="mt-3 space-y-3 rounded-xl border p-3" style={{ borderColor: SIRKET_KENAR }}>
      <p className="text-sm font-extrabold" style={{ color: SIRKET_METIN }}>Görüşme daveti</p>
      <label className="block">
        <span className="mb-1 block text-xs font-bold" style={{ color: SIRKET_METIN_IKINCIL }}>İlan</span>
        <select
          value={ilanId}
          onChange={(e) => setIlanId(e.target.value)}
          className={`${ALAN} min-w-0`}
          style={alanStil}
        >
          <option value="">İlan seç</option>
          {ilanlar.map((i) => (
            <option key={i.id} value={i.id}>{i.title}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-bold" style={{ color: SIRKET_METIN_IKINCIL }}>
          Not (isteğe bağlı)
        </span>
        <textarea
          value={not}
          onChange={(e) => setNot(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="Örn. Önümüzdeki hafta 30 dakikalık bir görüntülü görüşme yapmak isteriz."
          className="w-full rounded-xl border px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          style={{ borderColor: SIRKET_KENAR }}
        />
      </label>
      {hata && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {hata}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void gonder()}
          disabled={durum === 'gonderiliyor'}
          className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 sm:flex-none"
        >
          Daveti gönder
        </button>
        <button
          type="button"
          onClick={() => {
            setAcik(false);
            setHata(null);
          }}
          className={`${IKINCIL_DUGME} flex-1 bg-white px-4 sm:flex-none`}
          style={ikincilStil}
        >
          Vazgeç
        </button>
      </div>
      <p className="text-[11px] leading-relaxed" style={{ color: SIRKET_METIN_IKINCIL }}>
        Davet adayın Mesajlar kutusuna mesaj olarak gider; bağlantın değilse mesaj isteği olarak bekler.
      </p>
    </div>
  );
};

export const SirketAdayProfili: React.FC<{
  adayId: string;
  onNavigate: (yol: string) => void;
  /** Şirketin YAYINDAKİ ilanları — görüşme daveti için seçilecek. */
  ilanlar?: AdayIlani[];
}> = ({ adayId, onNavigate, ilanlar = [] }) => {
  const [aday, setAday] = React.useState<AdayProfili | null>(null);
  const [asama, setAsama] = React.useState<'yukleniyor' | 'hazir' | 'yok' | 'hata'>('yukleniyor');

  React.useEffect(() => {
    let iptal = false;
    setAsama('yukleniyor');
    fetchAdayProfili(adayId)
      .then((a) => {
        if (iptal) return;
        /*
          `null` iki şeyi birden anlatıyor: böyle bir öğrenci yok ya da
          arayışını kapatmış. İkisini ayırt edemiyoruz ve etmeye
          çalışmak, kapatmış bir öğrencinin var olduğunu sızdırırdı.
        */
        setAday(a);
        setAsama(a ? 'hazir' : 'yok');
      })
      .catch(() => {
        if (!iptal) setAsama('hata');
      });
    return () => {
      iptal = true;
    };
  }, [adayId]);

  const geri = (
    <button
      type="button"
      onClick={() => onNavigate('/sirket/adaylar')}
      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
    >
      <ArrowLeft aria-hidden className="h-4 w-4" />
      Adaylar
    </button>
  );

  if (asama === 'yukleniyor') {
    return (
      <div className="space-y-3" aria-busy="true">
        {geri}
        <span className="block h-28 w-full animate-pulse rounded-2xl bg-gray-100" />
      </div>
    );
  }

  if (asama === 'hata') {
    return (
      <div className="space-y-3">
        {geri}
        <div className={KART} style={{ borderColor: SIRKET_KENAR }}>
          <p className="font-bold text-rose-800">Profil yüklenemedi</p>
        </div>
      </div>
    );
  }

  if (asama === 'yok' || !aday) {
    return (
      <div className="space-y-3">
        {geri}
        <div className={KART} style={{ borderColor: SIRKET_KENAR }}>
          <p className="font-bold" style={{ color: SIRKET_METIN }}>
            Bu profil görüntülenemiyor
          </p>
          <p className="mt-1 text-sm" style={{ color: SIRKET_METIN_IKINCIL }}>
            Öğrenci arayış anahtarını kapatmış olabilir. Kapatıldığı anda
            listeden ve profilden düşüyor.
          </p>
        </div>
      </div>
    );
  }

  const gecerliGithub =
    aday.github && /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(aday.github.trim())
      ? aday.github.trim()
      : null;
  const roller = aday.hedefRoller ?? [];
  const stajTercih: string[] = aday.stajArayan ? stajOzeti(aday) : [];
  const isTercih: string[] = aday.isArayan ? isOzeti(aday) : [];
  const isPozisyon = aday.isArayan ? aday.isPozisyonlari ?? [] : [];
  const beceriler = aday.beceriler ?? [];
  const baglantilar = [
    aday.portfolyo && { adres: aday.portfolyo, etiket: 'Portföy', ikon: <ExternalLink aria-hidden className="h-4 w-4" /> },
    aday.linkedin && { adres: aday.linkedin, etiket: 'LinkedIn', ikon: <Linkedin aria-hidden className="h-4 w-4" /> },
    /*
      GitHub alanında ADRES değil KULLANICI ADI saklanıyor, ve o da
      öğrencinin yazdığı serbest metin. Adresi kurmadan önce biçimi
      doğrulanıyor: GitHub kullanıcı adları harf, rakam ve tire; en fazla
      39 karakter. Doğrulamadan birleştirmek, alana tam bir adres ya da
      yol parçası yazılmasına açık kapı bırakırdı.
    */
    gecerliGithub && {
      adres: `https://github.com/${gecerliGithub}`,
      etiket: 'GitHub',
      ikon: <Github aria-hidden className="h-4 w-4" />,
    },
  ].filter(Boolean) as { adres: string; etiket: string; ikon: React.ReactNode }[];

  return (
    <div className="space-y-3">
      {geri}

      {/* ---- kimlik ---- */}
      <section className={KART} style={{ borderColor: SIRKET_KENAR }}>
        <div className="flex items-start gap-3">
          <ProfilFotografi
            ad={aday.ad ?? ''}
            yol={aday.avatarYolu}
            className="h-16 w-16 shrink-0 rounded-full sm:h-20 sm:w-20"
          />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-extrabold" style={{ color: SIRKET_METIN }}>
              {aday.ad ?? 'ad girilmemiş'}
            </h1>
            {(aday.okul || aday.bolum) && (
              <p className="mt-0.5 text-sm" style={{ color: SIRKET_METIN_IKINCIL }}>
                {[aday.okul, aday.bolum].filter(Boolean).join(' · ')}
              </p>
            )}
            <p className="mt-0.5 text-[13px] text-gray-500">
              {/* Sınıf olduğu gibi: değer zaten "2. Sınıf" biçiminde. */}
              {[
                aday.sinif,
                aday.sehir,
                aday.mezuniyet ? `${aday.mezuniyet} mezuniyet` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {/* Hangi arayış açık: şirketin aradığıyla eşleşiyor mu. */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {aday.stajArayan && (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                  Staj arıyor
                </span>
              )}
              {aday.isArayan && (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                  İş arıyor
                </span>
              )}
              {aday.cvVar && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                  <FileText aria-hidden className="h-3 w-3" />
                  CV yüklü
                </span>
              )}
            </div>
          </div>
        </div>

        {/*
          SİTE İÇİ MESAJ — eskiden `mailto:` idi.

          Aynı gerekçe aday listesindeki düğmede de yazılı: e-posta
          işvereni siteden çıkarıyor, konuşma dışarıda sürüyor ve iki
          taraf da yazışmayı panelinde göremiyordu.

          Kullanıcı adı yoksa düğme çizilmiyor: adres kurulamaz ve
          çalışmayan bir düğme, olmayan bir yolu varmış gibi gösterirdi.
        */}
        {aday.kullaniciAdi && (
          <button
            type="button"
            onClick={() => onNavigate(`/mesajlar/${encodeURIComponent(aday.kullaniciAdi as string)}`)}
            className="mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 sm:w-auto"
          >
            <MessageCircle aria-hidden className="h-4 w-4" />
            Mesaj gönder
          </button>
        )}
        <DavetFormu adayId={aday.id} kullaniciAdi={aday.kullaniciAdi} ilanlar={ilanlar} onNavigate={onNavigate} />
      </section>

      {/*
        Bundan sonraki her bölüm YALNIZ VERİ VARSA çiziliyor. Boş bir
        "Hakkında" kartı, öğrencinin bir şey yazdığını ama okunamadığını
        düşündürürdü.
      */}
      {aday.tanitim && (
        <Bolum baslik="Hakkında">
          <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700">{aday.tanitim}</p>
        </Bolum>
      )}

      {/* Staj / iş tercihleri — yalnız açık arayışınki ve yalnız doldurulmuşsa. */}
      {(stajTercih.length > 0 || isTercih.length > 0 || isPozisyon.length > 0) && (
        <Bolum baslik="Tercihleri">
          <div className="space-y-2">
            {aday.stajArayan && stajTercih.length > 0 && (
              <div>
                <p className="mb-1 text-xs font-bold text-gray-600">Staj</p>
                <Etiketler liste={stajTercih} />
              </div>
            )}
            {aday.isArayan && (isTercih.length > 0 || isPozisyon.length > 0) && (
              <div>
                <p className="mb-1 text-xs font-bold text-gray-600">İş</p>
                <Etiketler liste={[...isTercih, ...isPozisyon]} />
              </div>
            )}
          </div>
        </Bolum>
      )}

      {roller.length > 0 && (
        <Bolum baslik="Aradığı alanlar">
          <Etiketler liste={roller} />
        </Bolum>
      )}

      {(beceriler.length > 0 || aday.yetkinlikler.length > 0) && (
        <Bolum baslik="Beceriler">
          {beceriler.length > 0 && <Etiketler liste={beceriler} />}
          {aday.yetkinlikler.length > 0 && (
            <ul className={beceriler.length > 0 ? 'mt-2 space-y-1' : 'space-y-1'}>
              {aday.yetkinlikler.map((y) => (
                <li key={y.ad} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-gray-800">{y.ad}</span>
                  <span className="shrink-0 text-[12px] text-gray-500">
                    {[y.seviye, y.yil ? `${y.yil} yıl` : null].filter(Boolean).join(' · ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Bolum>
      )}

      {aday.projeler.length > 0 && (
        <Bolum baslik="Projeler">
          <ul className="space-y-3">
            {aday.projeler.map((pr) => (
              <li key={pr.baslik}>
                <p className="text-sm font-bold text-gray-900">{pr.baslik}</p>
                {pr.aciklama && (
                  <p className="mt-0.5 text-sm leading-relaxed text-gray-700">{pr.aciklama}</p>
                )}
                {pr.teknoloji && pr.teknoloji.length > 0 && (
                  <div className="mt-1.5">
                    <Etiketler liste={pr.teknoloji} />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-4">
                  {pr.adres && (
                    <DisBaglanti
                      adres={pr.adres}
                      etiket="Projeyi aç"
                      ikon={<ExternalLink aria-hidden className="h-4 w-4" />}
                    />
                  )}
                  {pr.github && (
                    <DisBaglanti
                      adres={pr.github}
                      etiket="Kaynak"
                      ikon={<Github aria-hidden className="h-4 w-4" />}
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Bolum>
      )}

      {baglantilar.length > 0 && (
        <Bolum baslik="Bağlantılar">
          <div className="flex flex-wrap items-center gap-4">
            {baglantilar.map((b) => (
              <DisBaglanti key={b.etiket} adres={b.adres} etiket={b.etiket} ikon={b.ikon} />
            ))}
          </div>
        </Bolum>
      )}
    </div>
  );
};
