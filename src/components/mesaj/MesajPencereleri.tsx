import React from 'react';
import { Minus, X } from 'lucide-react';
import { ODAK_HALKASI, RENK_GECISI } from '../../lib/renk-token';
import type { Pencere } from '../../lib/mesaj-pencereleri.mjs';
import { kendiSosyalProfiliGetir } from '../../lib/queries/sosyal';
import { ProfilFotografi } from '../sosyal/ProfilFotografi';
import { useGenisEkran, XL_SORGUSU } from '../sosyal/useGenisEkran';
import { SohbetEkrani } from './SohbetEkrani';
import { sohbeteAbone } from './mesajDinleme';
import { pencereGezinmesi, mesajPenceresiniGuncelle, mesajPenceresiniKapat } from '../../lib/mesaj-pencere-deposu';

/**
 * SAĞ ALTTAKİ SOHBET PENCERELERİ (yalnız lg ve üstü)
 *
 * İçerik `/mesajlar`daki `SohbetEkrani`nin kendisi: istek kabul/silme,
 * engel, şikâyet, metin sınırı ve okundu kuralları tek yerde kalıyor.
 *
 * KÜÇÜLTÜLEN PENCEREDE SOHBET SÖKÜLÜYOR: çizili kalsaydı gelen mesaj,
 * kullanıcı görmeden okundu sayılırdı. Yazılmış metin depoda duruyor.
 *
 * ÇEREZ BANDI ekranın altını kaplıyor; pencereler onun yüksekliği kadar
 * yukarıda (`--cerez-bandi-yuksekligi`, CerezBandi yazıyor).
 */

const DUGME = `flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 ${RENK_GECISI} ${ODAK_HALKASI}`;

