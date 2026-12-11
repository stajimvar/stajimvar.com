/**
 * BAŞVURU GÖNDERİMİ — WEB VE MOBİLİN ORTAK YOLU (11 Aralık 2026, mobil A2)
 *
 * Bu dosyadaki kurallar önce üç yerdeydi: başvuru kaydı
 * `queries/index.ts · createApplication`'da, CV kopyası `cv.ts`'te, sıra
 * (kopya → kayıt → paylaşım izni) `App.tsx · submitApplication`'da. Üçü de
 * web'in tekil Supabase istemcisine bağlıydı (Vite ortam değişkenleri) ve mobil
 * uygulama onları kullanamıyordu. Kopyalamak yerine buraya TAŞINDI:
 * istemci parametre olarak geliyor, web eski adlarla aynı işlevleri
 * çağırıyor, davranış değişmedi.
 *
 * Bu dosya tarayıcıya ve Vite'a bağlı değil (tests/mobil-ortak-moduller).
 * Yalnız tür içe aktarımı var; çalışma anı bağımlılıkları saf modüller.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import type { ApplicationRecord } from '../types';
import { basvuruYolu } from './basvuru-yolu.mjs';
import { CV_TURU, cvBasvuruYolu } from './cv-kurallari.mjs';
import { toApplicationRecord } from './queries/mappers.ts';

export type Istemci = SupabaseClient<Database>;

export type BasvuruKaydiGirdisi = {
  listingId: string;
  studentId: string;
  matchScore: number;
  coverLetter?: string;
  /** İlanın başvuru yöntemi; teslim davranışını bu belirliyor. */
  applicationMethod: 'external' | 'internal' | 'email_application';
  /** KVKK açık rızası. Veri aktarılan yöntemlerde zorunlu. */
  contactShareConsent: boolean;
  consentVersion: string;
  /** Doğrulanmış başvuru kanalı varsa kimliği; teslim kararında kullanılıyor. */
  applicationChannelId?: string;
  /**
   * Başvuru anındaki profil kopyası (`basvuruKopyasi`).
   *
   * Şirketin gördüğü ad/okul/bölüm YALNIZCA buradan geliyor: `profiles`
   * tablosunu şirket okuyamıyor. Rıza verilmediyse yazılmıyor.
   */
  profileSnapshot?: Record<string, unknown> | null;
  /**
   * Başvuru anındaki CV KOPYASININ depolama yolu.
   *
   * Profildeki `cv_path` DEĞİL: burada duran şey, başvuru anında
   * çıkarılmış ayrı bir dosya (`cvBasvuruKopyasiCikarIstemciyle`).
   * Profilin yolunu kopyalasaydık öğrenci CV'sini değiştirdiğinde şirket
   * ekranındaki belge de sessizce değişirdi.
   *
   * Yol, veritabanındaki tetikleyiciyle öğrencinin kendi klasörüne
   * sınırlı (applications_guard_cv_path): başkasının dosyasını kendi
   * başvurusuna bağlayıp şirkete okutmak mümkün değil.
   */
  cvSnapshotPath?: string | null;
  /** Ön eleme cevapları (20270105010000): soru ile birlikte donduruluyor. */
  onElemeCevaplari?: { soru: string; cevap: string }[];
  /** Başvurunun geldiği yüzey. Web'in bugünkü değeri `web`. */
  createdVia?: 'web' | 'mobil';
};

function fail(context: string, error: { message: string } | null): never {
  throw new Error(`${context}: ${error?.message ?? 'bilinmeyen hata'}`);
}

/**
 * Profil kopyası yazılacak mı?
 *
 * Yalnız veri gerçekten aktarılıyorsa (teslim edilen yöntem) VE rıza
 * verildiyse VE kopya boş değilse. İçi boş bir kopya, şirkete "paylaşıldı
 * ama hiçbir şey yok" diyen bir kart üretirdi.
 */
export function kopyaYazilacakMi(
  teslimEdiliyor: boolean,
  params: { contactShareConsent: boolean; profileSnapshot?: Record<string, unknown> | null }
): boolean {
  if (!teslimEdiliyor || !params.contactShareConsent) return false;
  const kopya = params.profileSnapshot;
  return Boolean(kopya) && Object.keys(kopya as Record<string, unknown>).length > 0;
}

