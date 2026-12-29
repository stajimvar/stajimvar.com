/**
 * SOSYAL PORTFOLYO — VERİ ERİŞİMİ
 *
 * Bileşenler `supabase` istemcisini doğrudan çağırmıyor; kalıp
 * `src/lib/queries/index.ts` ile aynı: her fonksiyon hata durumunda
 * throw ediyor, çağıran taraf hatayı EKRANA yazıyor.
 *
 * TABLOLAR CANLI VERİTABANINDA HENÜZ YOK
 * --------------------------------------
 * Sosyal katmanın göçleri yalnız YEREL bir Supabase projesinde
 * çalıştırıldı; hiçbiri üretime uygulanmadı (bilinçli karar). Yani
 * `sectors`, `departments`, `social_profiles`, `posts` sorguları üretimde
 * bugün PostgREST'ten hata dönüyor.
 * Bu dosya o hatayı YUTMUYOR ve "boş liste" gibi göstermiyor: boş bir
 * liste "içerik yok" demek, hata ise "veri alınamadı" demek ve ikisi
 * kullanıcıya farklı cümle kurdurur.
 *
 * TİPLER NEDEN GEVŞEK
 * -------------------
 * `src/lib/database.types.ts` canlı şemadan üretiliyor ve o şemada bu
 * tablolar olmadığı için üretilmiş tiplerde de yoklar. Üretilmiş dosyayı
 * elle düzenlemek, bir dahaki `supabase gen types` çağrısında sessizce
 * geri alınacak bir yalan olurdu. Bunun yerine istemci bu dosyada dar bir
 * arayüzle okunuyor ve dönen satırlar burada, tek yerde, gerçek tiplere
 * çevriliyor. Şema uygulandığında yapılacak tek iş bu daraltmayı silmek.
 */

import { yalnizSektorler } from '../kulup-kategorileri.mjs';
import { UYGUNSUZ_GORSEL_MESAJI, gorselUygunsuzMu } from '../gorsel-suzgeci';
import { RESMI_HESAP_ADI } from '../gunun-sorusu.mjs';
import { hesapAdi, ogrenciKimligiGorunurMu } from '../sosyal-profil-kimligi.mjs';
import { vitrinHataCumlesi } from '../profil-vitrini.mjs';
import { UYGUNSUZ_METIN_MESAJI, uygunsuzMetinMi } from '../uygunsuz-ad.mjs';
import { supabase } from '../supabase';
import {
  kullaniciAdiHarfeIndir,
  kullaniciAdiNormalize,
} from '../sosyal-kullanici-adi.mjs';
import { ucustaPaylas } from '../ucusta-paylas.mjs';
import { sorudanAyir } from '../gunun-sorusu.mjs';
import { bellektenSil } from '../oturum-bellegi.mjs';

/* Yalnız burada kullanılan dar erişim; bkz. yukarıdaki gerekçe. */
interface SosyalIstemci {
  from: (tablo: string) => any;
  rpc: (ad: string, argumanlar: Record<string, unknown>) => any;
  /*
    Storage de aynı daraltmanın içinde: `supabase` istemcisi burada
    `SosyalIstemci`ye çevrildiği için `storage` alanı yoksa kova
    çağrıları tip hatası verirdi. Şema uygulandığında bu daraltmanın
    tamamı siliniyor.
  */
  storage: { from: (kova: string) => any };
}
const db = supabase as unknown as SosyalIstemci;

/**
 * Ayırt edilebilir hata.
 *
 * Kullanıcı adı çakışması ile "sunucuya ulaşılamadı" aynı ekranda çok
 * farklı iki cümle: birincisi kullanıcının düzeltebileceği bir şey,
 * ikincisi değil. Kod olmadan çağıran taraf ikisini ayıramazdı.
 */
export class SosyalHata extends Error {
  kod: string;
  constructor(mesaj: string, kod: string) {
    super(mesaj);
    this.name = 'SosyalHata';
    this.kod = kod;
  }
}

function hata(baglam: string, error: { message?: string } | null): never {
  throw new SosyalHata(`${baglam}: ${error?.message ?? 'bilinmeyen hata'}`, 'sunucu');
}

/**
 * PostgREST hata metninde geçen kısıt adını arıyor.
 *
 * PostgREST 23514'te kısıt adını genellikle `message`, bazen `details`
 * içinde veriyor: `... violates check constraint "yayin_icin_kimlik_sart"`.
 * İki alan da taranıyor; ad bulunamazsa `false` dönüyor ve çağıran taraf
 * genel cümleye düşüyor.
 *
 * BU EŞLEME GERÇEK BİR VERİTABANINDA ÇALIŞTIRILMADI
 * -------------------------------------------------
 * Göçlerin hiçbiri bir veritabanına uygulanmadı, dolayısıyla kısıt adının
 * hata metninde HANGİ ALANDA geldiği ölçülmedi. Bu yüzden iki alan da
 * taranıyor ve eşleşme bulunamaması bir hata dalı değil, normal bir sonuç
 * olarak ele alınıyor.
 */
function kisitAdiVarMi(
  error: { message?: string; details?: string } | null,
  ad: string,
): boolean {
  const metin = `${error?.message ?? ''} ${error?.details ?? ''}`;
  return metin.includes(ad);
}

/**
 * 23514 → kullanıcıya cümle.
 *
 * 23514 tek başına "bir CHECK kısıtı ihlal edildi" demek; HANGİ kısıt
 * olduğunu söylemez. Yalnız koda bakıp kesin bir cümle kurmak, kullanıcıya
 * yanlış alanı düzelttirirdi. Bu yüzden ayrım kısıt ADINDAN yapılıyor.
 *
 * TANIDIĞIMIZ TEK AD `yayin_icin_kimlik_sart`: göç dosyasında bu adı biz
 * yazdık, yani metinde çıktığında ne olduğunu biliyoruz. `username` ve
 * `biyografi` CHECK'leri göçte İSİMSİZ; adlarını Postgres üretiyor ve o
 * adlar burada TAHMİN EDİLMİYOR — doğrulanmamış bir tahmine göre kesin
 * cümle kurmak, kullanıcıyı yanlış yere gönderirdi. Zaten ikisini de
 * istemci tarafı doğrulama (`kullaniciAdiHatasi`, `biyografiHatasi`)
 * gönderimden ÖNCE yakalıyor; sunucudan bu iki hatanın dönmesi beklenen
 * bir yol değil.
 */
function kisitHatasi(error: { message?: string; details?: string }): SosyalHata {
  if (kisitAdiVarMi(error, 'yayin_icin_kimlik_sart')) {
    return new SosyalHata(
      'Kullanıcı adı ve alan tamamlanmadan profil yayımlanamıyor.',
      'yayin-kimlik-eksik',
    );
  }
  return new SosyalHata('Bilgilerini kontrol edip tekrar dene.', 'gecersiz');
}

/** Boş metin veritabanına boş dize değil NULL olarak gidiyor. */
function bosNull(deger: string | null | undefined): string | null {
  const metin = (deger ?? '').trim();
  return metin === '' ? null : metin;
}

// ----------------------------------------------------------------- Sektörler

export interface SosyalSektor {
  id: string;
  slug: string;
  ad: string;
}

/**
 * Kapalı sektör listesi.
 *
 * `aktif` süzgeci ve `sira` sıralaması şemadaki kullanımın aynısı:
 * kapatılan sektör listede çıkmıyor ama mevcut profilleri bozmuyor.
 * "Diğer" seçeneği YOK — liste bir öneri değil görünürlük sınırı.
 */
export async function sektorleriGetir(): Promise<SosyalSektor[]> {
  const { data, error } = await db
    .from('sectors')
    .select('id, slug, ad, sira')
    .eq('aktif', true)
    .order('sira', { ascending: true });

  if (error) hata('Alan listesi alınamadı', error);
  return yalnizSektorler<any>(data).map((satir: any) => ({
    id: satir.id,
    slug: satir.slug,
    ad: satir.ad,
  }));
}

// ---------------------------------------------------------------- Bölümler

export interface SosyalBolum {
  id: string;
  slug: string;
  ad: string;
  /** `departments.grup`; ekranda başlığa çevriliyor, kendisi basılmıyor. */
  grup: string;
}

/**
 * Kontrollü bölüm kataloğu.
 *
 * Alan bu listeden SUNUCUDA türetiliyor (`department_sectors`). Bu yüzden
 * listede "Diğer" ya da serbest metin yok — katalog bir öneri değil, alan
 * topluluğunun kapısı. Katalogda olmayan bölüm için yol talep kuyruğu.
 *
 * LİSTENİN TEK OKUYUCUSU ARTIK YÖNETİM KUYRUĞU (`BolumTalepleri`):
 * öğrenciye bölüm SEÇTİREN ekran kalktı, bölüm `student_profiles`ten
 * sunucuda çözülüyor.
 *
 * `aktif` süzgeci ve `sira` sıralaması şemadaki kullanımın aynısı:
 * kapatılan bölüm listede çıkmıyor ama mevcut profilleri bozmuyor.
 */
export async function bolumleriGetir(): Promise<SosyalBolum[]> {
  const { data, error } = await db
    .from('departments')
    .select('id, slug, ad, grup, sira')
    .eq('aktif', true)
    .order('sira', { ascending: true });

  if (error) hata('Bölüm listesi alınamadı', error);
  return (data ?? []).map((satir: any) => ({
    id: satir.id,
    slug: satir.slug,
    ad: satir.ad,
    grup: satir.grup,
  }));
}

// -------------------------------------------------------------- Sosyal profil

export interface SosyalProfil {
  profilId: string;
  kullaniciAdi: string | null;
  sektorId: string | null;
  sektorAdi: string | null;
  /**
   * RESMÎ bölüm adı — yalnız `departments` ilişkisinden.
   *
   * `bolumEtiketi` ile karıştırılmamalı: o kullanıcının yazdığı serbest
   * metin ve ekranda "Eğitim notu" olarak, ikincil ağırlıkta çiziliyor.
   * İkisi aynı satırda gösterilseydi kullanıcı oraya başka bir bölüm adı
   * yazarak sistem bölümünü taklit edebilirdi.
   */
  bolumAdi: string | null;
  /**
   * `social_profiles.department_id`.
   *
   * Ekranda BASILMIYOR; yalnız eksik eşleme talebinde hangi katalog
   * satırının kastedildiğini sunucuya söylemek için taşınıyor. Adla
   * göndermek, yönetim tarafında eşleşme aramak demek olurdu.
   */
  bolumId: string | null;
  gorunenAd: string | null;
  biyografi: string | null;
  bolumEtiketi: string | null;
  sinifEtiketi: string | null;
  sehir: string | null;
  yayindaMi: boolean;
  /**
   * Profil fotoğrafının DEPOLAMA YOLU — adresi değil.
   *
   * `sosyal-avatar` kovası `public = false` (20260924020000): bu dizeden
   * çalışan bir adres YOK. Dosya, gösterileceği anda `gorselIndir` ile
   * oturumdan geçerek iniyor. Adresi veri katmanında üretip taşımak,
   * yetki değişse bile elde kalan bir adres taşımak olurdu; ölçüm tam
   * olarak bunu gösterdi (bkz. `gorselIndir`).
   */
  avatarYolu: string | null;
  /**
   * Kapak fotoğrafının DEPOLAMA YOLU — `avatarYolu` ile aynı sözleşme.
   *
   * `sosyal-kapak` kovası da private (20261105010000); dosya gösterileceği
   * anda `gorselIndir` ile oturumdan geçerek iniyor. Okuma kapısı
   * avatarınkiyle AYNI fonksiyon: profili göremeyen kapağı da göremiyor.
   */
  kapakFotografiYolu: string | null;
  /**
   * `social_profiles.created_at` — profilde "… tarihinde katıldı" satırı.
   *
   * 20261105010000 bu kolonu HESABIN tarihine çekti: toplu doldurulan
   * satırlarda değer satırın açıldığı andı (11 Eylül 2026), hesabınki
   * değil. Kullanıcı yazamıyor (kolon yetkisi yok). Okunamazsa `null`;
   * satır çizilmiyor, tarih uydurulmuyor.
   */
  katilmaAni: string | null;
  /**
   * `social_profiles.resmi_mi` — doğrulanmış StajımVar resmî hesabı mı.
   *
   * Arayüzde kullanıcı adının yanındaki mavi tiki AÇAN tek alan
   * (`ResmiTik`). Bayrağı yalnız yönetici verebiliyor; normal kullanıcı
   * kendi satırında değiştiremiyor (20260928010000).
   */
  resmiMi: boolean;
  /**
   * `social_profiles.sirket_id` — dolu ise bu satır o ŞİRKETİN sayfası
   * (20261014010000). Arayüzde şirket görünümünü (logo, sektör, ilanlar,
   * "Şirket hesabı" etiketi) açan tek alan; öğrenci kimliği (okul, bölüm,
   * sınıf) bu satırda çizilmiyor. Değeri kullanıcı yazamıyor:
   * `sirket_sayfasi_kilidi` yalnız o şirketin sahibine izin veriyor.
   */
  sirketId: string | null;
  /**
   * `companies.logo_url` — şirket sayfasının logosu, DOĞRUDAN adres
   * (depolama yolu değil). Şirket sosyal profillerinde `avatar_path`
   * çoğunlukla boş ve ekranlar baş harf çiziyordu; sohbet başlığında
   * logo yedekte (aynı çözüm `AkisKarti`de de var). Öğrencide null.
   */
  logoAdresi: string | null;
}

/*
  `avatar_path` ARTIK OKUNUYOR

  Daha önce bilerek dışarıda bırakılmıştı: kova ve okuma politikası
  yoktu, yol değerinden çalışan bir adres üretilemiyordu. İkisi de
  20260924020000 ile geldi (`sosyal-avatar`, private, 2 MB, üç MIME
  türü) ve yazma yetkisi 20260924040000 ile açıldı. Kolon SELECT'i
  baştan beri açıktı; eksik olan tarafta kırık bir <img> çizmemek için
  okuma da kapalı tutulmuştu.
*/
/*
  `sectors` GÖMMESİ FK İPUCUSUZ YAZILAMAZ — `!social_profiles_sector_id_fkey`
  GEREKSİZ DEĞİL

  20260926030000 ile gelen `community_members(profile_id, sector_id)`
  tablosu PostgREST için social_profiles ↔ sectors arasında İKİNCİ bir yol
  (çoktan-çoğa) açtı. İpucusuz `sectors ( ad )` canlıda ölçüldü: HTTP 300,
  PGRST201 "more than one relationship was found"; ipuçlu hâli 200.
  Sorgu fırlayınca /cv "Portfolyon alınamadı" ekranına düşüyordu.
  `departments ( ad )` tek yollu, ipucu gerekmiyor (ölçüldü: 200).
*/
const PROFIL_KOLONLARI =
  'profile_id, username, sector_id, department_id, gorunen_ad, biyografi, bolum_etiketi, sinif_etiketi, sehir, yayinda_mi, resmi_mi, sirket_id, avatar_path, kapak_path, created_at, sectors!social_profiles_sector_id_fkey ( ad ), departments ( ad ), companies!social_profiles_sirket_id_fkey ( logo_url )';

function profileCevir(satir: any): SosyalProfil {
  return {
    profilId: satir.profile_id,
    kullaniciAdi: satir.username ?? null,
    sektorId: satir.sector_id ?? null,
    sektorAdi: satir.sectors?.ad ?? null,
    bolumAdi: satir.departments?.ad ?? null,
    bolumId: satir.department_id ?? null,
    gorunenAd: hesapAdi(satir.gorunen_ad, satir.resmi_mi),
    biyografi: satir.biyografi ?? null,
    bolumEtiketi: satir.bolum_etiketi ?? null,
    sinifEtiketi: satir.sinif_etiketi ?? null,
    sehir: satir.sehir ?? null,
    yayindaMi: Boolean(satir.yayinda_mi),
    avatarYolu: satir.avatar_path ?? null,
    kapakFotografiYolu: satir.kapak_path ?? null,
    katilmaAni: satir.created_at ?? null,
    /* Okunamayan satırda `false`: tik, VARLIĞI kanıtlanmadıkça çizilmiyor. */
    resmiMi: satir.resmi_mi === true,
    sirketId: satir.sirket_id ?? null,
    logoAdresi: satir.companies?.logo_url ?? null,
  };
}

/**
 * Rotadaki kullanıcı adını KİMLİĞE çeviriyor.
 *
 * ADRESTEKİ AD BİR GİRDİ, YETKİ DEĞİL
 * -----------------------------------
 * Ziyaretçi profili de `profile_id` ile okunuyor; kullanıcı adı yalnız
 * bu çevrim için kullanılıyor. Çevrim de RLS'e tabi: göremediğin bir
 * profil için sıfır satır dönüyor, yani "böyle bir kullanıcı var mı"
 * sorusu cevaplanmıyor. Adın var olması ile profilin sana açık olması
 * arayüzde AYNI sonuca çıkıyor (tek güvenli ekran).
 *
 * Ad normalize ediliyor çünkü `username` küçük harfle saklanıyor; adres
 * çubuğuna büyük harfle yazan kullanıcı da aynı satıra ulaşmalı.
 */
export async function sosyalProfilKimligiGetir(kullaniciAdi: string): Promise<string | null> {
  const { data, error } = await db
    .from('social_profiles')
    .select('profile_id')
    .eq('username', kullaniciAdiNormalize(kullaniciAdi))
    .maybeSingle();

  if (error) hata('Profil aranamadı', error);
  return data?.profile_id ?? null;
}

/**
 * Kimliği bilinen bir profili oku.
 *
 * Sahip yolu ile ziyaretçi yolu AYNI sorguyu kullanıyor; ayrım yetki
 * katmanında (RLS) ve çizimde (`sahibiMi`). İki ayrı sorgu olsaydı biri
 * değiştiğinde öteki sessizce ayrışır ve ziyaretçi yoluna fazladan bir
 * kolon sızabilirdi.
 */
export async function sosyalProfiliGetir(profilId: string): Promise<SosyalProfil | null> {
  const { data, error } = await db
    .from('social_profiles')
    .select(PROFIL_KOLONLARI)
    .eq('profile_id', profilId)
    .maybeSingle();

  if (error) hata('Profil bilgileri alınamadı', error);
  return data ? profileCevir(data) : null;
}

/**
 * Oturum sahibinin kendi sosyal profili.
 *
 * SORGU KİMLİĞİ ROTADAN DEĞİL OTURUMDAN ALIYOR. Adresteki kullanıcı adı
 * bir girdi; sahiplik `profile_id = auth.uid()` ilişkisinden doğuyor.
 * Kullanıcı adıyla sorgulasaydık, adres çubuğuna başkasının adını yazan
 * kişi en azından "böyle bir profil var mı" sorusunun cevabını öğrenirdi.
 *
 * Satır yoksa `null`: bu bir hata değil, "henüz kurulmamış" demek.
 */
/*
  AYNI ANDA İKİ YERDEN İSTENİYOR

  Kendi sosyal profilini App (üst çubuktaki fotoğraf için) ve Ağım
  ekranı (sağ sütun kartı için) aynı açılışta ayrı ayrı okuyordu —
  ölçüldü (canlı, 13 Eylül 2026): aynı satır, aynı kolonlar, iki
  sorgu. `ucustaPaylas` sonucu SAKLAMIYOR; yalnız hâlâ uçuşta olan
  isteği paylaştırıyor, o yüzden tazelik kaybı yok.
*/
export async function kendiSosyalProfiliGetir(kullaniciId: string): Promise<SosyalProfil | null> {
  return ucustaPaylas(`kendiSosyalProfil:${kullaniciId}`, async () => {
    const { data, error } = await db
      .from('social_profiles')
      .select(PROFIL_KOLONLARI)
      .eq('profile_id', kullaniciId)
      .maybeSingle();

    if (error) hata('Sosyal profil alınamadı', error);
    return data ? profileCevir(data) : null;
  });
}

/**
 * Sosyal profil satırının eksiklerini SUNUCUYA tamamlatıyor.
 *
 * KURULUM DEĞİL, TAMAMLAMA
 * ------------------------
 * Burada bir zamanlar `sosyalProfilKur` vardı: kullanıcıdan ad, bölüm ve
 * görünürlük alıp `sosyal_profil_kur` RPC'sini çağırıyordu. 20260926050000
 * satırı kayıt anında sunucuda açıyor, 20260926090000 da eksik kalanı
 * tamamlamak için bu kapıyı veriyor — kullanıcının gireceği bir bilgi
 * kalmadı, dolayısıyla soracak bir form da yok.
 *
 * ARGÜMAN YOK
 * -----------
 * RPC hedefi `auth.uid()` okuyor. Kimlik parametresi alsaydı bir bileşen
 * prop'undan gelen değerle başkasının satırını açtırma denemesine kapı
 * kalırdı. Fonksiyon bu yüzden oturum kimliği de ALMIYOR.
 *
 * İKİNCİ ÇAĞRI ZARARSIZ: RPC idempotent (satır varsa yeniden açmıyor,
 * yalnız NULL kalan bölüm/alan alanlarını dolduruyor) ve topluluğa
 * katmıyor. Yine de düğme tarafında kilit var: iki isteğin sonucu
 * kullanıcıya iki ayrı cümle olarak dönerdi.
 *
 * DÖNEN SATIR KULLANILMIYOR: çağıran taraf okumayı kendi tazeliyor ve
 * ekrandaki değer her zaman `kendiSosyalProfiliGetir`den geliyor. İki
 * ayrı kaynak olsaydı RPC'nin döndürdüğü satır ile listelerin okuduğu
 * satır birbirinden ayrışabilirdi.
 */
export async function sosyalProfilimiTamamla(): Promise<void> {
  const { error } = await db.rpc('sosyal_profilimi_tamamla', {});
  if (!error) {
    bellektenSil();
    return;
  }
  throw tamamlamaHatasi(error);
}