const KucukPencere: React.FC<{ benId: string; pencere: Pencere }> = ({ benId, pencere }) => {
  const { kullaniciAdi, kisi } = pencere;
  const ad = kisi?.ad ?? `@${kullaniciAdi}`;
  const sohbetId = kisi?.sohbetId ?? null;
  /* Küçükken gelen mesaj: sayı değil, nokta. Asıl sayı üst çubuk rozetinde, sunucudan. */
  const [yeni, setYeni] = React.useState(false);
  React.useEffect(() => {
    if (!sohbetId) return;
    return sohbeteAbone(sohbetId, (olay) => {
      if (olay.tur === 'mesaj' && olay.mesaj.gonderen !== benId) setYeni(true);
    });
  }, [sohbetId, benId]);

  return (
    <section
      aria-label={`${ad} ile sohbet, küçültüldü`}
      className="pointer-events-auto flex w-64 items-center rounded-t-2xl border border-b-0 border-gray-200 bg-white pr-1 shadow-xl"
    >
      <button
        type="button"
        onClick={() => mesajPenceresiniGuncelle(kullaniciAdi, { kucuk: false, odakIste: true })}
        aria-label={`${ad} ile sohbeti büyüt${yeni ? ', yeni mesaj var' : ''}`}
        className={`flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-tl-2xl px-3 text-left hover:bg-gray-50 ${ODAK_HALKASI}`}
      >
        <ProfilFotografi
          ad={ad}
          yol={kisi?.avatarYolu ?? null}
          yedekAdres={kisi?.logoAdresi ?? null}
          className="h-8 w-8 shrink-0 rounded-full text-[13px]"
        />
        <span className="min-w-0 truncate text-sm font-bold text-gray-900">{ad}</span>
        {yeni && <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" />}
      </button>
      <button type="button" onClick={() => mesajPenceresiniKapat(kullaniciAdi)} aria-label="Sohbeti kapat" className={DUGME}>
        <X aria-hidden className="h-5 w-5" />
      </button>
    </section>
  );
};

const AcikPencere: React.FC<{ benId: string; pencere: Pencere; hazirDegil: boolean }> = ({ benId, pencere, hazirDegil }) => {
  const { kullaniciAdi, kisi } = pencere;
  const kapat = () => mesajPenceresiniKapat(kullaniciAdi);
  const dugmeler = (
    <>
      <button
        type="button"
        onClick={() => mesajPenceresiniGuncelle(kullaniciAdi, { kucuk: true, odakIste: false })}
        aria-label="Sohbeti küçült"
        className={DUGME}
      >
        <Minus aria-hidden className="h-5 w-5" />
      </button>
      <button type="button" onClick={kapat} aria-label="Sohbeti kapat" className={DUGME}>
        <X aria-hidden className="h-5 w-5" />
      </button>
    </>
  );
  return (
    <section
      aria-label={`${kisi?.ad ?? `@${kullaniciAdi}`} ile sohbet`}
      className="pointer-events-auto flex w-[340px] flex-col rounded-t-2xl border border-b-0 border-gray-200 bg-white shadow-xl"
      /* 88: üst çubuk (72) ve 16 piksel aralık; pencere menünün altına girmesin. */
      style={{ height: 'min(480px, calc(100dvh - 88px - var(--cerez-bandi-yuksekligi, 0px)))' }}
    >
      {hazirDegil ? (
        <>
          <div className="flex items-center justify-end border-b border-gray-200 px-2 py-1.5">{dugmeler}</div>
          <p className="p-4 text-sm leading-relaxed text-gray-700">
            Mesajlaşma için sosyal profilin henüz hazır değil. Biraz sonra yeniden dene.
          </p>
        </>
      ) : (
        <SohbetEkrani
          benId={benId}
          kullaniciAdi={kullaniciAdi}
          /* İstek silinince ya da kişi engellenince ekran mesaj listesine dönüyor; pencerede karşılığı kapanmak. */
          onNavigate={(yol) => (/^\/mesajlar(\?|$)/.test(yol) ? kapat() : pencereGezinmesi(yol))}
          /* Liste yanında değil; rozet yerel olaydan tazeleniyor (`yerelDegisiklikBildir`). */
          onDegisti={() => {}}
          pencere={{
            dugmeler,
            odakIste: pencere.odakIste,
            onKisi: (k) => mesajPenceresiniGuncelle(kullaniciAdi, { kisi: k }),
            onOdaklandi: () => mesajPenceresiniGuncelle(kullaniciAdi, { odakIste: false }),
          }}
        />
      )}
    </section>
  );
};

export const MesajPencereleri: React.FC<{ benId: string; pencereler: Pencere[] }> = ({ benId, pencereler }) => {
  const ikiSigar = useGenisEkran(XL_SORGUSU);
  /*
    Sosyal profili olmayan hesap yazamıyor; /mesajlar aynı cümleyi yazıyor.
    Okuma başarısızsa engellenmiyor: asıl kapı sunucuda.
  */
  const [hazirDegil, setHazirDegil] = React.useState(false);
  React.useEffect(() => {
    let iptal = false;
    kendiSosyalProfiliGetir(benId)
      .then((satir) => {
        if (!iptal) setHazirDegil(!satir);
      })
      .catch(() => {});
    return () => {
      iptal = true;
    };
  }, [benId]);

  /*
    Bildirim şeridi (App, `toastBandi`) de sağ altta duruyor ve açık sohbetin
    yazma kutusunu örtüyordu. Pencerelerin kapladığı genişlik buradan
    duyuruluyor, şerit o kadar sola kayıyor; ölçülüyor, çünkü küçük ve büyük
    pencere farklı genişlikte ve sayıları kırılıma bağlı.
  */
  const kap = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const oge = kap.current;
    if (!oge) return;
    const kok = document.documentElement.style;
    const izleyici = new ResizeObserver(() =>
      kok.setProperty('--mesaj-pencereleri-genisligi', `${oge.offsetWidth}px`),
    );
    izleyici.observe(oge);
    return () => {
      izleyici.disconnect();
      kok.removeProperty('--mesaj-pencereleri-genisligi');
    };
  }, []);

  return (
    /* İlk açılan en sağda kalıyor: ikincisi açılınca birincisi yer değiştirmiyor. */
    <div
      ref={kap}
      className="pointer-events-none fixed right-4 z-[45] flex flex-row-reverse items-end gap-3"
      style={{ bottom: 'var(--cerez-bandi-yuksekligi, 0px)' }}
    >
      {(ikiSigar ? pencereler : pencereler.slice(-1)).map((p) =>
        p.kucuk ? (
          <KucukPencere key={p.kullaniciAdi} benId={benId} pencere={p} />
        ) : (
          <AcikPencere key={p.kullaniciAdi} benId={benId} pencere={p} hazirDegil={hazirDegil} />
        ),
      )}
    </div>
  );
};
