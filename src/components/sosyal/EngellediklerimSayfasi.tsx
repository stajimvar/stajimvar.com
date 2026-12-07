import React from 'react';
import { ODAK_HALKASI } from '../../lib/renk-token';
import { SosyalHata } from '../../lib/queries/sosyal';
import { engeliKaldir, engellediklerimiGetir, type EngelliKisi } from '../../lib/queries/engel';
import { ProfilFotografi } from './ProfilFotografi';
import { HAP } from './ProfilKimlikKalibi';

/**
 * ENGELLEDİKLERİM — /ayarlar/engellenenler (20270225010000)
 *
 * Liste sunucudan (`engellediklerim()`): engel konunca karşı tarafın
 * profili RLS'ten okunamıyor, ad yalnız oradan geliyor.
 *
 * ENGELİ KALDIRMAK ONAYSIZ: geri alınması kolay ve kimseyi etkilemiyor
 * (tekrar engellemek iki dokunuş). Sonuç cümlesi ölçüleni söylüyor:
 * engelde silinen bağlantı geri gelmiyor (`blocks_baglantiyi_kaldir`
 * yalnız siliyor).
 *
 * Satır profil bağlantısı değil: kaldırmadan önce profil zaten açılmıyor.
 */

type Durum = 'yukleniyor' | 'hazir' | 'hata';

export const EngellediklerimSayfasi: React.FC<{ benId: string }> = ({ benId }) => {
  const [durum, setDurum] = React.useState<Durum>('yukleniyor');
  const [liste, setListe] = React.useState<EngelliKisi[]>([]);
  const [deneme, setDeneme] = React.useState(0);
  const [islemdeki, setIslemdeki] = React.useState<string | null>(null);
  const [sonuc, setSonuc] = React.useState<{ tur: 'tamam' | 'hata'; metin: string } | null>(null);

  React.useEffect(() => {
    let iptal = false;
    setDurum('yukleniyor');
    engellediklerimiGetir()
      .then((l) => {
        if (iptal) return;
        setListe(l);
        setDurum('hazir');
      })
      .catch(() => {
        if (!iptal) setDurum('hata');
      });
    return () => {
      iptal = true;
    };
  }, [deneme]);

  const kaldir = async (k: EngelliKisi) => {
    if (islemdeki) return;
    setIslemdeki(k.profilId);
    setSonuc(null);
    try {
      await engeliKaldir(benId, k.profilId);
      setListe((l) => l.filter((x) => x.profilId !== k.profilId));
      setSonuc({
        tur: 'tamam',
        metin: `${adi(k)} artık engelli değil. Bağlantınız vardıysa geri gelmedi; istersen yeniden istek gönderebilirsin.`,
      });
    } catch (sorun) {
      setSonuc({
        tur: 'hata',
        metin: sorun instanceof SosyalHata ? sorun.message : 'Engel kaldırılamadı. Yeniden deneyebilirsin.',
      });
    } finally {
      setIslemdeki(null);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="space-y-1">
        <h1 className="text-lg font-extrabold tracking-tight text-gray-900 sm:text-xl">Engellediklerim</h1>
        <p className="text-sm leading-relaxed text-gray-600">
          Engellediğin kişiyle birbirinizin profilini göremez ve mesajlaşamazsınız. Engellediğin kişiye bildirim gitmez.
        </p>
      </div>

      {sonuc && (
        <p
          role={sonuc.tur === 'hata' ? 'alert' : 'status'}
          className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
            sonuc.tur === 'hata' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-gray-200 bg-white text-gray-800'
          }`}
        >
          {sonuc.metin}
        </p>
      )}

      {durum === 'yukleniyor' && (
        <div aria-busy="true" className="space-y-2">
          <span aria-hidden className="block h-16 animate-pulse rounded-2xl bg-gray-100" />
          <span aria-hidden className="block h-16 animate-pulse rounded-2xl bg-gray-100" />
        </div>
      )}

      {durum === 'hata' && (
        <div role="alert" className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4">
          <p className="text-sm text-gray-700">Engellediklerin alınamadı. Bağlantını kontrol edip yeniden dene.</p>
          <button type="button" onClick={() => setDeneme((n) => n + 1)} className={HAP}>
            Yeniden dene
          </button>
        </div>
      )}

      {durum === 'hazir' && liste.length === 0 && (
        <p className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600">
          Engellediğin kimse yok.
        </p>
      )}

      {durum === 'hazir' && liste.length > 0 && (
        <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white">
          {liste.map((k) => (
            <li key={k.profilId} className="flex items-center gap-3 px-4 py-3">
              <ProfilFotografi
                ad={adi(k)}
                yol={k.avatarYolu}
                yedekAdres={k.logoAdresi}
                className="h-11 w-11 shrink-0 rounded-full text-sm"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-gray-900">{adi(k)}</span>
                {k.kullaniciAdi && <span className="block truncate text-xs text-gray-500">@{k.kullaniciAdi}</span>}
              </span>
              <button
                type="button"
                disabled={islemdeki !== null}
                onClick={() => void kaldir(k)}
                className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-300 px-4 text-sm font-bold text-gray-800 hover:bg-gray-50 disabled:opacity-50 ${ODAK_HALKASI}`}
              >
                {islemdeki === k.profilId ? 'Kaldırılıyor…' : 'Engeli kaldır'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

function adi(k: EngelliKisi): string {
  /* Yayında olmayan ve hiç mesajlaşılmamış profilin adı sunucudan gelmiyor (gizli profil sızmasın). */
  return k.gorunenAd ?? (k.kullaniciAdi ? `@${k.kullaniciAdi}` : 'Görünmeyen profil');
}