/**
 * Tamamlama RPC'sinin hatasını cümleye çeviriyor.
 *
 * AYRIM `details` ALANINDAN: göç kodu `using ... detail = '...'` ile
 * gönderiyor, PostgREST bunu `error.details` olarak veriyor. `errcode`
 * ayırt etmeye yetmezdi ('42501' iki ayrı durumda da geliyor).
 *
 * HAM VERİTABANI METNİ EKRANA ÇIKMIYOR: tanınmayan bir hatada sebep
 * UYDURULMUYOR, yalnız ne yapılabileceği yazılıyor. Sunucu tarafındaki
 * gerçek sebep zaten istemciye gönderilmiyor (bkz. 20260926090000).
 *
 * BU EŞLEME GERÇEK BİR VERİTABANINDA ÇALIŞTIRILMADI: arayüz tarafında
 * ölçüm yapılmadı. Bu yüzden tanınmayan bir değer hata dalı değil, genel
 * cümleye düşen normal bir sonuç.
 */
function tamamlamaHatasi(error: { code?: string; message?: string; details?: string }): SosyalHata {
  const detay = (error?.details ?? '').trim();

  if (detay === 'oturum-yok') {
    return new SosyalHata('Oturumun kapanmış görünüyor. Yeniden giriş yap.', 'oturum-yok');
  }
  if (detay === 'ogrenci-degil') {
    return new SosyalHata(
      'Sosyal profil yalnız öğrenci hesaplarında açılıyor.',
      'ogrenci-degil',
    );
  }
  if (detay === 'profil-hazirlanamadi') {
    return new SosyalHata(
      'Sunucu sosyal profilini hazırlayamadı. Sebebini buradan göremiyoruz.',
      'profil-hazirlanamadi',
    );
  }
  return new SosyalHata(
    'Sosyal profilin tamamlanamadı. Bağlantını kontrol edip yeniden dene.',
    'sunucu',
  );
}

/**
 * Profil görünürlüğünü ayarla — çift yönlü.
 *
 * TEK FONKSİYON, İKİ YÖN
 * ----------------------
 * Yayımlama ve yayından kaldırma aynı tek kolonu yazıyor. Ayrı iki
 * fonksiyon olsaydı (yayimla/kaldir) aynı sorgunun iki kopyası olur ve
 * biri değiştiğinde öteki sessizce geride kalırdı.
 *
 * KİMLİK OTURUMDAN, ROTADAN DEĞİL
 * -------------------------------
 * İlk parametre çağıranın elindeki oturum kimliği; hedef satır
 * `profile_id` eşitliğiyle sınırlanıyor. Fonksiyon "şu profili yayımla"
 * diye bir HEDEF almıyor, çünkü alsaydı adres çubuğundan ya da bir
 * bileşen prop'undan gelen bir değerle başkasının satırına yazma denemesi
 * yapılabilirdi. İkinci parametre yalnız yeni değer.
 *
 * Arayüzün eylemi sahibinden başkasına göstermemesi TEK BAŞINA yetmez;
 * ikinci kapı RLS'te: "kendi sosyal profilini yonetir" politikası
 * `for all` + `profile_id = auth.uid()` ile hem okumayı hem yazmayı
 * oturum sahibinin satırına kilitliyor. Buradaki `.eq` o kapıyı
 * tekrarlamıyor, ona uyuyor — uymayan bir sorgu sıfır satır günceller ve
 * sessizce "oldu" gibi görünürdü.
 *
 * Gövdede yalnız tek kolon var. Kalıcı adres ve görünürlük sınırı bu
 * yoldan değişemesin diye başka hiçbir alan gönderilmiyor.
 */
export async function sosyalProfilGorunurluguAyarla(
  kullaniciId: string,
  yayindaMi: boolean,
): Promise<void> {
  const { error } = await db
    .from('social_profiles')
    .update({ yayinda_mi: yayindaMi })
    .eq('profile_id', kullaniciId);

  if (!error) {
    bellektenSil();
    return;
  }
  /*
    `yayin_icin_kimlik_sart` CHECK'i yayınlı satırda kullanıcı adı ve alan
    istiyor; cümleyi kısıt ADI belirliyor, tek başına 23514 değil.
  */
  if (error.code === '23514') throw kisitHatasi(error);
  hata('Profil görünürlüğü değiştirilemedi', error);
}

export interface SosyalDuzenlemeGirdisi {
  gorunenAd?: string | null;
  biyografi?: string | null;
  bolumEtiketi?: string | null;
  sinifEtiketi?: string | null;
  sehir?: string | null;
}

/**
 * Profil düzenleme.
 *
 * `username` ve `sector_id` gövdeye BİLEREK KONMUYOR:
 *   · kullanıcı adı kalıcı adres — değişirse paylaşılmış her bağlantı kırılır
 *   · sektör görünürlük sınırı — veritabanı tetikleyicisi de değişimi reddediyor
 * Alanları gönderip sunucudan hata beklemek yerine hiç göndermiyoruz;
 * böylece "arayüz izin verdi ama sunucu reddetti" durumu hiç oluşmuyor.
 */
export async function sosyalProfilGuncelle(
  kullaniciId: string,
  girdi: SosyalDuzenlemeGirdisi,
): Promise<void> {
  const { error } = await db
    .from('social_profiles')
    .update({
      gorunen_ad: bosNull(girdi.gorunenAd),
      biyografi: bosNull(girdi.biyografi),
      bolum_etiketi: bosNull(girdi.bolumEtiketi),
      sinif_etiketi: bosNull(girdi.sinifEtiketi),
      sehir: bosNull(girdi.sehir),
    })
    .eq('profile_id', kullaniciId);

  if (!error) {
    bellektenSil();
    return;
  }
  /* Cümle kısıt ADINDAN; 23514 tek başına hangi alan olduğunu söylemiyor. */
  if (error.code === '23514') throw kisitHatasi(error);
  hata('Profil güncellenemedi', error);
}

// ------------------------------------------------------------------ Vitrin

/**
 * Öne çıkan paylaşım (20270408010000). Aynı göçün `gorunen_yetenekler` sütunu
 * duruyor ama 29 Aralık 2026'dan beri arayüz onu okumuyor ve yazmıyor.
 */
export interface ProfilVitrini {
  profilId: string;
  oneCikanId: string | null;
}

/**
 * Vitrin AYRI okunuyor ve hata FIRLATMIYOR: alan `PROFIL_KOLONLARI`na
 * eklenseydi okunamadığı anda profilin tamamı düşerdi. `null` = okunamadı.
 *
 * Paylaşımın kimliği sütundan değil GÖMMEDEN geliyor: gömme `posts`un okuma
 * kuralından geçiyor, yani bakanın göremediği bir paylaşım öne çıkarılmışsa
 * kimliği de ona gitmiyor.
 */
export async function profilVitriniGetir(profilId: string): Promise<ProfilVitrini | null> {
  try {
    const { data, error } = await db
      .from('social_profiles')
      .select('one_cikan:posts!one_cikan_post_id ( id )')
      .eq('profile_id', profilId)
      .maybeSingle();
    if (error || !data) return null;
    return {
      profilId,
      oneCikanId: data.one_cikan?.id ?? null,
    };
  } catch {
    return null;
  }
}

async function vitrinGuncelle(kullaniciId: string, govde: Record<string, unknown>, yedek: string): Promise<void> {
  const { data, error } = await db
    .from('social_profiles')
    .update(govde)
    .eq('profile_id', kullaniciId)
    .select('profile_id');
  if (error) throw new SosyalHata(vitrinHataCumlesi(error.message, yedek), 'sunucu');
  /* Sıfır satır sessiz başarı değil (bkz. `paylasimiArsivle`). */
  if (!data?.length) throw new SosyalHata(yedek, 'satir-yok');
}

export const oneCikanPaylasimiKaydet = (kullaniciId: string, postId: string | null) =>
  vitrinGuncelle(
    kullaniciId,
    { one_cikan_post_id: postId },
    'Öne çıkan paylaşımın değiştirilemedi; eski hâli duruyor. Yeniden deneyebilirsin.',
  );

// ------------------------------------------------------------------ Sayaçlar

export interface SosyalSayaclar {
  paylasim: number;
  baglanti: number;
  /** Bu profili takip edenlerin sayısı — yalnız şirket sayfasında anlamlı (hedef hep şirket). */
  takipci: number;
  /** Bu profilin takip ettiği şirket sayısı — öğrenci ve şirket profilinde. */
  takip: number;
}

/**
 * Profildeki sayılar: paylaşım, bağlantı, takipçi, takip — tek RPC.
 *
 * "Bağlantıda" diye ayrı bir sayaç YOK — bağlantı simetrik ve tek satır
 * olduğu için ikinci bir sayı aynı şeyi tekrar söylerdi (şemadaki gerekçe).
 * Takip ise TEK YÖNLÜ (öğrenci/şirket → şirket), bu yüzden iki ayrı sayı
 * gerçekten iki ayrı şey söylüyor: `takipci` sayfayı kimlerin izlediği,
 * `takip` profilin kimleri izlediği. 20261015010000 ikisini aynı satıra
 * ekledi; `takipci_sayisi` RPC'si ayrıca sorulmuyor (aynı sayı iki kez).
 *
 * RPC `sosyal_gorunur` kapısından geçiyor ve göremediğin profil için SIFIR
 * SATIR dönüyor. Sıfır satır "sayı sıfır" DEĞİL, "sana verilmiyor" demek;
 * bu yüzden burada 0 uydurulmuyor, `null` dönüyor ve arayüz sayı basmıyor.
 */
export async function sosyalSayaclariGetir(profilId: string): Promise<SosyalSayaclar | null> {
  /*
    RPC `sosyal_gorunur` kapısından geçiyor ve göremediğin profil için
    SIFIR SATIR dönüyor. Sıfır satır "sayı sıfır" DEĞİL, "sana
    verilmiyor" demek; bu yüzden burada 0 uydurulmuyor, `null` dönüyor
    ve arayüz sayı basmıyor.

    Bir ara buraya ikinci bir dal eklenmişti (`sosyal_acik_sayaclar`):
    oturumsuz ziyaretçiye toplam sayıyı verecekti. Ürün kararı bunun
    tersi çıktı — profil giriş yapmamış kullanıcıya hiç açılmıyor — ve
    dal göçüyle birlikte geri alındı (20260927120000).
  */
  const { data, error } = await db.rpc('sosyal_sayaclar', { hedef: profilId });
  if (error) hata('Sayaçlar alınamadı', error);

  const satir = Array.isArray(data) ? data[0] : data;
  if (!satir) return null;
  return {
    paylasim: Number(satir.paylasim ?? 0),
    baglanti: Number(satir.baglanti ?? 0),
    takipci: Number(satir.takipci ?? 0),
    takip: Number(satir.takip ?? 0),
  };
}

// -------------------------------------------------------------------- Takip

/**
 * TAKİP — TEK YÖNLÜ, ONAYSIZ (20261014010000, 20261015010000)
 *
 * Hedef her zaman yayında bir şirket sayfası; takipçi öğrenci ya da
 * şirket. Şirketin öğrenciyi takip etmesi YOK: politika (`takip_edilebilir`)
 * bunu reddediyor ve arayüz o yönde düğme çizmiyor. Bağlantı ile
 * karıştırılmamalı: burada istek, kabul, ret yok — satır ya var ya yok.
 *
 * Yazma doğrudan `takipler` tablosuna: insert kendi kimliğinle, delete
 * kendi satırın. Kim neyi yazabilir sorusunun cevabı RLS'de; burası o
 * kuralı tekrarlamıyor, 42501'i kullanıcı cümlesine çeviriyor.
 */

/** Bakan kişi bu sayfayı takip ediyor mu — `takip_ediyor_muyum` (security definer, yalnız kendi satırına bakıyor). */
/**
 * Şirketin topluluk profili (social_profiles.sirket_id). /sirket/<slug>
 * sayfasındaki "Takip et" düğmesi buna bağlanıyor (30 Kasım 2026). Yoksa
 * ya da okunamazsa null — düğme çizilmiyor.
 */
export async function sirketSosyalProfili(
  sirketId: string,
): Promise<{ profilId: string; kullaniciAdi: string; kapakYolu: string | null } | null> {
  const { data, error } = await db
    .from('social_profiles')
    .select('profile_id, username, kapak_path')
    .eq('sirket_id', sirketId)
    .eq('yayinda_mi', true)
    .maybeSingle();
  if (error || !data) return null;
  return { profilId: (data as any).profile_id, kullaniciAdi: (data as any).username, kapakYolu: (data as any).kapak_path ?? null };
}

export async function takipEdiyorMuyum(hedefId: string): Promise<boolean> {
  const { data, error } = await db.rpc('takip_ediyor_muyum', { hedef: hedefId });
  if (error) hata('Takip durumu alınamadı', error);
  return data === true;
}

export async function takipEt(kullaniciId: string, hedefId: string): Promise<void> {
  const { error } = await db.from('takipler').insert({ takipci_id: kullaniciId, hedef_id: hedefId });
  if (!error) {
    bellektenSil('akis');
    return;
  }
  /* Çift tıklama ya da iki sekme: satır zaten var, ekran "takip ediliyor" demeli; hata değil. */
  if (error.code === '23505') return;
  if (error.code === '42501') {
    throw new SosyalHata('Bu sayfa takip edilemiyor.', 'izin-yok');
  }
  hata('Takip edilemedi', error);
}

/**
 * Takibi bırak. `.select()` ile silinen satır sayısı okunuyor: RLS
 * reddettiğinde delete hata DEĞİL, sıfır satır döndürüyor ve o durumda
 * "bıraktın" demek yalan olurdu.
 */
export async function takibiBirak(kullaniciId: string, hedefId: string): Promise<void> {
  const { data, error } = await db
    .from('takipler')
    .delete()
    .eq('takipci_id', kullaniciId)
    .eq('hedef_id', hedefId)
    .select('hedef_id');
  if (error) hata('Takip bırakılamadı', error);
  if (!data || data.length === 0) {
    throw new SosyalHata('Takip bırakılamadı; kayıt değişmedi.', 'satir-yok');
  }
  bellektenSil('akis');
}

/** `takipcilerim` / `takip_ettiklerim` satırı — ikisi aynı biçimde dönüyor. */
export interface TakipKisisi {
  profilId: string;
  kullaniciAdi: string;
  gorunenAd: string | null;
  /** Depolama yolu, adres değil; dosya çizilirken oturumdan geçerek iniyor (`ProfilFotografi`). */
  avatarYolu: string | null;
  /** Dolu ise satır bir şirket sayfası; takipçi listesinde şirket→şirket takibi böyle ayırt ediliyor. */
  sirketId: string | null;
  /**
   * `companies.logo_url` — DOĞRUDAN BİR ADRES, `avatarYolu` gibi bir
   * depolama YOLU değil. İkisi aynı alana konamaz: `avatarYolu` private
   * kovadan oturumla iniyor (her indirme okuma politikasından yeniden
   * geçiyor), logo ise olduğu gibi `<img src>` oluyor. Bu yüzden ayrı
   * adla duruyorlar; biri ötekinin yerine yazılamaz.
   *
   * Şirket satırında bile ÖNCELİKLİ DEĞİL: sosyal profil fotoğrafı varsa
   * o kazanıyor, logo yedekte kalıyor (`TakipListesi`).
   *
   * Öğrenci satırında her zaman null — `sirket_id` boş olduğu için
   * göçteki left join eşleşmiyor (20261020010000).
   */
  logoAdresi: string | null;
  takipTarihi: string;
}

/** Sunucunun `least(p_limit, 100)` kırpmasıyla aynı; arayüz "daha fazla" adımını buna göre atıyor. */
export const TAKIP_SAYFA_BOYU = 50;

function takipSatiri(satir: any): TakipKisisi {
  return {
    profilId: satir.profile_id,
    kullaniciAdi: satir.username,
    gorunenAd: satir.gorunen_ad ?? null,
    avatarYolu: satir.avatar_path ?? null,
    sirketId: satir.sirket_id ?? null,
    logoAdresi: satir.logo_url ?? null,
    takipTarihi: satir.takip_tarihi,
  };
}

/**
 * Seni takip edenler — YALNIZ çağıranın kendi listesi.
 *
 * RPC `auth.uid()`i içeride okuyor; bir hedef parametresi yok, olmayacak:
 * başkasının takipçi listesi hiçbir yoldan okunmuyor. Engellenmiş ve
 * yayında olmayan profiller sunucuda süzülüyor; sayı ile liste bu yüzden
 * ayrışabilir ve ekran "N takipçi" ile listedeki satır sayısını eşitlemeye
 * çalışmıyor.
 */
export async function takipcilerimiGetir(offset = 0, limit = TAKIP_SAYFA_BOYU): Promise<TakipKisisi[]> {
  const { data, error } = await db.rpc('takipcilerim', { p_limit: limit, p_offset: offset });
  if (error) hata('Takipçiler alınamadı', error);
  return (data ?? []).map(takipSatiri);
}

/** Takip ettiğin şirketler — simetrik RPC, aynı biçim, aynı sayfalama. */
export async function takipEttiklerimiGetir(offset = 0, limit = TAKIP_SAYFA_BOYU): Promise<TakipKisisi[]> {
  const { data, error } = await db.rpc('takip_ettiklerim', { p_limit: limit, p_offset: offset });
  if (error) hata('Takip ettiklerin alınamadı', error);
  return (data ?? []).map(takipSatiri);
}

// --------------------------------------------------------------- Paylaşımlar

/**
 * Kişinin PROFİL paylaşımının tek kitlesi (28 Aralık 2026, kullanıcı kararı).
 *
 * Kitle artık seçilmiyor: profil paylaşımını aynı mesleki alandakiler ve
 * bağlantıların görüyor (`paylasim_gorunur`, 20270412010000). `resmi`
 * burada YOK: onu yalnız resmî hesap kullanıyor ve aktarım betiğinden
 * geliyor. Kulüp paylaşımının kendi ucu var (`kulupId`).
 */
export type PaylasimKitlesi = 'profil';

/**
 * ŞİRKET SAYFASININ TEK KİTLESİ
 *
 * `PaylasimKitlesi`ne EKLENMEDİ: o kişinin profil paylaşımı ve sunucu
 * 'sirket'i öğrencide reddediyor. Şirket sayfası da kitle SEÇMİYOR: `paylasim_kitlesi_kilidi` (20261014010000) şirkete başka
 * kitle, başkasına bu kitleyi yasaklıyor. Oluşturma ekranı bu değeri
 * sabit olarak alıyor (`sabitKitle`).
 */
export type SirketKitlesi = 'sirket';

/**
 * Okunan bir satırın kitlesi. `baglantilarim` ve `alan-toplulugum` ESKİ
 * paylaşımlarda duruyor (toplu değiştirilmedi); yeni paylaşım onlarla
 * açılmıyor. Tanınmayan değer `bilinmiyor`: başka bir kitle sanılırsa
 * sahibine yanlış cümle ve yanlış "alanına aç" düğmesi çizilirdi.
 */
export const OKUNAN_KITLELER = ['profil', 'kulup', 'baglantilarim', 'alan-toplulugum', 'resmi', 'sirket'] as const;
export type OkunanKitle = (typeof OKUNAN_KITLELER)[number] | 'bilinmiyor';

export interface PaylasimGorseli {
  /** 1..10; kapak `sira = 1`. Şemadaki PK(post_id, sira) bunu garantiliyor. */
  sira: number;
  storageYolu: string;
  /**
   * Kullanıcının yazdığı görsel açıklaması. Boşsa `null` KALIYOR: alt
   * metni uydurmak ("paylaşım görseli" gibi) ekran okuyucuya içerik
   * hakkında yanlış bir şey söylemek olurdu. Boş `alt`, dekoratif
   * olmayan bir görselde en azından dürüst.
   */
  alt: string | null;
  genislik: number | null;
  yukseklik: number | null;
}

/**
 * Paylaşım türü etiketi (20270320010000). Fotoğraf zorunluluğu değişmiyor;
 * tür yalnız etiket ve topluluk akışındaki süzgeç. Boş = türsüz (eski
 * paylaşımlar); veri tahmin edilip doldurulmuyor.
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
  /** Tür etiketi; boş olabilir. */
  tur: PaylasimTuru | null;
  aciklama: string | null;
  olusturmaAni: string;
  arsivAni: string | null;
  /**
   * Paylaşımın kitlesi.
   *
   * Ekranda yalnız SAHİBİNE gösteriliyor: bu, yazarın kendi ayarı.
   * Ziyaretçiye "bu paylaşım yalnız bağlantılarına açık" demek, ona
   * karşı tarafın bağlantı listesi hakkında bir çıkarım yaptırırdı.
   *
   * OKUNAN kitle, yazılabilen kitleden geniş (bkz. `OkunanKitle`).
   */
  kitle: OkunanKitle;
  /** Yalnız kulüp paylaşımında: hangi kulübün. */
  kulupId?: string | null;
  /** Seri paylaşımda kaç görsel olduğu; `post_media` satır sayısı. */
  gorselSayisi: number;
  /** Sırasına göre dizilmiş bütün görseller; ayrıntı görünümü bunu geziyor. */
  gorseller: PaylasimGorseli[];
  /** Kapak görselinin depolama yolu; dosyayı `gorselIndir` indiriyor. */
  kapakYolu: string | null;
  kapakAlt: string | null;
}

/** Kulüp dışında, arşivdekiler dahil, tek bir paylaşımı bile var mı. */
export async function profilPaylasimiVarMi(yazarId: string): Promise<boolean> {
  const { data, error } = await db
    .from('posts')
    .select('id')
    .eq('author_id', yazarId)
    .eq('durum', 'hazir')
    .neq('kitle', 'kulup')
    .limit(1);
  if (error) hata('Paylaşım bilgisi alınamadı', error);
  return (data ?? []).length > 0;
}

