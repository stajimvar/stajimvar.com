/**
 * SİTENİN SAYAÇLARI — TEK KAYNAK (30 Kasım 2026)
 *
 * Açık ilan, Türkiye, yurt dışı, ülkesi belirsiz, il dağılımı, şirket,
 * son kontrol: sunucudaki `ilan_sayaclari()` (20270130010000). Rehber
 * sayısı: `REHBERLER` dizisinden `rehberSayilari`. Sayı yazan her sayfa
 * (rapor, /staj-ilanlari özeti, ana sayfa satırı, Hakkımızda, kariyer
 * merkezleri, rehber merkezi) buradan okuyor; elle yazılmış sayı yok.
 *
 * Değer gelmediyse `null` kalıyor ve o satır çizilmiyor: "0 ilan"
 * yazmak ölçülmemiş bir şeyi ölçülmüş gibi gösterirdi.
 */

const sayi = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : typeof x === 'string' && /^\d+$/.test(x) ? Number(x) : null);
const dizi = (x) => (Array.isArray(x) ? x : []);

/**
 * Sunucu yanıtını düzenler. Ham yanıt yoksa her sayı null.
 * @param {any} ham `ilan_sayaclari()` çıktısı
 */
export function sayaclariDuzenle(ham) {
  const h = ham && typeof ham === 'object' ? ham : {};
  return {
    acik: sayi(h.acik),
    turkiye: sayi(h.turkiye),
    yurtdisi: sayi(h.yurtdisi),
    ulkesiz: sayi(h.ulkesiz),
    iller: dizi(h.iller)
      .map((x) => ({ il: String(x?.il ?? ''), adet: sayi(x?.adet) ?? 0 }))
      .filter((x) => x.il),
    konumOkunamayan: sayi(h.konumOkunamayan),
    konumBos: sayi(h.konumBos),
    sirket: sayi(h.sirket),
    sirketTurkiye: sayi(h.sirketTurkiye),
    kontrolEdilen: sayi(h.kontrolEdilen),
    kontrolEdilenTurkiye: sayi(h.kontrolEdilenTurkiye),
    sonKontrol: h.sonKontrol ? String(h.sonKontrol) : null,
    sonKontrolTurkiye: h.sonKontrolTurkiye ? String(h.sonKontrolTurkiye) : null,
    uzaktan: sayi(h.uzaktan),
    hibrit: sayi(h.hibrit),
    ucretliBelirten: sayi(h.ucretliBelirten),
    son30Gun: sayi(h.son30Gun),
    ulkeler: dizi(h.ulkeler).map((x) => ({ kod: String(x?.kod ?? ''), adet: sayi(x?.adet) ?? 0 })),
    sirketler: dizi(h.sirketler).map((x) => ({ ad: String(x?.ad ?? ''), adet: sayi(x?.adet) ?? 0 })),
    alanlar: dizi(h.alanlar).map((x) => ({ ad: String(x?.ad ?? ''), adet: sayi(x?.adet) ?? 0 })),
    /* Kaynakta açıkça yazan dönemler (ham `term` değeri ve adedi). */
    donemler: dizi(h.donemler).map((x) => ({ term: String(x?.term ?? ''), adet: sayi(x?.adet) ?? 0 })),
  };
}

/**
 * `ilan_sayaclari()` çağrısı. Tarayıcı ve ön render aynı işlevi çağırıyor.
 * @param {{ rpc: Function }} istemci Supabase istemcisi (anonim anahtar yeter)
 */
export async function sayaclariGetir(istemci) {
  const { data, error } = await istemci.rpc('ilan_sayaclari');
  if (error) throw error;
  return sayaclariDuzenle(data);
}

/** İlin açık Türkiye ilanı sayısı; il listede yoksa 0. */
export function ilSayisi(s, il) {
  return s.iller.find((x) => x.il === il)?.adet ?? 0;
}

/**
 * Rehber sayıları — tek fonksiyon (30 Kasım 2026). Hakkımızda "76 rehber",
 * /rehber "71 yazı" diyordu: biri işveren yazılarını sayıyor, öbürü
 * saymıyordu. Öğrenciye yazılan her sayı `ogrenci` (kategori 'ogrenci').
 * @param {Array<{ kategori?: string }>} rehberler
 */
export function rehberSayilari(rehberler) {
  const liste = dizi(rehberler);
  const ogrenci = liste.filter((r) => r?.kategori === 'ogrenci').length;
  const isveren = liste.filter((r) => r?.kategori === 'isveren').length;
  return { ogrenci, isveren, toplam: liste.length };
}

/** "30 Kasım 2026"; geçersizse null. */
export function tarihMetni(deger) {
  if (!deger) return null;
  const t = new Date(deger);
  if (Number.isNaN(t.getTime())) return null;
  return t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' });
}

/**
 * Ana sayfa ve /staj-ilanlari üstündeki tek satır: açık Türkiye ilanı,
 * kontrol edilen bağlantı, son kontrol. Sayı yoksa null (satır çizilmez).
 * @param {ReturnType<typeof sayaclariDuzenle>} s
 */
export function sayacSatiri(s) {
  if (!s || s.turkiye == null) return null;
  const parcalar = [`${s.turkiye} açık Türkiye ilanı`];
  if (s.kontrolEdilenTurkiye != null) parcalar.push(`${s.kontrolEdilenTurkiye} bağlantı kontrol edildi`);
  const tarih = tarihMetni(s.sonKontrolTurkiye);
  if (tarih) parcalar.push(`son kontrol ${tarih}`);
  return parcalar.join(' · ');
}
