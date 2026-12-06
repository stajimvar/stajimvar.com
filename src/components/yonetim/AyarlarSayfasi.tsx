import React from 'react';
import { Bell, ExternalLink, Keyboard, Monitor, Moon, Sun } from 'lucide-react';
import { KmKart, KmSayfaBasligi, KmSecici } from './km';
import { KmTemaBaglami, type Tema } from './YonetimKabuk';
import { DONEM_ANAHTARI, donemOku, type TrafikDonemi } from './panel-tercihleri';

/**
 * AYARLAR — /yonetim/ayarlar (6 Aralık 2026)
 *
 * Panelin KİŞİSEL tercihleri: tema ve Kontrol Merkezi'nin açılıştaki
 * trafik dönemi. İkisi de yalnız bu tarayıcıda saklanıyor (kişisel
 * kolaylık; başka cihaza taşınmıyor). Site ayarı, kullanıcı verisi ya da
 * güvenlik ayarı burada değişmiyor. Bildirim tercihleri sitenin kendi
 * ayar sayfasında.
 */

const Satir: React.FC<{ baslik: string; aciklama: string; children: React.ReactNode }> = ({ baslik, aciklama, children }) => (
  <div className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
    <div className="min-w-0">
      <p className="text-sm font-semibold text-[var(--km-metin)]">{baslik}</p>
      <p className="mt-0.5 text-xs text-[var(--km-ikincil)]">{aciklama}</p>
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

export const AyarlarSayfasi: React.FC<{ onNavigate?: (y: string) => void }> = ({ onNavigate }) => {
  const { tema, setTema } = React.useContext(KmTemaBaglami);
  const [donem, setDonem] = React.useState<TrafikDonemi>(donemOku);

  const donemSec = (d: TrafikDonemi) => {
    setDonem(d);
    try {
      window.localStorage.setItem(DONEM_ANAHTARI, d);
    } catch {
      /* saklanamadıysa bu oturumluk */
    }
  };

  return (
    <div className="space-y-5">
      <KmSayfaBasligi baslik="Ayarlar" aciklama="Panelin kişisel tercihleri. Yalnız bu tarayıcıda saklanıyor." />

      <KmKart baslik="Görünüm">
        <div className="divide-y divide-[var(--km-kenar)]">
          <Satir baslik="Tema" aciklama="Sistem: cihazın açık/koyu ayarını izler.">
            <KmSecici<Tema>
              etiket="Tema"
              deger={tema}
              sec={setTema}
              secenekler={[
                { deger: 'acik', etiket: 'Açık' },
                { deger: 'koyu', etiket: 'Koyu' },
                { deger: 'sistem', etiket: 'Sistem' },
              ]}
            />
          </Satir>
          <Satir baslik="Kontrol Merkezi trafik dönemi" aciklama="Kontrol Merkezi açılırken seçili gelen dönem.">
            <KmSecici<TrafikDonemi>
              etiket="Varsayılan trafik dönemi"
              deger={donem}
              sec={donemSec}
              secenekler={[
                { deger: 'bugun', etiket: 'Bugün' },
                { deger: 'yedi', etiket: '7 gün' },
                { deger: 'otuz', etiket: '30 gün' },
              ]}
            />
          </Satir>
        </div>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-[var(--km-soluk)]">
          {tema === 'koyu' ? <Moon aria-hidden className="h-3.5 w-3.5" /> : tema === 'sistem' ? <Monitor aria-hidden className="h-3.5 w-3.5" /> : <Sun aria-hidden className="h-3.5 w-3.5" />}
          Tema üst çubuktaki düğmeyle de değişir.
        </p>
      </KmKart>

      <KmKart baslik="Bildirimler">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Bell aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-[var(--km-ikincil)]" />
            <p className="text-sm text-[var(--km-ikincil)]">
              E-posta ve uygulama içi bildirim tercihleri hesabın genel ayarı; sitenin bildirim ayarları sayfasında.
            </p>
          </div>
          <a
            href="/ayarlar/bildirimler"
            onClick={(e) => {
              if (!onNavigate || e.metaKey || e.ctrlKey || e.button !== 0) return;
              e.preventDefault();
              onNavigate('/ayarlar/bildirimler');
            }}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--km-kenar-guclu)] px-3.5 text-sm font-semibold text-[var(--km-metin)] hover:bg-[var(--km-yuzey-2)] lg:min-h-9"
          >
            Bildirim ayarları <ExternalLink aria-hidden className="h-3.5 w-3.5" />
          </a>
        </div>
      </KmKart>

      <KmKart baslik="Klavye kısayolları">
        <ul className="space-y-2 text-sm text-[var(--km-ikincil)]">
          <li className="flex items-center gap-3">
            <Keyboard aria-hidden className="h-4 w-4 shrink-0" />
            <kbd className="rounded border border-[var(--km-kenar)] bg-[var(--km-yuzey-2)] px-1.5 py-0.5 text-[11px] text-[var(--km-metin)]">Ctrl K</kbd>
            Modül arama
          </li>
          <li className="flex items-center gap-3">
            <Keyboard aria-hidden className="h-4 w-4 shrink-0" />
            <kbd className="rounded border border-[var(--km-kenar)] bg-[var(--km-yuzey-2)] px-1.5 py-0.5 text-[11px] text-[var(--km-metin)]">Esc</kbd>
            Arama ve bildirim penceresini kapat
          </li>
        </ul>
      </KmKart>
    </div>
  );
};