/**
 * Bir kullanıcının paylaşımları.
 *
 * `arsiv: true` arşivlenmişleri, varsayılan ise yayındakileri getiriyor —
 * ikisi aynı listede karışmıyor çünkü arşiv "silme değil gizleme" ve
 * gizlenen şeyin ana ızgarada durması arşivi anlamsız kılardı.
 *
 * Kapak, `post_media.sira` en küçük olan satır: şema bir paylaşımın
 * sıralı bir seri olabileceğini söylüyor ve ızgarada ilk görsel kapak.
 *
 * TASLAKLAR IZGARAYA GİRMİYOR
 * ---------------------------
 * `durum = 'hazir'` süzgeci sunucu kuralının tekrarı değil, onun
 * tamamlayıcısı: RLS yazarın KENDİ taslağını görmesine izin veriyor
 * (oluşturma ekranı onun üzerinde çalışıyor). Tarayıcı yükleme
 * ortasında kapanırsa geride fotoğrafsız bir taslak satırı kalabilir ve
 * süzgeç olmasaydı ızgarada boş bir kart olarak çizilirdi — kullanıcıya
 * var olmayan bir paylaşım göstermek olurdu. Ziyaretçi için süzgeç
 * zaten etkisiz: ona taslak hiçbir koşulda gelmiyor.
 *
 * KULÜP PAYLAŞIMI PROFİLDE YOK (28 Aralık 2026), arşivde de: aynı kulübün
 * üyesi olan ziyaretçiye ve yazarın kendisine RLS o satırı veriyor, yani
 * süzgeç burada olmazsa kulüpte yazılan profilde görünürdü.
 */
export async function paylasimlariGetir(
  yazarId: string,
  secenek: { arsiv?: boolean } = {},
): Promise<SosyalPaylasim[]> {
  let sorgu = db
    .from('posts')
    .select(PAYLASIM_ALANLARI)
    .eq('author_id', yazarId)
    .eq('durum', 'hazir')
    .neq('kitle', 'kulup')
    .order('created_at', { ascending: false });

  sorgu = secenek.arsiv ? sorgu.not('archived_at', 'is', null) : sorgu.is('archived_at', null);

  const { data, error } = await sorgu;
  if (error) hata(secenek.arsiv ? 'Arşiv alınamadı' : 'Paylaşımlar alınamadı', error);

  return (data ?? []).map(paylasimSatiriCevir);
}

/**
 * Paylaşım satırının okunan alanları.
 *
 * Liste iki yerde (profil ızgarası ve beğeni/kayıt listeleri) elle
 * yazılsaydı biri değiştiğinde öteki sessizce eksik alanla dönerdi:
 * örneğin `post_media` unutulduğunda kart "Görsel yok" yazardı — olmayan
 * bir şey iddia etmek.
 */
const PAYLASIM_ALANLARI =
  'id, aciklama, tur, kitle, kulup_id, created_at, archived_at, post_media ( sira, storage_path, alt, genislik, yukseklik )';

/** Ham satır → `SosyalPaylasim`. Çeviri TEK yerde; bkz. `PAYLASIM_ALANLARI`. */
function paylasimSatiriCevir(satir: any): SosyalPaylasim {
  const gorseller: PaylasimGorseli[] = [...(satir.post_media ?? [])]
    .sort((a: any, b: any) => Number(a.sira) - Number(b.sira))
    .map((medya: any) => ({
      sira: Number(medya.sira),
      storageYolu: medya.storage_path,
      alt: medya.alt ?? null,
      genislik: medya.genislik ?? null,
      yukseklik: medya.yukseklik ?? null,
    }));
  const kapak = gorseller[0] ?? null;
  return {
    id: satir.id,
    tur: paylasimTuruOku(satir.tur),
    aciklama: satir.aciklama ?? null,
    olusturmaAni: satir.created_at,
    arsivAni: satir.archived_at ?? null,
    kitle: (OKUNAN_KITLELER as readonly string[]).includes(satir.kitle) ? satir.kitle : 'bilinmiyor',
    kulupId: satir.kulup_id ?? null,
    gorselSayisi: gorseller.length,
    gorseller,
    kapakYolu: kapak?.storageYolu ?? null,
    kapakAlt: kapak?.alt ?? null,
  };
}

// ------------------------------------------------- Depolama ve paylaşım akışı

/*
  KOVA ADLARI TEK YERDE

  Ad üç ayrı çağrıda (yükle, sil, imzala) elle yazılsaydı biri
  değiştiğinde öteki sessizce geride kalır ve "yükleniyor ama
  görünmüyor" gibi teşhisi zor bir hata üretirdi. Değerler
  20260924020000 göçündeki `storage.buckets` satırlarıyla birebir aynı;
  farklı bir ad yazmak, olmayan bir kovaya yüklemek demek.
*/
export const SOSYAL_PAYLASIM_KOVASI = 'sosyal-paylasim';
export const SOSYAL_AVATAR_KOVASI = 'sosyal-avatar';
/** 20261105010000 — kapak fotoğrafı; avatarla aynı okuma kapısı. */
export const SOSYAL_KAPAK_KOVASI = 'sosyal-kapak';

/**
 * Depolama yolundan GÖRSELİN KENDİSİNİ indiriyor.
 *
 * İMZALI ADRES NEDEN KALKTI — ÖLÇÜLDÜ
 * -----------------------------------
 * Yerel Storage'a HTTP ile soruldu: yetkili kullanıcı bir imza aldı,
 * sonra kaydın görünürlüğü değiştirildi ve AYNI imza ömrü dolmadan
 * tekrar istendi.
 *
 *   değişiklik            eski imza   yetkili indirme
 *   arşivlendi                200           400
 *   bağlantı kaldırıldı       200           400
 *   engel eklendi             200           400
 *
 * Yani imza jetonu bir kez verildikten sonra RLS'i YENİDEN SORMUYOR:
 * kendi ömrü (3600 sn) dolana kadar çalışmaya devam ediyor. Arşivlenmiş
 * bir paylaşımın görseli, elinde imza kalan kişiye inmeye devam
 * ediyordu. `download()` ise her çağrıda kullanıcının OTURUMUNDAN ve
 * okuma politikasından geçiyor — tablodaki 400'ler tam olarak bu sütun.
 *
 * KALICI ADRES DE YOK: iki kova da `public = false` (20260924020000),
 * `getPublicUrl` yalnız 400 dönen bir dize üretirdi; kalıcı olsaydı
 * paylaşımın kitle kuralını dolaşan bir kapı olurdu.
 *
 * DÜRÜST SINIR
 * ------------
 * Kullanıcıya DAHA ÖNCE teslim edilmiş bir görüntü onun cihazından geri
 * alınamaz. Buradaki iddia yalnız şu: YENİ istekler reddediliyor.
 * Arayüzde "görsel geri çekilir" gibi bir vaat verilmiyor.
 *
 * HATA DALI throw ETMİYOR, null DÖNÜYOR
 * -------------------------------------
 * Izgarada tek bir dosyanın alınamaması ötekileri de düşürmemeli. Yetki
 * yoksa da sonuç aynı: byte gelmiyor, çağıran taraf o kare için "Görsel
 * açılamadı" yazıyor. Boş bir kutu bırakmak kırık görselden farksız
 * olurdu.
 */
/*
  AYNI DOSYA AYNI ANDA BEŞ KEZ İNİYORDU

  Avatarı çizen bileşenler (üst çubuk, sağ sütun kartı, her paylaşım
  başlığı) aynı commit'te bağlanıyor: beş istek aynı tikte açılıyordu,
  hepsi AYNI dosya için — ölçüldü (canlı, 13 Eylül 2026, /agim).

  `ucustaPaylas` sonucu saklamıyor, yalnız uçuştaki isteği
  paylaştırıyor. Yetki her indirmede yeniden sorulmaya devam ediyor
  (imzalı adres bu yüzden kaldırılmıştı); aynı ANI paylaşmak o kararı
  dondurmuyor — iki çağıran zaten aynı yetkiyle, aynı saniyede soruyor.

  Dönen Blob paylaşılıyor ama her çağıran KENDİ object URL'ini
  üretiyor, yani temizlik yine çağıranda ve tek tek.
*/
export async function gorselIndir(kova: string, yol: string): Promise<Blob | null> {
  return ucustaPaylas(`gorsel:${kova}:${yol}`, async () => {
    const { data, error } = await db.storage.from(kova).download(yol);
    if (error || !data) return null;
    return data as Blob;
  });
}

/**
 * Paylaşım RPC'lerinin hatası → kullanıcı cümlesi.
 *
 * AYRIM `message` ALANINDAN, `details`TEN DEĞİL
 * ---------------------------------------------
 * Tamamlama RPC'si kodu `using ... detail = '...'` ile gönderiyor ve
 * `tamamlamaHatasi` bu yüzden `details` okuyor. Paylaşım RPC'leri
 * (20260924030000) kodu doğrudan MESAJ olarak atıyor:
 * `raise exception 'toplulukta-degil' using errcode = 'P0001'`. İki alan
 * da taranıyor çünkü hangisinin dolu geldiği bu arayüz tarafında
 * ölçülmedi; eşleşme bulunamaması hata dalı değil, genel cümleye düşen
 * normal bir sonuç.
 */
const PAYLASIM_CUMLELERI: Record<string, string> = {
  /*
    `sosyal_paylasim_baslat` bu kodu `yayinda_mi` VEYA `sector_id`
    eksikken atıyor; adı eski modelden kalma ve üyeliği anlatmıyor.
    Cümle bu yüzden iki önkoşulu da anıyor — "topluluğa katıl" deseydi,
    profili gizli olan kullanıcıyı yapacağı işin olmadığı bir ekrana
    gönderirdi.
  */
  'toplulukta-degil':
    'Paylaşım açmak için profilinin herkese açık olması ve bölümünün bir alana bağlı olması gerekiyor.',
  'sosyal-profil-eksik':
    'Paylaşım açmak için profilinin herkese açık olması ve bölümünün bir alana bağlı olması gerekiyor.',
  /*
    Kulüp uçları (20270412010000). Üyelik sayfa açıkken başka sekmede
    bitmiş olabilir; kod 42501 ile geliyor ve cümlesi olmasaydı "Oturumun
    kapanmış" denirdi.
  */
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
  'yayimlanmis-paylasim-iptal-edilemez':
    'Tamamlanmış paylaşım iptal edilemiyor; onun yolu arşivlemek.',
  'yazi-bos': 'Paylaşmak için bir şey yaz.',
  'yazi-280': 'Yazı paylaşımı en çok 280 karakter olabilir.',
  'paylasim-uygunsuz': 'Paylaşımında uygunsuz bir ifade var. Düzeltip yeniden gönder.',
};

function paylasimHatasi(
  baglam: string,
  error: { code?: string; message?: string; details?: string },
): SosyalHata {
  for (const alan of [error?.message, error?.details]) {
    const anahtar = (alan ?? '').trim();
    if (PAYLASIM_CUMLELERI[anahtar]) return new SosyalHata(PAYLASIM_CUMLELERI[anahtar], anahtar);
  }
  /* RPC'ler oturumsuz çağrıyı 42501 ile reddediyor. */
  if (error?.code === '42501') {
    return new SosyalHata('Oturumun kapanmış görünüyor. Yeniden giriş yap.', 'oturum-yok');
  }
  return new SosyalHata(`${baglam}: ${error?.message ?? 'bilinmeyen hata'}`, 'sunucu');
}

export interface YuklenecekGorsel {
  /** Tarayıcıda küçültülmüş ikili veri; MIME türü blob'un kendisinden okunuyor. */
  veri: Blob;
  /**
   * YALNIZ uzantı — dosya adı DEĞİL.
   *
   * Kullanıcının dosya adı yola hiçbir yerde girmiyor: ad hem kişisel
   * bilgi taşıyabiliyor (telefon modeli, tarih, kişi adı) hem de yol
   * ayracı ve nokta içerebiliyor. Ad, imzalı adresle birlikte üçüncü
   * bir kişiye ulaşırdı.
   */
  uzanti: string;
  genislik: number;
  yukseklik: number;
  alt: string | null;
}

export interface PaylasimGirdisi {
  /**
   * OLUŞTURMA DENEMESİNİN kimliği — her gönderimin değil.
   *
   * Aynı anahtarla ikinci çağrı sunucuda yeni satır AÇMIYOR
   * (`posts_istemci_anahtari_key`). Çağıran taraf bu değeri bileşen ömrü
   * boyunca sabit tutuyor; her denemede yeniden üretilseydi çift
   * tıklama iki paylaşım bırakırdı ve veritabanındaki tekil indeks hiç
   * devreye girmezdi.
   */
  istemciAnahtari: string;
  aciklama: string;
  /** İsteğe bağlı tür etiketi; boşsa yazılmıyor. */
  tur?: PaylasimTuru | null;
  /** Kulüp paylaşımında kullanılmıyor: kitleyi kulüp ucu kendisi yazıyor. */
  kitle: PaylasimKitlesi | SirketKitlesi;
  /** Verilirse paylaşım bu kulübe gidiyor, profile değil. */
  kulupId?: string;
  dosyalar: YuklenecekGorsel[];
  /** Yüklenen dosya sayısı; ekrandaki ilerleme satırı bunu yazıyor. */
  ilerleme?: (yuklenen: number, toplam: number) => void;
}

/**
 * Taslağı açan çağrı — profil ve kulüp paylaşımının ayrıldığı TEK yer.
 * Sonraki adımlar (yükleme, tür, tamamla, iptal) ikisinde de aynı.
 */
function taslakAc(girdi: {
  istemciAnahtari: string;
  aciklama: string | null;
  kitle: PaylasimKitlesi | SirketKitlesi;
  kulupId?: string;
}) {
  return girdi.kulupId
    ? db.rpc('sosyal_kulup_paylasimi_baslat', {
        p_istemci_anahtari: girdi.istemciAnahtari,
        p_kulup: girdi.kulupId,
        p_aciklama: girdi.aciklama,
      })
    : db.rpc('sosyal_paylasim_baslat', {
        p_istemci_anahtari: girdi.istemciAnahtari,
        p_aciklama: girdi.aciklama,
        p_kitle: girdi.kitle,
      });
}

/** Sunucudaki `fotograf-sayisi-1-10` kuralının istemci tarafı. */
export const EN_AZ_FOTOGRAF = 1;
export const EN_FAZLA_FOTOGRAF = 10;

/**
 * Paylaşım oluşturma — üç adım, tek fonksiyon.
 *
 *   1) `taslakAc`                taslak satırı açılıyor (profil ya da kulüp)
 *   2) Storage                   her dosya kendi klasörüne yazılıyor
 *   3) `sosyal_paylasim_tamamla` satır 'hazir' oluyor
 *
 * SIRA BOZULAMAZ. Dosyaların yolu paylaşım kimliğini içeriyor
 * (`<yazar>/<post>/<rastgele>`), yani post kimliği olmadan yükleme
 * yapılamıyor; sunucu da `tamamla` içinde bu öneki doğruluyor. Paylaşım
 * `tamamla` dönene kadar BAŞKASINA GÖRÜNMÜYOR: kitle kapısı taslağı
 * eliyor (20260924010000).
 *
 * YAZAR KİMLİĞİ SUNUCUDAN GELİYOR
 * -------------------------------
 * Yol öneki, `baslat`ın döndürdüğü satırdaki `author_id` ile
 * kuruluyor; çağıran taraftan kimlik ALINMIYOR. Kimliği prop olarak
 * alsaydık, yanlış bir değer Storage politikasında (kendi klasörü
 * kuralı) duracak ama hata ekranda "yükleme başarısız" diye
 * görünecekti — sebebi teşhis edilemeyen bir yol.
 *
 * HATA DALINDA GERİYE İZ BIRAKMIYOR
 * ---------------------------------
 * Herhangi bir adımda hata olursa o ana kadar YÜKLENMİŞ dosyalar kendi
 * klasöründen siliniyor ve taslak `sosyal_paylasim_iptal` ile
 * kapatılıyor. Temizlik kendi try/catch'inde: temizliğin başarısızlığı
 * ASIL hatanın üstünü örtmüyor — kullanıcı neyin yanlış gittiğini
 * görmeli, temizlik onun sorunu değil.
 */
export async function paylasimOlustur(girdi: PaylasimGirdisi): Promise<string> {
  const toplam = girdi.dosyalar.length;
  /*
    SINIR İSTEMCİDE DE VAR. Sunucu zaten reddediyor; ama 11 dosyayı
    yükleyip sonra reddedilmek, kullanıcının verisini boşa harcamak ve
    Storage'da temizlenmesi gereken çöp üretmek olurdu.
  */
  if (toplam < EN_AZ_FOTOGRAF || toplam > EN_FAZLA_FOTOGRAF) {
    throw new SosyalHata(
      `Bir paylaşımda en az ${EN_AZ_FOTOGRAF}, en çok ${EN_FAZLA_FOTOGRAF} fotoğraf olabilir.`,
      'fotograf-sayisi-1-10',
    );
  }

  /* Açıklamada küfür süzgeci (20270329040000): fotoğraf yüklenmeden önce. */
  if (uygunsuzMetinMi(girdi.aciklama)) {
    throw new SosyalHata(PAYLASIM_CUMLELERI['paylasim-uygunsuz'], 'paylasim-uygunsuz');
  }

  /* Uygunsuz görsel süzgeci (20 Aralık 2026): taslak açılmadan, hiçbir dosya yüklenmeden. */
  await gorselleriDenetle(girdi.dosyalar.map((d) => d.veri));

  const { data: taslak, error: baslatHatasi } = await taslakAc({ ...girdi, aciklama: bosNull(girdi.aciklama) });
  if (baslatHatasi) throw paylasimHatasi('Paylaşım başlatılamadı', baslatHatasi);

  const satir = Array.isArray(taslak) ? taslak[0] : taslak;
  if (!satir?.id || !satir?.author_id) {
    throw new SosyalHata('Paylaşım başlatılamadı; sunucu taslağı döndürmedi.', 'taslak-yok');
  }

  const postId: string = satir.id;
  const onek = `${satir.author_id}/${postId}/`;
  const yuklenenler: string[] = [];

  try {
    /*
      TÜR TASLAĞA, YAYINDAN ÖNCE. `sosyal_paylasim_baslat` imzası
      değişmedi (20270320010000); tür, yazarın kendi satırına açık kolon
      izniyle yazılıyor. Taslak henüz kimseye görünmüyor, yani türsüz bir
      an yaşanmıyor. Hata olursa aşağıdaki temizlik taslağı kapatıyor.
    */
    if (girdi.tur) {
      const { data: turSatiri, error: turHatasi } = await db
        .from('posts')
        .update({ tur: girdi.tur })
        .eq('id', postId)
        .select('id');
      if (turHatasi || !turSatiri?.length) {
        throw paylasimHatasi('Paylaşım türü kaydedilemedi', turHatasi ?? { message: 'satır güncellenmedi' });
      }
    }

    const medya: Array<Record<string, unknown>> = [];

    for (let sira = 0; sira < toplam; sira += 1) {
      const gorsel = girdi.dosyalar[sira];
      /*
        Dosya adı `crypto.randomUUID()`; kullanıcının adı yola hiç
        girmiyor ve aynı fotoğraf iki kez seçilse bile çakışma olmuyor.
      */
      const yol = `${onek}${crypto.randomUUID()}.${gorsel.uzanti}`;

      const { error: yuklemeHatasi } = await db.storage
        .from(SOSYAL_PAYLASIM_KOVASI)
        .upload(yol, gorsel.veri, {
          contentType: gorsel.veri.type,
          /* Üzerine yazma YOK: rastgele ad zaten çakışmıyor, `true` olsaydı
             beklenmedik bir çakışma sessizce veri kaybettirirdi. */
          upsert: false,
        });
      if (yuklemeHatasi) {
        throw new SosyalHata(
          `Fotoğraf yüklenemedi (${sira + 1}/${toplam}): ${yuklemeHatasi.message ?? 'bilinmeyen hata'}`,
          'yukleme',
        );
      }

      yuklenenler.push(yol);
      medya.push({
        sira: sira + 1,
        storage_path: yol,
        genislik: gorsel.genislik,
        yukseklik: gorsel.yukseklik,
        alt: gorsel.alt,
      });
      girdi.ilerleme?.(sira + 1, toplam);
    }

    const { error: tamamlaHatasi } = await db.rpc('sosyal_paylasim_tamamla', {
      p_post_id: postId,
      p_medya: medya,
    });
    if (tamamlaHatasi) throw paylasimHatasi('Paylaşım tamamlanamadı', tamamlaHatasi);

    bellektenSil('akis', 'kulup:');
    return postId;
  } catch (sorun) {
    await paylasimTemizle(yuklenenler, postId);
    throw sorun;
  }
}

/**
 * Uygunsuz görsel süzgeci (src/lib/gorsel-suzgeci.ts): tarayıcıdaki model
 * açık cinsel içerik görürse yükleme hiç başlamıyor.
 */
async function gorselleriDenetle(gorseller: Blob[]): Promise<void> {
  for (const g of gorseller) {
    if (await gorselUygunsuzMu(g)) throw new SosyalHata(UYGUNSUZ_GORSEL_MESAJI, 'gorsel-uygunsuz');
  }
}

/** Yazı paylaşımının üst sınırı (sunucuda `yazi-280`). */
export const YAZI_EN_FAZLA = 280;

/**
 * YAZI PAYLAŞIMI (19 Aralık 2026, "X gibi"): fotoğrafsız, en çok 280
 * karakter. Aynı üç adımlı yol; yalnız medya listesi boş. Görünürlük
 * kapısı fotoğraflı paylaşımla aynı (kitle + durum).
 */