/** Başvuru kaydını yazar (eski adıyla `createApplication`). */
export async function basvuruKaydiOlustur(client: Istemci, params: BasvuruKaydiGirdisi): Promise<ApplicationRecord> {
  /*
    Açık rıza yalnızca veri gerçekten aktarılıyorsa zorunlu. Dış ilanlarda
    hiçbir şey aktarılmıyor — kayıt öğrencinin kendi takip listesi. Olmayan
    bir aktarım için rıza toplamak hem gereksiz hem yanıltıcı.
  */
  const yol = basvuruYolu({
    applicationMethod: params.applicationMethod,
    applicationChannelId: params.applicationChannelId,
  });
  if (yol.teslimEdiliyor && !params.contactShareConsent) {
    throw new Error('Bilgilerinin şirketle paylaşılmasına izin vermeden başvuru gönderilemez.');
  }

  /*
    Teslim durumu bilinçli olarak burada belirleniyor:
    - internal      → başvuru platformda kalıyor, e-posta yok
    - external      → şirketin kendi sistemi asıl kanal; bizdeki kayıt talep
                      sinyali. Doğrulanmış bir adres olmadığı için gönderilmedi
                      olarak işaretleniyor, "bekliyor" demek yanıltıcı olurdu.
    - email_application → doğrulanmış kanala gönderilmek üzere kuyruğa girer
  */
  const deliveryStatus = yol.teslimEdiliyor
    ? (params.applicationMethod === 'email_application' ? 'pending' : 'not_required')
    : 'skipped_unverified';

  const { data, error } = await client
    .from('applications')
    .insert({
      listing_id: params.listingId,
      student_id: params.studentId,
      match_score: Math.round(params.matchScore),
      cover_letter: params.coverLetter ?? null,
      application_method: params.applicationMethod,
      // Rıza kaydı gerçeği yansıtsın: onay verilmediyse damga da atılmıyor.
      contact_share_consent_at: params.contactShareConsent ? new Date().toISOString() : null,
      contact_share_consent_version: params.contactShareConsent ? params.consentVersion : null,
      /*
        Kopya yalnızca veri gerçekten aktarılıyorsa VE rıza varsa
        yazılıyor. Dış ilanlarda hiçbir şey aktarılmıyor; oraya kopya
        koymak, verilmemiş bir paylaşımı kaydetmek olurdu.

        Boş nesne de yazılmıyor: içi boş bir kopya, şirkete "paylaşıldı
        ama hiçbir şey yok" diyen bir kart üretirdi.
      */
      profile_snapshot: (kopyaYazilacakMi(yol.teslimEdiliyor, params)
        ? params.profileSnapshot
        : null) as never,
      /*
        CV kopyası YALNIZCA teslim edilen başvuruda yazılıyor. Dış ilanda
        şirkete hiçbir şey gitmiyor; oraya bir belge bağlamak, yapılmamış
        bir paylaşımı kaydetmek olurdu.

        `cv_path` (eski alan) yeni kod tarafından HİÇ yazılmıyor; okuma
        tarafında yalnızca geriye uyumluluk için sonda duruyor.
      */
      cv_snapshot_path: yol.teslimEdiliyor ? (params.cvSnapshotPath ?? null) : null,
      email_delivery_status: deliveryStatus,
      created_via: params.createdVia ?? 'web',
      on_eleme_cevaplari: (yol.teslimEdiliyor && params.onElemeCevaplari?.length
        ? params.onElemeCevaplari.slice(0, 3)
        : null) as never,
    })
    .select('*')
    .single();

  // 23505 = unique_violation; şemada (listing_id, student_id) tekil.
  if (error) {
    if ((error as { code?: string }).code === '23505') {
      throw new Error('Bu ilana zaten başvurdunuz.');
    }
    /* Profil şartı (20270224010000): sunucunun Türkçe mesajı olduğu gibi. */
    if (/^Başvuru için profilinde/.test(error.message ?? '')) {
      throw new Error(`${error.message} Pencerede tamamlayıp yeniden dene.`);
    }
    fail('Başvuru gönderilemedi', error);
  }
  return toApplicationRecord(data);
}

/**
 * Başvuru için DEĞİŞMEZ CV kopyası çıkarır ve yeni yolu döndürür
 * (eski adıyla `cvBasvuruKopyasiCikar`).
 *
 * Öğrenci kendi dosyasını indirip yine kendi klasörüne yazıyor; iki adım
 * da kendi yetkisiyle. Depolama maliyeti başvuru başına bir PDF (en fazla
 * 5 MB) — veri bütünlüğünün karşılığı bu ve kabul edilebilir.
 */
