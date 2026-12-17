/**
 * ETKİNLİKLER — SALT OKUNUR (mobil ana sayfa v2, 14 Aralık 2026)
 *
 * Tek gerçek kaynak public.discover_events. RLS herkese yalnız
 * status='published' satırları veriyor (göç 20260828020000); yazma
 * yok. Keşfet bölümü 11 Eylül 2026'da kalktı ve 163 satır arşivde
 * (src/lib/kesfet.ts başı): bugün yayında etkinlik yok, ekran dürüst boş
 * durum gösteriyor. Yönetim bir etkinliği yayınlayınca aynı sorgu onu
 * getirir; uydurma etkinlik yok.
 *
 * · Liste: yayında ve bitmemiş — coalesce(ends_at, starts_at) >= şimdi
 *   (ends_at boş olabiliyor, göç 20260827030000) — starts_at artan.
 * · Seanslar (discover_event_occurrences) okunmuyor: liste etkinlik
 *   satırının kendi başlangıç/bitişini gösteriyor.
 * · Yalnız ekranların okuduğu sütunlar seçiliyor.
 * · Dış adresler (bilet, kaynak, görsel) yalnız http/https ise
 *   tutuluyor; web'in guvenliDisAdres süzgeci (ortak kapı).
 * · Web'in okuyucusu (src/lib/kesfet.ts) `./supabase`'i içe aktardığı
 *   için ortak kapıya ALINAMIYOR; kategori adları aşağıda kopya.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { guvenliDisAdres } from '../ortak/ortak';
import { gunMetni, sayiMetni, trGunu } from './ilan-bicimi';
import { supabaseAl } from './istemci';
import { ZAMAN_ASIMI_MS, ZamanAsimi } from './katalog';

/*
  KATEGORİ ADLARI — src/lib/kesfet.ts DISCOVER_CATEGORIES'in birebir
  kopyası (veritabanındaki category check kısıtının on değeri). O dosya
  değişirse burası da değişir; etkinlik.test.ts web dosyasıyla karşılaştırıyor.
*/
export const ETKINLIK_KATEGORILERI: Record<string, string> = {
  exhibition: 'Sergi',
  museum: 'Müze',
  festival: 'Festival',
  fair: 'Fuar',
  theatre: 'Tiyatro',
  concert: 'Konser',
  workshop: 'Atölye',
  university: 'Üniversite etkinliği',
  city_route: 'Şehir rotası',
  day_trip: 'Günübirlik gezi',
};

/*
  HEDEF KİTLE: sütun serbest metin dizisi; veride kesin bilinen değerler
  yalnız puanlama tetikleyicisinin baktığı 'student' ve 'university'
  (göç 20260827030000). Bilinmeyen değer İngilizce kod olarak basılmıyor,
  atlanıyor; hiçbiri tanınmazsa satır çizilmiyor.
*/
const HEDEF_KITLE: Record<string, string> = {
  student: 'Öğrenciler',
  university: 'Üniversite öğrencileri',
};

export const ETKINLIK_SECIMI =
  'id,slug,title,short_description,description,category,card_image_url,detail_image_url,image_url,city,venue_name,address,starts_at,ends_at,is_free,student_price,regular_price,organizer,ticket_url,source_url,event_mode,online_url,target_audiences,registration_required,application_deadline';

/** Liste en çok bu kadar satır okur; yayındaki etkinlik sayısı bugün 0. */
export const ETKINLIK_LIMITI = 100;

export type EtkinlikBicimi = 'physical' | 'online' | 'hybrid';