export async function yaziPaylas(girdi: {
  istemciAnahtari: string;
  metin: string;
  kitle: PaylasimKitlesi;
  /** Verilirse yazı bu kulübe gidiyor, profile değil. */
  kulupId?: string;
  tur?: PaylasimTuru | null;
}): Promise<string> {
  const metin = girdi.metin.trim();
  if (!metin) throw new SosyalHata(PAYLASIM_CUMLELERI['yazi-bos'], 'yazi-bos');
  if (metin.length > YAZI_EN_FAZLA) throw new SosyalHata(PAYLASIM_CUMLELERI['yazi-280'], 'yazi-280');
  /* Küfür süzgeci (20270329040000); sunucu aynı kuralla reddediyor. */
  if (uygunsuzMetinMi(metin)) throw new SosyalHata(PAYLASIM_CUMLELERI['paylasim-uygunsuz'], 'paylasim-uygunsuz');

  const { data: taslak, error: baslatHatasi } = await taslakAc({ ...girdi, aciklama: metin });
  if (baslatHatasi) throw paylasimHatasi('Paylaşım başlatılamadı', baslatHatasi);
  const satir = Array.isArray(taslak) ? taslak[0] : taslak;
  if (!satir?.id) throw new SosyalHata('Paylaşım başlatılamadı; sunucu taslağı döndürmedi.', 'taslak-yok');
  const postId: string = satir.id;

  try {
    if (girdi.tur) {
      const { data: turSatiri, error: turHatasi } = await db
        .from('posts')
        .update({ tur: girdi.tur })
        .eq('id', postId)
        .select('id');
      if (turHatasi || !turSatiri?.length) {
        throw paylasimHatasi('Paylaşım türü kaydedilemedi', turHatasi ?? { message: 'satır güncellenmedi' });
      }
    }
    const { error } = await db.rpc('sosyal_paylasim_tamamla', { p_post_id: postId, p_medya: [] });
    if (error) throw paylasimHatasi('Paylaşım tamamlanamadı', error);
    bellektenSil('akis', 'kulup:');
    return postId;
  } catch (sorun) {
    await paylasimTemizle([], postId);
    throw sorun;
  }
}

/**
 * Yarım kalan denemenin izini siliyor.
 *
 * Kendi try/catch'inde ve SESSİZ: buradaki bir hata, kullanıcıya
 * gösterilecek asıl hatayı gölgelerdi. Silme politikası yalnız kendi
 * klasörüne izin veriyor (20260924020000), yani bu çağrı hiçbir koşulda
 * başkasının dosyasına dokunamıyor.
 *
 * `iptal` YALNIZ taslağı siliyor; tamamlanmış bir paylaşım bu yoldan
 * silinemiyor (sunucu 'yayimlanmis-paylasim-iptal-edilemez' diyor).
 */
async function paylasimTemizle(yollar: string[], postId: string): Promise<void> {
  try {
    if (yollar.length > 0) {
      await db.storage.from(SOSYAL_PAYLASIM_KOVASI).remove(yollar);
    }
  } catch {
    /* Temizlik başarısız olabilir; asıl hata yukarıda anlatılıyor. */
  }
  try {
    await db.rpc('sosyal_paylasim_iptal', { p_post_id: postId });
  } catch {
    /* Aynı sebep. */
  }
}

/**
 * Arşivle — silme değil gizleme.
 *
 * `archived_at` istemciye AÇIK olan üç kolondan biri
 * (`grant update (aciklama, kitle, archived_at)`); `durum` değil.
 * Arşivlenen paylaşımın satırı ve dosyaları duruyor, yalnız kitle kapısı
 * onu eliyor. Kalıcı silme ayrı: `paylasimSil`.
 *
 * Hedef satır `id` ile sınırlanıyor; sahiplik kapısı RLS'te. Sıfır satır
 * SESSİZ BAŞARI DEĞİL: politika isteği durdurduğunda PostgREST hata
 * değil boş sonuç dönebiliyor ve bunu "oldu" diye göstermek, olmamış bir
 * işi olmuş göstermek olurdu.
 */
export async function paylasimiArsivle(postId: string): Promise<void> {
  const { data, error } = await db
    .from('posts')
    .update({ archived_at: new Date().toISOString() })
    .eq('id', postId)
    .is('archived_at', null)
    .select('id');

  if (error) hata('Paylaşım arşivlenemedi', error);
  if (!data || data.length === 0) {
    throw new SosyalHata('Paylaşım arşivlenemedi; kayıt değişmedi.', 'satir-yok');
  }
  bellektenSil('akis', 'kulup:');
}

/**
 * Arşivden geri yükle — `archived_at` yeniden null.
 *
 * YENİ BİR YETKİ GEREKMİYOR: `archived_at` istemciye açık üç kolondan
 * biri (20260924010000) ve UPDATE politikası satırı zaten sahibine
 * bağlıyor. 20260925010000 ise SELECT tarafındaki eksiği kapatıyor;
 * onsuz sahibi kendi arşivini hiç okuyamıyordu, yani geri yüklenecek
 * satırı ekranda göremiyordu.
 *
 * KİTLE VE FOTOĞRAF SIRASI KENDİLİĞİNDEN KORUNUYOR: `kitle` ayrı bir
 * sütun, sıra ise `post_media.sira`; bu güncelleme ikisine de dokunmuyor.
 * Bu yüzden "arşivden çıkardığında kitlesini yeniden seç" gibi bir adım
 * SORULMUYOR — sorulsaydı, değişmeyen bir şeyi değişmiş gibi gösterirdi.
 *
 * `.not('archived_at', 'is', null)` şartı `paylasimiArsivle`'deki
 * `.is(...)` şartının aynadaki karşılığı: zaten yayında olan bir kayda
 * "geri yüklendi" demek, olmamış bir işi olmuş göstermek olurdu. Sıfır
 * satır yine sessiz başarı değil.
 */
export async function paylasimiGeriYukle(postId: string): Promise<void> {
  const { data, error } = await db
    .from('posts')
    .update({ archived_at: null })
    .eq('id', postId)
    .not('archived_at', 'is', null)
    .select('id');

  if (error) hata('Paylaşım geri yüklenemedi', error);
  if (!data || data.length === 0) {
    throw new SosyalHata('Paylaşım geri yüklenemedi; kayıt değişmedi.', 'satir-yok');
  }
  bellektenSil('akis', 'kulup:');
}

/**
 * Paylaşımı kalıcı olarak sil.
 *
 * SIRA: dosya yolları ÖNCE okunuyor (satır gidince `post_media` da
 * kademeyle gidiyor), dosyalar satırdan SONRA siliniyor. Tersi olsaydı
 * reddedilen bir silmede paylaşım fotoğrafsız kalırdı. Yollar okunamazsa
 * silme hiç başlamıyor: dosyalar sahipsiz kalırdı.
 *
 * Sıfır satır HATA: yönetimin kaldırdığı paylaşımı kısıtlayıcı politika
 * (20270317010000) sessizce eliyor, PostgREST hata dönmüyor.
 *
 * Dosya temizliği kullanıcının hatası değil (paylaşım artık yok), ama
 * yutulmuyor. Depo, politikanın durdurduğu dosyada da hata vermeyip onu
 * yanıttan düşürüyor; sayı bu yüzden karşılaştırılıyor.
 */
export async function paylasimSil(postId: string): Promise<void> {
  const { data: medya, error: medyaHatasi } = await db.from('post_media').select('storage_path').eq('post_id', postId);
  if (medyaHatasi) {
    console.error('Paylaşım silme: dosya yolları okunamadı', medyaHatasi);
    throw new SosyalHata('Paylaşım silinemedi. Yeniden deneyebilirsin.', 'sunucu');
  }
  const { data, error } = await db.from('posts').delete().eq('id', postId).select('id');
  if (error) {
    console.error('Paylaşım silinemedi', error);
    throw new SosyalHata('Paylaşım silinemedi. Yeniden deneyebilirsin.', 'sunucu');
  }
  if (!data || data.length === 0) {
    throw new SosyalHata('Paylaşım silinemedi. StajımVar ekibinin kaldırdığı paylaşımlar silinemez.', 'satir-yok');
  }
  bellektenSil('akis', 'kulup:');

  const yollar = (medya ?? []).map((m: { storage_path: string }) => m.storage_path);
  if (yollar.length === 0) return;
  try {
    const { data: silinen, error: depoHatasi } = await db.storage.from(SOSYAL_PAYLASIM_KOVASI).remove(yollar);
    if (depoHatasi || (silinen?.length ?? 0) < yollar.length) {
      console.error('Silinen paylaşımın dosyaları depoda kaldı', postId, depoHatasi);
    }
  } catch (sorun) {
    console.error('Silinen paylaşımın dosyaları depoda kaldı', postId, sorun);
  }
}

/**
 * Eski "yalnız bağlantılarım" paylaşımını alanındakilere de aç.
 *
 * Tek tek ve sahibin onayıyla: toplu değişiklik yok (kullanıcı kararı,
 * 28 Aralık 2026). Koşullar `where`de de duruyor; başka kitledeki satır
 * bu yolla değişmiyor. Sıfır satır yine sessiz başarı değil.
 */
export async function paylasimiAlanaAc(postId: string): Promise<void> {
  const { data, error } = await db
    .from('posts')
    .update({ kitle: 'profil' })
    .eq('id', postId)
    .eq('kitle', 'baglantilarim')
    .select('id');
  if (error || !data || data.length === 0) {
    throw new SosyalHata('Paylaşım açılamadı; hâlâ yalnız bağlantılarına açık. Yeniden deneyebilirsin.', 'satir-yok');
  }
  bellektenSil('akis', 'kulup:');
}

/**
 * Paylaşımı şikâyet et — mevcut `reports` tablosu, `hedef_tur = 'paylasim'`.
 * Yönetim kuyruğu bu türü zaten okuyor (20270317010000).
 */
export async function paylasimiSikayetEt(
  kullaniciId: string,
  postId: string,
  sebep: string,
  aciklama?: string,
): Promise<void> {
  const { error } = await db.from('reports').insert({
    reporter_id: kullaniciId,
    hedef_tur: 'paylasim',
    hedef_id: postId,
    sebep,
    aciklama: aciklama?.trim() || null,
  });
  if (error) throw new SosyalHata('Şikâyet gönderilemedi. Yeniden deneyebilirsin.', 'sunucu');
}

// ----------------------------------------------------- Beğeni ve kaydetme

/**
 * Oturum kimliği.
 *
 * `post_likes.user_id` ve `post_saves.user_id` İSTEMCİDEN yazılıyor;
 * değerin kimden geldiği bu yüzden önemli. Kaynak yalnız oturum:
 * kullanıcı adından, adresten ya da ekranda duran bir satırdan kimlik
 * TÜRETİLMİYOR. Sunucu da aynı sınırı ikinci kez çiziyor
 * (`with check (user_id = auth.uid())`), yani buradan yanlış bir kimlik
 * geçse bile satır açılmıyor — arayüz gevşek davransa da veri sızmıyor.
 *
 * `getSession` seçildi, `getUser` değil: `getUser` her çağrıda ağa
 * çıkıyor ve beğeni düğmesi bir tıklamada iki tur beklerdi. Kimliğin
 * doğruluğunu zaten sunucu denetliyor; buradaki değer yalnız satıra
 * yazılacak alan.
 */
async function oturumKimligi(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const kimlik = data?.session?.user?.id ?? null;
  if (!kimlik) throw new SosyalHata('Bu işlem için giriş gerekiyor.', 'oturum-yok');
  return kimlik;
}

export interface BegeniDurumu {
  /** Oturum sahibinin bu paylaşımda satırı var mı. */
  begendimMi: boolean;
  /**
   * Paylaşımın GERÇEK beğeni toplamı.
   *
   * Satır sayarak bulunamıyor: `post_likes` politikası herkese YALNIZ
   * kendi satırını veriyor (`using (user_id = auth.uid())`), yani tablodan
   * sayılan toplam her paylaşımda 0 ya da 1 çıkardı. Sayı bu yüzden
   * `paylasim_begeni_sayisi` RPC'sinden geliyor; beğenenlerin kimliği
   * hiç kimseye — paylaşımın sahibine de — açılmıyor.
   *
   * RPC görünürlük kapısından geçiyor: yetkisi olmayan çağırana SIFIR
   * SATIR dönüyor, "0" değil. O durumda buradaki değer 0 kalıyor ve
   * çağıran taraf sayacı `adet > 0` iken çizdiği için ekrana hiçbir sayı
   * basılmıyor. Tahmin edilmiş ya da yuvarlanmış bir sayı hiçbir yolda yok.
   */
  adet: number;
}

/**
 * Verilen paylaşımların beğeni durumu.
 *
 * İKİ KAYNAK, İKİ SEBEP: "ben beğendim mi" tablodan geliyor, çünkü
 * politika kullanıcıya kendi satırını veriyor; toplam ise RPC'den geliyor,
 * çünkü başka hiç kimsenin satırı okunamıyor.
 *
 * KİMLER BEĞENDİ LİSTESİ ÜRETİLEMİYOR: sorgu `user_id` kolonunu artık
 * hiç istemiyor, sunucu da başkasının satırını vermiyor. Bir ad listesi
 * çizmek beğenenleri birbirine ifşa ederdi; ürün bunu vaat etmiyor.
 *
 * Haritada YALNIZ sorulan kimlikler var; sorulmayan bir kimlik için
 * çağıran taraf hiçbir sayı çizmiyor.
 */
export async function begeniDurumuGetir(
  postIdler: string[],
): Promise<Map<string, BegeniDurumu>> {
  const harita = new Map<string, BegeniDurumu>();
  if (postIdler.length === 0) return harita;

  const kimlik = await oturumKimligi();
  for (const id of postIdler) harita.set(id, { begendimMi: false, adet: 0 });

  /*
    Sorgu niyetini açıkça yazıyor: yalnız KENDİ satırım, ve `user_id`
    kolonu hiç istenmiyor. Politika aynı sınırı sunucuda da çiziyor;
    filtrenin burada da durması, dönen satırın kime ait olduğunu istemcide
    karşılaştırma ihtiyacını tamamen kaldırıyor — satırın gelmiş olması
    zaten "benim" demek.
  */
  const { data, error } = await db
    .from('post_likes')
    .select('post_id')
    .in('post_id', postIdler)
    .eq('user_id', kimlik);
  if (error) hata('Beğeniler alınamadı', error);

  for (const satir of data ?? []) {
    const mevcut = harita.get(satir.post_id);
    if (mevcut) mevcut.begendimMi = true;
  }

  /*
    RPC tek paylaşım alıyor, bu yüzden id başına bir çağrı gidiyor ve
    çağrılar paralel. Tek çağıran (`PaylasimDetayi`) bugün tek id
    gönderiyor, yani pratikte tek istek oluyor.
  */
  const sayimlar = await Promise.all(
    postIdler.map((id) => db.rpc('paylasim_begeni_sayisi', { hedef_post: id })),
  );
  sayimlar.forEach((cevap: { data: any; error: { message?: string } | null }, sira: number) => {
    if (cevap.error) hata('Beğeniler alınamadı', cevap.error);
    const satir = Array.isArray(cevap.data) ? cevap.data[0] : cevap.data;
    /* Sıfır satır "sayı sıfır" değil, "sana verilmiyor" demek; 0 zaten
       yazılı ve üstüne bir şey uydurulmuyor. */
    if (!satir) return;
    const mevcut = harita.get(postIdler[sira]);
    if (mevcut) mevcut.adet = Number(satir.adet ?? 0);
  });

  return harita;
}

/**
 * Beğen.
 *
 * Tekillik VERİTABANINDA: `primary key (post_id, user_id)`. İstemci
 * "zaten beğenmiş miyim" diye ikinci bir tur atmıyor; ikinci satır
 * denemesi sunucuda duruyor.
 */
export async function begen(postId: string): Promise<void> {
  const kimlik = await oturumKimligi();
  const { error } = await db.from('post_likes').insert({ post_id: postId, user_id: kimlik });
  if (error) hata('Beğeni kaydedilemedi', error);
}

/** Beğeniyi kaldır — yalnız KENDİ satırı; sunucuda da `user_id = auth.uid()`. */
export async function begeniyiKaldir(postId: string): Promise<void> {
  const kimlik = await oturumKimligi();
  const { error } = await db
    .from('post_likes')
    .delete()
    .eq('post_id', postId)
    .eq('user_id', kimlik);
  if (error) hata('Beğeni kaldırılamadı', error);
}

/**
 * Verilen paylaşımlardan hangileri KAYDEDİLMİŞ.
 *
 * SAYI YOK ve olamaz: `post_saves` politikası `using (user_id =
 * auth.uid())`, yani paylaşımın sahibi bile kimin kaydettiğini
 * göremiyor. Buradan bir "kaç kişi kaydetti" sayısı dönseydi her zaman
 * 0 ya da 1 olurdu — uydurma bir metrik.
 */
export async function kaydetmeDurumuGetir(postIdler: string[]): Promise<Set<string>> {
  const kaydedilenler = new Set<string>();
  if (postIdler.length === 0) return kaydedilenler;

  const kimlik = await oturumKimligi();
  const { data, error } = await db
    .from('post_saves')
    .select('post_id')
    .eq('user_id', kimlik)
    .in('post_id', postIdler);
  if (error) hata('Kayıtlar alınamadı', error);

  for (const satir of data ?? []) kaydedilenler.add(satir.post_id);
  return kaydedilenler;
}

/** Kaydet — kayıt tamamen özel; kimseye görünmüyor. */
export async function kaydet(postId: string): Promise<void> {
  const kimlik = await oturumKimligi();
  const { error } = await db.from('post_saves').insert({ post_id: postId, user_id: kimlik });
  if (error) hata('Paylaşım kaydedilemedi', error);
}

/** Kaydı kaldır. */
export async function kaydiKaldir(postId: string): Promise<void> {
  const kimlik = await oturumKimligi();
  const { error } = await db
    .from('post_saves')
    .delete()
    .eq('post_id', postId)
    .eq('user_id', kimlik);
  if (error) hata('Kayıt kaldırılamadı', error);
}

/**
 * Beğeni/kayıt satırından paylaşıma geçen listelerin ortak gövdesi.
 *
 * PAYLAŞIMI DÖNMEYEN SATIR LİSTEDE YOK
 * ------------------------------------
 * Beğeni ve kayıt satırı kullanıcının KENDİ satırı; paylaşım ise ayrı
 * bir politikadan geçiyor. Paylaşım arşivlendiğinde, kitlesi
 * daraldığında, bağlantı kaldırıldığında ya da engel eklendiğinde satır
 * duruyor ama paylaşım artık okunmuyor. `!inner` gömme o satırları
 * sunucuda eliyor; aşağıdaki `if (!satir.posts) continue` ikinci kapı —
 * gömmenin biçimi değişse bile listeye kapaksız, açıklamasız bir hayalet
 * kart girmiyor.
 *
 * KENDİ ARŞİVİ DE ELENİYOR: 20260925010000'den beri sahibi kendi
 * arşivlediği kaydı okuyabiliyor. "Beğendiklerim"de görünseydi profilden
 * kaldırılmış bir paylaşım başka bir listeden geri gelirdi; arşivin
 * kendi ekranı var.
 *
 * SIRA `created_at desc`: en son beğenilen/kaydedilen üstte. Şemadaki
 * dizin de tam bu sırayı taşıyor (`post_likes_user_idx`).
 */
async function etkilesimListesi(
  tablo: 'post_likes' | 'post_saves',
  baglam: string,
): Promise<SosyalPaylasim[]> {
  const kimlik = await oturumKimligi();
  const { data, error } = await db
    .from(tablo)
    .select(`post_id, created_at, posts!inner ( ${PAYLASIM_ALANLARI} )`)
    .eq('user_id', kimlik)
    .eq('posts.durum', 'hazir')
    .is('posts.archived_at', null)
    .order('created_at', { ascending: false });
  if (error) hata(baglam, error);

  const liste: SosyalPaylasim[] = [];
  for (const satir of data ?? []) {
    /* Gömme tek satır dönüyor; dizi geldiği durumda da ilki alınıyor. */
    const paylasim = Array.isArray(satir.posts) ? satir.posts[0] : satir.posts;
    if (!paylasim) continue;
    liste.push(paylasimSatiriCevir(paylasim));
  }
  return liste;
}

/** Oturum sahibinin BEĞENDİĞİ paylaşımlar. Başkasının listesi diye bir şey yok. */
export async function begendiklerimiGetir(): Promise<SosyalPaylasim[]> {
  return etkilesimListesi('post_likes', 'Beğendiklerin alınamadı');
}

/** Oturum sahibinin KAYDETTİĞİ paylaşımlar; liste tamamen özel. */
export async function kaydedilenleriGetir(): Promise<SosyalPaylasim[]> {
  return etkilesimListesi('post_saves', 'Kaydedilenler alınamadı');
}

