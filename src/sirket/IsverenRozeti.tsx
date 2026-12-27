import React from 'react';
import { BadgeCheck, Copy } from 'lucide-react';
import { KUTU, SIRKET_METIN, SIRKET_METIN_IKINCIL, kutuStil } from './renk';
import { ROZET_GENISLIK, ROZET_YUKSEKLIK, rozetKodu, rozetSvg } from '../lib/isveren-rozeti.mjs';

/**
 * İŞVEREN ROZETİ — ŞİRKET SAHİBİNİN EKRANI (/sirket/profil/rozet)
 *
 * Yalnız doğrulanmış şirkette açılıyor (ayarlardaki satır da yalnız o
 * zaman var). Önizleme sunucudaki görselin AYNI SVG'si, sayfa içinde
 * çiziliyor: canlı görsel doğrulamayı sunucuda yeniden yapıyor, önizleme
 * ağ isteği beklemesin.
 */
export const IsverenRozeti: React.FC<{ slug: string; ad: string }> = ({ slug, ad }) => {
  const [oldu, setOldu] = React.useState(false);
  const kod = rozetKodu({ slug, ad });
  const onizleme = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(rozetSvg(ad))}`;

  return (
    <div className={`${KUTU} space-y-4`} style={kutuStil}>
      <p className="flex items-start gap-2 text-sm leading-relaxed" style={{ color: SIRKET_METIN_IKINCIL }}>
        <BadgeCheck aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
        <span>
          Şirketiniz StajımVar'da doğrulandı. Bu rozeti kariyer sayfanıza koyabilirsiniz; tıklayan aday
          StajımVar'daki şirket sayfanıza ve açık staj ilanlarınıza gelir. Doğrulamanız kalkarsa rozet
          kendiliğinden görünmez olur.
        </span>
      </p>

      <div>
        <h2 className="text-sm font-bold" style={{ color: SIRKET_METIN }}>Görünüm</h2>
        <div className="mt-2 inline-block rounded-xl bg-slate-50 p-4">
          <img src={onizleme} alt={`${ad}: StajımVar'da doğrulanmış işveren`} width={ROZET_GENISLIK} height={ROZET_YUKSEKLIK} />
        </div>
      </div>

      <div>
        <h2 className="text-sm font-bold" style={{ color: SIRKET_METIN }}>Sitenize ekleyeceğiniz kod</h2>
        <pre className="mt-2 whitespace-pre-wrap break-all rounded-xl bg-gray-50 p-3 text-xs text-gray-800">{kod}</pre>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(kod).then(() => {
              setOldu(true);
              window.setTimeout(() => setOldu(false), 2000);
            });
          }}
          className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 hover:bg-gray-50"
        >
          <Copy aria-hidden className="h-4 w-4" />
          {oldu ? 'Kopyalandı' : 'Kodu kopyala'}
        </button>
      </div>
    </div>
  );
};
