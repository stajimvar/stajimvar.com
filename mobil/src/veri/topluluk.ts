/**
 * TOPLULUK (mobil B6-5) — web'in src/lib/queries/sosyal.ts ve
 * src/lib/queries/engel.ts dosyalarının ince kopyası.
 *
 * Web dosyaları tarayıcı istemcisine bağlı, içe alınamıyor. Alan adları,
 * RPC parametreleri ve kullanıcı cümleleri web'le aynı; web'deki bir
 * değişiklik buraya da elle taşınmalı. Saf kurallar (beğeni geçişi)
 * ortak kapıdan, kopyasız geliyor (sosyal-etkilesim.mjs).
 *
 * GÖRÜNÜRLÜK SUNUCUDA: hangi paylaşımın akışa gireceğini
 * `akis_paylasimlari`, hangi satırın okunacağını `posts` politikası
 * söylüyor. Burada ikinci bir görünürlük kuralı yok; istemci yalnız
 * sunucunun verdiğini çiziyor.
 *
 * YAZMA YOLLARI web'in kullandıklarıyla sınırlı: `posts` yalnız RPC'den
 * (sosyal_paylasim_baslat, sosyal_kulup_paylasimi_baslat, _tamamla,
 * _iptal); üç istisna var, üçü de kendi satırına: kendi
 * taslağının tür etiketi (`tur` sütununa verilen güncelleme izni,
 * 20270320010000 — web de böyle yazıyor) ve eski "bağlantılarım"
 * paylaşımını sahibinin açması (paylasimiAlanaAc), kulüpten kaldırma (paylasimiArsivle). Beğeni/kayıt kendi
 * satırına insert/delete, engel `blocks`, şikâyet `reports` insert.
 *
 * YORUMLAR ayrı dosyada (yorum.ts), bağlantı düğmesi baglanti.ts'te.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { gecenSure, UYGUNSUZ_GORSEL_MESAJI, uygunsuzMetinMi } from '../ortak/ortak';
import { tarihDuzelt } from './bildirim';
import type { GorselDenetleyici } from './gorsel-denetimi';
import { konumBilgisiniTemizle } from './gorsel-temizle';
import { EszamanlilikSiniri, VeriAdresiOnbellegi } from './akis-yukleme';
import { yayinEtiketi } from './ilan-bicimi';
import { supabaseAl } from './istemci';
import { hataTuru } from './katalog';

/* ------------------------------------------------------------ hata */

/** Web'deki SosyalHata'nın karşılığı: cümle + kod. */
export class SosyalHata extends Error {
  kod: string;
  constructor(mesaj: string, kod: string) {
    super(mesaj);
    this.name = 'SosyalHata';
    this.kod = kod;
  }
}

type SunucuHatasi = { code?: string; message?: string; details?: string };

/*
  GENEL DAL: web burada ham PostgREST metnini cümleye ekliyor; mobilde
  (mesaj.ts ile aynı karar) ham metin ekrana basılmıyor. Ağ hatası
  `baglanti` koduyla ayrılıyor ki liste ekranı "İnternet bağlantısı yok"
  ile "yüklenemedi"yi ayrı yazsın.
*/
export function genelHata(baglam: string, error: SunucuHatasi | null | undefined): SosyalHata {
  const ag = hataTuru(new Error(error?.message ?? '')) === 'baglanti';
  return new SosyalHata(`${baglam}. Bağlantını kontrol edip yeniden dene.`, ag ? 'baglanti' : 'sunucu');
}

/** Liste ekranlarının hata türü: SosyalHata'nın kodu, değilse ağ/sunucu ayrımı. */
export function ekranHataTuru(e: unknown): 'baglanti' | 'sunucu' | 'zaman-asimi' {
  if (e instanceof SosyalHata) return e.kod === 'baglanti' ? 'baglanti' : 'sunucu';
  return hataTuru(e);
}

/* ------------------------------------------------------ paylaşım tipleri */

/*
  KİTLE SEÇİMİ YOK (28 Aralık 2026, kullanıcı kararı): öğrencinin her yeni
  profil paylaşımı 'profil'. Eski iki kitle yalnız okunuyor. Tanınmayan
  değer 'bilinmiyor': eskiden "bağlantılarım" sayılıyordu, yani sonradan
  eklenen her kitle (kulüp dahil) yanlış kitleyle anlatılırdı.
*/
export type PaylasimKitlesi = 'profil';
export type SirketKitlesi = 'sirket';
const OKUNAN_KITLELER = ['profil', 'kulup', 'baglantilarim', 'alan-toplulugum', 'resmi', 'sirket'] as const;
export type OkunanKitle = (typeof OKUNAN_KITLELER)[number] | 'bilinmiyor';

export interface PaylasimGorseli {
  sira: number;
  storageYolu: string;
  /** Boşsa null kalır; alt metin uydurulmaz (web'deki gerekçe). */
  alt: string | null;
  genislik: number | null;
  yukseklik: number | null;
}

/*
  PAYLAŞIM TÜRÜ — web'in PAYLASIM_TURLERI'yle aynı dört değer
  (posts_tur_gecerli kısıtı). `cogul` akış süzgecinde, `etiket` seçicide
  ve kart hapında. Web listesi tarayıcı istemcisine bağlı dosyada durduğu
  için ortak kapıdan alınamıyor; eşitliği topluluk-kaynak testi okuyor.
*/
export const PAYLASIM_TURLERI = [
  { deger: 'deneyim', etiket: 'Deneyim', cogul: 'Deneyimler' },
  { deger: 'soru', etiket: 'Soru', cogul: 'Sorular' },
  { deger: 'proje', etiket: 'Proje', cogul: 'Projeler' },
  { deger: 'etkinlik', etiket: 'Etkinlik', cogul: 'Etkinlikler' },
] as const;
export type PaylasimTuru = (typeof PAYLASIM_TURLERI)[number]['deger'];

export function paylasimTuruOku(deger: unknown): PaylasimTuru | null {
  return PAYLASIM_TURLERI.some((t) => t.deger === deger) ? (deger as PaylasimTuru) : null;
}

export interface SosyalPaylasim {
  id: string;
  /** Tür etiketi; tanınmayan ya da boş değer null (hap çizilmez). */
  tur: PaylasimTuru | null;
  aciklama: string | null;
  /** Sunucu damgası OLDUĞU GİBİ; ekranda anDamgasi ile okunur. */
  olusturmaAni: string;
  arsivAni: string | null;
  kitle: OkunanKitle;
  /** Yalnız kulüp paylaşımında dolu (`posts.kulup_id`). */
  kulupId: string | null;
  gorselSayisi: number;
  gorseller: PaylasimGorseli[];
  kapakYolu: string | null;
  kapakAlt: string | null;
}

export interface AkisPaylasimi extends SosyalPaylasim {
  yazarId: string;
  /** Paylaşımın kitlesinden ('resmi'); yazarın bayrağından değil (web'deki gerekçe). */
  resmiMi: boolean;
  yazar: {
    kullaniciAdi: string | null;
    gorunenAd: string | null;
    sektorAdi: string | null;
    bolumAdi: string | null;
    /** Özel kovadaki depolama yolu, adres değil; oturumla indirilir (KarsiGorseli, ProfilFotografi). */
    avatarYolu: string | null;
    resmiMi: boolean;
    sirketId: string | null;
    logoAdresi: string | null;
  };
}

export const PAYLASIM_ALANLARI =
  'id, aciklama, kitle, kulup_id, tur, created_at, archived_at, post_media ( sira, storage_path, alt, genislik, yukseklik )';
export const YAZAR_ALANLARI =
  'profile_id, username, gorunen_ad, avatar_path, resmi_mi, sirket_id, departments ( ad ), sectors!social_profiles_sector_id_fkey ( ad ), companies!social_profiles_sirket_id_fkey ( logo_url )';

export function paylasimSatiriCevir(satir: any): SosyalPaylasim {
  const gorseller: PaylasimGorseli[] = [...(satir.post_media ?? [])]
    .sort((a: any, b: any) => Number(a.sira) - Number(b.sira))
    .map((m: any) => ({
      sira: Number(m.sira),
      storageYolu: m.storage_path,
      alt: m.alt ?? null,
      genislik: m.genislik ?? null,
      yukseklik: m.yukseklik ?? null,
    }));
  const kapak = gorseller[0] ?? null;
  return {
    id: satir.id,
    tur: paylasimTuruOku(satir.tur),
    aciklama: satir.aciklama ?? null,
    olusturmaAni: satir.created_at,
    arsivAni: satir.archived_at ?? null,
    kitle: OKUNAN_KITLELER.includes(satir.kitle) ? satir.kitle : 'bilinmiyor',
    kulupId: satir.kulup_id ?? null,
    gorselSayisi: gorseller.length,
    gorseller,
    kapakYolu: kapak?.storageYolu ?? null,
    kapakAlt: kapak?.alt ?? null,
  };
}