/**
 * Profil fotoğrafı — önce yükle, sonra yolu yaz, EN SON eskisini sil.
 *
 * SIRA BİR TERCİH DEĞİL, VERİ KAYBININ ÖNLENMESİ
 * ----------------------------------------------
 * Eski dosya önce silinseydi ve `social_profiles` güncellemesi
 * başarısız olsaydı, kullanıcı hem yeni fotoğrafa hem eskisine sahip
 * olmazdı: satırda hâlâ silinmiş dosyanın yolu yazardı. Bu sırayla en
 * kötü sonuç, kovada sahipsiz kalan tek bir eski dosya.
 *
 * KOLON YETKİSİ ARTIK VAR
 * -----------------------
 * 20260923030000 bütün UPDATE yetkisini geri alıp yalnız altı kolona
 * veriyordu ve `avatar_path` o listede yoktu; güncelleme 42501
 * dönüyordu, bu yüzden ekran çizilmemişti. 20260924040000 hem
 * `grant update (avatar_path)` veriyor hem `avatar_yolu_kilidi`
 * tetikleyicisini kuruyor: yolun BİRİNCİ parçası satırın sahibinin
 * uuid'si olmak zorunda, başkasının klasörünü gösteren yol
 * 'avatar-yolu-kendi-klasorunde-olmali' ile reddediliyor. Aşağıdaki yol
 * şeması (`${kullaniciId}/…`) o kuralın istemci tarafındaki karşılığı:
 * uymayan bir kimlik önce Storage politikasında, sonra tetikleyicide
 * duruyor — arayüz gevşek davransa da veri sızmıyor.
 */
export async function profilFotografiYukle(kullaniciId: string, gorsel: YuklenecekGorsel): Promise<string> {
  await gorselleriDenetle([gorsel.veri]);
  /* Eski yol ÖNCE okunuyor: yenisi yazıldıktan sonra silinecek olan bu. */
  const { data: mevcut, error: okumaHatasi } = await db
    .from('social_profiles')
    .select('avatar_path')
    .eq('profile_id', kullaniciId)
    .maybeSingle();
  if (okumaHatasi) hata('Profil fotoğrafı okunamadı', okumaHatasi);
  const eskiYol: string | null = mevcut?.avatar_path ?? null;

  const yeniYol = `${kullaniciId}/${crypto.randomUUID()}.${gorsel.uzanti}`;
  const { error: yuklemeHatasi } = await db.storage
    .from(SOSYAL_AVATAR_KOVASI)
    .upload(yeniYol, gorsel.veri, { contentType: gorsel.veri.type, upsert: false });
  if (yuklemeHatasi) hata('Profil fotoğrafı yüklenemedi', yuklemeHatasi);

  const { data: yazilan, error: yazmaHatasi } = await db
    .from('social_profiles')
    .update({ avatar_path: yeniYol })
    .eq('profile_id', kullaniciId)
    .select('profile_id');

  if (yazmaHatasi || !yazilan || yazilan.length === 0) {
    /*
      Yol yazılamadı: yeni dosya sahipsiz kaldı, onu temizliyoruz. ESKİ
      dosyaya DOKUNMUYORUZ — profilde hâlâ onun yolu yazıyor.
    */
    try {
      await db.storage.from(SOSYAL_AVATAR_KOVASI).remove([yeniYol]);
    } catch {
      /* Temizlik başarısız olabilir; asıl hata aşağıda anlatılıyor. */
    }
    if (yazmaHatasi) hata('Profil fotoğrafı kaydedilemedi', yazmaHatasi);
    throw new SosyalHata(
      'Profil fotoğrafı kaydedilemedi; mevcut fotoğrafın değişmedi.',
      'satir-yok',
    );
  }

  if (eskiYol && eskiYol !== yeniYol) {
    try {
      await db.storage.from(SOSYAL_AVATAR_KOVASI).remove([eskiYol]);
    } catch {
      /* Eski dosya kalırsa kimseye görünmüyor; yeni yol zaten yazıldı. */
    }
  }
  bellektenSil();
  return yeniYol;
}

/**
 * Profil fotoğrafını kaldırıyor: `avatar_path` → null.
 *
 * SIRA YÜKLEMENİN TERSİ AMA MANTIĞI AYNI: ÖNCE SATIR
 * --------------------------------------------------
 * Dosya önce silinseydi ve satır güncellemesi başarısız olsaydı,
 * profilde var olmayan bir dosyanın yolu kalırdı: ekranda fotoğraf
 * "duruyor" ama her indirme 400 dönüyor — kullanıcının düzeltemeyeceği
 * bir durum. Bu yüzden dosyaya YALNIZ satır güncellendikten sonra
 * dokunuluyor; başarısız kaldırmada mevcut fotoğraf yerinde kalıyor.
 *
 * Tetikleyici (`avatar_yolu_kilidi`, 20260924040000) null'ı açıkça
 * geçiriyor, yani kaldırma sunucu tarafında da meşru bir işlem.
 *
 * Dosya silme hatası YUTULUYOR: satır zaten null, dosya artık hiçbir
 * profile bağlı değil ve okuma politikası yol üzerinden çalıştığı için
 * kimseye görünmüyor. Kullanıcıya "kaldırılamadı" demek yanlış olurdu.
 */
export async function profilFotografiKaldir(kullaniciId: string): Promise<void> {
  const { data: mevcut, error: okumaHatasi } = await db
    .from('social_profiles')
    .select('avatar_path')
    .eq('profile_id', kullaniciId)
    .maybeSingle();
  if (okumaHatasi) hata('Profil fotoğrafı okunamadı', okumaHatasi);

  const eskiYol: string | null = mevcut?.avatar_path ?? null;
  /* Zaten yoksa istek atılmıyor: olmayan bir şeyi kaldırmak bir işlem değil. */
  bellektenSil();
  if (!eskiYol) return;

  const { data: yazilan, error: yazmaHatasi } = await db
    .from('social_profiles')
    .update({ avatar_path: null })
    .eq('profile_id', kullaniciId)
    .select('profile_id');

  if (yazmaHatasi) hata('Profil fotoğrafı kaldırılamadı', yazmaHatasi);
  if (!yazilan || yazilan.length === 0) {
    throw new SosyalHata('Profil fotoğrafın kaldırılamadı; fotoğrafın duruyor.', 'satir-yok');
  }

  try {
    await db.storage.from(SOSYAL_AVATAR_KOVASI).remove([eskiYol]);
  } catch {
    /* Yukarıdaki gerekçe: satır null, dosya sahipsiz ve görünmez. */
  }
}

// ------------------------------------------------------------ Kapak fotoğrafı

/**
 * Kapak fotoğrafını yükle — `profilFotografiYukle`nin BİREBİR kalıbı.
 *
 * Sıra aynı ve aynı sebeple: eski yolu oku → yeni dosyayı yükle →
 * `kapak_path`i yaz → EN SON eskisini sil. Satır yazılamazsa yeni dosya
 * temizleniyor ve eski kapak yerinde kalıyor; en kötü sonuç kovada
 * sahipsiz kalan tek bir eski dosya.
 *
 * Sunucu tarafı da avatarınkinin aynısı (20261105010000): yol yalnız kendi
 * klasörüne yazılabiliyor (Storage politikası) ve `kapak_yolu_kilidi`
 * başkasının klasörünü gösteren yolu 'kapak-yolu-kendi-klasorunde-olmali'
 * ile reddediyor.
 *
 * İki fonksiyon ortak bir yardımcıya BİRLEŞTİRİLMEDİ: avatar akışı
 * ölçülmüş ve testlerle kilitli; ona dokunmadan aynı sırayı ikinci kolon
 * için yazmak, çalışan yolu yeniden açmaktan daha az risk.
 */
export async function profilKapagiYukle(kullaniciId: string, gorsel: YuklenecekGorsel): Promise<string> {
  await gorselleriDenetle([gorsel.veri]);
  const { data: mevcut, error: okumaHatasi } = await db
    .from('social_profiles')
    .select('kapak_path')
    .eq('profile_id', kullaniciId)
    .maybeSingle();
  if (okumaHatasi) hata('Kapak fotoğrafı okunamadı', okumaHatasi);
  const eskiYol: string | null = mevcut?.kapak_path ?? null;

  const yeniYol = `${kullaniciId}/${crypto.randomUUID()}.${gorsel.uzanti}`;
  const { error: yuklemeHatasi } = await db.storage
    .from(SOSYAL_KAPAK_KOVASI)
    .upload(yeniYol, gorsel.veri, { contentType: gorsel.veri.type, upsert: false });
  if (yuklemeHatasi) hata('Kapak fotoğrafı yüklenemedi', yuklemeHatasi);

  const { data: yazilan, error: yazmaHatasi } = await db
    .from('social_profiles')
    .update({ kapak_path: yeniYol })
    .eq('profile_id', kullaniciId)
    .select('profile_id');

  if (yazmaHatasi || !yazilan || yazilan.length === 0) {
    /* Yeni dosya sahipsiz kaldı; ESKİ dosyaya dokunulmuyor — satırda hâlâ onun yolu var. */
    try {
      await db.storage.from(SOSYAL_KAPAK_KOVASI).remove([yeniYol]);
    } catch {
      /* Temizlik başarısız olabilir; asıl hata aşağıda anlatılıyor. */
    }
    if (yazmaHatasi) hata('Kapak fotoğrafı kaydedilemedi', yazmaHatasi);
    throw new SosyalHata('Kapak fotoğrafı kaydedilemedi; mevcut kapağın değişmedi.', 'satir-yok');
  }

  if (eskiYol && eskiYol !== yeniYol) {
    try {
      await db.storage.from(SOSYAL_KAPAK_KOVASI).remove([eskiYol]);
    } catch {
      /* Eski dosya kalırsa hiçbir profile bağlı değil; yeni yol zaten yazıldı. */
    }
  }
  return yeniYol;
}

// ------------------------------------------------------------ Bölüm talebi

export type BolumTalepDurumu = 'bekliyor' | 'incelendi' | 'reddedildi' | 'eklendi';

export interface BolumTalebi {
  id: string;
  durum: BolumTalepDurumu;
  /** Katalogdaki bölüm; "bölümüm var ama alanı yok" durumunda dolu. */
  bolumAdi: string | null;
  /** Kullanıcının yazdığı ad; "bölümüm listede yok" durumunda dolu. */
  yazilanBolum: string | null;
  universite: string | null;
  aciklama: string | null;
  olusturmaAni: string;
  /**
   * Yöneticinin KULLANICIYA yazdığı karar cümlesi.
   *
   * Yönetimin iç notu (`gerekce`) BU ALANDA DEĞİL: o yalnız
   * `bolum_talep_denetim` tablosunda ve o tablo kullanıcıya kapalı.
   * Kararlanmamış ve göçten önce kararlanmış satırlarda `null`.
   */
  kararAciklamasi: string | null;
}

export interface BolumTalepGirdisi {
  /** Katalogdaki bölümün kimliği; yalnız eşleme eksikse dolu. */
  bolumId?: string | null;
  /** Kullanıcının yazdığı bölüm adı; yalnız bölüm katalogda yoksa dolu. */
  yazilanBolum?: string | null;
  universite?: string | null;
  aciklama?: string | null;
}

/**
 * Eksik bölüm ya da eksik eşleme talebi.
 *
 * TALEP AÇMAK ERİŞİM VERMİYOR. Satır yalnız yönetim kuyruğuna düşüyor;
 * `sosyal_gorunur` hâlâ yayımlanmış ve alanı olan profillere bakıyor.
 * Arayüz de bu yüzden talepten sonra hiçbir erişim vaadi yazmıyor.
 *
 * `user_id` gövdede AÇIKÇA yazılıyor çünkü RLS `with check (user_id =
 * auth.uid())` diyor: eksik bırakılsaydı istek politikada dururdu.
 * Başkası adına talep açmak da bu politikada kapalı.
 */
export async function bolumTalebiAc(
  kullaniciId: string,
  girdi: BolumTalepGirdisi,
): Promise<void> {
  const { error } = await db.from('department_requests').insert({
    user_id: kullaniciId,
    department_id: girdi.bolumId ?? null,
    requested_department: bosNull(girdi.yazilanBolum),
    universite: bosNull(girdi.universite),
    aciklama: bosNull(girdi.aciklama),
  });

  if (!error) return;
  /* Kısmi tekil indeks: aynı anda tek açık talep (status = 'bekliyor'). */
  if (error.code === '23505') {
    throw new SosyalHata('Zaten bekleyen bir talebin var.', 'acik-talep-var');
  }
  /*
    CHECK kısıtı: cümleyi kısıt ADI belirliyor, tek başına kod değil.
    `department_requests` üzerindeki uzunluk kısıtları göçte İSİMSİZ;
    adlarını Postgres üretiyor ve burada tahmin edilmiyorlar — bu yüzden
    genel cümleye düşülüyor.
  */
  if (error.code === '23514') throw kisitHatasi(error);
  hata('Talep gönderilemedi', error);
}

/**
 * Kullanıcının son talebi.
 *
 * En YENİ satır okunuyor, "bekliyor" olanı değil: reddedilmiş bir talebi
 * gizlemek, kullanıcıya talebinin hâlâ sırada olduğunu düşündürürdü.
 * Satır yoksa `null` — bu bir hata değil, "hiç talep açmamış" demek.
 *
 * `karar_aciklamasi` KULLANICININ KENDİ SATIRINDAN geliyor: sorgu
 * `user_id` ile sınırlı ve RLS de aynı şeyi söylüyor. Yönetimin iç notu
 * için `bolum_talep_denetim` tablosuna HİÇ sorgu atılmıyor — o tablo
 * kullanıcıya kapalı ve buradan okunmaya çalışılsaydı ekranda
 * açıklanamayan bir hata belirirdi.
 */
export async function bolumTalebimiGetir(kullaniciId: string): Promise<BolumTalebi | null> {
  const { data, error } = await db
    .from('department_requests')
    .select(
      'id, status, requested_department, universite, aciklama, karar_aciklamasi, created_at, departments ( ad )',
    )
    .eq('user_id', kullaniciId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) hata('Talep durumu alınamadı', error);
  if (!data) return null;
  return {
    id: data.id,
    durum: data.status,
    bolumAdi: data.departments?.ad ?? null,
    yazilanBolum: data.requested_department ?? null,
    universite: data.universite ?? null,
    aciklama: data.aciklama ?? null,
    olusturmaAni: data.created_at,
    kararAciklamasi: data.karar_aciklamasi ?? null,
  };
}

// ---------------------------------------------------------------- Bağlantı

export type BaglantiDurumAdi = 'yok' | 'bekliyor' | 'kabul' | 'red';

export interface BaglantiBilgisi {
  durum: BaglantiDurumAdi;
  /** Satır yoksa null; yön "kim başlattı" bilgisinden başka bir şey değil. */
  benMiGonderdim: boolean | null;
  /** Reddedilen isteğin yeniden gönderilebileceği an; yoksa null. */
  yenidenDenemeAni: string | null;
}

/**
 * Bakan kişinin hedefle ilişkisi — tek sorguda.
 *
 * SIFIR SATIR SIFIR DEĞİL
 * -----------------------
 * RPC `sosyal_gorunur` kapısından geçiyor: göremediğin bir profil için
 * HİÇ SATIR dönmüyor. "Bağlantı yok" ile "bu profili göremiyorsun"
 * farklı cevaplar; ikincisini 'yok' diye çevirmek, arayüze var olmayan
 * bir "Bağlantı kur" düğmesi çizdirirdi ve düğmenin varlığı profilin
 * varlığını sızdırırdı. `sosyal_sayaclar` ile aynı kalıp.
 */
export async function baglantiDurumu(hedefId: string): Promise<BaglantiBilgisi | null> {
  const { data, error } = await db.rpc('baglanti_durumu', { hedef: hedefId });
  if (error) hata('Bağlantı durumu alınamadı', error);

  const satir = Array.isArray(data) ? data[0] : data;
  if (!satir) return null;
  return {
    durum: satir.durum ?? 'yok',
    benMiGonderdim: satir.ben_mi_gonderdim ?? null,
    yenidenDenemeAni: satir.yeniden_deneme_ani ?? null,
  };
}

/*
  BAĞLANTI KURULAMIYORSA SEBEBİ (20261019010000)

  Kullanıcı kararı (19 Eylül 2026): "Aynı sektörde olmayan insanlar
  birbirleriyle bağlantı kuramamalı ve profillerini aratıp bulsalar bile
  KURAL İZAH EDİLMELİ." Kuralın veritabanı tarafı iki uçta da duruyor;
  arayüzün onu izah edebilmesi için sebebi BİLMESİ gerekiyor.

  Sebep istemcide HESAPLANMIYOR: kendi alanımı ve karşı tarafın alanını
  ayrı ayrı okuyup karşılaştırmak, karşı tarafın alanını istemciye
  indirmek demekti — profilinde görünmeyen bir bilgi. Sunucu tek kelime
  dönüyor, karşılaştırmayı kendi içinde yapıyor.
*/
const ENGEL_SEBEPLERI = [
  'yok',
  'alanim-yok',
  'alani-yok',
  'farkli-alan',
  'engel',
  'gorunmez',
] as const;

/** `baglanti_engeli` RPC'sinin döndürdüğü sebepler; göçteki `case` ile birebir. */
export type BaglantiEngeli = (typeof ENGEL_SEBEPLERI)[number];

/**
 * "Bu kişiyle neden bağlantı kuramıyorum?" — tek kelime.
 *
 * NULL = SEBEP BİLİNMİYOR, "engel yok" DEĞİL
 * ------------------------------------------
 * Sunucu tanımadığımız bir değer döndürürse burada bir sebep
 * UYDURULMUYOR; `null` dönüyor ve çağıran taraf cümle kurmuyor.
 * Arayüzün o daldaki davranışı bugünküyle aynı kalıyor: düğme çiziliyor,
 * kural çiğneniyorsa sunucu isteği zaten reddediyor ve ekrana mevcut
 * hata cümlesi çıkıyor. Sessizce gizlenen bir düğme, sebebi hiçbir
 * yerden okunamayan bir eksilme olurdu.
 *
 * `hata()` ile fırlatan dal duruyor: ağ ya da yetki hatasını "sebep yok"
 * diye çevirmek, çağıranın iki durumu ayırmasını engellerdi.
 */
export async function baglantiEngeli(hedefId: string): Promise<BaglantiEngeli | null> {
  const { data, error } = await db.rpc('baglanti_engeli', { hedef: hedefId });
  if (error) hata('Bağlantı kuralı sorulamadı', error);

  /*
    RPC `returns text` — skaler. PostgREST skaler dönüşü doğrudan
    veriyor (`takip_ediyor_muyum` ile aynı kalıp); yine de diziyle
    sarılmış hâli okunuyor, çünkü bu iki biçim arasındaki fark bu
    arayüz tarafında ÖLÇÜLMEDİ ve yanlış biçim sessizce "sebep yok"
    gibi görünürdü.
  */
  const ham = Array.isArray(data) ? data[0] : data;
  const deger = typeof ham === 'string' ? ham : null;
  return (ENGEL_SEBEPLERI as readonly string[]).includes(deger ?? '')
    ? (deger as BaglantiEngeli)
    : null;
}

/**
 * Kimlik biçimi kontrolü.
 *
 * Aşağıdaki iki sorgu PostgREST'in `or=` süzgecini kullanıyor ve o süzgeç
 * bir METİN olarak kuruluyor. Değerler oturumdan ve veritabanından
 * geliyor, kullanıcının yazdığı bir yerden değil; yine de biçim burada
 * doğrulanıyor ki bir gün başka bir kaynaktan gelen değer süzgecin
 * sözdizimini bozmasın.
 */
const UUID_DESENI = /^[0-9a-fA-F-]{36}$/;
function kimlikSuzgeci(ben: string, hedef: string): string {
  if (!UUID_DESENI.test(ben) || !UUID_DESENI.test(hedef)) {
    throw new SosyalHata('Geçersiz kimlik.', 'gecersiz-kimlik');
  }
  return `and(requester_id.eq.${ben},addressee_id.eq.${hedef}),and(requester_id.eq.${hedef},addressee_id.eq.${ben})`;
}

/** Yeni istek. `durum` şemada 'bekliyor' varsayılanı; istemci yazmıyor. */
export async function baglantiKur(kullaniciId: string, hedefId: string): Promise<void> {
  const { error } = await db
    .from('connections')
    .insert({ requester_id: kullaniciId, addressee_id: hedefId });

  if (!error) {
    bellektenSil('baglantilar', 'alan');
    return;
  }
  if (error.code === '23505') {
    throw new SosyalHata('Bu kişiyle zaten bir bağlantı kaydın var.', 'kayit-var');
  }
  if (error.code === '42501') {
    throw new SosyalHata('Bu kullanıcıya istek gönderilemiyor.', 'izin-yok');
  }
  hata('İstek gönderilemedi', error);
}

/**
 * Reddedilmiş kendi isteğini yeniden gönder (red → bekliyor).
 *
 * Bekleme süresini SUNUCU ölçüyor (`baglanti_red_bekleme()` +
 * `responded_at`). Arayüz süreyi yalnız GÖSTERİYOR; süre dolmadan
 * gönderilen istek sunucuda 42501 ile duruyor ve cümle bunu söylüyor.
 */
export async function baglantiYenidenGonder(
  kullaniciId: string,
  hedefId: string,
): Promise<void> {
  const { data, error } = await db
    .from('connections')
    .update({ durum: 'bekliyor' })
    .eq('requester_id', kullaniciId)
    .eq('addressee_id', hedefId)
    .eq('durum', 'red')
    .select('durum');

  if (error) {
    if (error.code === '42501') {
      throw new SosyalHata('Yeniden göndermek için bekleme süresi dolmamış.', 'sure-dolmadi');
    }
    hata('İstek yeniden gönderilemedi', error);
  }
  if (!data || data.length === 0) {
    throw new SosyalHata('İstek yeniden gönderilemedi; kayıt değişmedi.', 'satir-yok');
  }
  bellektenSil('baglantilar', 'alan');
}

/**
 * Reddeden tarafın fikrini değiştirmesi.
 *
 * Eski `red` satırını "kabul"e çevirmek yasak (kabul, gönderenin hâlâ
 * istediği anlamına gelir). RPC eski satırı silip TERS yönde yeni bir
 * istek açıyor; ikisi tek işlemde.
 */
