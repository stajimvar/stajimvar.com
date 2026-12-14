/**
 * STAJ VE İŞ TERCİHLERİ (mobil, 14 Aralık 2026) — web'in tercih formunun
 * (ArayisKartlari › TercihFormu) ve arayisTercihleriniKaydet'in mobil
 * karşılığı. Yeni tablo, RPC ya da göç YOK: web'le aynı sekiz sütun.
 *
 * YAZMA NEDEN GÜVENLİ (göçler okundu):
 * · RLS: "ogrenci kendi profili" (0001_initial_schema) — `for all using
 *   (id = auth.uid()) with check (id = auth.uid())`. Başkasının satırı
 *   güncellenemez; istek yine de `.eq('id', kendi id)` ile daraltılıyor.
 * · Sütun izni: 20270310010000 başlığında yazdığı gibi authenticated
 *   rolünün student_profiles'ta tablo düzeyi UPDATE yetkisi var; hiçbir
 *   göç bu tabloda UPDATE'i geri almıyor. Web aynı istemci yetkisiyle
 *   yazıyor.
 * · Kısıtlar (20270310010000): staj_turu_gecerli, staj_suresi_gecerli,
 *   staj/is_calisma_sekli_gecerli, is_turu_gecerli, is_pozisyonlari_sinirli
 *   (≤ 10 öğe, toplam ≤ 800 karakter). Değerler ortak sözlükten geliyor;
 *   uzunluk sınırı POZISYON_EN_UZUN ile istemcide de tutuluyor.
 * · Tetikleyiciler: arayan_damgasi yalnız *_arayan_at / *_onay_at /
 *   *_otomatik_pasif_at damgalarına bakıyor; tercih sütunlarına dokunmuyor
 *   ve bu modül o damgaları göndermiyor. touch_updated_at updated_at'i
 *   yeniliyor; bolum_girilince_tamamla yalnız `department` değişince.
 *
 * GÖVDE WEB'LE AYNI: web formu bir tarafın (staj ya da iş) DÖRT alanını
 * birlikte gönderiyor, değişmeyeni ayıklamıyor; burada da öyle. Dizi
 * temizliği (kırp, boşu at) arayisTercihleriniKaydet'in `dizi`'si, metin
 * temizliği `metin`'i; pozisyonlardaki 10 sınırı web formunun virgulle'si.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AY_ADLARI,
  CALISMA_SEKILLERI,
  IS_POZISYON_SINIRI,
  IS_TURLERI,
  STAJ_SURELERI,
  STAJ_TURLERI,
  translateError,
  type StudentProfile,
} from '../ortak/ortak';
import { supabaseAl } from './istemci';

export type TercihTuru = 'staj' | 'is';
export type Secenek = { id: string; etiket: string };

export const STAJ_TURU_SECENEKLERI: readonly Secenek[] = STAJ_TURLERI;
export const STAJ_SURESI_SECENEKLERI: readonly Secenek[] = STAJ_SURELERI;
export const IS_TURU_SECENEKLERI: readonly Secenek[] = IS_TURLERI;
export const CALISMA_SEKLI_SECENEKLERI: readonly Secenek[] = CALISMA_SEKILLERI;
export const POZISYON_SINIRI: number = IS_POZISYON_SINIRI;
/*
  Tek pozisyonun en uzun hâli: kısıt toplamı 800 karakterle sınırlıyor
  (is_pozisyonlari_sinirli); 10 × 80 = 800, yani her öğe 80'de kalırsa
  toplam asla aşılmaz ve kısıt hatası öğrenciye "kaydedilemedi" diye
  dönmez. Web'in tek metin kutusu da 800'le sınırlı (maxLength).
*/
export const POZISYON_EN_UZUN = 80;

export interface StajTercihi {
  stajTuru: string | null;
  stajBaslangic: string | null;
  stajSuresi: string | null;
  stajCalismaSekli: string[];
}
export interface IsTercihi {
  isTuru: string[];
  isPozisyonlari: string[];
  isBaslangic: string | null;
  isCalismaSekli: string[];
}

