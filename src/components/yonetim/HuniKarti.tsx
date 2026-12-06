import React from 'react';
import { fetchYonetimHuni, type HuniAdimi, type YonetimHunisi } from '../../lib/queries';

/**
 * ÖĞRENCİ VE İŞVEREN HUNİSİ (20270210010000)
 *
 * Her adım ya kaydın kendisinden ('tablo') ya site olayından ('olay')
 * sayılıyor; kaynak satırda yazıyor. Olay adımları 90 gün saklanıyor ve
 * üç yeni olay (dış başvuru, başvuru başladı, CV) göçün yayın gününden
 * itibaren var: o günden önceki dönem "ölçülmüyordu" olarak gösteriliyor,
 * sıfır gibi değil.
 *
 * Telefonda okunuyor: tablo kartın içinde yatay kayıyor, açıklama düz
 * metin (hover yok).
 */

const ETIKET: Record<string, string> = {
  ziyaret: 'Ziyaret (oturum)',
  ilan_goruntuleme: 'İlan sayfası açan oturum',
  kayit: 'Öğrenci kaydı',
  ilan_kaydetme: 'İlan kaydetme',
  basvuru_basladi: 'İç başvuru başlatıldı',
  basvuru_gonderildi: 'İç başvuru gönderildi',
  dis_basvuru: 'Resmî siteye başvuru tıklaması',
  cv_indirildi: 'CV indirme (yazdırma penceresi)',
  isveren_sayfasi: 'İşveren sayfası açan oturum',
  sirket_hesabi: 'Şirket hesabı açıldı',
  sahiplenme_talebi: 'Sahiplenme talebi',
  isveren_ilani: 'İşveren ilanı eklendi',
};

const YENI_OLAYLAR = new Set(['dis_basvuru', 'basvuru_basladi', 'cv_indirildi']);
const sayi = (n: number) => n.toLocaleString('tr-TR');
const TARIH = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' });

function degisim(deger: number, onceki: number): { metin: string; renk: string } {
  if (onceki === 0) return deger === 0 ? { metin: '—', renk: 'text-gray-400' } : { metin: 'yeni', renk: 'text-emerald-600' };
  const oran = Math.round(((deger - onceki) / onceki) * 100);
  if (oran === 0) return { metin: '%0', renk: 'text-gray-500' };
  return { metin: `${oran > 0 ? '+' : ''}%${oran}`, renk: oran > 0 ? 'text-emerald-600' : 'text-rose-600' };
}