export async function baglantiYenidenBaslat(hedefId: string): Promise<void> {
  const { error } = await db.rpc('baglanti_yeniden_baslat', { hedef: hedefId });
  if (!error) {
    bellektenSil('baglantilar', 'alan');
    return;
  }
  if (error.code === '42501') {
    throw new SosyalHata('Bu kullanıcıya istek gönderilemiyor.', 'izin-yok');
  }
  hata('İstek gönderilemedi', error);
}

/**
 * Gelen isteği yanıtla.
 *
 * Hedef satır YÖNÜYLE birlikte sınırlanıyor: `requester_id = karşı taraf`
 * ve `addressee_id = ben`. Kendi gönderdiğim isteği kabul edemem; kural
 * tetikleyicide de var, sorgu ona uyuyor. `durum = 'bekliyor'` süzgeci de
 * aynı sebeple: yanıtlanmış bir istek ikinci kez yanıtlanmıyor.
 *
 * SIFIR SATIR SESSİZ BAŞARI DEĞİL: RLS ya da tetikleyici isteği
 * durdurduğunda PostgREST hata değil boş sonuç dönebiliyor. Bunu "oldu"
 * diye göstermek, kullanıcıya olmamış bir işi olmuş gösterirdi.
 */
export async function baglantiYanitla(
  kullaniciId: string,
  hedefId: string,
  karar: 'kabul' | 'red',
): Promise<void> {
  const { data, error } = await db
    .from('connections')
    .update({ durum: karar })
    .eq('requester_id', hedefId)
    .eq('addressee_id', kullaniciId)
    .eq('durum', 'bekliyor')
    .select('durum');

  if (error) hata('İstek yanıtlanamadı', error);
  if (!data || data.length === 0) {
    throw new SosyalHata('İstek yanıtlanamadı; kayıt değişmedi.', 'satir-yok');
  }
  bellektenSil('baglantilar', 'alan', 'akis');
}

/**
 * Satırı sil — hem "isteği geri çek" hem "bağlantıyı kaldır".
 *
 * TEK FONKSİYON, İKİ ETİKET: ikisi de aynı satırı siliyor. Ayrı iki
 * fonksiyon olsaydı aynı sorgunun iki kopyası olur ve biri değiştiğinde
 * öteki sessizce geride kalırdı. Hangi silmenin kime açık olduğunu RLS
 * söylüyor ("bekliyor + gönderen" ya da "kabul + iki taraf"); arayüz o
 * kuralı tekrarlamıyor, ona uyuyor.
 */
export async function baglantiKaldir(kullaniciId: string, hedefId: string): Promise<void> {
  const { data, error } = await db
    .from('connections')
    .delete()
    .or(kimlikSuzgeci(kullaniciId, hedefId))
    .select('durum');

  if (error) hata('Bağlantı kaldırılamadı', error);
  if (!data || data.length === 0) {
    throw new SosyalHata('Bağlantı kaldırılamadı; kayıt değişmedi.', 'satir-yok');
  }
  bellektenSil('baglantilar', 'alan', 'akis');
}

export interface BaglantiKisisi {
  kisiId: string;
  durum: 'bekliyor' | 'kabul';
  benMiGonderdim: boolean;
  olusturmaAni: string;
  /**
   * Karşı tarafın profili. RLS vermediyse `null` — ad UYDURULMUYOR;
   * arayüz "profil şu anda görüntülenemiyor" yazıyor.
   *
   * `avatarYolu` da bu satırdan geliyor ve bir ADRES değil, depolama
   * yolu: dosya listedeki satır çizilirken oturumdan geçerek iniyor
   * (bkz. `gorselIndir`). Yolu görmek dosyayı görmek DEĞİL; okuma
   * politikası her indirmede ayrıca çalışıyor.
   */
  profil: {
    kullaniciAdi: string | null;
    gorunenAd: string | null;
    sektorAdi: string | null;
    avatarYolu: string | null;
    /* Kullanıcı adının yanındaki mavi tiki açan alan; bkz. `ResmiTik`. */
    resmiMi: boolean;
  } | null;
}

export interface Baglantilarim {
  kabul: BaglantiKisisi[];
  gelen: BaglantiKisisi[];
  giden: BaglantiKisisi[];
}

/**
 * Görebildiğin profillerin OKUL ADI — profil kimliği → okul.
 *
 * Kullanıcı kararı (24 Eylül 2026): okul, ad ve bölüm gibi profilin
 * kimliği; profili görebilen okulu da görür, bağlantı şartı yok.
 * `student_profiles` başkasına kapalı ve kapalı KALIYOR (aynı satırda not
 * ortalaması, CV yolu, tercihler var). `sosyal_okullari()`
 * (20261106010000) yalnız okul adını veriyor ve profilin kendi kapısından
 * (`sosyal_gorunur`: yayında + engel yok) geçiyor; resmî hesap dışarıda.
 *
 * HATA LİSTEYİ DÜŞÜRMÜYOR: okul bir ek bilgi. Alınamazsa `null` dönüyor,
 * çağıran okul satırını çizmiyor; liste ya da profil yine çiziliyor. Okulu
 * olmayan kişi haritada yok — "okul girilmemiş" ile "alınamadı" ayrı.
 * Sunucu en çok 200 kimliğe cevap veriyor; fazlası parçalanıyor.
 */
export async function sosyalOkullariniGetir(profilIdler: string[]): Promise<Map<string, string> | null> {
  const tekil = [...new Set(profilIdler)].sort();
  const okullar = new Map<string, string>();
  if (tekil.length === 0) return okullar;
  return ucustaPaylas(`sosyalOkullari:${tekil.join(',')}`, async () => {
    for (let i = 0; i < tekil.length; i += 200) {
      const { data, error } = await db.rpc('sosyal_okullari', { hedefler: tekil.slice(i, i + 200) });
      if (error || !Array.isArray(data)) return null;
      for (const satir of data as Array<{ profil_id: string; okul: string | null }>) {
        if (satir.okul) okullar.set(satir.profil_id, satir.okul);
      }
    }
    return okullar;
  });
}

/**
 * `/baglantilar` sayfasının üç bölümü — tek okumadan.
 *
 * NEDEN İKİ SORGU
 * ---------------
 * `connections` ile `social_profiles` arasında doğrudan bir yabancı
 * anahtar yok (ikisi de `profiles`e bakıyor), yani PostgREST gömmesi
 * kurulamıyor. Daha önemlisi: iki sorgu ayrıldığında karşı tarafın
 * profili RLS'e AYRI olarak takılıyor. Bağlantı satırı görünüp profili
 * görünmeyen durum (araya engel ya da topluluktan ayrılma girmişse)
 * böylece gerçek bir sonuç oluyor ve arayüzde dürüst bir satır olarak
 * çiziliyor.
 */
export async function baglantilarimiGetir(kullaniciId: string): Promise<Baglantilarim> {
  if (!UUID_DESENI.test(kullaniciId)) {
    throw new SosyalHata('Geçersiz kimlik.', 'gecersiz-kimlik');
  }

  const { data, error } = await db
    .from('connections')
    .select('requester_id, addressee_id, durum, created_at')
    .or(`requester_id.eq.${kullaniciId},addressee_id.eq.${kullaniciId}`)
    .in('durum', ['bekliyor', 'kabul'])
    .order('created_at', { ascending: false });

  if (error) hata('Bağlantılar alınamadı', error);

  const satirlar = (data ?? []).map((satir: any) => ({
    kisiId: satir.requester_id === kullaniciId ? satir.addressee_id : satir.requester_id,
    durum: satir.durum as 'bekliyor' | 'kabul',
    benMiGonderdim: satir.requester_id === kullaniciId,
    olusturmaAni: satir.created_at,
  }));

  const kimlikler = Array.from(new Set(satirlar.map((satir: any) => satir.kisiId)));
  const profiller = new Map<
    string,
    {
      kullaniciAdi: string | null;
      gorunenAd: string | null;
      sektorAdi: string | null;
      avatarYolu: string | null;
      resmiMi: boolean;
    }
  >();

  if (kimlikler.length > 0) {
    const { data: profilVeri, error: profilHatasi } = await db
      .from('social_profiles')
      /* `avatar_path` listede gerçek fotoğrafı çizebilmek için; yol
         gelmezse satır baş harflere düşüyor, sahte görsel üretilmiyor. */
      /* FK ipucu zorunlu: `community_members` ikinci yolu açtı, ipucusuz
         PostgREST 300/PGRST201 döndürüyor (gerekçe PROFIL_KOLONLARI'nda). */
      .select('profile_id, username, gorunen_ad, avatar_path, resmi_mi, sectors!social_profiles_sector_id_fkey ( ad )')
      .in('profile_id', kimlikler);

    if (profilHatasi) hata('Bağlantı profilleri alınamadı', profilHatasi);
    for (const satir of profilVeri ?? []) {
      profiller.set(satir.profile_id, {
        kullaniciAdi: satir.username ?? null,
        gorunenAd: hesapAdi(satir.gorunen_ad, satir.resmi_mi),
        sektorAdi: satir.sectors?.ad ?? null,
        avatarYolu: satir.avatar_path ?? null,
        resmiMi: satir.resmi_mi === true,
      });
    }
  }

  const zenginlestir = (satir: any): BaglantiKisisi => {
    const kisiId = satir.kisiId;
    return { ...satir, profil: profiller.get(kisiId) ?? null };
  };

  return {
    kabul: satirlar.filter((s: any) => s.durum === 'kabul').map(zenginlestir),
    gelen: satirlar
      .filter((s: any) => s.durum === 'bekliyor' && !s.benMiGonderdim)
      .map(zenginlestir),
    giden: satirlar
      .filter((s: any) => s.durum === 'bekliyor' && s.benMiGonderdim)
      .map(zenginlestir),
  };
}

// ------------------------------------------------------- Yönetim: talep kuyruğu

export interface BolumTalepSatiri {
  id: string;
  /** Kullanıcının yazdığı metin. YALNIZ OKUNUR; forma kopyalanmıyor. */
  yazilanBolum: string | null;
  bolumAdi: string | null;
  universite: string | null;
  aciklama: string | null;
  olusturmaAni: string;
}

/**
 * Bekleyen talepler.
 *
 * Kuyruk `status = 'bekliyor'` ile sınırlı ve EN ESKİ önce: sırada
 * bekleyen ilk talebe önce bakılsın. Satırları yalnız yönetici görüyor;
 * kapı RLS'te, bu sorguda değil — ekranı açmak yetki vermiyor.
 *
 * Talebi açan kullanıcının kimliği ÇEKİLMİYOR: karar kullanıcıya değil
 * bölüme veriliyor ve kimlik bilgisi bu ekranda hiçbir kararı
 * değiştirmiyor.
 */
export async function bekleyenBolumTalepleri(): Promise<BolumTalepSatiri[]> {
  const { data, error } = await db
    .from('department_requests')
    .select(
      'id, requested_department, universite, aciklama, created_at, departments ( ad )',
    )
    .eq('status', 'bekliyor')
    .order('created_at', { ascending: true });

  if (error) hata('Talepler alınamadı', error);
  return (data ?? []).map((satir: any) => ({
    id: satir.id,
    yazilanBolum: satir.requested_department ?? null,
    bolumAdi: satir.departments?.ad ?? null,
    universite: satir.universite ?? null,
    aciklama: satir.aciklama ?? null,
    olusturmaAni: satir.created_at,
  }));
}

export interface BolumKarariGirdisi {
  talepId: string;
  karar: 'eklendi' | 'reddedildi';
  /** Kabulde zorunlu, katalogdan seçiliyor. */
  bolumId: string | null;
  /** Kabulde zorunlu, kapalı alan listesinden seçiliyor. */
  alanId: string | null;
  /**
   * YÖNETİMİN İÇ NOTU. Her iki kararda da zorunlu; yalnız denetim
   * kaydına gidiyor ve kullanıcıya hiçbir yerde gösterilmiyor.
   */
  gerekce: string;
  /**
   * KULLANICIYA GÖSTERİLECEK cümle. Her iki kararda da zorunlu; talebi
   * açan kişinin kendi satırına yazılıyor.
   *
   * İç nottan AYRI bir alan olması bir kolaylık değil sınırın kendisi:
   * tek alan olsaydı yönetici iç notu yazarken onu kullanıcının
   * okuyacağını unutabilirdi. İki alan, iki ayrı yazma anı demek.
   */
  kararAciklamasi: string;
}

/**
 * Kuyruk kararı.
 *
 * İMZADA SERBEST METİN YOK. Kullanıcının yazdığı `requested_department`
 * hiçbir parametreye girmiyor: bölüm ve alan her zaman yöneticinin
 * KAPALI LİSTEDEN yaptığı seçim. Serbest metni geçirebilseydik, kuyruğu
 * hızlı kapatmanın en kolay yolu kullanıcının yazdığını olduğu gibi
 * kataloga eklemek olurdu.
 *
 * İMZA ALTI PARAMETRELİ; ESKİ BEŞ PARAMETRELİ SÜRÜM SUNUCUDA DÜŞÜRÜLDÜ.
 * `p_gerekce` yönetimin iç notu, `p_karar_aciklamasi` kullanıcıya
 * gösterilen cümle. İkisi de zorunlu ve sunucu eksik olanı ayrı kodlarla
 * ('gerekce-zorunlu' / 'aciklama-zorunlu') reddediyor.
 */
export async function bolumTalebiniKararaBagla(girdi: BolumKarariGirdisi): Promise<void> {
  const { error } = await db.rpc('bolum_talebini_karara_bagla', {
    p_talep_id: girdi.talepId,
    p_karar: girdi.karar,
    p_department_id: girdi.bolumId,
    p_sector_id: girdi.alanId,
    p_gerekce: girdi.gerekce,
    p_karar_aciklamasi: girdi.kararAciklamasi,
  });

  if (!error) return;
  throw kararHatasi(error);
}

/**
 * Karar RPC'sinin hatası → cümle.
 *
 * Ayrım yine `details` alanından: `secim-zorunlu` ile `esleme-catismasi`
 * aynı `errcode` ile gelebiliyor ama yöneticinin yapacağı iş farklı —
 * biri eksik seçim, öteki bilinçli bir çakışma ve talep kuyruğundan
 * çözülmüyor.
 */
function kararHatasi(error: { code?: string; message?: string; details?: string }): SosyalHata {
  const detay = (error?.details ?? '').trim();
  const cumleler: Record<string, string> = {
    'yonetici-degil': 'Bu işlem için yönetici yetkisi gerekiyor.',
    'gerekce-zorunlu': 'Yönetim notu zorunlu; karar denetim kaydı olmadan yazılmıyor.',
    /*
      AYRI CÜMLE: iki alanın eksikliği aynı işi gerektirmiyor. Tek cümle
      olsaydı yönetici hangi kutuyu doldurması gerektiğini bilemezdi.
    */
    'aciklama-zorunlu':
      'Kullanıcıya gösterilecek açıklama zorunlu; karar sebebi söylenmeden kaydedilmiyor.',
    'gecersiz-karar': 'Geçersiz karar.',
    'talep-bulunamadi': 'Talep bulunamadı ya da başka biri tarafından karara bağlanmış.',
    'secim-zorunlu': 'Kabul için bölüm ve alan seçilmesi gerekiyor.',
    'bolum-bulunamadi': 'Seçilen bölüm katalogda bulunamadı.',
    'alan-bulunamadi': 'Seçilen alan bulunamadı.',
    'esleme-catismasi':
      'Bu bölüm zaten başka bir alana bağlı. Alan değiştirmek bu kuyruktan yapılmıyor.',
  };
  if (cumleler[detay]) return new SosyalHata(cumleler[detay], detay);
  return new SosyalHata(
    `Karar kaydedilemedi: ${error?.message ?? 'bilinmeyen hata'}`,
    'sunucu',
  );
}

/* ============================================================ G aşaması */
/*  KULLANICI ADI — DEĞİŞTİRME VE ESKİ ADRESİN ÇÖZÜMÜ                     */
/* ====================================================================== */

/**
 * Kullanıcı adı RPC'sinin hatasını cümleye çeviriyor.
 *
 * AYRIM YİNE `details` ALANINDAN
 * ------------------------------
 * `sosyal_kullanici_adi_degistir` (20260926020000) dört kodu birden
 * gönderiyor ve ikisi aynı `errcode` ile gelebiliyor: 'profil-yok'
 * P0001, 'gecersiz-kullanici-adi' 23514, 'kullanici-adi-alinmis' 23505,
 * 'oturum-yok' 42501. Yalnız koda bakan bir eşleme kullanıcıyı yanlış
 * eyleme gönderirdi — "alınmış" başka bir ad yazdırır, "kurala uymuyor"
 * yazımı düzelttirir.
 *
 * HAM HATA HİÇ GÖSTERİLMİYOR: tanınmayan bir değer bile veritabanı
 * metnini değil, kullanıcının yapabileceği bir şeyi söyleyen genel bir
 * cümleye düşüyor.
 *
 * BU EŞLEME GERÇEK BİR VERİTABANINDA ÇALIŞTIRILMADI; ölçüm ana oturumda.
 */
function kullaniciAdiRpcHatasi(error: {
  code?: string;
  message?: string;
  details?: string;
}): SosyalHata {
  const detay = (error?.details ?? '').trim();
  const cumleler: Record<string, string> = {
    'kullanici-adi-alinmis': 'Bu kullanıcı adı alınmış. Başka bir ad dene.',
    'gecersiz-kullanici-adi':
      'Kullanıcı adı kurala uymuyor: 3-30 harf, yalnız İngilizce küçük harf.',
    'profil-yok': 'Sosyal profilin bulunamadı; kullanıcı adı değiştirilemedi.',
    'oturum-yok': 'Oturumun kapanmış görünüyor. Yeniden giriş yap.',
  };
  if (cumleler[detay]) return new SosyalHata(cumleler[detay], detay);
  return new SosyalHata('Kullanıcı adı değiştirilemedi. Yeniden deneyebilirsin.', 'sunucu');
}

/**
 * Kullanıcı adını değiştir.
 *
 * KOLON DOĞRUDAN YAZILMIYOR: `username` istemcinin `grant update`
 * listesinde yok ve `kimlik_kilidi` tetikleyicisi doğrudan UPDATE'i
 * reddediyor (20260926020000). Tek yol bu RPC.
 *
 * DÖNEN DEĞER SUNUCUNUN KABUL ETTİĞİ AD: fonksiyon `social_profiles`
 * satırını döndürüyor ve buradan yalnız `username` okunuyor. Çağıran
 * tarafın formdaki metni "kaydedildi" diye göstermesi, sunucunun başka
 * bir değer yazdığı durumda yalan olurdu.
 */
export async function sosyalKullaniciAdiDegistir(yeni: string): Promise<string> {
  const { data, error } = await db.rpc('sosyal_kullanici_adi_degistir', { p_yeni: yeni });
  if (error) throw kullaniciAdiRpcHatasi(error);

  const satir = Array.isArray(data) ? data[0] : data;
  const ad = satir?.username;
  /*
    Satır dönmediyse ad UYDURULMUYOR. "Herhâlde yazdığı ad kaydedildi"
    demek, kaydedilmemiş bir adresi kullanıcıya vermek olurdu.
  */
  if (!ad) throw new SosyalHata('Kullanıcı adı değiştirilemedi. Yeniden deneyebilirsin.', 'sunucu');
  bellektenSil();
  return String(ad);
}

/**
 * Eski kullanıcı adını GÜNCEL adına çözer.
 *
 * SIFIR SATIR "YOK" DEĞİL, "ÇÖZÜM YOK" DEMEK. Fonksiyon yalnız çağıranın
 * zaten görebileceği bir profile çözüm veriyor (`sosyal_gorunur`
 * kapısı); bulamadığında `null` dönüyor ve çağıran taraf MEVCUT güvenli
 * ekranı çiziyor — "böyle bir ad hiç olmadı" diye ayrı bir cevap
 * üretilmiyor, yoksa adres çubuğu bir ad sözlüğüne dönerdi.
 *
 * Hata YUTULMUYOR: sunucuya ulaşılamaması ile çözüm bulunamaması aynı
 * şey değil ve ikisi çağıran tarafta ayrı ele alınıyor.
 */
export async function sosyalKullaniciAdiCoz(ad: string): Promise<string | null> {
  const { data, error } = await db.rpc('sosyal_kullanici_adi_coz', { p_ad: ad });
  if (error) hata('Kullanıcı adı çözülemedi', error);

  const satir = Array.isArray(data) ? data[0] : data;
  return satir?.guncel_username ? String(satir.guncel_username) : null;
}

/* ====================================================================== */
/*  KULLANICI ARAMASI                                                     */
/* ====================================================================== */

/**
 * Arama sonucu satırı — RPC'nin döndürdüğü beş alanın aynısı.
 *
 * `profilId` YOK ve olmayacak: `sosyal_kullanici_ara` (20260926060000)
 * `profile_id` döndürmüyor. Gezinme için gereken tek şey kullanıcı adı
 * (`/profil/<ad>`); kimlik listesi, ileride yazılacak her sorguya hazır
 * bir hedef listesi olurdu.
 */
export interface SosyalAramaSonucu {
  kullaniciAdi: string;
  gorunenAd: string | null;
  avatarYolu: string | null;
  bolumEtiketi: string | null;
  sehir: string | null;
  /* Kullanıcı adının yanındaki mavi tiki açan alan; bkz. `ResmiTik`. */
  resmiMi: boolean;
}

/**
 * Sunucudaki `length(sorgu.ad) >= 3` kuralının istemci tarafı.
 *
 * Sayı iki yerde yazılı olsaydı biri değiştiğinde arayüz ya boşuna
 * istek atar ya da sunucunun bulacağı sonucu hiç sormazdı.
 */
export const ARAMA_EN_AZ_HARF = 3;