export type Etkinlik = {
  id: string;
  baslik: string;
  ozet: string;
  aciklama: string;
  kategori: string | null;
  /** Liste kartı görseli (kart → genel); yoksa null, simgeli yer çizilir. */
  kartGorseli: string | null;
  /** Ayrıntı görseli (ayrıntı → genel → kart); yoksa null. */
  ayrintiGorseli: string | null;
  sehir: string;
  mekan: string;
  adres: string;
  baslangic: string;
  bitis: string | null;
  ucretsiz: boolean;
  ogrenciFiyati: number | null;
  tamFiyat: number | null;
  duzenleyen: string;
  biletAdresi: string | null;
  kaynakAdresi: string | null;
  bicim: EtkinlikBicimi;
  hedefKitle: string[];
  kayitGerekli: boolean;
  sonKayit: string | null;
};

const metin = (d: unknown): string => (typeof d === 'string' ? d.trim() : '');
/* Yalnız haritanın kendi anahtarı: 'constructor' gibi bir değer prototipten fonksiyon döndürmesin. */
const ad = (harita: Record<string, string>, anahtar: unknown): string | null =>
  typeof anahtar === 'string' && Object.prototype.hasOwnProperty.call(harita, anahtar) ? harita[anahtar] : null;
const metinVeyaNull = (d: unknown): string | null => metin(d) || null;
const fiyat = (d: unknown): number | null => {
  const n = typeof d === 'number' ? d : typeof d === 'string' && d.trim() ? Number(d) : NaN;
  return Number.isFinite(n) ? n : null;
};

/** Ham PostgREST satırı → ekran kaydı; boş alan boş kalır, yedek metin üretilmez. */
export function etkinlige(row: any): Etkinlik {
  const kart = guvenliDisAdres(row.card_image_url);
  const genel = guvenliDisAdres(row.image_url);
  const ayrinti = guvenliDisAdres(row.detail_image_url);
  const bicim: EtkinlikBicimi = row.event_mode === 'online' || row.event_mode === 'hybrid' ? row.event_mode : 'physical';
  return {
    id: String(row.id ?? ''),
    baslik: metin(row.title),
    ozet: metin(row.short_description),
    aciklama: metin(row.description),
    kategori: ad(ETKINLIK_KATEGORILERI, row.category),
    kartGorseli: kart ?? genel,
    ayrintiGorseli: ayrinti ?? genel ?? kart,
    sehir: metin(row.city),
    mekan: metin(row.venue_name),
    adres: metin(row.address),
    baslangic: metin(row.starts_at),
    bitis: metinVeyaNull(row.ends_at),
    ucretsiz: row.is_free === true,
    ogrenciFiyati: fiyat(row.student_price),
    tamFiyat: fiyat(row.regular_price),
    duzenleyen: metin(row.organizer),
    biletAdresi: guvenliDisAdres(row.ticket_url),
    kaynakAdresi: guvenliDisAdres(row.source_url),
    bicim,
    hedefKitle: Array.isArray(row.target_audiences)
      ? [...new Set((row.target_audiences as unknown[]).map((a) => ad(HEDEF_KITLE, metin(a).toLowerCase())).filter((a): a is string => a !== null))]
      : [],
    kayitGerekli: row.registration_required === true,
    sonKayit: metinVeyaNull(row.application_deadline),
  };
}

/*
  "Bitmemiş" süzgeci: bitişi olan satır bitişe, olmayan başlangıca göre.
  Zaman damgası çift tırnakta: değerdeki ':' ve '.' PostgREST'in or()
  sözdiziminde ayraç sayılmasın.
*/
export function bitmemisSuzgeci(simdi: Date): string {
  const an = `"${simdi.toISOString()}"`;
  return `ends_at.gte.${an},and(ends_at.is.null,starts_at.gte.${an})`;
}

async function sureli<T>(is: PromiseLike<T>, sure: number): Promise<T> {
  let zamanlayici: ReturnType<typeof setTimeout> | undefined;
  const zaman = new Promise<never>((_, reddet) => {
    zamanlayici = setTimeout(() => reddet(new ZamanAsimi('zaman-asimi')), sure);
  });
  try {
    return await Promise.race([is, zaman]);
  } finally {
    clearTimeout(zamanlayici);
  }
}