/** Tam profilden (tamProfilOku → web'in toStudentProfile'ı) bir tarafın tercihleri. */
export function stajTercihiOku(p: StudentProfile): StajTercihi {
  return {
    stajTuru: p.stajTuru ?? null,
    stajBaslangic: p.stajBaslangic ?? null,
    stajSuresi: p.stajSuresi ?? null,
    stajCalismaSekli: [...(p.stajCalismaSekli ?? [])],
  };
}
export function isTercihiOku(p: StudentProfile): IsTercihi {
  return {
    isTuru: [...(p.isTuru ?? [])],
    isPozisyonlari: [...(p.isPozisyonlari ?? [])],
    isBaslangic: p.isBaslangic ?? null,
    isCalismaSekli: [...(p.isCalismaSekli ?? [])],
  };
}

const metin = (v: string | null | undefined) => (v && v.trim() ? v.trim() : null);
const dizi = (v: readonly string[] | null | undefined) => (v ?? []).map((x) => x.trim()).filter(Boolean);

/** Web'in arayisTercihleriniKaydet gövdesi; bir tarafın dört sütunu birlikte. */
export function stajGovdesi(t: StajTercihi) {
  return {
    staj_turu: t.stajTuru ?? null,
    staj_baslangic: metin(t.stajBaslangic),
    staj_suresi: t.stajSuresi ?? null,
    staj_calisma_sekli: dizi(t.stajCalismaSekli),
  };
}
export function isGovdesi(t: IsTercihi) {
  return {
    is_turu: dizi(t.isTuru),
    is_pozisyonlari: dizi(t.isPozisyonlari).slice(0, IS_POZISYON_SINIRI),
    is_baslangic: metin(t.isBaslangic),
    is_calisma_sekli: dizi(t.isCalismaSekli),
  };
}

/*
  "Değişti mi?" sunucuya gidecek gövdeyle ölçülüyor, ekrandaki hâlle
  değil: çoklu seçimde aynı öğeleri farklı sırayla seçmek kaydı
  değiştirmiyorsa düğme açılmasın. Sıra yine de gönderiliyor (web gibi);
  karşılaştırma için sıralanmış kopya kullanılıyor.
*/
function karsilastirmaAnahtari(g: Record<string, unknown>): string {
  const k: Record<string, unknown> = {};
  for (const [ad, deger] of Object.entries(g)) {
    k[ad] = Array.isArray(deger) && ad !== 'is_pozisyonlari' ? [...deger].sort() : deger;
  }
  return JSON.stringify(k);
}
export function stajDegistiMi(ilk: StajTercihi, simdi: StajTercihi): boolean {
  return karsilastirmaAnahtari(stajGovdesi(ilk)) !== karsilastirmaAnahtari(stajGovdesi(simdi));
}
export function isDegistiMi(ilk: IsTercihi, simdi: IsTercihi): boolean {
  return karsilastirmaAnahtari(isGovdesi(ilk)) !== karsilastirmaAnahtari(isGovdesi(simdi));
}

export const KAYIT_HATASI = 'Tercihlerin kaydedilemedi. Bağlantını kontrol edip tekrar dene.';

/** Yalnız kendi satırı; hata olursa fırlatır (ekran değerleri korur ve KAYIT_HATASI'nı yazar). */
export async function tercihleriKaydet(
  kullaniciId: string,
  govde: ReturnType<typeof stajGovdesi> | ReturnType<typeof isGovdesi>,
  istemci: SupabaseClient = supabaseAl(),
): Promise<void> {
  const { error } = await istemci.from('student_profiles').update(govde).eq('id', kullaniciId);
  if (error) throw new Error(translateError(error.message));
}

/* ------------------------------------------------------------------ */
/* AY SEÇİCİ — tarih seçici paketi yok; ayın 1'i olarak kaydedilir      */
/* ------------------------------------------------------------------ */

/*
  NEDEN AY, GÜN DEĞİL: web'de takvimden gün seçiliyor ama şirkete giden
  özet de "Başlangıç: 01.07.2027" gibi tek tarih. Mobilde paket
  eklenmeden takvim çizmek yerine ay listesi (görev tanımı, 14 Aralık
  2026); ay YYYY-AA-01 olarak yazılır. Web'de girilmiş başka bir gün (2027-06-15)
  ekranda o ayın adıyla görünür ve öğrenci başka bir şey seçmedikçe AYNEN
  korunur — açıp kaydetmek günü sessizce 1'e çevirmez.
*/
export const AY_SAYISI = 18;
const AY_DESENI = /^(\d{4})-(\d{2})-(\d{2})/;