/**
 * Kullanıcı adı öneki ile arama.
 *
 * ÜÇ HARF ALTINDA İSTEK ATILMIYOR: sunucu zaten sıfır satır dönüyor ve
 * o sıfır "sonuç yok" DEĞİL, "henüz arama yok" demek. İstek atıp boş
 * liste almak, arayüzün ikisini karıştırmasına kapı bırakırdı; bu yüzden
 * ayrım burada, tek yerde.
 *
 * UZUNLUK HAM METİNDE DEĞİL, HARFE İNDİRİLMİŞ METİNDE ölçülüyor:
 * sunucu da `sosyal_gizli.kullanici_adi_normalize`den geçmiş dizenin
 * uzunluğuna bakıyor. "a b" üç karakter ama sıfır harf; ham uzunluğa
 * baksaydık sunucunun kesin olarak boş döneceği bir istek atardık.
 * Gönderilen metin yine HAM: normalleştirme sunucuda tek yerde kalıyor,
 * yoksa iki tanım ayrışır ve kullanıcı kendi adını arayıp bulamazdı.
 */
export async function sosyalKullaniciAra(sorgu: string): Promise<SosyalAramaSonucu[]> {
  if (kullaniciAdiHarfeIndir(sorgu).length < ARAMA_EN_AZ_HARF) return [];

  const { data, error } = await db.rpc('sosyal_kullanici_ara', { p_sorgu: sorgu });
  if (error) hata('Arama yapılamadı', error);

  return (data ?? []).map((satir: any) => ({
    kullaniciAdi: String(satir.username),
    gorunenAd: hesapAdi(satir.gorunen_ad, satir.resmi_mi),
    avatarYolu: satir.avatar_path ?? null,
    bolumEtiketi: satir.bolum_etiketi ?? null,
    sehir: satir.sehir ?? null,
    resmiMi: satir.resmi_mi === true,
  }));
}

/**
 * Aynı alandaki, profilini gerçekten doldurmuş kişiler.
 *
 * NEDEN GERİ GELDİ
 * ----------------
 * "Önerilen kişiler" listesi bir kez kaldırılmıştı ve gerekçesi
 * yerindeydi: satırlar gerçekten `social_profiles`ten geliyordu ama
 * arkalarındaki hesapların bir kısmı deneme kaydıydı; onları
 * "alanındaki kişiler" diye önermek, kullanıcıya gerçek olmayan bir
 * topluluk göstermek olurdu.
 *
 * Şimdi ürün kararı değişti (keşif, akışta kullanıcı içeriği yokken
 * resmî içeriğin yanında gösteriliyor) ama ESKİ GEREKÇE ÇÖPE
 * ATILMADI, kurala çevrildi: adı ve kullanıcı adı olmayan satır
 * listeye girmiyor. Yarım bırakılmış bir kayıt, doldurulmuş bir
 * profilden bu iki alanla ayrılıyor.
 *
 * DIŞARIDA BIRAKILANLAR
 *   kendisi        kendini keşfetmek diye bir şey yok
 *   resmî hesap    zaten akışın kendisinde; keşif kişi keşfi
 *   yayında olmayan profil  (RLS zaten vermiyor; sorgu da istemiyor)
 */
export async function alanindakiKisiler(
  kullaniciId: string,
  sektorId: string,
  adet = 6,
): Promise<SosyalAramaSonucu[]> {
  const { data, error } = await db
    .from('social_profiles')
    .select('username, gorunen_ad, avatar_path, bolum_etiketi, sehir, resmi_mi')
    .eq('sector_id', sektorId)
    .eq('yayinda_mi', true)
    .eq('resmi_mi', false)
    .neq('profile_id', kullaniciId)
    .not('username', 'is', null)
    .not('gorunen_ad', 'is', null)
    .limit(adet);

  /*
    Keşif bir YAN BÖLÜM: alınamazsa boş liste dönüyor ve ekran o bloğu
    hiç çizmiyor. Hata yükseltmek, akışın tamamını bir öneri listesi
    yüzünden düşürmek olurdu.
  */
  if (error) return [];

  return (data ?? []).map((satir: any) => ({
    kullaniciAdi: String(satir.username),
    gorunenAd: hesapAdi(satir.gorunen_ad, satir.resmi_mi),
    avatarYolu: satir.avatar_path ?? null,
    bolumEtiketi: satir.bolum_etiketi ?? null,
    sehir: satir.sehir ?? null,
    resmiMi: satir.resmi_mi === true,
  }));
}

/* ====================================================================== */
/*  ALAN TOPLULUKLARI                                                     */
/* ====================================================================== */

/**
 * Bir alan topluluğu ve ÇAĞIRANIN o topluluktaki durumu.
 *
 * Liste ile durum tek çağrıda geliyor (`sosyal_topluluklar`,
 * 20260926030000). İki ayrı çağrı olsaydı arayüz, katılma yetkisi
 * olmayan bir toplulukta da "Katıl" düğmesi çizebilirdi.
 */
export interface AlanToplulugu {
  sektorId: string;
  slug: string;
  ad: string;
  /** Çağıranın bölümü bu topluluğa eşleniyor mu. */
  uygunMu: boolean;
  uyeMiyim: boolean;
  /**
   * Üye sayısı — YALNIZ üye olunan toplulukta dolu, ötekilerde `null`.
   *
   * `null` "sıfır" DEĞİL, "sana verilmiyor" demek; sunucu üye olmayana
   * topluluk büyüklüğünü söylemiyor. Arayüz bu yüzden `null` iken sayıyı
   * hiç çizmiyor — 0 basmak, ölçülmemiş bir sayı uydurmak olurdu.
   */
  uyeSayisi: number | null;
}

/**
 * Alan toplulukları listesi.
 *
 * Boş dizi dönmesi normal bir sonuç: `sectors` boşsa ya da oturum
 * yoksa fonksiyon sıfır satır veriyor. Hata dalı ayrı ve yutulmuyor —
 * "topluluk yok" ile "liste alınamadı" kullanıcıya farklı cümle
 * kurdurur.
 */
export async function sosyalTopluluklariGetir(): Promise<AlanToplulugu[]> {
  const { data, error } = await db.rpc('sosyal_topluluklar', {});
  if (error) hata('Alan grupları alınamadı', error);

  return (data ?? []).map((satir: any) => ({
    sektorId: String(satir.sector_id),
    slug: String(satir.slug),
    ad: String(satir.ad),
    uygunMu: Boolean(satir.uygun_mu),
    uyeMiyim: Boolean(satir.uye_miyim),
    /*
      `null` ile `0` burada ayrılıyor: `Number(null)` sıfır üretirdi ve
      o sıfır ekranda gerçek bir sayı gibi görünürdü.
    */
    uyeSayisi:
      satir.uye_sayisi === null || satir.uye_sayisi === undefined
        ? null
        : Number(satir.uye_sayisi),
  }));
}

/** Kulüp başına kurucu rozeti durumu (20270321010000). */
export interface KurucuDurumu {
  sektorId: string;
  /** Çağıran bu kulübün kurucu üyesi mi (kalıcı rozet). */
  kurucuMuyum: boolean;
  /** İlk 50 kontenjanı hâlâ açık mı. Sayı bilerek verilmiyor (üye sayısı üye olmayana kapalı). */
  kontenjanAcik: boolean;
}

/**
 * KURUCU ÜYE ROZETİ — çağıranın kulüp bazında durumu.
 *
 * Rozeti tetikleyici yazıyor (katılma anında, ilk 50 öğrenci); istemci
 * yalnız okuyor. Oturum yoksa sunucu boş liste dönüyor.
 */
export async function kurucuDurumumuGetir(): Promise<KurucuDurumu[]> {
  const { data, error } = await db.rpc('kurucu_durumum', {});
  if (error) hata('Kurucu üye durumu alınamadı', error);
  return (data ?? []).map((satir: any) => ({
    sektorId: String(satir.sector_id),
    kurucuMuyum: Boolean(satir.kurucu_miyim),
    kontenjanAcik: Boolean(satir.kontenjan_acik),
  }));
}

/** Üye olduğun kulüplerde son bakıştan beri başkalarının yazdıkları (20270417010000); en çok 10. */
export async function kulupHareketleriGetir(): Promise<{ sektorId: string; adet: number }[]> {
  const { data, error } = await db.rpc('kulup_hareketleri', {});
  if (error) hata('Kulüp hareketleri alınamadı', error);
  return ((data ?? []) as any[]).map((s) => ({ sektorId: String(s.sector_id), adet: Number(s.adet) || 0 }));
}

export async function kulupBakildiBildir(sektorId: string): Promise<void> {
  const { error } = await db.rpc('kulup_bakildi', { p_sector_id: sektorId });
  if (error) hata('Kulübe bakış kaydedilemedi', error);
}

/**
 * Bir profilin kurucu rozetleri (kulüp adıyla). Görünürlük RLS'te:
 * kişinin kendisi ve o kulübün üyeleri görür; başkası boş liste alır.
 */
export async function kurucuRozetleriGetir(profilId: string): Promise<{ sektorAdi: string; sira: number }[]> {
  const { data, error } = await db
    .from('kurucu_uyeler')
    .select('sira, sectors!kurucu_uyeler_sector_id_fkey ( ad )')
    .eq('profile_id', profilId)
    .order('verildi_at', { ascending: true });
  if (error) hata('Kurucu rozetleri alınamadı', error);
  return (data ?? []).map((satir: any) => ({
    sektorAdi: String(satir.sectors?.ad ?? ''),
    sira: Number(satir.sira),
  }));
}

/**
 * Topluluk katıl/ayrıl hatasını cümleye çeviriyor.
 *
 * Bölüm şartı kalktı (28 Aralık 2026). Sunucu 'topluluk-uygun-degil'
 * dönerse sebep bölüm değil: şirket ya da resmî hesap, ya da öğrenci
 * profili hiç açılmamış (20270413010000). Cümle bölümden söz etseydi kullanıcı profilini boşuna değiştirirdi.
 */
function toplulukHatasi(error: { code?: string; message?: string; details?: string }): SosyalHata {
  const detay = (error?.details ?? '').trim();
  const cumleler: Record<string, string> = {
    'bolum-alani-tanimsiz': 'Kulübe şu an katılamadın. Daha sonra yeniden dene.',
    'topluluk-uygun-degil': 'Kulüplere yalnız öğrenci profiliyle katılabilirsin. Profilin yoksa önce onu oluştur.',
    'topluluk-yok': 'Bu kulüp artık açık değil.',
    'oturum-yok': 'Oturumun kapanmış görünüyor. Yeniden giriş yap.',
  };
  if (cumleler[detay]) return new SosyalHata(cumleler[detay], detay);
  return new SosyalHata('İşlem tamamlanamadı. Yeniden deneyebilirsin.', 'sunucu');
}

/**
 * Topluluğa katıl.
 *
 * `sektorId` bir İSTEK, yetki değil: kimin katılabileceğine sunucu karar
 * veriyor. Arayüzün düğmeyi gizlemesi ikinci kapı, tek kapı değil.
 */
export async function sosyalToplulugaKatil(sektorId: string): Promise<void> {
  const { error } = await db.rpc('sosyal_topluluga_katil', { p_sector_id: sektorId });
  if (error) throw toplulukHatasi(error);
  bellektenSil('kulupler', 'kurucu', 'kulup:');
}

/**
 * Topluluktan ayrıl.
 *
 * PROFİLE DOKUNMUYOR: görünürlük, kullanıcı adı, bağlantılar ve profil
 * paylaşımları aynen kalıyor. Tek etki, o kulübün paylaşımlarına ve üye
 * listesine erişimin kapanması.
 */
export async function sosyalTopluluktanAyril(sektorId: string): Promise<void> {
  const { error } = await db.rpc('sosyal_topluluktan_ayril', { p_sector_id: sektorId });
  if (error) throw toplulukHatasi(error);
  bellektenSil('kulupler', 'kurucu', 'kulup:');
}

/* ====================================================================== */
/*  AĞIM AKIŞI                                                            */
/* ====================================================================== */

/**
 * Akıştaki tek paylaşım: gövde + YAZARIN profili.
 *
 * Profil ayrı taşınıyor çünkü `posts` ile `social_profiles` arasında
 * doğrudan bir yabancı anahtar yok — ikisi de `profiles`e bakıyor, yani
 * PostgREST gömmesi kurulamıyor (aynı durum `baglantilarimiGetir` için
 * de geçerli ve orada da iki sorgu var).
 *
 * `yazar` null olabiliyor: satır RLS'ten geçmiş ama profil geçmemişse
 * (araya engel ya da topluluktan ayrılma girmişse) ad UYDURULMUYOR.
 * Akış o paylaşımı hiç çizmiyor — kimliği belirsiz bir gönderi
 * göstermek, kime ait olduğunu bilmediğimiz bir şeyi yayımlamak olurdu.
 */
export interface AkisPaylasimi extends SosyalPaylasim {
  yazarId: string;
  /*
    RESMÎ İÇERİK ETİKETİ YAZARDAN DEĞİL PAYLAŞIMDAN OKUNUYOR

    Etiket "bu paylaşım resmî kitleyle yayımlandı" demek. Yazarın
    bayrağına bakılsaydı, resmî hesabın ileride sıradan bir paylaşım
    yapması hâlinde o da resmî içerik gibi etiketlenirdi.
  */
  resmiMi: boolean;
  yazar: {
    kullaniciAdi: string | null;
    gorunenAd: string | null;
    sektorAdi: string | null;
    bolumAdi: string | null;
    avatarYolu: string | null;
    /* Kullanıcı adının yanındaki mavi tiki açan alan; bkz. `ResmiTik`. */
    resmiMi: boolean;
    /**
     * ŞİRKET SAYFASI YAZAR (27 Eylül 2026): dolu ise paylaşım bir şirket
     * sayfasından. `logoAdresi` `companies.logo_url` — doğrudan adres,
     * depolama yolu değil (bkz. `TakipKisisi.logoAdresi`). Şirket
     * sayfalarında `avatar_path` çoğunlukla boş ve akış kartı baş harf
     * çiziyordu (@ogulsize); logo artık yedekte. Öğrencide ikisi de null.
     */
    sirketId: string | null;
    logoAdresi: string | null;
  };
}

/** Akışta bir seferde kaç paylaşım okunuyor. */
export const AKIS_SAYFA_BOYU = 20;

/**
 * Ağım akışı — bağlantılarının ve alan topluluğunun paylaşımları.
 *
 * SÜZGEÇ SUNUCUDA, BURADA DEĞİL
 * -----------------------------
 * Sorgu "bütün paylaşımları" istiyor; hangisinin görüneceğine `posts`
 * okuma politikası karar veriyor (20260925010000): sahibinin kendi
 * satırı, ya da arşivlenmemiş olup `paylasim_gorunur(id)` diyen satır.
 * O işlev de aynı sektörde yayımlanmış olmayı, engelsizliği ve kitleye
 * göre bağlantı şartını kontrol ediyor.
 *
 * Yani burada ikinci bir görünürlük kuralı YAZILMIYOR. Yazılsaydı iki
 * tanım zamanla ayrışır ve istemci tarafı gevşek kalırsa kullanıcı,
 * sunucunun ona vermeyi kabul ettiği ama göstermek istemediğimiz bir
 * satırı görürdü — ya da tersi, sunucunun verdiği satır sessizce
 * kaybolurdu.
 *
 * TASLAK VE ARŞİV DIŞARIDA: `durum = 'hazir'` ve `archived_at is null`
 * süzgeçleri kendi paylaşımların için gerekiyor — politika onları sana
 * açıyor ama akış "yayında olan" listesi.
 */
/* ----------------------------------------------- resmî içerik sessizliği */

/**
 * Kullanıcı resmî içerikleri sessize aldı mı?
 *
 * Satır VARSA sessiz. Kullanıcı kendi satırından başkasını okuyamıyor
 * (RLS); "sessiz değil" ile "okuyamadım" ayrımı burada anlamsız, ikisi
 * de akışta resmî içeriğin görünmesi demek — süzgeç bir yetki kapısı
 * değil, bir tercih.
 */
export async function resmiSessizMi(kullaniciId: string | null): Promise<boolean> {
  const kimlik = kullaniciId;
  if (!kimlik) return false;
  return ucustaPaylas(`resmiSessiz:${kimlik}`, async () => {
    const { data, error } = await db
      .from('sosyal_resmi_sessiz')
      .select('profile_id')
      .eq('profile_id', kimlik)
      .maybeSingle();
    if (error) return false;
    return data !== null;
  });
}

/**
 * Resmî içerikleri sessize al / sesini aç.
 *
 * BAĞLANTI KALDIRMA DİYE BİR ŞEY YOK: resmî içerik bir bağlantıdan
 * gelmiyor (bkz. 20260928010000). Kullanıcının elindeki tek düğme bu ve
 * geri alınabilir olması bilinçli — kaldırılamayan bir kaynağı susturmak
 * da kullanıcının hakkı.
 */
export async function resmiSessizYaz(kullaniciId: string, sessiz: boolean): Promise<void> {
  const kimlik = kullaniciId;

  if (sessiz) {
    const { error } = await db
      .from('sosyal_resmi_sessiz')
      .upsert({ profile_id: kimlik }, { onConflict: 'profile_id' });
    if (error) hata('Sessize alınamadı', error);
  } else {
    const { error } = await db.from('sosyal_resmi_sessiz').delete().eq('profile_id', kimlik);
    if (error) hata('Sesi açılamadı', error);
  }
  bellektenSil('akis', 'resmi');
}

export async function akisiGetir(
  secenek: {
    limit?: number;
    oncesi?: string | null;
    kullaniciId?: string | null;
    /**
     * Akışın kimlikleri belli olur olmaz çağrılıyor. Beğeni, kayıt ve yorum
     * sayıları yalnız kimliğe bağlı; satırlar ve yazarlar inerken yan yana
     * okunabiliyor, akışın arkasına dizilmiyor.
     */
    onKimlikler?: (idler: string[]) => void;
  } = {},
): Promise<AkisPaylasimi[]> {
  const limit = secenek.limit ?? AKIS_SAYFA_BOYU;

  /*
    SESSİZLİK BURADA SÜZÜLÜYOR, RLS'TE DEĞİL

    `paylasim_gorunur` YETKİYİ söylüyor: sessize alınmış içerik yetkisiz
    değil, istenmeyen içerik. Kurala RLS'te yer verilseydi, ileride
    paylaşımın kalıcı adresi açıldığında sessize almış kullanıcı
    paylaşılan bir bağlantıyı açamazdı — tercihi bir duvara dönüşürdü.

    Okuma tek satır ve gönderiler sorgusuyla PARALEL gidiyor: sıraya
    dizilseydi akış bir gidiş-dönüş geç açılırdı.
  */
  const sessizSoz = resmiSessizMi(secenek.kullaniciId ?? null);

  /*
    ANA AKIŞ KURALI SUNUCUDA (Faz B-1, 20270227010000)

    `akis_paylasimlari` hangi paylaşımların akışa gireceğini söylüyor:
    kendi paylaşımın, resmî duyurular, takip ettiğin şirketler ve aynı
    mesleki alandaki öğrenciler. Sayfalama (zaman imleci, sayfa boyu)
    da orada; istemcide sonradan süzmek sayfayı eksik doldururdu.
    Satırların kendisi yine `posts` okumasından, RLS'ten geçerek geliyor.
  */
  const kimlikSoz = db.rpc('akis_paylasimlari', { p_adet: limit, p_oncesi: secenek.oncesi ?? null });

  const [{ data: kimlikler, error: kimlikHatasi }, sessiz] = await Promise.all([kimlikSoz, sessizSoz]);
  if (kimlikHatasi) hata('Akış alınamadı', kimlikHatasi);
  const idler = ((kimlikler ?? []) as { id: string }[]).map((k) => k.id);
  if (!idler.length) return [];
  secenek.onKimlikler?.(idler);

  const { data, error } = await db
    .from('posts')
    .select(`author_id, ${PAYLASIM_ALANLARI}`)
    .in('id', idler)
    .order('created_at', { ascending: false });
  if (error) hata('Akış alınamadı', error);

  const tumSatirlar = data ?? [];
  /* Sessizdeyse resmî satırlar hiç çizilmiyor; ötekiler olduğu gibi. */
  const satirlar = sessiz
    ? tumSatirlar.filter((s: any) => s.kitle !== 'resmi')
    : tumSatirlar;
  if (!satirlar.length) return [];

  return satirlariYazarlaEsle(satirlar);
}

/**
 * Ham `posts` satırları → `AkisPaylasimi` (yazar profilleri tek çağrıda).
 * Akış ve kulüp akışı aynı eşlemeyi kullanıyor; iki kopya ayrışmasın.
 */
async function satirlariYazarlaEsle(satirlar: any[]): Promise<AkisPaylasimi[]> {
  if (!satirlar.length) return [];
  /* Yazar profilleri tek çağrıda; her satır için ayrı istek atmıyoruz. */
  const yazarIdler = [...new Set(satirlar.map((s: any) => String(s.author_id)))];
  const { data: profiller, error: profilHatasi } = await db
    .from('social_profiles')
    .select(
      'profile_id, username, gorunen_ad, avatar_path, resmi_mi, sirket_id, departments ( ad ), sectors!social_profiles_sector_id_fkey ( ad ), companies!social_profiles_sirket_id_fkey ( logo_url )',
    )
    .in('profile_id', yazarIdler);
  if (profilHatasi) hata('Akıştaki profiller alınamadı', profilHatasi);

  const profilHaritasi = new Map<string, AkisPaylasimi['yazar']>();
  for (const p of profiller ?? []) {
    profilHaritasi.set(String((p as any).profile_id), {
      kullaniciAdi: (p as any).username ?? null,
      gorunenAd: hesapAdi((p as any).gorunen_ad, (p as any).resmi_mi),
      sektorAdi: (p as any).sectors?.ad ?? null,
      bolumAdi: (p as any).departments?.ad ?? null,
      avatarYolu: (p as any).avatar_path ?? null,
      resmiMi: (p as any).resmi_mi === true,
      sirketId: (p as any).sirket_id ?? null,
      logoAdresi: (p as any).companies?.logo_url ?? null,
    });
  }

  return satirlar
    .map((satir: any) => {
      const yazar = profilHaritasi.get(String(satir.author_id));
      if (!yazar) return null;
      return {
        ...paylasimSatiriCevir(satir),
        yazarId: String(satir.author_id),
        resmiMi: satir.kitle === 'resmi',
        yazar,
      };
    })
    .filter((x): x is AkisPaylasimi => x !== null);
}