/** Yayındaki, bitmemiş etkinlikler; başlangıca göre artan. */
export async function yayindakiEtkinlikler(
  istemci: SupabaseClient = supabaseAl(),
  simdi: Date = new Date(),
  sure = ZAMAN_ASIMI_MS,
): Promise<Etkinlik[]> {
  const { data, error } = await sureli(
    istemci
      .from('discover_events')
      .select(ETKINLIK_SECIMI)
      .eq('status', 'published')
      .or(bitmemisSuzgeci(simdi))
      .order('starts_at', { ascending: true })
      .limit(ETKINLIK_LIMITI),
    sure,
  );
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown[]).map(etkinlige);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Tek etkinlik (yayındaysa); yoksa null. Kimlik uuid değilse sunucuya
 * gitmeden null — geçersiz uuid PostgREST'te "yüklenemedi" olurdu, doğru
 * cümle "bulunamadı" (firsatAyrintisi ile aynı karar).
 */
export async function etkinlikAyrintisi(id: string, istemci?: SupabaseClient, sure = ZAMAN_ASIMI_MS): Promise<Etkinlik | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await sureli(
    (istemci ?? supabaseAl()).from('discover_events').select(ETKINLIK_SECIMI).eq('id', id).eq('status', 'published').maybeSingle(),
    sure,
  );
  if (error) throw new Error(error.message);
  return data ? etkinlige(data) : null;
}

/* ─────────────────────── Görünen metinler ─────────────────────── */

const SAAT_MS = 3600000;
/* Türkiye 2016'dan beri sabit UTC+3 (ilan-bicimi.ts TR_FARK_MS ile aynı varsayım). */
const TR_FARK_MS = 3 * SAAT_MS;

/** Zaman damgası → ms; Postgres'in mikro saniyeli ve "+03" biçimi Hermes'te okunsun diye trGunu'yla aynı düzeltme. */
function anMs(deger: string): number | null {
  const ms = Date.parse(deger.replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d{2})$/, '$1:00'));
  return Number.isNaN(ms) ? null : ms;
}

/** Türkiye saati "20:00"; gece yarısı tam ise null (aşağıdaki not). */
function saatMetni(deger: string): string | null {
  const ms = anMs(deger);
  if (ms == null) return null;
  const t = new Date(ms + TR_FARK_MS);
  const saat = t.getUTCHours();
  const dakika = t.getUTCMinutes();
  /*
    Saatsiz kaynak etkinliği günün başına yazılıyor; "00:00" bilgi değil,
    uydurma bir saat olurdu. Gerçek gece yarısı başlangıcı da yalnız gün
    olarak görünür — eksik bilgi, yanlış bilgiden iyi.
  */
  if (saat === 0 && dakika === 0) return null;
  return `${String(saat).padStart(2, '0')}:${String(dakika).padStart(2, '0')}`;
}

/**
 * Tarih satırı: "24 Ara · 20:00", aynı gün bitiyorsa "24 Ara · 20:00–22:00",
 * birden çok günse "18 Mar – 19 Mar". Yıl yalnız bu yıl değilse yazılıyor
 * (gunMetni). Başlangıç okunamazsa null: satır çizilmez.
 */
export function etkinlikTarihi(e: Pick<Etkinlik, 'baslangic' | 'bitis'>, simdi: Date = new Date()): string | null {
  const bugun = trGunu(simdi.toISOString());
  const ilk = trGunu(e.baslangic);
  if (ilk == null || bugun == null) return null;
  const son = e.bitis ? trGunu(e.bitis) : null;
  if (son != null && son > ilk) return `${gunMetni(ilk, bugun)} – ${gunMetni(son, bugun)}`;
  const bas = saatMetni(e.baslangic);
  const bit = e.bitis && son === ilk ? saatMetni(e.bitis) : null;
  if (!bas) return gunMetni(ilk, bugun);
  return `${gunMetni(ilk, bugun)} · ${bas}${bit && bit !== bas ? `–${bit}` : ''}`;
}