export async function cvBasvuruKopyasiCikarIstemciyle(
  client: Istemci,
  userId: string,
  profilCvYolu: string
): Promise<string> {
  const { data, error } = await client.storage.from('cvs').download(profilCvYolu);
  if (error || !data) throw new Error('CV okunamadı.');

  const hedef = cvBasvuruYolu(userId);
  const { error: yazmaHatasi } = await client.storage
    .from('cvs')
    .upload(hedef, data, { contentType: CV_TURU });
  if (yazmaHatasi) throw new Error('CV başvuruya eklenemedi.');
  return hedef;
}

/** Paylaşım izni (eski adıyla `basvuruPaylasimIzni`); sunucunun yazdığı damgayı döndürür. */
export async function basvuruPaylasimIzniIstemciyle(
  client: Istemci,
  basvuruId: string,
  acik: boolean
): Promise<string | null> {
  const { data, error } = await client.rpc('basvuru_paylasim_izni' as never, {
    p_basvuru: basvuruId,
    p_acik: acik,
  } as never);
  if (error) fail('Paylaşım izni kaydedilemedi', error);
  return (data as unknown as string | null) ?? null;
}

export type BasvuruGirdisi = Omit<BasvuruKaydiGirdisi, 'cvSnapshotPath'> & {
  /** Profildeki CV yolu; varsa başvuru için ayrı kopyası çıkarılıyor. */
  profilCvYolu?: string | null;
  /** Öğrenci "paylaşımlarımı bu şirket görebilir" dediyse true. */
  paylasimIzni?: boolean;
};

export type BasvuruSonucu = {
  basvuru: ApplicationRecord;
  /** CV kopyası çıkarılamadı; başvuru yine gönderildi. */
  cvEklenemedi: boolean;
  /** Paylaşım izni yazılamadı; başvuru yine geçerli. */
  paylasimIzniKaydedilemedi: boolean;
};

/**
 * Başvuruyu gönderir. SIRA DEĞİŞMEZ:
 *
 *   1. CV KOPYASI BAŞVURUDAN ÖNCE ÇIKARILIYOR. Kopya çıkarılamazsa başvuru
 *      YİNE DE gönderiliyor: CV zorunlu değil ve öğrenciyi bir dosya hatası
 *      yüzünden ilandan mahrum bırakmak orantısız olurdu. Sessizce
 *      yutulmuyor — `cvEklenemedi` ile çağırana söyleniyor.
 *   2. BAŞVURU KAYDI. Hata (ör. "Bu ilana zaten başvurdunuz.") AYNEN
 *      fırlatılıyor; çağıran listeyi tazeleyip mesajı gösteriyor.
 *   3. PAYLAŞIM İZNİ BAŞVURUDAN SONRA, AYRI İSTEKLE (20261121010000). İzin
 *      kolonu yalnız `basvuru_paylasim_izni` ile yazılabiliyor (INSERT onu
 *      boşaltıyor). Başarısız olursa başvuru YİNE geçerli; sonuç
 *      `paylasimIzniKaydedilemedi` ile söyleniyor.
 */
export async function basvuruGonder(client: Istemci, girdi: BasvuruGirdisi): Promise<BasvuruSonucu> {
  const { profilCvYolu, paylasimIzni = false, ...kayit } = girdi;

  let cvSnapshotPath: string | null = null;
  let cvEklenemedi = false;
  if (profilCvYolu) {
    try {
      cvSnapshotPath = await cvBasvuruKopyasiCikarIstemciyle(client, kayit.studentId, profilCvYolu);
    } catch {
      cvEklenemedi = true;
    }
  }

  let created = await basvuruKaydiOlustur(client, { ...kayit, cvSnapshotPath });

  let paylasimIzniKaydedilemedi = false;
  if (paylasimIzni) {
    try {
      if (!created?.id) throw new Error('Başvuru kimliği dönmedi.');
      const izinAni = await basvuruPaylasimIzniIstemciyle(client, created.id, true);
      created = { ...created, paylasimIzniAt: izinAni ?? undefined };
    } catch {
      paylasimIzniKaydedilemedi = true;
    }
  }

  return { basvuru: created, cvEklenemedi, paylasimIzniKaydedilemedi };
}