/** Kulüp üyesi (19 Aralık 2026, kulüp sayfası "Üyeler" sekmesi). */
export interface KulupUyesi {
  profilId: string;
  kullaniciAdi: string | null;
  gorunenAd: string | null;
  avatarYolu: string | null;
  /** Resmî hesapta hep null: öğrenci kimliği orada çizilmiyor (profildeki kural). */
  bolumEtiketi: string | null;
  resmiMi: boolean;
  kurucuMu: boolean;
}

/**
 * KULÜP ÜYELERİ. `community_members` okuması "uyelik okunur" politikasından
 * geçiyor: yalnız kulübün üyesi (ve kişi kendisi) görüyor; üye olmayana boş
 * liste. Kurucu bayrağı `kurucu_uyeler`den (aynı görünürlük). Üye sayısı
 * ekranda yazılmıyor (kullanıcı kararı); liste yalnız kişileri gösteriyor.
 */
export async function kulupUyeleriGetir(sektorId: string): Promise<KulupUyesi[]> {
  const { data: uyeler, error } = await db
    .from('community_members')
    .select('profile_id, katilma_ani')
    .eq('sector_id', sektorId)
    .order('katilma_ani', { ascending: true })
    .limit(200);
  if (error) hata('Kulüp üyeleri alınamadı', error);
  const idler = (uyeler ?? []).map((u: any) => String(u.profile_id));
  if (!idler.length) return [];
  const [{ data: profiller, error: pHata }, { data: kurucular }] = await Promise.all([
    db
      .from('social_profiles')
      .select('profile_id, username, gorunen_ad, avatar_path, bolum_etiketi, yayinda_mi, resmi_mi')
      .in('profile_id', idler),
    db.from('kurucu_uyeler').select('profile_id').eq('sector_id', sektorId),
  ]);
  if (pHata) hata('Kulüp üyeleri alınamadı', pHata);
  const kurucuSeti = new Set((kurucular ?? []).map((k: any) => String(k.profile_id)));
  const profilHaritasi = new Map((profiller ?? []).map((p: any) => [String(p.profile_id), p]));
  return idler
    .map((id) => {
      const p: any = profilHaritasi.get(id);
      if (!p || !p.username) return null;
      return {
        profilId: id,
        kullaniciAdi: p.username ?? null,
        gorunenAd: hesapAdi(p.gorunen_ad, p.resmi_mi),
        avatarYolu: p.avatar_path ?? null,
        bolumEtiketi: ogrenciKimligiGorunurMu(p.resmi_mi) ? (p.bolum_etiketi ?? null) : null,
        resmiMi: p.resmi_mi === true,
        kurucuMu: kurucuSeti.has(id),
      };
    })
    .filter((x): x is KulupUyesi => x !== null);
}

/** Kulüp akışında bir seferde gelen paylaşım. */
export const KULUP_SAYFA_BOYU = 20;

/**
 * KULÜP AKIŞI: yalnız BU KULÜPTE yapılmış paylaşımlar, en yeni önce.
 * Üyelerin profil paylaşımları buraya girmiyor (28 Aralık 2026). Kimin
 * okuyacağına `posts` politikası karar veriyor; üye olmayana boş döner.
 *
 * `yonetici_kaldirdi_at` ayrıca süzülüyor: politika yazara kendi satırını
 * her durumda veriyor, kaldırılmış paylaşım ona yayındaymış gibi görünürdü.
 * `oncesi`: son satırın zamanı; sonraki sayfa ondan eskileri getiriyor.
 */
export async function kulupAkisiGetir(
  kulupId: string,
  secenek: { oncesi?: string; yalnizMedya?: boolean } = {},
): Promise<{ paylasimlar: AkisPaylasimi[]; sonrakiOncesi: string | null }> {
  /* Medyada iç birleşim: fotoğrafsız satır hiç gelmiyor, sayfa eksik dolmuyor. */
  const alanlar = secenek.yalnizMedya
    ? PAYLASIM_ALANLARI.replace('post_media (', 'post_media!inner (')
    : PAYLASIM_ALANLARI;
  let sorgu = db
    .from('posts')
    .select(`author_id, ${alanlar}`)
    .eq('kitle', 'kulup')
    .eq('kulup_id', kulupId)
    .eq('durum', 'hazir')
    .is('archived_at', null)
    .is('yonetici_kaldirdi_at', null);
  if (secenek.oncesi) sorgu = sorgu.lt('created_at', secenek.oncesi);
  const { data, error } = await sorgu.order('created_at', { ascending: false }).limit(KULUP_SAYFA_BOYU);
  if (error) hata('Kulüp akışı alınamadı', error);
  const satirlar = data ?? [];
  /* İmleç HAM satırdan: profili okunamayan yazar listeden düşse de sayfa ilerliyor. */
  return {
    paylasimlar: await satirlariYazarlaEsle(satirlar),
    sonrakiOncesi: satirlar.length === KULUP_SAYFA_BOYU ? String(satirlar[satirlar.length - 1].created_at) : null,
  };
}

/** Bir soruda en çok bu kadar cevap okunuyor; dolarsa ekran "50+" yazıyor. */
export const SORU_CEVABI_SINIRI = 50;

/**
 * GÜNÜN SORUSUNUN CEVAPLARI, en yeni önce (28 Aralık 2026).
 *
 * Kimin neyi göreceğine `posts` politikası karar veriyor; burada ikinci bir
 * kural yok. Akışın sayfasından sayılmıyor: orası ilk 20 paylaşım, eski
 * cevaplar dışarıda kalırdı. Kulüp paylaşımı akışa karışmadığı için burada da
 * yok. `like` yalnız ön süzgeç; cevabı `sorudanAyir` tanıyor.
 */
export async function soruCevaplariniGetir(soru: string): Promise<AkisPaylasimi[]> {
  const { data, error } = await db
    .from('posts')
    .select(`author_id, ${PAYLASIM_ALANLARI}`)
    .like('aciklama', `${soru.replace(/[\\%_]/g, '\\$&')}%`)
    .neq('kitle', 'kulup')
    .eq('durum', 'hazir')
    .is('archived_at', null)
    .is('yonetici_kaldirdi_at', null)
    .order('created_at', { ascending: false })
    .limit(SORU_CEVABI_SINIRI);
  if (error) hata('Cevaplar alınamadı', error);
  const satirlar = await satirlariYazarlaEsle(data ?? []);
  return satirlar.filter((p) => sorudanAyir(p.aciklama)?.soru === soru);
}

/** Kulüp paylaşımının kulübü (ad ve adres); okunamazsa null, ad uydurulmuyor. */
export async function kulupBilgisiGetir(kulupId: string): Promise<{ ad: string; slug: string } | null> {
  /* `sectors` okunmuyor: okuma kuralı ilgi kulüplerini vermiyor (20270414010000). */
  const kulup = await sosyalTopluluklariGetir().then(
    (l) => l.find((k) => k.sektorId === kulupId),
    () => undefined,
  );
  return kulup ? { ad: kulup.ad, slug: kulup.slug } : null;
}

/**
 * TEK PAYLAŞIM — KALICI ADRESİN OKUMASI
 *
 * `/paylasim/<id>` adresinin verisi. `akisiGetir` ile aynı satırı aynı
 * alanlarla okuyor; ayrı bir alan listesi yazılsaydı akışta görünen bir
 * paylaşım kalıcı adresinde eksik çizilirdi.
 *
 * GÖRÜNÜRLÜK YİNE SUNUCUDA
 * ------------------------
 * Burada ikinci bir yetki kuralı YOK. Satırı `posts` okuma politikası
 * veriyor (20260925010000): sahibinin kendi satırı, ya da arşivlenmemiş
 * olup `paylasim_gorunur(id)` diyen satır. Satır gelmezse `null`
 * dönüyor ve ekran dürüst bir "ulaşılamıyor" yazıyor — "silinmiş
 * paylaşım" gibi bir yer tutucu çizilmiyor, çünkü politikanın satırı
 * vermemesi ile paylaşımın silinmiş olması aynı şey değil ve ikisini
 * buradan ayırt edemiyoruz.
 *
 * RESMÎ SESSİZLİK BURADA SÜZÜLMÜYOR
 * ---------------------------------
 * Akışta sessize alınmış resmî içerik çizilmiyor; kalıcı adreste
 * çiziliyor. Sessizlik "akışımı doldurma" demek, "bu bağlantıyı açamam"
 * demek değil — süzgeç buraya da konsaydı kullanıcının kendi tercihi,
 * paylaşılmış bir bağlantının önünde duvara dönüşürdü (aynı gerekçe
 * `akisiGetir` içinde de yazılı).
 *
 * TASLAK VE ARŞİV DIŞARIDA
 * ------------------------
 * `durum = 'hazir'`: taslak yarım bir satır, gönderi değil; politika
 * onu yazarına açıyor ve süzgeç olmasaydı kalıcı adres boş bir kart
 * çizerdi. `archived_at is null`: arşiv "silme değil gizleme" ve
 * gizlenen şeyin kalıcı adresten açılması arşivi anlamsız kılardı —
 * yazar kendi arşivine profilindeki arşiv ekranından ulaşıyor.
 */
export async function paylasimiGetir(postId: string): Promise<AkisPaylasimi | null> {
  const { data, error } = await db
    .from('posts')
    .select(`author_id, ${PAYLASIM_ALANLARI}`)
    .eq('id', postId)
    .eq('durum', 'hazir')
    .is('archived_at', null)
    .maybeSingle();
  if (error) hata('Paylaşım alınamadı', error);
  if (!data) return null;

  const satir: any = data;
  const yazarId = String(satir.author_id);

  /* Yazar alanları akıştaki liste sorgusuyla BİREBİR aynı; iki yerde
     ayrı yazılsaydı kalıcı adreste örneğin mavi tik ya da şirket logosu
     eksik kalırdı. */
  const { data: profil, error: profilHatasi } = await db
    .from('social_profiles')
    .select(
      'profile_id, username, gorunen_ad, avatar_path, resmi_mi, sirket_id, departments ( ad ), sectors!social_profiles_sector_id_fkey ( ad ), companies!social_profiles_sirket_id_fkey ( logo_url )',
    )
    .eq('profile_id', yazarId)
    .maybeSingle();
  if (profilHatasi) hata('Paylaşımın yazarı alınamadı', profilHatasi);

  /* Satır geldi ama profil gelmediyse ad UYDURULMUYOR: akıştaki kuralın
     aynısı — kime ait olduğunu bilmediğimiz bir gönderi çizilmiyor. */
  if (!profil) return null;

  const p: any = profil;
  return {
    ...paylasimSatiriCevir(satir),
    yazarId,
    resmiMi: satir.kitle === 'resmi',
    yazar: {
      kullaniciAdi: p.username ?? null,
      gorunenAd: hesapAdi(p.gorunen_ad, p.resmi_mi),
      sektorAdi: p.sectors?.ad ?? null,
      bolumAdi: p.departments?.ad ?? null,
      avatarYolu: p.avatar_path ?? null,
      resmiMi: p.resmi_mi === true,
      sirketId: p.sirket_id ?? null,
      logoAdresi: p.companies?.logo_url ?? null,
    },
  };
}

/**
 * BİLDİRİMDEKİ İÇERİK — beğenilen paylaşımın özeti ve kapağı
 *
 * Zil paneli açılınca bir kez, bildirimlerdeki paylaşım kimlikleri
 * (`lib/bildirim-icerigi.mjs`) için tek sorgu. Kişi sorgusuyla aynı
 * desen; okuma `posts` üzerinden ve satır düzeyi erişim kuralları
 * geçerli.
 *
 * NEDEN GEREKLİ: bildirim listesinde "… paylaşımını beğendi" satırları
 * birbirinin aynısıydı ve hangi paylaşımın beğenildiği hiçbir yerde
 * yazmıyordu (kullanıcı bildirdi, 27 Eylül 2026).
 *
 * GÖRÜNMEYEN PAYLAŞIM HARİTAYA GİRMİYOR
 * -------------------------------------
 * Arşivlenmiş ya da erişilemeyen paylaşım dönmüyor ve o satır
 * önizlemesiz kalıyor — "silinmiş paylaşım" gibi bir yer tutucu
 * çizilmiyor, çünkü RLS'in satırı vermemesi ile paylaşımın silinmiş
 * olması aynı şey değil ve ikisini ayırt edemiyoruz.
 *
 * KAPAK, `post_media.sira` EN KÜÇÜK OLAN: ızgaradaki kapakla aynı kare
 * görünsün; bildirimde başka bir görsel göstermek, kullanıcıyı yanlış
 * paylaşımı hatırlamaya iter.
 */
export async function bildirimIcerikleriniGetir(
  kimlikler: string[],
): Promise<Map<string, { ozet: string | null; kapakYolu: string | null }>> {
  const temiz = Array.from(new Set(kimlikler.filter((k) => UUID_DESENI.test(k)))).slice(0, 50);
  const sonuc = new Map<string, { ozet: string | null; kapakYolu: string | null }>();
  if (temiz.length === 0) return sonuc;
  const { data, error } = await db
    .from('posts')
    .select('id, aciklama, post_media ( sira, storage_path )')
    .in('id', temiz);
  if (error) hata('Bildirim içerikleri alınamadı', error);
  for (const satir of (data ?? []) as any[]) {
    const kapak = [...(satir.post_media ?? [])]
      .sort((a: any, b: any) => Number(a.sira) - Number(b.sira))[0];
    sonuc.set(satir.id, {
      ozet: (satir.aciklama ?? '').trim() || null,
      kapakYolu: kapak?.storage_path ?? null,
    });
  }
  return sonuc;
}

/**
 * BİLDİRİM KİŞİLERİNİN AD VE FOTOĞRAFI
 *
 * Zil paneli açılınca bir kez, bildirimlerdeki kişi kimlikleri
 * (`lib/bildirim-kisisi.mjs`) için tek sorgu. Okuma `social_profiles`
 * üzerinden ve satır düzeyi erişim kuralları geçerli: görünmeyen profil
 * dönmüyor ve o bildirim tür simgesiyle kalıyor — fotoğraf ya da ad
 * uydurulmuyor. Fotoğrafın kendisi `ProfilFotografi` ile yetkili iniyor.
 */
export async function bildirimKisileriniGetir(
  kimlikler: string[],
): Promise<Map<string, { ad: string; avatarYolu: string | null }>> {
  const temiz = Array.from(new Set(kimlikler.filter((k) => UUID_DESENI.test(k)))).slice(0, 50);
  const sonuc = new Map<string, { ad: string; avatarYolu: string | null }>();
  if (temiz.length === 0) return sonuc;
  const { data, error } = await db
    .from('social_profiles')
    .select('profile_id, username, gorunen_ad, avatar_path, resmi_mi')
    .in('profile_id', temiz);
  if (error) hata('Bildirim kişileri alınamadı', error);
  for (const satir of (data ?? []) as any[]) {
    const ad = hesapAdi(satir.gorunen_ad, satir.resmi_mi) || (satir.username ? `@${satir.username}` : null);
    if (!ad) continue;
    sonuc.set(satir.profile_id, { ad, avatarYolu: satir.avatar_path ?? null });
  }
  return sonuc;
}

/* ===================================================================
 * YORUMLAR (20270328010000, 19 Aralık 2026 — "Facebook gibi")
 * Yorum + tek seviye yanıt + yorumda kalp. Görünürlük sunucuda:
 * paylaşımı göremeyen boş liste alır, engelli kişinin yorumu gelmez.
 * =================================================================== */

export const YORUM_EN_FAZLA = 500;

export interface PaylasimYorumu {
  id: string;
  ustId: string | null;
  yazarId: string;
  metin: string;
  olusturmaAni: string;
  kullaniciAdi: string | null;
  gorunenAd: string | null;
  avatarYolu: string | null;
  resmiMi: boolean;
  begeniAdedi: number;
  begendim: boolean;
  silebilir: boolean;
}

const YORUM_CUMLELERI: Record<string, string> = {
  'yanit-tek-seviye': 'Yanıta yanıt verilemiyor; üstteki yoruma yaz.',
  'yanit-gecersiz': 'Bu yoruma yanıt verilemiyor.',
  'yorum-uygunsuz': UYGUNSUZ_METIN_MESAJI,
};

function yorumHatasi(baglam: string, error: { code?: string; message?: string } | null): SosyalHata {
  const anahtar = (error?.message ?? '').trim();
  if (YORUM_CUMLELERI[anahtar]) return new SosyalHata(YORUM_CUMLELERI[anahtar], anahtar);
  if (error?.code === '42501') return new SosyalHata('Bu paylaşıma yorum yapılamıyor.', 'yetki');
  return new SosyalHata(`${baglam}. Bağlantını kontrol edip yeniden dene.`, 'sunucu');
}

export async function paylasimYorumlariGetir(postId: string): Promise<PaylasimYorumu[]> {
  const { data, error } = await db.rpc('paylasim_yorumlari', { p_post: postId });
  if (error) throw yorumHatasi('Yorumlar alınamadı', error);
  const satirlar = (data ?? []) as any[];
  /*
    RPC resmî bayrağını döndürmüyor. Ad yalnız SORMAYA değer mi diye bakılıyor
    (her yorum açılışına bir istek eklenmesin); işareti tablodaki bayrak
    veriyor. Okunamazsa işaret yok.
  */
  const aday = satirlar.find((r) => r.kullanici_adi === RESMI_HESAP_ADI)?.author_id;
  let resmiYazar: string | null = null;
  if (aday) {
    const { data: p } = await db.from('social_profiles').select('resmi_mi').eq('profile_id', aday).maybeSingle();
    if (p?.resmi_mi === true) resmiYazar = String(aday);
  }
  return satirlar.map((r) => ({
    id: String(r.id),
    ustId: r.parent_id ? String(r.parent_id) : null,
    yazarId: String(r.author_id),
    metin: String(r.metin ?? ''),
    olusturmaAni: String(r.created_at),
    kullaniciAdi: r.kullanici_adi ?? null,
    gorunenAd: hesapAdi(r.gorunen_ad, String(r.author_id) === resmiYazar),
    avatarYolu: r.avatar_path ?? null,
    resmiMi: String(r.author_id) === resmiYazar,
    begeniAdedi: Number(r.begeni_adedi ?? 0),
    begendim: r.begendim === true,
    silebilir: r.silebilir === true,
  }));
}

export async function yorumSayilariGetir(postIdler: string[]): Promise<Map<string, number>> {
  const harita = new Map<string, number>();
  if (!postIdler.length) return harita;
  const { data, error } = await db.rpc('paylasim_yorum_sayilari', { p_postlar: postIdler.slice(0, 100) });
  if (error) throw yorumHatasi('Yorum sayıları alınamadı', error);
  for (const r of (data ?? []) as any[]) harita.set(String(r.post_id), Number(r.adet ?? 0));
  return harita;
}

export async function yorumYaz(postId: string, metin: string, ustId: string | null = null): Promise<void> {
  const temiz = metin.trim();
  if (!temiz) throw new SosyalHata('Yorum boş olamaz.', 'yorum-bos');
  if (temiz.length > YORUM_EN_FAZLA) {
    throw new SosyalHata(`Yorum en çok ${YORUM_EN_FAZLA} karakter olabilir.`, 'yorum-uzun');
  }
  /* Küfür süzgeci (20270329030000); sunucu aynı kuralla reddediyor. */
  if (uygunsuzMetinMi(temiz)) throw new SosyalHata(UYGUNSUZ_METIN_MESAJI, 'yorum-uygunsuz');
  const { error } = await db.from('post_comments').insert({ post_id: postId, parent_id: ustId, metin: temiz });
  if (error) throw yorumHatasi('Yorum gönderilemedi', error);
}

export async function yorumSil(yorumId: string): Promise<void> {
  const { error } = await db.from('post_comments').delete().eq('id', yorumId);
  if (error) throw yorumHatasi('Yorum silinemedi', error);
}

export async function yorumBegeniDegistir(yorumId: string, begen: boolean): Promise<void> {
  const { error } = begen
    ? await db.from('comment_likes').insert({ comment_id: yorumId })
    : await db.from('comment_likes').delete().eq('comment_id', yorumId);
  /* Aynı beğeni ikinci kez gelirse (çift tıklama) zaten beğenilmiş demek. */
  if (error && error.code !== '23505') throw yorumHatasi('Beğeni kaydedilemedi', error);
}

/**
 * ORTAK KULÜPLER (20 Aralık 2026): başkasının profilinde sağ sütun.
 * `community_members` okuması "uyelik okunur" politikasından geçiyor:
 * bakan kişi yalnız KENDİ de üyesi olduğu kulüplerdeki üyelikleri görüyor;
 * sonuç bu yüzden tanım gereği ortak kulüpler.
 */
export async function ortakKulupleriGetir(profilId: string): Promise<Set<string>> {
  const { data, error } = await db.from('community_members').select('sector_id').eq('profile_id', profilId);
  if (error) hata('Ortak kulüpler alınamadı', error);
  return new Set((data ?? []).map((r: any) => String(r.sector_id)));
}