function yazarCevir(p: any): AkisPaylasimi['yazar'] {
  return {
    kullaniciAdi: p.username ?? null,
    gorunenAd: p.gorunen_ad ?? null,
    sektorAdi: p.sectors?.ad ?? null,
    bolumAdi: p.departments?.ad ?? null,
    avatarYolu: p.avatar_path ?? null,
    resmiMi: p.resmi_mi === true,
    sirketId: p.sirket_id ?? null,
    logoAdresi: p.companies?.logo_url ?? null,
  };
}

/** Kartta görünen ad: görünen ad, yoksa @kullanıcı adı, o da yoksa "Kişi" (web AkisKarti). */
export function yazarAdi(y: { gorunenAd: string | null; kullaniciAdi: string | null }): string {
  return y.gorunenAd ?? (y.kullaniciAdi ? `@${y.kullaniciAdi}` : 'Kişi');
}

const GUN_MS = 86400000;

/*
  Zaman: bir haftadan yeni ise web'in gecenSure'u ("2 dk önce", "dün");
  eskisi yayinEtiketi ("28 Kas"). gecenSure eski tarihte toLocaleDateString
  çağırıyor; Hermes'te Intl'e güvenilmediği için o dala hiç girilmiyor.
*/
export function paylasimZamani(damga: string, simdi: Date = new Date()): string {
  const an = tarihDuzelt(String(damga ?? ''));
  const t = Date.parse(an);
  if (Number.isNaN(t)) return '';
  if (simdi.getTime() - t < 6 * GUN_MS) return gecenSure(an, simdi);
  return yayinEtiketi(an, simdi) ?? '';
}

/* ------------------------------------------------------------- akış */

/** Web'deki AKIS_SAYFA_BOYU; sunucu en çok 50 veriyor. */
export const AKIS_SAYFA_BOYU = 20;

export interface AkisSayfasi {
  paylasimlar: AkisPaylasimi[];
  /**
   * Sonraki sayfanın imleci: RPC'nin döndürdüğü SON satırın damgası,
   * süzgeçten ÖNCE. Resmî sessizlik bir sayfanın bütün satırlarını
   * eleyebilir; imleç süzülmüş listeden alınsaydı akış orada dururdu.
   */
  imlec: string | null;
  /** RPC sayfa boyundan az satır verdiyse akışın sonu. */
  sonMu: boolean;
  /** Resmî içerik sessizde mi: ekran geri açma yolunu gösterebilsin (web'deki satır). */
  sessiz: boolean;
}

/**
 * Resmî içerik sessizde mi — satır VARSA sessiz. Okunamazsa false: süzgeç
 * bir yetki kapısı değil, tercih (web'deki resmiSessizMi).
 */
