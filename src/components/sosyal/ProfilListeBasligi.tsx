import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { kendiSosyalProfiliGetir, sosyalSayaclariGetir } from '../../lib/queries/sosyal';

/**
 * PROFİL LİSTELERİNİN ÜST ÇUBUĞU — INSTAGRAM GİBİ (1 Aralık 2026)
 *
 * Profilden "bağlantı" ya da "takip" sayısına basınca açılan sayfalarda geri
 * dönüş yoktu. Üstte geri oku ve kullanıcı adı, altında iki sekme
 * ("N bağlantı | N takip", sayılar profilin sayaç sorgusundan). Sekme
 * değiştirmek adresi DEĞİŞTİRİYOR (geçmişe eklemiyor): geri oku iki sekme
 * arasında gidip gelmeden doğrudan profile dönüyor.
 */
export const ProfilListeBasligi: React.FC<{
  kullaniciId: string;
  aktif: 'baglanti' | 'takip';
  onNavigate: (yol: string, secenek?: { degistir?: boolean }) => void;
}> = ({ kullaniciId, aktif, onNavigate }) => {
  const [kullaniciAdi, setKullaniciAdi] = React.useState<string | null>(null);
  const [sayilar, setSayilar] = React.useState<{ baglanti: number; takip: number } | null>(null);
  React.useEffect(() => {
    let iptal = false;
    kendiSosyalProfiliGetir(kullaniciId).then((p) => { if (!iptal) setKullaniciAdi(p?.kullaniciAdi ?? null); }).catch(() => undefined);
    sosyalSayaclariGetir(kullaniciId).then((s) => { if (!iptal && s) setSayilar({ baglanti: s.baglanti, takip: s.takip }); }).catch(() => undefined);
    return () => { iptal = true; };
  }, [kullaniciId]);

  const geri = () => {
    if (window.history.length > 1) window.history.back();
    else onNavigate(kullaniciAdi ? `/profil/${kullaniciAdi}` : '/cv');
  };
  const sekmeler = [
    { id: 'baglanti' as const, yol: '/baglantilar', metin: sayilar ? `${sayilar.baglanti} bağlantı` : 'Bağlantılar' },
    { id: 'takip' as const, yol: '/takip', metin: sayilar ? `${sayilar.takip} takip` : 'Takip' },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={geri}
          aria-label="Geri"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-900 hover:bg-gray-50"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <p className="min-w-0 flex-1 truncate text-center text-lg font-extrabold text-gray-900">{kullaniciAdi ?? ''}</p>
        <span className="w-11 shrink-0" aria-hidden />
      </div>
      <nav aria-label="Profil listeleri" className="flex border-b border-gray-200">
        {sekmeler.map((s) =>
          s.id === aktif ? (
            <span key={s.id} aria-current="page" className="flex min-h-11 flex-1 items-center justify-center border-b-2 border-gray-900 text-[15px] font-bold text-gray-900">
              {s.metin}
            </span>
          ) : (
            <a
              key={s.id}
              href={s.yol}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                onNavigate(s.yol, { degistir: true });
              }}
              className="flex min-h-11 flex-1 items-center justify-center border-b-2 border-transparent text-[15px] font-medium text-gray-500"
            >
              {s.metin}
            </a>
          ),
        )}
      </nav>
    </div>
  );
};