/** Yer satırı: fiziksel "Mekân, Şehir"; çevrim içi "Çevrim içi"; karma ikisi. Bilinmiyorsa null. */
export function etkinlikYeri(e: Pick<Etkinlik, 'bicim' | 'mekan' | 'sehir'>): string | null {
  const fiziksel = [e.mekan, e.sehir].filter(Boolean).join(', ');
  if (e.bicim === 'online') return 'Çevrim içi';
  if (e.bicim === 'hybrid') return fiziksel ? `${fiziksel} · Çevrim içi` : 'Çevrim içi';
  return fiziksel || null;
}

/** "1.250" / "1.250,50": Hermes'te toLocaleString'e güvenmeden (sayiMetni gibi). */
function tutarMetni(n: number): string {
  const kurus = Math.round((n - Math.trunc(n)) * 100);
  return kurus ? `${sayiMetni(n)},${String(kurus).padStart(2, '0')}` : sayiMetni(n);
}

/*
  Ücret satırı: is_free → "Ücretsiz"; değilse yalnız dolu ve sıfırdan
  büyük fiyatlar ("0 TL" yazılmaz — ücretsizlik ayrı alanla belirtiliyor).
  Para birimi sütunu yok; kaldırılan web Keşfet ayrıntısı da fiyatı TL
  yazıyordu ("Öğrenci: 150 TL", "Normal: 250 TL" — KesfetDetailPage,
  67f56ed9 öncesi). Aynı sözcükler. Hiçbir bilgi yoksa null: satır yok.
*/
export function ucretMetni(e: Pick<Etkinlik, 'ucretsiz' | 'ogrenciFiyati' | 'tamFiyat'>): string | null {
  if (e.ucretsiz) return 'Ücretsiz';
  const parcalar = [
    e.ogrenciFiyati != null && e.ogrenciFiyati > 0 ? `Öğrenci: ${tutarMetni(e.ogrenciFiyati)} TL` : null,
    e.tamFiyat != null && e.tamFiyat > 0 ? `Normal: ${tutarMetni(e.tamFiyat)} TL` : null,
  ].filter(Boolean);
  return parcalar.length ? parcalar.join(' · ') : null;
}

/** Hedef kitle satırı ("Öğrenciler, Üniversite öğrencileri"); tanınan değer yoksa null. */
export function hedefKitleMetni(e: Pick<Etkinlik, 'hedefKitle'>): string | null {
  return e.hedefKitle.length ? e.hedefKitle.join(', ') : null;
}

/** Son kayıt günü; geçmişse ya da yoksa null. */
export function sonKayitMetni(e: Pick<Etkinlik, 'sonKayit'>, simdi: Date = new Date()): string | null {
  if (!e.sonKayit) return null;
  const gun = trGunu(e.sonKayit);
  const bugun = trGunu(simdi.toISOString());
  if (gun == null || bugun == null || gun < bugun) return null;
  return `Son kayıt ${gunMetni(gun, bugun)}`;
}

/*
  Alt düğme: bilet/kayıt adresi varsa ona, yoksa resmî kaynağa. Etiket
  adresin ne olduğunu söylüyor: ücretli ve kayıt istemeyen etkinliğin
  bilet bağlantısına "Kayıt Ol" demek yanlış olurdu. İkisi de yoksa ya
  da güvenli değilse düğme yok.
*/
export function etkinlikEylemi(
  e: Pick<Etkinlik, 'biletAdresi' | 'kaynakAdresi' | 'ucretsiz' | 'kayitGerekli'>,
): { etiket: string; adres: string } | null {
  if (e.biletAdresi) return { etiket: e.ucretsiz || e.kayitGerekli ? 'Kayıt Ol' : 'Bilet Al', adres: e.biletAdresi };
  if (e.kaynakAdresi) return { etiket: 'Ayrıntılar', adres: e.kaynakAdresi };
  return null;
}