const Tablo: React.FC<{ baslik: string; adimlar: HuniAdimi[]; huni: YonetimHunisi }> = ({ baslik, adimlar, huni }) => {
  const sinir = Date.now() - huni.gun * 2 * 86400000;
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{baslik}</h3>
      <div className="-mx-1 overflow-x-auto">
        <table className="w-full min-w-[360px] text-xs tabular-nums">
          <thead>
            <tr className="text-left text-[11px] font-semibold text-gray-500">
              <th className="px-1 py-1.5">Adım</th>
              <th className="px-1 py-1.5 text-right">Son {huni.gun} gün</th>
              <th className="px-1 py-1.5 text-right">Önceki</th>
              <th className="px-1 py-1.5 text-right">Değişim</th>
              <th className="px-1 py-1.5">Kaynak</th>
            </tr>
          </thead>
          <tbody>
            {adimlar.map((a) => {
              const basladi = huni.olcumBaslangici[a.anahtar as keyof YonetimHunisi['olcumBaslangici']];
              const yeniOlay = YENI_OLAYLAR.has(a.anahtar);
              /* Ölçüm önceki dönemin içinde başladıysa karşılaştırma anlamsız. */
              const oncekiOlculmedi = yeniOlay && (!basladi || Date.parse(basladi) > sinir);
              const d = oncekiOlculmedi ? { metin: '—', renk: 'text-gray-400' } : degisim(a.deger, a.onceki);
              return (
                <tr key={a.anahtar} className="border-t border-gray-100" data-huni-adimi={a.anahtar}>
                  <td className="px-1 py-1.5 font-semibold text-gray-700">{ETIKET[a.anahtar] ?? a.anahtar}</td>
                  <td className="px-1 py-1.5 text-right font-bold text-gray-900">
                    {yeniOlay && !basladi ? <span className="font-normal text-gray-400">henüz yok</span> : sayi(a.deger)}
                  </td>
                  <td className="px-1 py-1.5 text-right text-gray-500">{oncekiOlculmedi ? 'ölçülmüyordu' : sayi(a.onceki)}</td>
                  <td className={`px-1 py-1.5 text-right font-semibold ${d.renk}`}>{d.metin}</td>
                  <td className="px-1 py-1.5 text-gray-500">{a.kaynak === 'olay' ? 'site olayı' : 'kayıt'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const HuniKarti: React.FC = () => {
  const [gun, setGun] = React.useState(30);
  const [huni, setHuni] = React.useState<YonetimHunisi | null>(null);
  const [hata, setHata] = React.useState(false);

  React.useEffect(() => {
    let iptal = false;
    setHuni(null);
    setHata(false);
    fetchYonetimHuni(gun)
      .then((h) => { if (!iptal) setHuni(h); })
      .catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [gun]);

  const basladi = huni ? Object.values(huni.olcumBaslangici).filter(Boolean).sort()[0] : undefined;

  return (
    <section className="min-w-0 rounded-xl border border-[var(--km-kenar)] bg-[var(--km-yuzey)] shadow-[var(--km-golge)]" aria-labelledby="huni-baslik">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--km-kenar)] px-4 py-3 sm:px-5">
        <div>
          <h2 id="huni-baslik" className="text-sm font-semibold text-[var(--km-metin)]">Huni</h2>
          <p className="mt-0.5 text-xs text-[var(--km-ikincil)]">Ziyaretten başvuruya; önceki dönemle karşılaştırmalı</p>
        </div>
        <div role="group" aria-label="Dönem" className="inline-flex rounded-lg border border-[var(--km-kenar)] bg-[var(--km-yuzey-2)] p-0.5">
          {/* 90 gün yok: olaylar 90 gün saklanıyor, önceki dönem silinmiş olurdu. */}
          {[7, 30].map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={gun === g}
              onClick={() => setGun(g)}
              className={`min-h-10 cursor-pointer rounded-md px-3 text-[13px] font-semibold ${gun === g ? 'bg-[var(--km-yuzey)] text-[var(--km-metin)] shadow-[var(--km-golge)]' : 'text-[var(--km-ikincil)] hover:text-[var(--km-metin)]'}`}
            >
              {g} gün
            </button>
          ))}
        </div>
      </div>
      <div className="p-4 sm:p-5">
      {hata ? (
        <p className="text-sm text-gray-600">Huni alınamadı.</p>
      ) : !huni ? (
        <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          <Tablo baslik="Öğrenci" adimlar={huni.ogrenci} huni={huni} />
          <Tablo baslik="İşveren" adimlar={huni.isveren} huni={huni} />
          <p className="text-xs leading-relaxed text-gray-500 xl:col-span-2">
            Bugünkü toplam: {sayi(huni.toplam.ogrenci)} öğrenci, {sayi(huni.toplam.cvHazir)} öğrencinin CV’si hazır (okul ve bölüm ya da yüklenmiş PDF),
            {' '}{sayi(huni.toplam.sahiplenilmisSirket)} sahiplenilmiş şirket, {sayi(huni.toplam.yayindakiIsverenIlani)} yayında işveren ilanı.
            Kayıt: o kaydın kendisi. Site olayı: ziyaret kaydı (90 gün saklanır, botlar ve yönetim paneli sayılmaz).
            {basladi
              ? ` Başvuru tıklaması, başvuru başlatma ve CV olayları ${TARIH.format(new Date(basladi))} tarihinden beri ölçülüyor.`
              : ' Başvuru tıklaması, başvuru başlatma ve CV olayları yeni eklendi; ilk kayıt geldiğinde burada görünür.'}
            {' '}Profil tamamlama tarih tutmadığı için dönemle karşılaştırılmıyor.
          </p>
        </div>
      )}
      </div>
    </section>
  );
};