export async function resmiSessizMi(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<boolean> {
  const { data, error } = await istemci.from('sosyal_resmi_sessiz').select('profile_id').eq('profile_id', kullaniciId).maybeSingle();
  if (error) return false;
  return data !== null;
}

/** Sesi aç — yalnız kendi satırı (web'deki resmiSessizYaz(false)). */
export async function resmiSesiAc(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('sosyal_resmi_sessiz').delete().eq('profile_id', kullaniciId);
  if (error) throw genelHata('Sesi açılamadı', error);
}

/**
 * Resmî içeriği sessize al — web'in resmiSessizYaz(true)'su: kendi satırım,
 * `profile_id` çakışmasında tekrar yazılmaz. Engel resmî paylaşıma işlemiyor
 * (paylasim_gorunur'un 'resmi' dalı engelli_mi'ye bakmıyor, 20270227010000);
 * resmî kaynağın kullanıcı elindeki tek kapatma yolu bu.
 */
export async function resmiSessizeAl(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('sosyal_resmi_sessiz').upsert({ profile_id: kullaniciId }, { onConflict: 'profile_id' });
  if (error) throw genelHata('Sessize alınamadı', error);
}

export type PaylasimMenuEylemi = 'sikayet' | 'engelle' | 'sessiz';

/**
 * ⋯ menüsünün seçenekleri. Resmî paylaşımda (kitle 'resmi') "engelle" YOK:
 * sunucu o dalda engeli tanımıyor, engel satırı yazılır ama akış yenilenince
 * resmî paylaşım geri gelirdi — işe yaramayan bir düğme. Yerine web'deki gibi
 * "Sessize al". Şikâyet iki durumda da var.
 */
export function paylasimMenusu(p: { resmiMi: boolean }): PaylasimMenuEylemi[] {
  return p.resmiMi ? ['sikayet', 'sessiz'] : ['sikayet', 'engelle'];
}

/**
 * Akış sayfası — web'in akisiGetir'i, sayfalı.
 *
 * İMLEÇ SUNUCUNUN: `p_oncesi` bir önceki sayfanın son damgası (ham, kırpılmadan;
 * mesaj.ts'teki gerekçe: milisaniyeye kırpılan damga aynı milisaniyedeki
 * satırı sayfadan düşürürdü). Web akışı yalnız ilk sayfayı okuyor; mobilde
 * sonsuz kaydırma aynı RPC'nin aynı parametresiyle.
 */
export async function akisiGetir(
  kullaniciId: string,
  secenek: { oncesi?: string | null; adet?: number } = {},
  istemci: SupabaseClient = supabaseAl(),
): Promise<AkisSayfasi> {
  const adet = secenek.adet ?? AKIS_SAYFA_BOYU;
  const [{ data: kimlikler, error: kimlikHatasi }, sessiz] = await Promise.all([
    istemci.rpc('akis_paylasimlari', { p_adet: adet, p_oncesi: secenek.oncesi ?? null }),
    resmiSessizMi(kullaniciId, istemci),
  ]);
  if (kimlikHatasi) throw genelHata('Akış alınamadı', kimlikHatasi);
  const satirlarRpc = (kimlikler ?? []) as { id: string; created_at: string }[];
  const imlec = satirlarRpc.length ? satirlarRpc[satirlarRpc.length - 1].created_at : null;
  const sonMu = satirlarRpc.length < adet;
  const idler = satirlarRpc.map((k) => k.id);
  if (!idler.length) return { paylasimlar: [], imlec, sonMu: true, sessiz };

  const { data, error } = await istemci
    .from('posts')
    .select(`author_id, ${PAYLASIM_ALANLARI}`)
    .in('id', idler)
    .order('created_at', { ascending: false });
  if (error) throw genelHata('Akış alınamadı', error);

  const tum = (data ?? []) as any[];
  const satirlar = sessiz ? tum.filter((s) => s.kitle !== 'resmi') : tum;
  if (!satirlar.length) return { paylasimlar: [], imlec, sonMu, sessiz };

  return { paylasimlar: await yazarlarlaEsle(satirlar, istemci), imlec, sonMu, sessiz };
}

/** Ana akış ve kulüp akışı ortak: gövde satırları + yazarların profili. */
async function yazarlarlaEsle(satirlar: any[], istemci: SupabaseClient): Promise<AkisPaylasimi[]> {
  if (!satirlar.length) return [];
  const yazarIdler = [...new Set(satirlar.map((s) => String(s.author_id)))];
  const { data: profiller, error: profilHatasi } = await istemci.from('social_profiles').select(YAZAR_ALANLARI).in('profile_id', yazarIdler);
  if (profilHatasi) throw genelHata('Akıştaki profiller alınamadı', profilHatasi);
  const harita = new Map<string, AkisPaylasimi['yazar']>();
  for (const p of (profiller ?? []) as any[]) harita.set(String(p.profile_id), yazarCevir(p));

  /* Profili gelmeyen satır çizilmiyor: kime ait olduğu bilinmeyen gönderi yayımlanmaz (web). */
  return satirlar
    .map((s): AkisPaylasimi | null => {
      const yazar = harita.get(String(s.author_id));
      if (!yazar) return null;
      return { ...paylasimSatiriCevir(s), yazarId: String(s.author_id), resmiMi: s.kitle === 'resmi', yazar };
    })
    .filter((x): x is AkisPaylasimi => x !== null);
}

/** Tek paylaşım (web'in paylasimiGetir'i). Satır ya da yazarı gelmezse null: "ulaşılamıyor". */
export async function paylasimiGetir(postId: string, istemci: SupabaseClient = supabaseAl()): Promise<AkisPaylasimi | null> {
  const { data, error } = await istemci
    .from('posts')
    .select(`author_id, ${PAYLASIM_ALANLARI}`)
    .eq('id', postId)
    .eq('durum', 'hazir')
    .is('archived_at', null)
    .maybeSingle();
  if (error) throw genelHata('Paylaşım alınamadı', error);
  if (!data) return null;
  const satir: any = data;
  const yazarId = String(satir.author_id);
  const { data: profil, error: profilHatasi } = await istemci.from('social_profiles').select(YAZAR_ALANLARI).eq('profile_id', yazarId).maybeSingle();
  if (profilHatasi) throw genelHata('Paylaşımın yazarı alınamadı', profilHatasi);
  if (!profil) return null;
  return { ...paylasimSatiriCevir(satir), yazarId, resmiMi: satir.kitle === 'resmi', yazar: yazarCevir(profil) };
}

/* ------------------------------------------------------------ görsel */

export const SOSYAL_PAYLASIM_KOVASI = 'sosyal-paylasim';
/*
  Profil fotoğrafı kovası (web SOSYAL_AVATAR_KOVASI, 20260924020000):
  `public = false`. Paylaşım görseliyle aynı indirme yolundan, aynı
  önbellekten iner; kova önbellek anahtarına girer, iki kovada aynı yol
  birbirinin yerine geçmesin.
*/
export const SOSYAL_AVATAR_KOVASI = 'sosyal-avatar';

/* Kova adlarında '/' yok: "kova/yol" anahtarı iki kova arasında çakışamaz. */
const onbellekAnahtari = (kova: string, yol: string) => `${kova}/${yol}`;

/*
  ÖNBELLEK (Y6): akışın ilk açılışı emülatörde 10 saniyeyi aştı; her kart
  görselini her bağlanışta yeniden indiriyordu (akis-yukleme.ts'teki ölçüm
  notu). Sonuç artık storage yoluyla saklanıyor; 40 görsel ya da 40 MB
  karakterlik data: adresi, hangisi önce dolarsa. Sınırlar ölçümden değil
  tahminden: bir sayfa 20 paylaşım, kapak görseli kova sınırı 5 MB.

  YETKİ ÖNBELLEKTE DONMAZ MI: önbellek yalnız bu oturumun indirdiğini
  tutuyor; oturum sahibi değişince (çıkış ya da başka hesap) boşalıyor,
  sırada bekleyen eski indirmeler başlamadan düşüyor ve uçuştaki eski
  indirmenin sonucu yeni nesle yazılmıyor. Engel/arşiv sonrası aynı
  oturumda görsel önbellekten görünebilir; kart zaten akıştan kalkıyor
  (paylasimiGetir ve akisiGetir sunucudan geliyor).

  Hata ve yetkisizlik (null) saklanmıyor: bir sonraki bağlanışta yeniden
  denenir.
*/
export const GORSEL_ONBELLEK_ADEDI = 40;
export const GORSEL_ONBELLEK_UZUNLUGU = 40 * 1024 * 1024;
/* 3: ilk ekranda görünen 2 kart + 1 öndeki; base64 dönüşümü JS iş parçacığında, fazlası kaydırmayı tıkıyor. */
export const GORSEL_ESZAMANLI_INDIRME = 3;

const onbellek = new VeriAdresiOnbellegi(GORSEL_ONBELLEK_ADEDI, GORSEL_ONBELLEK_UZUNLUGU);
const indirmeSiniri = new EszamanlilikSiniri(GORSEL_ESZAMANLI_INDIRME);
/* Uçuştaki indirmeyi paylaştırır (web'deki ucustaPaylas). */
const ucusta = new Map<string, Promise<string | null>>();
let nesil = 0;
/* undefined: dinleyici henüz ilk oturumu bildirmedi; null: misafir. */
let oturumSahibi: string | null | undefined;
const bagliIstemciler = new WeakSet<object>();

/** Önbelleği ve uçuştaki paylaşımı sıfırlar; eski nesilden dönen sonuç yazılmaz. */
export function gorselOnbelleginiTemizle(): void {
  onbellek.temizle();
  ucusta.clear();
  nesil++;
}

/**
 * Mevcut oturum dinleyicisine (supabase auth) bağlanır. İlk bildirim
 * (INITIAL_SESSION) yalnız sahibi öğrenir; sonra kimlik değişirse temizlik.
 * Aynı kimlikle token yenilemesi önbelleği silmez; SIGNED_OUT dışındaki null da
 * (bağlantısızken süresi dolmuş belirteç) çıkış değil, kimlik aynı kalıyor.
 */
function oturumaBagla(istemci: SupabaseClient): void {
  if (bagliIstemciler.has(istemci)) return;
  bagliIstemciler.add(istemci);
  const auth = (istemci as Partial<SupabaseClient>).auth;
  if (!auth || typeof auth.onAuthStateChange !== 'function') return;
  auth.onAuthStateChange((olay, oturum) => {
    if (!oturum && olay !== 'SIGNED_OUT') return;
    const kim = oturum?.user?.id ?? null;
    if (oturumSahibi !== undefined && kim !== oturumSahibi) gorselOnbelleginiTemizle();
    oturumSahibi = kim;
  });
}

/** Önbellekte varsa eşzamanlı döner: geri kaydırılan kart yer tutucuyu hiç göstermez. */
export function gorselOnbellektenAl(yol: string, kova: string = SOSYAL_PAYLASIM_KOVASI): string | undefined {
  return onbellek.al(onbellekAnahtari(kova, yol));
}

/** Sınamalar için: önbelleğin anlık durumu. */
export function gorselOnbellekDurumu(): { adet: number; toplamUzunluk: number; calisan: number; bekleyen: number } {
  return { adet: onbellek.adet, toplamUzunluk: onbellek.toplamUzunluk, calisan: indirmeSiniri.calisanSayisi, bekleyen: indirmeSiniri.bekleyenSayisi };
}

/** Blob → data: adresi. RN'in FileReader'ı readAsDataURL'i destekliyor. */
export function blobVeriAdresi(blob: Blob): Promise<string | null> {
  return new Promise((coz) => {
    const okuyucu = new FileReader();
    okuyucu.onload = () => coz(typeof okuyucu.result === 'string' ? okuyucu.result : null);
    okuyucu.onerror = () => coz(null);
    okuyucu.readAsDataURL(blob);
  });
}

/**
 * Özel kovadaki görseli OTURUMLA indirir ve data: adresi döndürür.
 * Varsayılan kova paylaşım görselleri; profil fotoğrafı için
 * SOSYAL_AVATAR_KOVASI (web'in gorselIndir(kova, yol)'u gibi kova parametre).
 *
 * İMZALI ADRES YOK (web gorselIndir'in ölçümü): imza ömrü boyunca RLS'i
 * yeniden sormuyor; arşiv, bağlantı kaldırma ve engel sonrası eski imza
 * 200 döndü. `download()` her çağrıda okuma politikasından geçiyor.
 * Hata ya da yetki yoksa null: o kare "Görsel açılamadı" yazar, ötekiler düşmez.
 */
export function gorselIndir(yol: string, istemci: SupabaseClient = supabaseAl(), kova: string = SOSYAL_PAYLASIM_KOVASI): Promise<string | null> {
  oturumaBagla(istemci);
  const anahtar = onbellekAnahtari(kova, yol);
  const hazir = onbellek.al(anahtar);
  if (hazir !== undefined) return Promise.resolve(hazir);
  const var_ = ucusta.get(anahtar);
  if (var_) return var_;
  const benimNesil = nesil;
  const soz: Promise<string | null> = indirmeSiniri
    .calistir(async () => {
      /* Sırada beklerken oturum değiştiyse eski oturumun isteği yeni oturumla atılmaz. */
      if (benimNesil !== nesil) return null;
      try {
        const { data, error } = await istemci.storage.from(kova).download(yol);
        if (error || !data) return null;
        const adres = await blobVeriAdresi(data as Blob);
        if (adres && benimNesil === nesil) onbellek.koy(anahtar, adres);
        return adres;
      } catch {
        return null;
      }
    })
    .finally(() => {
      if (ucusta.get(anahtar) === soz) ucusta.delete(anahtar);
    });
  ucusta.set(anahtar, soz);
  return soz;
}

/* ------------------------------------------------- beğeni ve kaydetme */

export interface BegeniDurumu {
  begendimMi: boolean;
  /** Sunucunun sayısı; RPC sıfır satır verirse 0 kalır ve ekrana sayı basılmaz (web). */
  adet: number;
}

/*
  KULLANICI KİMLİĞİ OTURUMDAN: çağıran `useOturum`un kimliğini veriyor
  (web getSession'dan okuyor; ikisi aynı oturum). Sunucu da aynı sınırı
  çiziyor: `with check (user_id = auth.uid())`.
*/
export async function begeniDurumuGetir(
  postIdler: string[],
  kullaniciId: string,
  istemci: SupabaseClient = supabaseAl(),
): Promise<Map<string, BegeniDurumu>> {
  const harita = new Map<string, BegeniDurumu>();
  if (!postIdler.length) return harita;
  const begendiklerim = await begendiklerimiGetir(postIdler, kullaniciId, istemci);
  for (const id of postIdler) harita.set(id, { begendimMi: begendiklerim.has(id), adet: 0 });
  const sayimlar = await Promise.all(postIdler.map((id) => istemci.rpc('paylasim_begeni_sayisi', { hedef_post: id })));
  sayimlar.forEach((cevap, i) => {
    if (cevap.error) throw genelHata('Beğeniler alınamadı', cevap.error);
    const adet = sayiSatiri(cevap.data);
    const m = harita.get(postIdler[i]);
    if (m && adet !== null) m.adet = adet;
  });
  return harita;
}

/** Kendi beğendiklerim: tek sorgu, sayfa boyunca bütün kimlikler için. */
export async function begendiklerimiGetir(postIdler: string[], kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<Set<string>> {
  const kume = new Set<string>();
  if (!postIdler.length) return kume;
  const { data, error } = await istemci.from('post_likes').select('post_id').in('post_id', postIdler).eq('user_id', kullaniciId);
  if (error) throw genelHata('Beğeniler alınamadı', error);
  for (const s of (data ?? []) as { post_id: string }[]) kume.add(s.post_id);
  return kume;
}

/* Toplam yalnız RPC'den: politika başkasının satırını vermiyor, tablodan sayılan her zaman 0 ya da 1 olurdu. */
function sayiSatiri(veri: unknown): number | null {
  const satir = (Array.isArray(veri) ? veri[0] : veri) as { adet?: unknown } | null | undefined;
  return satir ? Number(satir.adet ?? 0) : null;
}

/**
 * Yalnız istenen paylaşımların beğeni toplamı (Y6). Sunucuda toplu bir yol
 * yok: `akis_paylasimlari` yalnız (id, created_at) dönüyor,
 * `paylasim_begeni_sayisi` tek kimlik alıyor (20260925020000 ve
 * 20270227010000 göçleri). Bu yüzden akış sayıyı yalnız görünür kartlar
 * için istiyor; yeni RPC bu görevin kapsamında değil.
 *
 * Hata veren ya da satır vermeyen kimlik haritaya girmez: çağıran onu
 * "bilinmiyor" sayar, sayı basmaz ve sonra yeniden isteyebilir.
 */
export async function begeniSayilariGetir(postIdler: string[], istemci: SupabaseClient = supabaseAl()): Promise<Map<string, number>> {
  const harita = new Map<string, number>();
  const sayimlar = await Promise.all(postIdler.map((id) => istemci.rpc('paylasim_begeni_sayisi', { hedef_post: id })));
  sayimlar.forEach((cevap, i) => {
    if (cevap.error) return;
    const adet = sayiSatiri(cevap.data);
    if (adet !== null) harita.set(postIdler[i], adet);
  });
  return harita;
}

/** Zaten beğenilmişse (23505, birincil anahtar) başarı sayılır — B6-2 kaydetme kalıbı. */
export async function begen(postId: string, kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('post_likes').insert({ post_id: postId, user_id: kullaniciId });
  if (error && error.code !== '23505') throw genelHata('Beğeni kaydedilemedi', error);
}

export async function begeniyiKaldir(postId: string, kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('post_likes').delete().eq('post_id', postId).eq('user_id', kullaniciId);
  if (error) throw genelHata('Beğeni kaldırılamadı', error);
}

/** Kaydedilenler kümesi. Sayı YOK: kimin kaydettiği kimseye açık değil (web). */
export async function kaydetmeDurumuGetir(postIdler: string[], kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<Set<string>> {
  const kume = new Set<string>();
  if (!postIdler.length) return kume;
  const { data, error } = await istemci.from('post_saves').select('post_id').eq('user_id', kullaniciId).in('post_id', postIdler);
  if (error) throw genelHata('Kayıtlar alınamadı', error);
  for (const s of (data ?? []) as { post_id: string }[]) kume.add(s.post_id);
  return kume;
}

export async function kaydet(postId: string, kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('post_saves').insert({ post_id: postId, user_id: kullaniciId });
  if (error && error.code !== '23505') throw genelHata('Paylaşım kaydedilemedi', error);
}

export async function kaydiKaldir(postId: string, kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('post_saves').delete().eq('post_id', postId).eq('user_id', kullaniciId);
  if (error) throw genelHata('Kayıt kaldırılamadı', error);
}

/**
 * Kaydedilen paylaşımlar (web'in etkilesimListesi('post_saves')). `!inner`
 * gömme artık okunamayan paylaşımı sunucuda eliyor; arşiv ve taslak dışarıda.
 */
export async function kaydedilenleriGetir(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<SosyalPaylasim[]> {
  const { data, error } = await istemci
    .from('post_saves')
    .select(`post_id, created_at, posts!inner ( ${PAYLASIM_ALANLARI} )`)
    .eq('user_id', kullaniciId)
    .eq('posts.durum', 'hazir')
    .is('posts.archived_at', null)
    .order('created_at', { ascending: false });
  if (error) throw genelHata('Kaydedilenler alınamadı', error);
  const liste: SosyalPaylasim[] = [];
  for (const s of (data ?? []) as any[]) {
    const p = Array.isArray(s.posts) ? s.posts[0] : s.posts;
    if (p) liste.push(paylasimSatiriCevir(p));
  }
  return liste;
}

/* ------------------------------------------------------- kendi profilim */

export interface KendiSosyalProfilim {
  kullaniciAdi: string | null;
  gorunenAd: string | null;
  avatarYolu: string | null;
  /** Kişi önerileri alanı buradan bulur (kisi-onerileri.ts); ayrı okuma açılmasın. */
  bolumId: string | null;
  sektorId: string | null;
  yayindaMi: boolean;
  sirketId: string | null;
  /** Resmî hesap kulübe katılamıyor (web'in katilabilirMi kapısı). */
  resmiMi: boolean;
}

/** Paylaş düğmesinin ön koşulu için kendi satırım. Satır yoksa null ("henüz kurulmamış"). */
export async function kendiSosyalProfilimiGetir(kullaniciId: string, istemci: SupabaseClient = supabaseAl()): Promise<KendiSosyalProfilim | null> {
  const { data, error } = await istemci
    .from('social_profiles')
    .select('profile_id, username, gorunen_ad, avatar_path, department_id, sector_id, yayinda_mi, sirket_id, resmi_mi')
    .eq('profile_id', kullaniciId)
    .maybeSingle();
  if (error) throw genelHata('Sosyal profil alınamadı', error);
  if (!data) return null;
  const d: any = data;
  return {
    kullaniciAdi: d.username ?? null,
    gorunenAd: d.gorunen_ad ?? null,
    avatarYolu: d.avatar_path ?? null,
    bolumId: d.department_id ?? null,
    sektorId: d.sector_id ?? null,
    yayindaMi: d.yayinda_mi === true,
    sirketId: d.sirket_id ?? null,
    resmiMi: d.resmi_mi === true,
  };
}

/**
 * Web'in `paylasabilirMi` kapısı (AgimSayfasi): profil yayında ve alanı
 * bağlı. Sunucunun kendi kapısı ayrı ve yerinde (`sosyal-profil-eksik`,
 * `topluluk-uyeligi-yok`); bu yalnız fotoğrafları seçtirip sonra reddetmemek
 * için, web'le aynı yerde duran ikinci kapı.
 */
export function paylasabilirMi(p: Partial<KendiSosyalProfilim> | null): boolean {
  return Boolean(p?.yayindaMi && p?.sektorId);
}

/**
 * Kulüpte paylaşım kapısı (web TopluluklarSayfasi). Alan şartı YOK: kulüp
 * ucu yalnız kullanıcı adı istiyor. Yayında olma şartı kalıyor, çünkü gizli
 * profilin yazısını kulüpte kimse göremiyor.
 */
export function kulupteYazabilirMi(p: Partial<KendiSosyalProfilim> | null): boolean {
  return Boolean(p?.yayindaMi && p?.kullaniciAdi && !p?.sirketId);
}

/**
 * Kulübe katılma düğmesi çizilir mi (web'in katilabilirMi'si): şirkette
 * hayır, resmî hesapta evet (28 Aralık 2026, kullanıcı kararı). `undefined` (profil daha okunmadı) da hayır: düğme
 * görünüp kaybolurdu. Profili olmayan ya da okunamayan (null) öğrencide
 * evet; kararı sunucu veriyor ve reddi cümleyle dönüyor.
 */
export function kulubeKatilabilirMi(rol: string | null, p: KendiSosyalProfilim | null | undefined): boolean {
  return rol !== 'company' && p !== undefined && !p?.sirketId;
}

/* ------------------------------------------------------ paylaşım oluştur */

/** Sunucudaki `fotograf-sayisi-1-10` kuralının istemci tarafı. */
export const EN_AZ_FOTOGRAF = 1;
export const EN_FAZLA_FOTOGRAF = 10;
/** `posts.aciklama` CHECK'i: length <= 2200 (web ACIKLAMA_SINIRI). */
export const ACIKLAMA_SINIRI = 2200;
/** Kovanın sunucu sınırı (5242880 bayt); aşan dosya yüklenmeden reddedilir. */
export const KOVA_SINIRI = 5 * 1024 * 1024;
/** Kovanın allowed_mime_types listesi (web IZIN_VERILEN_TURLER). */
export const IZIN_VERILEN_TURLER = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function uzantiCevir(tur: string | null | undefined): string | null {
  if (tur === 'image/jpeg') return 'jpg';
  if (tur === 'image/png') return 'png';
  if (tur === 'image/webp') return 'webp';
  return null;
}

export const PAYLASIM_CUMLELERI: Record<string, string> = {
  'toplulukta-degil': 'Paylaşım açmak için profilinin herkese açık olması ve bölümünün bir alana bağlı olması gerekiyor.',
  /* Üyelik ekran açıkken web'den bitmiş olabilir; 42501 ile geliyor, cümlesi olmasaydı "Oturumun kapanmış" denirdi. */
  'kulup-uyeligi-yok': 'Bu kulübün üyesi görünmüyorsun. Katılmadan kulüpte paylaşamazsın.',
  'kulup-gerekli': 'Hangi kulüpte paylaşacağın belli olmadı. Sayfayı yenileyip yeniden dene.',
  'gecersiz-kitle': 'Paylaşım gönderilemedi. Sayfayı yenileyip yeniden dene.',
  'anahtar-kullanilmis': 'Bu paylaşım zaten tamamlanmış. Yeni bir paylaşım başlatman gerekiyor.',
  'istemci-anahtari-gerekli': 'Paylaşım başlatılamadı. Sayfayı yenileyip yeniden dene.',
  'fotograf-sayisi-1-10': 'Bir paylaşımda en az 1, en çok 10 fotoğraf olabilir.',
  'fotograf-listesi-gecersiz': 'Fotoğraf listesi okunamadı. Fotoğrafları yeniden seç.',
  'fotograf-sirasi-kopuk': 'Fotoğraf sırası bozuk göründü. Sırayı düzenleyip yeniden dene.',
  'gecersiz-dosya-yolu': 'Yüklenen dosya bu paylaşıma ait değil; paylaşım tamamlanmadı.',
  'taslak-bulunamadi': 'Paylaşım taslağı bulunamadı. Baştan başlaman gerekiyor.',
  'zaten-tamamlanmis': 'Bu paylaşım zaten tamamlanmış.',
  'yazi-bos': 'Paylaşmak için bir şey yaz.',
  'yazi-280': 'Yazı paylaşımı en çok 280 karakter olabilir.',
  'paylasim-uygunsuz': 'Paylaşımında uygunsuz bir ifade var. Düzeltip yeniden gönder.',
  'yayimlanmis-paylasim-iptal-edilemez': 'Tamamlanmış paylaşım iptal edilemiyor; onun yolu arşivlemek.',
  /* Sunucu kodu değil: kulüpte paylaşımın ekrandaki ön koşulu (kulupteYazabilirMi). */
  'kulup-profil-eksik': 'Kulüpte paylaşmak için kullanıcı adının olması ve profilinin herkese açık olması gerekiyor.',
  /*
    MOBİL EKİ: web'in sözlüğünde bu kod yok ve genel cümleye düşüyor.
    `sosyal_paylasim_baslat` (20261014010000) kullanıcı adı olmayan ya da
    satırı hiç olmayan hesabı bu kodla reddediyor; cümle o önkoşulu anlatıyor.
  */
  'sosyal-profil-eksik': 'Paylaşım açmak için kullanıcı adı olan bir sosyal profilin olması gerekiyor.',
};

/* Web'in paylasimHatasi'yla aynı sıra: message, details, 42501; sonra genel cümle. */
export function paylasimHatasi(baglam: string, error: SunucuHatasi): SosyalHata {
  for (const alan of [error?.message, error?.details]) {
    const k = (alan ?? '').trim();
    if (PAYLASIM_CUMLELERI[k]) return new SosyalHata(PAYLASIM_CUMLELERI[k], k);
  }
  if (error?.code === '42501') return new SosyalHata('Oturumun kapanmış görünüyor. Yeniden giriş yap.', 'oturum-yok');
  return genelHata(baglam, error);
}

/** Seçiciden gelen ve ölçüsü okunmuş görsel. */
export interface SecilenGorsel {
  uri: string;
  mimeType: string | null;
  /** Seçicinin bildirdiği bayt; bilinmiyorsa null (gerçek boyut okumada denetlenir). */
  boyut: number | null;
  genislik: number;
  yukseklik: number;
  /** "Görselde ne var?": ekran okuyucu metni, isteğe bağlı. */
  alt?: string;
}

/**
 * Seçim denetimi — yüklemeden ÖNCE: sayı, tür, boyut. Sunucu (kova ve
 * RPC) aynı sınırları zaten tutuyor; burada tekrarlanmasının nedeni
 * kullanıcının verisini harcayıp sonra reddedilmemesi (web'deki gerekçe).
 */
export function secimSorunu(dosyalar: Pick<SecilenGorsel, 'mimeType' | 'boyut'>[]): string | null {
  if (dosyalar.length < EN_AZ_FOTOGRAF || dosyalar.length > EN_FAZLA_FOTOGRAF) {
    return `Bir paylaşımda en az ${EN_AZ_FOTOGRAF}, en çok ${EN_FAZLA_FOTOGRAF} fotoğraf olabilir.`;
  }
  for (let i = 0; i < dosyalar.length; i += 1) {
    if (!uzantiCevir(dosyalar[i].mimeType)) return `${i + 1}. dosya desteklenmiyor. Yalnız JPEG, PNG ya da WebP fotoğraf seçebilirsin.`;
    const b = dosyalar[i].boyut;
    if (b != null && b > KOVA_SINIRI) return `${i + 1}. fotoğraf 5 MB'tan büyük. Daha küçük bir fotoğraf seç.`;
  }
  return null;
}

/*
  TEKİL AD (crypto'suz): Hermes'te crypto.randomUUID garantisi yok.
  Dosya adının gizli olması gerekmiyor, yalnız çakışmaması: zaman + sayaç
  + rastgele ek. Kullanıcının dosya adı yola hiç girmiyor (web'deki gerekçe).
*/
let adSayaci = 0;
export function tekilDosyaAdi(): string {
  adSayaci += 1;
  return `${Date.now().toString(36)}-${adSayaci}-${Math.random().toString(36).slice(2, 10)}`;
}

/*
  OLUŞTURMA ANAHTARI UUID BİÇİMİNDE OLMALI: `p_istemci_anahtari uuid`.
  crypto yok; v4 biçimi Math.random'dan. Anahtar bir sır değil, aynı
  denemenin tekrarını tanımak için (posts_istemci_anahtari_key); 122
  rastgele bit çakışmayı pratikte dışarıda bırakıyor.
*/
export function olusturmaAnahtari(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export interface PaylasimGirdisi {
  /** Ekran ömrü boyunca TEK; çift dokunuş ikinci satır açmasın (web). */
  istemciAnahtari: string;
  aciklama: string;
  /** Kulüp paylaşımında kullanılmıyor: kitleyi kulüp ucu kendisi yazıyor. */
  kitle: PaylasimKitlesi | SirketKitlesi;
  /** Verilirse paylaşım bu kulübe gidiyor, profile değil. */
  kulupId?: string;
  /** Şirket sayfasında verilmez: tür, öğrenci akışının süzgeci (web). */
  tur?: PaylasimTuru | null;
  dosyalar: SecilenGorsel[];
  ilerleme?: (yuklenen: number, toplam: number) => void;
  /** Uygunsuz görsel süzgeci (GorselKontrol.tsx); paylaşım ekranı her zaman veriyor. */
  denetle?: GorselDenetleyici;
  /** Denetim bitti, taslak açılıyor (düğme metni). */
  denetimBitti?: () => void;
}

/* CV yükleme kalıbı (profil.ts cvYukle): baytlar fetch(uri).arrayBuffer ile. */
const varsayilanBaytOku = async (uri: string): Promise<ArrayBuffer> => (await fetch(uri)).arrayBuffer();

/** Oku → konumu temizle → 5 MB denetimi. Denetim de yükleme de aynı baytı görüyor. */
async function fotografiHazirla(g: SecilenGorsel, i: number, toplam: number, baytOku: (uri: string) => Promise<ArrayBuffer>): Promise<Uint8Array> {
  let bayt: ArrayBuffer;
  try {
    bayt = await baytOku(g.uri);
  } catch {
    throw new SosyalHata(`Fotoğraf okunamadı (${i + 1}/${toplam}). Yeniden seç.`, 'okuma');
  }
  let temiz: Uint8Array;
  try {
    temiz = konumBilgisiniTemizle(new Uint8Array(bayt), g.mimeType);
  } catch {
    throw new SosyalHata('Bu fotoğraf işlenemedi, başka bir fotoğraf seç.', 'isleme');
  }
  /* Seçici boyutu bildirmediyse sınır gerçek (temizlenmiş) baytla burada, yüklemeden önce. */
  if (temiz.byteLength > KOVA_SINIRI) throw new SosyalHata(`${i + 1}. fotoğraf 5 MB'tan büyük. Daha küçük bir fotoğraf seç.`, 'boyut');
  return temiz;
}

/**
 * Uygunsuz görsel süzgeci, web'in gorselleriDenetle'si: biri bile uygunsuzsa
 * hiçbiri yüklenmez. Denetleyici çalışmazsa yükleme DURMAZ (web'deki karar:
 * süzgecin arızası gerçek öğrencinin fotoğrafını durdurmamalı).
 * Baytlar elde tutulmuyor, yüklemede yeniden okunuyor: 10 fotoğraf 50 MB olurdu.
 */
async function gorselleriDenetle(dosyalar: SecilenGorsel[], denetle: GorselDenetleyici, baytOku: (uri: string) => Promise<ArrayBuffer>): Promise<void> {
  for (let i = 0; i < dosyalar.length; i += 1) {
    const bayt = await fotografiHazirla(dosyalar[i], i, dosyalar.length, baytOku);
    const sonuc = await denetle(bayt, dosyalar[i].mimeType as string).catch(() => 'calismadi' as const);
    if (sonuc === 'uygunsuz') throw new SosyalHata(UYGUNSUZ_GORSEL_MESAJI, 'gorsel-uygunsuz');
  }
}

/** Taslağı açan çağrı: profil ve kulüp paylaşımının ayrıldığı TEK yer (web taslakAc). */
function taslakAc(
  g: { istemciAnahtari: string; aciklama: string | null; kitle: PaylasimKitlesi | SirketKitlesi; kulupId?: string },
  istemci: SupabaseClient,
) {
  return g.kulupId
    ? istemci.rpc('sosyal_kulup_paylasimi_baslat', { p_istemci_anahtari: g.istemciAnahtari, p_kulup: g.kulupId, p_aciklama: g.aciklama })
    : istemci.rpc('sosyal_paylasim_baslat', { p_istemci_anahtari: g.istemciAnahtari, p_aciklama: g.aciklama, p_kitle: g.kitle });
}

/**
 * Paylaşım oluşturma — web'in paylasimOlustur'u: denetle → baslat → yükle → tamamla.
 *
 * KÜÇÜLTME YOK, KONUM TEMİZLİĞİ VAR: web görseli canvas'a yeniden çizip
 * 1600 piksele indiriyor ve EXIF orada düşüyor. Mobilde görsel paketi yok;
 * baytlar okunduktan sonra `konumBilgisiniTemizle` GPS/XMP/IPTC'yi bayt
 * düzeyinde siliyor (gorsel-temizle.ts). Sıra: oku → temizle → 5 MB
 * denetimi (temizlenmiş bayt) → yükle. İşlenemeyen dosya yüklenmiyor.
 * Küçültme farkı sürüyor: mobilden giden fotoğraf web'dekinden büyük olabilir.
 *
 * Yazar kimliği `baslat`ın döndürdüğü satırdan; çağırandan alınmıyor.
 * Herhangi bir adımda hata olursa yüklenenler silinir ve taslak iptal
 * edilir; temizlik hatası asıl hatanın üstünü örtmez.
 */
export async function paylasimOlustur(
  girdi: PaylasimGirdisi,
  istemci: SupabaseClient = supabaseAl(),
  baytOku: (uri: string) => Promise<ArrayBuffer> = varsayilanBaytOku,
): Promise<string> {
  const sorun = secimSorunu(girdi.dosyalar);
  if (sorun) throw new SosyalHata(sorun, 'secim');
  const toplam = girdi.dosyalar.length;
  const aciklama = girdi.aciklama.trim();
  /* Yüklemeden önce: sunucu aynı kuralla en sonda reddederdi (web'deki sıra). */
  if (uygunsuzMetinMi(aciklama)) throw new SosyalHata(PAYLASIM_CUMLELERI['paylasim-uygunsuz'], 'paylasim-uygunsuz');
  /* Taslak açılmadan, hiçbir dosya yüklenmeden (web'deki sıra). */
  if (girdi.denetle) await gorselleriDenetle(girdi.dosyalar, girdi.denetle, baytOku);
  girdi.denetimBitti?.();

  const { data: taslak, error: baslatHatasi } = await taslakAc(
    { istemciAnahtari: girdi.istemciAnahtari, aciklama: aciklama === '' ? null : aciklama, kitle: girdi.kitle, kulupId: girdi.kulupId },
    istemci,
  );
  if (baslatHatasi) throw paylasimHatasi('Paylaşım başlatılamadı', baslatHatasi);
  const satir: any = Array.isArray(taslak) ? taslak[0] : taslak;
  if (!satir?.id || !satir?.author_id) throw new SosyalHata('Paylaşım başlatılamadı; sunucu taslağı döndürmedi.', 'taslak-yok');

  const postId: string = satir.id;
  const onek = `${satir.author_id}/${postId}/`;
  const yuklenenler: string[] = [];
  try {
    const medya: Array<Record<string, unknown>> = [];
    for (let i = 0; i < toplam; i += 1) {
      const g = girdi.dosyalar[i];
      const uzanti = uzantiCevir(g.mimeType) as string;
      const temiz = await fotografiHazirla(g, i, toplam, baytOku);
      /* CV kalıbı gibi ArrayBuffer gidiyor; temiz dizi kendi tamponunun tamamı değilse kesilir. */
      const govde = temiz.buffer.slice(temiz.byteOffset, temiz.byteOffset + temiz.byteLength) as ArrayBuffer;
      const yol = `${onek}${tekilDosyaAdi()}.${uzanti}`;
      const { error: yuklemeHatasi } = await istemci.storage
        .from(SOSYAL_PAYLASIM_KOVASI)
        .upload(yol, govde, { contentType: g.mimeType as string, upsert: false });
      if (yuklemeHatasi) throw new SosyalHata(`Fotoğraf yüklenemedi (${i + 1}/${toplam}). Bağlantını kontrol edip yeniden dene.`, 'yukleme');
      yuklenenler.push(yol);
      medya.push({ sira: i + 1, storage_path: yol, genislik: g.genislik, yukseklik: g.yukseklik, alt: g.alt?.trim() || null });
      girdi.ilerleme?.(i + 1, toplam);
    }
    if (girdi.tur) await turYaz(postId, girdi.tur, istemci);
    const { error: tamamlaHatasi } = await istemci.rpc('sosyal_paylasim_tamamla', { p_post_id: postId, p_medya: medya });
    if (tamamlaHatasi) throw paylasimHatasi('Paylaşım tamamlanamadı', tamamlaHatasi);
    return postId;
  } catch (e) {
    await paylasimTemizle(yuklenenler, postId, istemci);
    throw e;
  }
}

/*
  Tür etiketi TAMAMLA'DAN ÖNCE, kendi taslağına (web'in sırası): sonra
  yazılsaydı paylaşım bir an türsüz yayında kalır, yazma düşerse öyle
  sürerdi. RLS satırı vermezse hata değil sıfır satır döner; o da hata.
*/
async function turYaz(postId: string, tur: PaylasimTuru, istemci: SupabaseClient): Promise<void> {
  const { data, error } = await istemci.from('posts').update({ tur }).eq('id', postId).select('id');
  if (error || !(data as unknown[] | null)?.length) {
    throw paylasimHatasi('Paylaşım türü kaydedilemedi', error ?? { message: 'satır güncellenmedi' });
  }
}

/** Yazı paylaşımının üst sınırı (sunucuda `yazi-280`). */
export const YAZI_EN_FAZLA = 280;

/**
 * Yalnız yazı paylaşımı — web'in yaziPaylas'ı: aynı iki RPC, medya listesi
 * boş. Denetimler istekten önce; sunucu aynı kuralları ayrıca uyguluyor.
 */
export async function yaziPaylas(
  girdi: { istemciAnahtari: string; metin: string; kitle: PaylasimKitlesi; kulupId?: string; tur?: PaylasimTuru | null },
  istemci: SupabaseClient = supabaseAl(),
): Promise<string> {
  const metin = girdi.metin.trim();
  const kod = !metin ? 'yazi-bos' : metin.length > YAZI_EN_FAZLA ? 'yazi-280' : uygunsuzMetinMi(metin) ? 'paylasim-uygunsuz' : null;
  if (kod) throw new SosyalHata(PAYLASIM_CUMLELERI[kod], kod);
  const { data: taslak, error: baslatHatasi } = await taslakAc(
    { istemciAnahtari: girdi.istemciAnahtari, aciklama: metin, kitle: girdi.kitle, kulupId: girdi.kulupId },
    istemci,
  );
  if (baslatHatasi) throw paylasimHatasi('Paylaşım başlatılamadı', baslatHatasi);
  const satir: any = Array.isArray(taslak) ? taslak[0] : taslak;
  if (!satir?.id) throw new SosyalHata('Paylaşım başlatılamadı; sunucu taslağı döndürmedi.', 'taslak-yok');
  const postId: string = satir.id;
  try {
    if (girdi.tur) await turYaz(postId, girdi.tur, istemci);
    const { error } = await istemci.rpc('sosyal_paylasim_tamamla', { p_post_id: postId, p_medya: [] });
    if (error) throw paylasimHatasi('Paylaşım tamamlanamadı', error);
    return postId;
  } catch (e) {
    await paylasimTemizle([], postId, istemci);
    throw e;
  }
}

async function paylasimTemizle(yollar: string[], postId: string, istemci: SupabaseClient): Promise<void> {
  try {
    if (yollar.length) await istemci.storage.from(SOSYAL_PAYLASIM_KOVASI).remove(yollar);
  } catch {
    /* Asıl hata yukarıda anlatılıyor. */
  }
  try {
    await istemci.rpc('sosyal_paylasim_iptal', { p_post_id: postId });
  } catch {
    /* Aynı sebep. */
  }
}

/*
  AKIŞ TAZELEME İŞARETİ: paylaşım bittiğinde Topluluk sekmesi, odağa
  döndüğünde akışı baştan okusun; her odakta okusaydı kaydırma konumu
  her dönüşte sıfırlanırdı.
*/
let akisEski = false;
export const akisiEskit = () => {
  akisEski = true;
};
export const akisEskiMi = (): boolean => {
  const e = akisEski;
  akisEski = false;
  return e;
};

/* Aynı işaret kulüp için: başka kulübün paylaşımı bu ekranı baştan okutmasın. */
let eskiKulup: string | null = null;
export const kulubuEskit = (kulupId: string) => {
  eskiKulup = kulupId;
};
export const kulupEskiMi = (kulupId: string): boolean => {
  if (eskiKulup !== kulupId) return false;
  eskiKulup = null;
  return true;
};

/**
 * "Alanındakilere de aç" (web paylasimiAlanaAc): yalnız kendi eski
 * 'baglantilarim' paylaşımı 'profil' oluyor. Kitle şartı sorguda da var:
 * başka bir kitle bu yolla değişmiyor. Sıfır satır sessiz başarı değil.
 */
export async function paylasimiAlanaAc(postId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { data, error } = await istemci
    .from('posts')
    .update({ kitle: 'profil' })
    .eq('id', postId)
    .eq('kitle', 'baglantilarim')
    .select('id');
  if (error || !(data as unknown[] | null)?.length) {
    throw new SosyalHata('Paylaşım açılamadı; hâlâ yalnız bağlantılarına açık. Yeniden deneyebilirsin.', 'satir-yok');
  }
}

/**
 * "Kulüpten kaldır" (web paylasimiArsivle, aynı sorgu): kendi kulüp
 * gönderisi arşivleniyor, satır silinmiyor. Yazarlığı `posts` politikası
 * denetliyor. Sıfır satır sessiz başarı değil.
 */
export async function paylasimiArsivle(postId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { data, error } = await istemci
    .from('posts')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', postId)
    .is('archived_at', null)
    .select('id');
  if (error) throw genelHata('Paylaşım kaldırılamadı', error);
  if (!(data as unknown[] | null)?.length) throw new SosyalHata('Paylaşım kaldırılamadı; kulüpte duruyor.', 'satir-yok');
}

/* ------------------------------------------------------------ kulüpler */

export interface AlanToplulugu {
  sektorId: string;
  slug: string;
  ad: string;
  uygunMu: boolean;
  uyeMiyim: boolean;
  /** Yalnız üye olunan grupta dolu; null "sıfır" değil, "sana verilmiyor" (web). */
  uyeSayisi: number | null;
}

export async function topluluklariGetir(istemci: SupabaseClient = supabaseAl()): Promise<AlanToplulugu[]> {
  const { data, error } = await istemci.rpc('sosyal_topluluklar', {});
  if (error) throw genelHata('Kulüpler alınamadı', error);
  return ((data ?? []) as any[]).map((s) => ({
    sektorId: String(s.sector_id),
    slug: String(s.slug),
    ad: String(s.ad),
    uygunMu: Boolean(s.uygun_mu),
    uyeMiyim: Boolean(s.uye_miyim),
    uyeSayisi: s.uye_sayisi === null || s.uye_sayisi === undefined ? null : Number(s.uye_sayisi),
  }));
}

export interface KurucuDurumu {
  kurucuMuyum: boolean;
  /** İlk 50 kontenjanı; söz yalnız açıkken veriliyor. */
  kontenjanAcik: boolean;
}

/** Kulüp başına kurucu durumum (web'in kurucuDurumumuGetir'i); "Kurucu üyesin" yalnız bundan. */
export async function kurucuDurumumuGetir(istemci: SupabaseClient = supabaseAl()): Promise<Map<string, KurucuDurumu>> {
  const { data, error } = await istemci.rpc('kurucu_durumum', {});
  if (error) throw genelHata('Kurucu üye durumu alınamadı', error);
  return new Map(((data ?? []) as any[]).map((s) => [String(s.sector_id), { kurucuMuyum: s.kurucu_miyim === true, kontenjanAcik: s.kontenjan_acik === true }]));
}

/*
  Web'in toplulukHatasi'yla aynı: ayrım `details`ten. Bölüm şartı kalktı
  (28 Aralık 2026): 'topluluk-uygun-degil' artık şirket/resmî hesap ya da
  öğrenci profili hiç açılmamış demek; cümle bölümden söz etmiyor.
*/
const TOPLULUK_CUMLELERI: Record<string, string> = {
  'bolum-alani-tanimsiz': 'Kulübe şu an katılamadın. Daha sonra yeniden dene.',
  'topluluk-uygun-degil': 'Kulüplere yalnız öğrenci profiliyle katılabilirsin. Profilin yoksa önce onu oluştur.',
  'topluluk-yok': 'Bu kulüp artık açık değil.',
  'oturum-yok': 'Oturumun kapanmış görünüyor. Yeniden giriş yap.',
};
export function toplulukHatasi(error: SunucuHatasi): SosyalHata {
  const d = (error?.details ?? '').trim();
  if (TOPLULUK_CUMLELERI[d]) return new SosyalHata(TOPLULUK_CUMLELERI[d], d);
  return new SosyalHata('İşlem tamamlanamadı. Yeniden deneyebilirsin.', 'sunucu');
}

/** `sektorId` bir istek, yetki değil: kimin katılabileceğine sunucu karar veriyor. */
export async function toplulugaKatil(sektorId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.rpc('sosyal_topluluga_katil', { p_sector_id: sektorId });
  if (error) throw toplulukHatasi(error);
}

export async function topluluktanAyril(sektorId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.rpc('sosyal_topluluktan_ayril', { p_sector_id: sektorId });
  if (error) throw toplulukHatasi(error);
}

/** Kulüp akışında bir seferde gelen paylaşım (web KULUP_SAYFA_BOYU). */
export const KULUP_SAYFA_BOYU = 20;

/**
 * KULÜP AKIŞI (web kulupAkisiGetir): yalnız bu kulüpte yapılmış
 * paylaşımlar, en yeni önce. Okuma kuralı sunucuda; üye olmayana boş döner,
 * ekran da o durumda bunu hiç çağırmıyor. `yonetici_kaldirdi_at` ayrıca
 * süzülüyor: politika yazara kendi satırını her durumda veriyor,
 * kaldırılmış paylaşım ona yayındaymış gibi görünürdü. İmleç HAM satırdan.
 */
export async function kulupAkisiGetir(
  kulupId: string,
  secenek: { oncesi?: string | null } = {},
  istemci: SupabaseClient = supabaseAl(),
): Promise<{ paylasimlar: AkisPaylasimi[]; imlec: string | null }> {
  let sorgu = istemci
    .from('posts')
    .select(`author_id, ${PAYLASIM_ALANLARI}`)
    .eq('kitle', 'kulup')
    .eq('kulup_id', kulupId)
    .eq('durum', 'hazir')
    .is('archived_at', null)
    .is('yonetici_kaldirdi_at', null);
  if (secenek.oncesi) sorgu = sorgu.lt('created_at', secenek.oncesi);
  const { data, error } = await sorgu.order('created_at', { ascending: false }).limit(KULUP_SAYFA_BOYU);
  if (error) throw genelHata('Kulüp paylaşımları alınamadı', error);
  const satirlar = (data ?? []) as any[];
  return {
    paylasimlar: await yazarlarlaEsle(satirlar, istemci),
    imlec: satirlar.length === KULUP_SAYFA_BOYU ? String(satirlar[satirlar.length - 1].created_at) : null,
  };
}

export interface KulupUyesi {
  profilId: string;
  kullaniciAdi: string;
  gorunenAd: string | null;
  avatarYolu: string | null;
  /** Resmî hesapta hep null: öğrenci kimliği orada çizilmiyor (web). */
  bolumEtiketi: string | null;
  resmiMi: boolean;
  kurucuMu: boolean;
}

/**
 * KULÜP ÜYELERİ (web kulupUyeleriGetir). Satırı yalnız kulübün üyesi
 * okuyor. Kurucu bayrağı okunamazsa liste yine geliyor, rozet çizilmiyor.
 * Sayı hiçbir yerde yazılmıyor (kullanıcı kararı).
 */
export async function kulupUyeleriGetir(kulupId: string, istemci: SupabaseClient = supabaseAl()): Promise<KulupUyesi[]> {
  const { data: uyeler, error } = await istemci
    .from('community_members')
    .select('profile_id, katilma_ani')
    .eq('sector_id', kulupId)
    .order('katilma_ani', { ascending: true })
    .limit(200);
  if (error) throw genelHata('Üyeler alınamadı', error);
  const idler = ((uyeler ?? []) as any[]).map((u) => String(u.profile_id));
  if (!idler.length) return [];
  const [{ data: profiller, error: profilHatasi }, { data: kurucular }] = await Promise.all([
    istemci.from('social_profiles').select('profile_id, username, gorunen_ad, avatar_path, bolum_etiketi, resmi_mi').in('profile_id', idler),
    istemci.from('kurucu_uyeler').select('profile_id').eq('sector_id', kulupId),
  ]);
  if (profilHatasi) throw genelHata('Üyeler alınamadı', profilHatasi);
  const kurucuSeti = new Set(((kurucular ?? []) as any[]).map((k) => String(k.profile_id)));
  const harita = new Map(((profiller ?? []) as any[]).map((p) => [String(p.profile_id), p]));
  return idler.flatMap((id): KulupUyesi[] => {
    const p = harita.get(id);
    /* Profili okunamayan üye satırı çizilmiyor: ad uydurulmaz (web). */
    if (!p?.username) return [];
    return [{ profilId: id, kullaniciAdi: p.username, gorunenAd: p.gorunen_ad ?? null, avatarYolu: p.avatar_path ?? null, bolumEtiketi: p.resmi_mi === true ? null : (p.bolum_etiketi ?? null), resmiMi: p.resmi_mi === true, kurucuMu: kurucuSeti.has(id) }];
  });
}

/* ------------------------------------------------------------ engel */

export interface EngelliKisi {
  profilId: string;
  kullaniciAdi: string | null;
  gorunenAd: string | null;
  avatarYolu: string | null;
  logoAdresi: string | null;
  engellendiAni: string;
}

/** Engelle (web engel.ts). Zaten engelliyse (23505) sessizce başarılı. */
export async function kullaniciyiEngelle(benId: string, hedefId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  if (!benId || !hedefId || benId === hedefId) throw new SosyalHata('Kendini engelleyemezsin.', 'kendin');
  const { error } = await istemci.from('blocks').insert({ blocker_id: benId, blocked_id: hedefId });
  if (error && error.code !== '23505') throw new SosyalHata('Engellenemedi. Bağlantını kontrol edip yeniden dene.', 'sunucu');
}

export async function engeliKaldir(benId: string, hedefId: string, istemci: SupabaseClient = supabaseAl()): Promise<void> {
  const { error } = await istemci.from('blocks').delete().eq('blocker_id', benId).eq('blocked_id', hedefId);
  if (error) throw new SosyalHata('Engel kaldırılamadı. Bağlantını kontrol edip yeniden dene.', 'sunucu');
}

/** Ad engelden sonra RLS'ten okunamıyor; liste sunucu RPC'sinden (web). */
export async function engellediklerimiGetir(istemci: SupabaseClient = supabaseAl()): Promise<EngelliKisi[]> {
  const { data, error } = await istemci.rpc('engellediklerim');
  if (error) {
    const ag = hataTuru(new Error(error.message ?? '')) === 'baglanti';
    throw new SosyalHata('Engellediklerin alınamadı. Bağlantını kontrol edip yeniden dene.', ag ? 'baglanti' : 'sunucu');
  }
  return ((data ?? []) as any[]).map((s) => ({
    profilId: s.profil_id,
    kullaniciAdi: s.kullanici_adi ?? null,
    gorunenAd: s.gorunen_ad ?? null,
    avatarYolu: s.avatar_path ?? null,
    logoAdresi: s.logo_url ?? null,
    engellendiAni: s.engellendi_at,
  }));
}

/* ----------------------------------------------------------- şikâyet */

/*
  SEBEPLER web'in tek şikâyet formundaki liste (MesajSikayet.tsx):
  `reports.sebep` sunucuda serbest metin (CHECK yok), yani izinli küme
  web arayüzünün kümesi. Yeni değer uydurulmuyor; listede olmayan değer
  gönderilmeden reddediliyor.
*/
export const SIKAYET_SEBEPLERI = [
  { deger: 'taciz', etiket: 'Taciz' },
  { deger: 'spam', etiket: 'Spam' },
  { deger: 'uygunsuz', etiket: 'Uygunsuz içerik' },
  { deger: 'diger', etiket: 'Diğer' },
] as const;
export type SikayetSebebi = (typeof SIKAYET_SEBEPLERI)[number]['deger'];
/** Web'deki açıklama kutusunun maxLength'i. */
export const SIKAYET_ACIKLAMA_SINIRI = 500;

/**
 * Paylaşımı şikâyet et — `reports`, hedef_tur 'paylasim' (CHECK:
 * profil/paylasim/mesaj). Politika: reporter_id = auth.uid().
 */
export async function paylasimiSikayetEt(
  kullaniciId: string,
  postId: string,
  sebep: string,
  aciklama?: string,
  istemci: SupabaseClient = supabaseAl(),
): Promise<void> {
  if (!SIKAYET_SEBEPLERI.some((s) => s.deger === sebep)) throw new SosyalHata('Bir şikâyet sebebi seç.', 'sebep');
  const metin = (aciklama ?? '').trim().slice(0, SIKAYET_ACIKLAMA_SINIRI);
  const { error } = await istemci.from('reports').insert({
    reporter_id: kullaniciId,
    hedef_tur: 'paylasim',
    hedef_id: postId,
    sebep,
    aciklama: metin || null,
  });
  if (error) throw genelHata('Şikâyet gönderilemedi', error);
}
