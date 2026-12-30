/**
 * ŞİRKET PANOSU HESAPLARI (30 Aralık 2026, kullanıcı isteği: şirket
 * arayüzü öğrenci tarafının yeni tasarımından esinlensin)
 *
 * Öğrencinin ana sayfasındaki "Senin için" ve "Kariyer Takvimi"
 * kutularının işveren karşılıkları: "Yapılacaklar" ve "İlan Takvimi".
 * Bileşen yalnız çiziyor; hangi satırın çıkacağı burada ve test altında
 * (tests/sirket-pano.test.mjs).
 *
 * HER SATIR GERÇEK VERİDEN: ilanların `status` ve `application_deadline`
 * alanlarından, başvuruların `durum`undan, profil eksikleri
 * `profilEksikleri`nden. Uydurma hatırlatma yok; yapılacak iş yoksa
 * kutu "her şey yolunda" der.
 */
import { istanbulBugun } from './istanbul-bugun.mjs';
import { kartKontrolDurumu } from './ilan-kontrol-gorunumu.mjs';

/** Takvimde en fazla bu kadar gün ilerisi: yıl sonraki tarih "takvim" değil. */
export const TAKVIM_PENCERESI_GUN = 60;
/** Bu kadar gün ve altı kırmızı (öğrenci takvimindeki son gün vurgusu). */
export const ACIL_GUN = 3;

const AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

const gunu = (deger) => (typeof deger === 'string' ? deger.slice(0, 10) : '');

/** İki saatsiz gün arasındaki fark (UTC'de; saat dilimi karışmıyor). */
export function gunFarki(tarih, bugun) {
  return Math.round((Date.parse(`${tarih}T00:00:00Z`) - Date.parse(`${bugun}T00:00:00Z`)) / 86_400_000);
}

/** "30 Ara" kutusunun iki parçası. Geçersiz tarihte null. */
export function takvimParcalari(tarih) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(gunu(tarih));
  if (!m) return null;
  return { gun: String(Number(m[3])), ay: AYLAR[Number(m[2]) - 1] ?? '' };
}

/** "Bugün son gün" / "Yarın son gün" / "3 gün kaldı". */
export function kalanMetni(kalan) {
  if (kalan === 0) return 'Bugün son gün';
  if (kalan === 1) return 'Yarın son gün';
  return `${kalan} gün kaldı`;
}

/**
 * İLAN TAKVİMİ: yayındaki ilanların yaklaşan son başvuru günleri, en
 * yakını önce. Geçmiş tarih ve pencereden uzak tarih yok; tarihi
 * girilmemiş ilan yok (bilinmeyen günü takvime koymuyoruz).
 */
export function ilanTakvimi(ilanlar, simdi = new Date(), pencere = TAKVIM_PENCERESI_GUN) {
  const bugun = istanbulBugun(simdi);
  return (ilanlar ?? [])
    .filter((i) => i && i.status === 'published')
    .map((i) => {
      const tarih = gunu(i.application_deadline);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih)) return null;
      const kalan = gunFarki(tarih, bugun);
      if (kalan < 0 || kalan > pencere) return null;
      return {
        id: String(i.id),
        baslik: String(i.title ?? ''),
        tarih,
        kalan,
        acil: kalan <= ACIL_GUN,
        basvuru: Number(i.applicants_count ?? 0),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.tarih.localeCompare(b.tarih) || a.baslik.localeCompare(b.baslik, 'tr'));
}

/**
 * YAPILACAKLAR: şirketin şu an elini bekleyen işler, önem sırasıyla.
 *
 *   1. Yeni başvuru (kart görebilen kademede) → Başvurular, ilana süzülü
 *      tek ilandaysa.
 *   2. Düzeltme isteyen ilan (sunucu kontrolü) → Düzenle.
 *   3. Son başvurusu ACIL_GUN içinde biten ilan → uzat / düzenle.
 *   4. Taslakta bekleyen ilan → Düzenle.
 *   5. Profil eksiği → Şirket profili.
 *   6. Doğrulanmamış şirket → doğrulama.
 *
 * `tur` bileşende ikon ve rengi seçiyor; metinler burada, tek yerde.
 */
export function yapilacaklar({ ilanlar = [], basvurular = null, eksikler = [], dogrulandi = true, simdi = new Date() } = {}) {
  const satirlar = [];

  if (Array.isArray(basvurular)) {
    const yeni = basvurular.filter((b) => b && b.durum === 'submitted');
    if (yeni.length > 0) {
      const ilanIdleri = [...new Set(yeni.map((b) => String(b.ilanId ?? '')).filter(Boolean))];
      const yol =
        ilanIdleri.length === 1
          ? `/sirket/basvuranlar?ilan=${encodeURIComponent(ilanIdleri[0])}`
          : '/sirket/basvuranlar';
      satirlar.push({
        anahtar: 'yeni-basvuru',
        tur: 'basvuru',
        baslik: `${yeni.length} yeni başvuru`,
        alt: 'İncelenmeyi bekliyor',
        yol,
      });
    }
  }

  for (const i of ilanlar) {
    if (kartKontrolDurumu(i) === 'duzeltme_gerekiyor') {
      satirlar.push({
        anahtar: `duzeltme-${i.id}`,
        tur: 'duzeltme',
        baslik: String(i.title ?? 'İlan'),
        alt: 'Düzeltme bekliyor',
        yol: `/sirket/ilan/${i.id}/duzenle`,
      });
    }
  }

  for (const t of ilanTakvimi(ilanlar, simdi)) {
    if (!t.acil) continue;
    satirlar.push({
      anahtar: `bitiyor-${t.id}`,
      tur: 'bitiyor',
      baslik: t.baslik,
      alt: `${kalanMetni(t.kalan)} · süreyi uzatabilirsin`,
      yol: `/sirket/ilan/${t.id}/duzenle`,
      ilanId: t.id,
    });
  }

  for (const i of ilanlar) {
    if (kartKontrolDurumu(i) !== 'taslak') continue;
    satirlar.push({
      anahtar: `taslak-${i.id}`,
      tur: 'taslak',
      baslik: String(i.title ?? 'Adsız ilan'),
      alt: 'Taslakta, yayına gönderilmedi',
      yol: `/sirket/ilan/${i.id}/duzenle`,
    });
  }

  if (eksikler.length > 0) {
    satirlar.push({
      anahtar: 'profil',
      tur: 'profil',
      baslik: 'Şirket profilini tamamla',
      alt: `Eksik: ${eksikler.join(', ')}`,
      yol: '/sirket/profil',
    });
  }

  if (!dogrulandi) {
    satirlar.push({
      anahtar: 'dogrulama',
      tur: 'dogrulama',
      baslik: 'Şirketini doğrula',
      alt: 'Başvuranları görmek için gerekli',
      yol: '/sirket/profil',
    });
  }

  return satirlar;
}