/** "2027-07-01" → "Temmuz 2027"; geçersizse null. Saat dilimine takılmasın diye parçalanıyor. */
export function ayEtiketi(gun: string | null | undefined): string | null {
  const m = AY_DESENI.exec(String(gun ?? ''));
  if (!m) return null;
  const ay = Number(m[2]);
  return ay >= 1 && ay <= 12 ? `${AY_ADLARI[ay - 1]} ${m[1]}` : null;
}

/** Aynı ay mı (gün önemsiz): seçili satırı işaretlemek için. */
export function ayniAy(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = AY_DESENI.exec(String(a ?? ''));
  const y = AY_DESENI.exec(String(b ?? ''));
  return Boolean(x && y && x[1] === y[1] && x[2] === y[2]);
}

/*
  İçinde bulunulan aydan başlayarak AY_SAYISI ay. "Bugün" İstanbul'a göre:
  Hermes'te Intl'e güvenilmediği için sabit +3 saat (arayis.ts gunAyYil ve
  bildirim.ts ile aynı karar); ay sınırında gece 00-03 arası UTC'de hâlâ
  önceki ay olurdu.
*/
export function aySecenekleri(simdi: Date = new Date(), adet = AY_SAYISI): Secenek[] {
  const t = new Date(simdi.getTime() + 3 * 60 * 60 * 1000);
  let yil = t.getUTCFullYear();
  let ay = t.getUTCMonth();
  const liste: Secenek[] = [];
  for (let i = 0; i < adet; i += 1) {
    const id = `${yil}-${String(ay + 1).padStart(2, '0')}-01`;
    liste.push({ id, etiket: `${AY_ADLARI[ay]} ${yil}` });
    ay += 1;
    if (ay === 12) {
      ay = 0;
      yil += 1;
    }
  }
  return liste;
}

/* ------------------------------------------------------------------ */
/* POZİSYON ÇİPLERİ                                                     */
/* ------------------------------------------------------------------ */

/* Türkçe büyük/küçük harf: "İ"/"I" toLowerCase'te yanlış katlanıyor; Hermes'te toLocaleLowerCase('tr') güvencesiz. */
const katla = (s: string) => s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().replace(/\s+/g, ' ');

export type PozisyonSorunu = 'bos' | 'cift' | 'sinir' | null;

/** Yeni pozisyon: kırpılır; boş, aynısı (harf büyüklüğü önemsiz) ya da sınır dolu ise liste değişmez. */
export function pozisyonEkle(liste: readonly string[], girdi: string): { liste: string[]; sorun: PozisyonSorunu } {
  const yeni = girdi.trim().replace(/\s+/g, ' ').slice(0, POZISYON_EN_UZUN);
  if (!yeni) return { liste: [...liste], sorun: 'bos' };
  if (liste.length >= IS_POZISYON_SINIRI) return { liste: [...liste], sorun: 'sinir' };
  if (liste.some((x) => katla(x.trim()) === katla(yeni))) return { liste: [...liste], sorun: 'cift' };
  return { liste: [...liste, yeni], sorun: null };
}

export function pozisyonCikar(liste: readonly string[], sira: number): string[] {
  return liste.filter((_, i) => i !== sira);
}

/* Çoklu seçim: varsa çıkar, yoksa sözlük sırasıyla ekle (web'in Haplar'ı gibi değer listesi). */
export function cokluSecimCevir(secili: readonly string[], id: string, secenekler: readonly Secenek[]): string[] {
  const kume = new Set(secili);
  if (kume.has(id)) kume.delete(id);
  else kume.add(id);
  return secenekler.map((x) => x.id).filter((x) => kume.has(x));
}

export const etiketBul = (secenekler: readonly Secenek[], id: string | null | undefined) =>
  secenekler.find((x) => x.id === id)?.etiket ?? null;
