/**
 * Veritabanı satırları (snake_case) ile arayüz tipleri (camelCase) arasındaki tek çeviri noktası.
 *
 * Kural: bileşenlerin hiçbiri ham satır görmez. Sorgu fonksiyonları buradan geçirir.
 * Böylece şema değişince tek dosya güncellenir.
 */

import type { Enums, Tables, TablesUpdate } from '../database.types';
import type {
  QuizGroup,
  ApplicationRecord,
  CompanyAccount,
  InternshipListing,
  QuizQuestion,
  SkillCategory,
  SkillQuiz,
  StudentLanguage,
  StudentProfile,
  StudentExperience,
  StudentProject,
  StudentSkill,
  StudentEducation,
  StudentCertificate,
  EgitimDuzeyi,
  CalismaTuru,
  CvGizliAlan,
} from '../../types';
import { normalizeCountryCode, normalizeLanguageCode } from '../global-preferences.mjs';

/**
 * `SkillCategory` arayüz tipi, tasarımdan kalan eski küçük harfli değerleri de taşıyor
 * ('hard_skills', 'soft_skills', 'languages'). DB enum'unda bunlar yok — burada eşleniyor.
 */

/*
  DARALTICI — KÖR `as` DEĞİL.

  Kolonlar veritabanında `text`; TypeScript onları `string` görüyor ama
  arayüz tipi dar bir birlik. `as` ile zorlamak, beklenmedik bir değeri
  geçerli etikete çevirirdi: veritabanına bir gün 'kapali' yazılsa kart
  onu tanımadığı hâlde göstermeye çalışırdı.

  Burada tanınmayan değer `undefined` oluyor — yani etiket HİÇ
  çizilmiyor. Uydurma etiket göstermektense hiç göstermemek doğru.
  Veritabanı tarafında CHECK kısıtı zaten var; bu ikinci kapı.
*/
const ILAN_TIPLERI = ['staj', 'uzun_donem', 'trainee', 'mt', 'erken_kariyer'] as const;
const KAYNAK_DURUMLARI = ['acik', 'belirsiz', 'erisilemedi'] as const;
const URL_DURUMLARI = ['gecerli', 'kirik', 'dogrulanamadi'] as const;

function daralt<T extends string>(
  deger: string | null | undefined,
  izinli: readonly T[],
): T | undefined {
  return deger && (izinli as readonly string[]).includes(deger) ? (deger as T) : undefined;
}

export function toDbSkillCategory(category: SkillCategory): Enums<'skill_category'> {
  switch (category) {
    case 'hard_skills':
      return 'General';
    case 'soft_skills':
      return 'Soft Skills';
    case 'languages':
      return 'Languages';
    default:
      return category;
  }
}

/** Postgres `numeric` PostgREST'ten string gelebilir; sayıya zorla. */
const num = (v: number | string | null | undefined, fallback = 0): number => {
  if (v === null || v === undefined) return fallback;
  const n = typeof v === 'string' ? parseFloat(v) : v;
  return Number.isFinite(n) ? n : fallback;
};

// ---------------------------------------------------------------- İlanlar

/**
 * İlan sorgularında okunan kolonlar. `*` KULLANMA — `raw` gibi kolonlarda
 * istemcinin SELECT yetkisi yok, `*` sorgusu 401 döner.
 * Yeni kolon eklendiğinde hem buraya hem 0005 migrasyonundaki GRANT listesine ekle.
 */
/** Şemadaki check kısıtıyla aynı küme (göç 20261001010000). */
const SIGORTA_SAGLAYICILARI: Array<InternshipListing['insuranceProvider']> = [
  'isveren',
  'universite',
  'aday',
  'yok',
];

export const LISTING_COLUMNS = [
  'id',
  'company_id',
  'title',
  /*
    Şirketin resmî kaynağındaki ilan adı. `title` çevrilmiş olabilir;
    detay sayfası ikisi farklıysa orijinali de gösteriyor.
  */
  'source_title',
  'department',
  'work_type',
  'city',
  'country_code',
  'original_language',
  'on_eleme_sorulari',
  'international_applicants',
  'visa_sponsorship',
  'mandatory_staj_accepted',
  'voluntary_staj_accepted',
  'is_paid',
  'stipend_text',
  'duration',
  'term',
  'application_deadline',
  'min_grade_level',
  'required_skills',
  'preferred_skills',
  'description',
  'responsibilities',
  'perks',
  'category',
  'featured',
  'status',
  'applicants_count',
  'posted_at',
  'last_seen_at',
  'source_verified_at',
  'insurance_provider',
  'source_status',
  'created_at',
  'updated_at',
  'origin',
  'source_id',
  'source_url',
  'canonical_url',
  'apply_url',
  'application_method',
  'application_channel_id',
  'insurance_note',
  /*
    NORMALİZE ALANLAR — KATALOG DIŞINDAKİ YOLLARDA DA GEREKLİ

    Katalog RPC'si (v3) bunları zaten satır yüküyle gönderiyor, ama tek
    ilan çeken sorgular bu listeden besleniyor ve alanlar burada YOKTU.
    Sonuç: `/ilan/<slug>` sayfasında `kaynakDurumu` hep undefined kalıyor
    ve "Kaynak doğrulanamadı" etiketi hiç basılmıyordu. Ölçüldü — kartta
    etiketi görünen ilan, kendi sayfasında etiketsiz açılıyordu.

    Arama motorundan gelen kişi doğrudan o sayfaya düşüyor ve kartı hiç
    görmüyor; yani uyarıyı en çok görmesi gereken kişi görmüyordu.

    Altı sütunun da `anon` SELECT izni var (ölçüldü). Bu önemli: bu tablo
    izni sütun sütun veriyor ve izinsiz tek bir sütun sorgunun TAMAMINI
    42501 ile düşürürdü.
  */
  'il',
  'ilce',
  'uzaktan',
  'ilan_tipi',
  'kaynak_durumu',
  'apply_url_ok',
  'content_updated_at',
  /*
    İLANIN ALANLARI (20261109010000): sitenin 24 alanından en çok ikisi,
    başlıktan ve şirketin sektör metninden tetikleyiciyle türetiliyor.
    `anon` SELECT izni göçte verildi; izinsiz tek sütun bu sorgunun
    TAMAMINI 42501 ile düşürürdü (bkz. yukarıdaki not).
  */
  'alan_idleri',
].join(', ');

/** Yalnızca yukarıdaki kolonlar okunduğu için satır tipi de daraltılmış. */
type ReadableListingRow = Omit<
  Tables<'listings'>,
  | 'raw'
  | 'raw_listing_id'
  | 'source_listing_id'
  | 'content_hash'
  | 'first_seen_at'
  | 'imported_at'
  | 'deactivated_at'
  | 'deactivation_reason'
>;

export type ListingRowWithCompany = ReadableListingRow & {
  companies: Pick<
    Tables<'companies'>,
    | 'name' | 'slug' | 'logo_url' | 'cover_url' | 'industry' | 'size' | 'location' | 'description' | 'rating'
  > | null;
  /* Yalnız ilan sayfası sorgusu gömüyor (göç 20270331010000); listeler istemiyor. */
  ilan_ozetleri?: EditorOzetiSatiri | EditorOzetiSatiri[] | null;
};

/** `ilan_ozetleri` satırının ziyaretçiye açık sütunları. */
export type EditorOzetiSatiri = {
  ozet: string;
  bolumler: string[] | null;
  ucret: string | null;
  zorunlu_staj: string | null;
  son_basvuru: string | null;
  rehber: string | null;
};

export function toInternshipListing(row: ListingRowWithCompany): InternshipListing {
  const c = row.companies;
  return {
    id: row.id,
    companyId: row.company_id,
    companyName: c?.name ?? 'Bilinmeyen Şirket',
    companySlug: c?.slug ?? undefined,
    companyLogo: c?.logo_url ?? '',
    /* Kart kapağı: yalnız gerçek dosya varsa çiziliyor (bkz. InternshipCard). */
    companyCover: c?.cover_url ?? undefined,
    companyIndustry: c?.industry ?? '',
    companySize: c?.size ?? '',
    companyLocation: c?.location ?? '',
    companyDescription: c?.description ?? '',
    companyRating: num(c?.rating),
    title: row.title,
    sourceTitle: row.source_title ?? undefined,
    department: row.department ?? '',
    workType: row.work_type,
    city: row.city ?? '',
    countryCode: row.country_code ?? undefined,
    originalLanguage: row.original_language ?? undefined,
    /* Ön eleme soruları (20270105010000). */
    onElemeSorulari: Array.isArray((row as unknown as { on_eleme_sorulari?: unknown }).on_eleme_sorulari)
      ? ((row as unknown as { on_eleme_sorulari: string[] }).on_eleme_sorulari).filter(Boolean)
      : [],
    internationalApplicants: row.international_applicants ?? undefined,
    visaSponsorship: row.visa_sponsorship ?? undefined,
    /* `?? null` şart: `|| null` false'u da null yapar ve açık RET kaybolur. */
    mandatoryStajAccepted: row.mandatory_staj_accepted ?? null,
    voluntaryStajAccepted: row.voluntary_staj_accepted ?? null,
    stipend: {
      isPaid: row.is_paid,
      amountText: row.stipend_text ?? undefined,
    },
    duration: row.duration ?? '',
    term: row.term,
    applicationDeadline: row.application_deadline ?? '',
    minGradeLevel: row.min_grade_level ?? '',
    requiredSkills: row.required_skills,
    preferredSkills: row.preferred_skills,
    description: row.description ?? '',
    responsibilities: row.responsibilities,
    perks: row.perks,
    applicantsCount: row.applicants_count,
    /*
      YAYIN TARİHİ İŞVERENİN TARİHİ

      Önce `posted_at ?? created_at` yazıyordu; posted_at boş olduğu için
      pratikte SİTEYE EKLENME tarihi kullanılıyordu ve JobPosting verisine
      de o giriyordu. Ölçüldü: Alumil ilanının kaynaktaki gerçek tarihi
      2025-10-10, Çiçeksepeti'ninki 2022-01-25 — bizim yazdığımız tarih
      2026-08'di. Eski bir ilanı yeni göstermek hem kullanıcıyı hem arama
      motorunu yanıltıyor.

      posted_at artık kaynağın kendi JSON-LD'sinden geliyor
      (scripts/ilan-baglanti-kontrol.mjs). Boşsa created_at'e düşülüyor
      ama o durumda arayüz "yayın tarihi" demiyor, "eklenme" diyor.
    */
    postedAt: row.posted_at ?? row.created_at,
    /* Kaynaktan doğrulanmış yayın tarihi var mı — arayüz buna göre konuşuyor. */
    postedAtDogrulandi: Boolean(row.posted_at),
    /*
      İKİ FARKLI "SON KONTROL" VAR

      `last_seen_at` toplama hattının HAM KAYDI yeniden gördüğü an;
      `source_verified_at` ise BAŞVURU SAYFASININ çağrılıp çalıştığının
      doğrulandığı an. Ölçüldü: kapanmış üç ilanın last_seen_at'i bugündü
      ve kartta "Son kontrol: bugün" yazıyordu — kullanıcıya verilen söz
      ikincisiydi, gösterilen ise birincisi.

      Arayüz artık doğrulanmış olanı gösteriyor; yoksa hiç göstermiyor.
    */
    lastSeenAt: row.source_verified_at ?? undefined,
    /* 'acik' | 'kapali' | 'erisilemedi' — kaynak sağlığı. */
    sourceStatus: row.source_status ?? undefined,
    /*
      NORMALİZE ALANLAR.

      Katalog RPC'si v3 bunları satır yüküyle gönderiyor; v2
      göndermiyordu, bu yüzden arayüzün "kaynağı belirsiz" ya da
      "bağlantı kırık" etiketi göstermesi mümkün değildi.

      `?? undefined`: veritabanında NULL "kanıt yok" demek ve arayüzde
      de yokluk olarak görünmeli — boş dize ya da false değil.
    */
    il: row.il ?? undefined,
    ilce: row.ilce ?? undefined,
    uzaktan: row.uzaktan ?? undefined,
    ilanTipi: daralt(row.ilan_tipi, ILAN_TIPLERI),
    kaynakDurumu: daralt(row.kaynak_durumu, KAYNAK_DURUMLARI),
    applyUrlOk: daralt(row.apply_url_ok, URL_DURUMLARI),
    contentUpdatedAt: row.content_updated_at ?? undefined,
    /* Boş dizi = ilan alanını söylemiyor; bir alana ZORLANMADI. */
    alanIdleri: row.alan_idleri ?? [],
    featured: row.featured,
    category: row.category,
    origin: row.origin,
    applicationMethod: row.application_method,
    applyUrl: row.apply_url ?? undefined,
    sourceUrl: row.source_url ?? undefined,
    applicationChannelId: row.application_channel_id ?? undefined,
    insuranceNote: row.insurance_note ?? undefined,
    /*
      null = bilinmiyor; 'yok' ayrı bir değer.

      Sütun `text` + check kısıtı (göç 20261001010000), yani tip
      düzeyinde `string`. Tanınmayan bir değer `undefined`a düşüyor:
      veritabanına elle yazılmış bir yazım hatası arayüzde
      "bilinmiyor" olarak görünür, uydurma bir etiket olarak değil.
    */
    insuranceProvider: SIGORTA_SAGLAYICILARI.includes(
      row.insurance_provider as InternshipListing['insuranceProvider']
    )
      ? (row.insurance_provider as InternshipListing['insuranceProvider'])
      : undefined,
    /* StajımVar özeti (lib/ilan-editor-ozeti normalize ediyor). */
    editorOzeti: (Array.isArray(row.ilan_ozetleri) ? row.ilan_ozetleri[0] : row.ilan_ozetleri) ?? undefined,
  };
}

/** Arayüzden gelen ilanı INSERT gövdesine çevirir. id/sayaç/tarih alanları DB'ye bırakılır. */
export function toListingInsert(
  listing: InternshipListing,
  companyId: string,
  status: Tables<'listings'>['status'] = 'published'
) {
  return {
    company_id: companyId,
    title: listing.title,
    department: listing.department || null,
    work_type: listing.workType,
    city: listing.city || null,
    mandatory_staj_accepted: listing.mandatoryStajAccepted,
    voluntary_staj_accepted: listing.voluntaryStajAccepted,
    is_paid: listing.stipend.isPaid,
    stipend_text: listing.stipend.amountText || null,
    duration: listing.duration || null,
    term: listing.term,
    application_deadline: listing.applicationDeadline || null,
    min_grade_level: listing.minGradeLevel || null,
    required_skills: listing.requiredSkills,
    preferred_skills: listing.preferredSkills,
    description: listing.description || null,
    responsibilities: listing.responsibilities,
    perks: listing.perks,
    category: listing.category ?? 'general',
    /*
      `featured` BİLEREK GÖNDERİLMİYOR.

      Öne çıkarma platformun yerleştirme kararı, ilan sahibinin değil;
      20260906010000_ilan_kolon_yetkileri ile `authenticated` rolünün
      yazma yetkisi dışında bırakıldı. Burada gönderilseydi istek
      "permission denied for column" ile düşerdi — hem de gönderilen değer
      zaten kolonun varsayılanı olan false olduğu için hiçbir şey
      kazandırmadan. Kolon varsayılanından başlıyor.
    */
    status,
    origin: 'internal' as const,
    /*
      `application_method` BİLEREK GÖNDERİLMİYOR.

      Şirketin açtığı ilanda başvuru yolu artık seçim değil: kolon
      varsayılanı 'internal' ve `authenticated` rolünün o kolona yazma
      yetkisi yok (20260906020000_ilan_basvuru_yolu_sabit). Gönderilseydi
      istek "permission denied for column" ile düşerdi — hem de değeri
      varsayılanla aynı olduğu için hiçbir şey kazandırmadan.
    */
  };
}

// ---------------------------------------------------------------- Öğrenci

/** Öğrenci profili seçimi (web ve mobil ortak; satır tipi: StudentRowBundle). */
export const STUDENT_SELECT = `
  *,
  profiles ( full_name, email, phone, avatar_url, interface_language, content_language, home_country ),
  student_skills ( * ),
  student_languages ( * ),
  student_projects ( * ),
  student_experiences ( * ),
  student_educations ( * ),
  student_certificates ( * )
`;
/*
  `student_educations` ve `student_certificates` (20261206010000) yalnız
  SAHİBİNE açık. Bu seçim şirketin aday havuzunda da kullanılıyor; orada
  RLS boş dizi döndürüyor — hata değil, gizlilik.
*/

export type StudentRowBundle = Tables<'student_profiles'> & {
  profiles: Pick<Tables<'profiles'>, 'full_name' | 'email' | 'phone' | 'avatar_url' | 'interface_language' | 'content_language' | 'home_country'> | null;
  student_skills: Tables<'student_skills'>[];
  student_languages: Tables<'student_languages'>[];
  student_projects: Tables<'student_projects'>[];
  /* İsteğe bağlı: deneyimler sorguya eklenmeden önce yazılmış çağrılar da derlensin. */
  student_experiences?: Tables<'student_experiences'>[];
  /*
    ARAYIŞ SÜTUNLARI — ÜRETİLMİŞ TİPLER HENÜZ BİLMİYOR

    `database.types.ts` Supabase şemasından üretiliyor ve bu iki sütun
    yeni. Üretilmiş dosyayı elle düzenlemek, bir sonraki üretimde sessizce
    geri alınırdı; bu yüzden alanlar burada, İSTEĞE BAĞLI olarak
    bildiriliyor. Tipler yeniden üretildiğinde bu satırlar düşebilir.
  */
  is_arayan?: boolean | null;
  /* 20270310010000 — staj/iş tercihleri ve güncellik; aynı gerekçeyle burada. */
  staj_turu?: string | null;
  staj_baslangic?: string | null;
  staj_suresi?: string | null;
  staj_calisma_sekli?: string[] | null;
  is_turu?: string[] | null;
  is_pozisyonlari?: string[] | null;
  is_baslangic?: string | null;
  is_calisma_sekli?: string[] | null;
  staj_onay_at?: string | null;
  is_onay_at?: string | null;
  staj_otomatik_pasif_at?: string | null;
  is_otomatik_pasif_at?: string | null;
  staj_arayan?: boolean | null;
  /*
    CV ALANLARI (20261206010000) — aynı gerekçe: üretilmiş tipler henüz
    bilmiyor, isteğe bağlı bildiriliyor. Tablolar yeni, satır tipleri
    aşağıda elle yazıldı (EgitimSatiri, SertifikaSatiri).
  */
  education_level?: string | null;
  education_start_year?: number | null;
  education_ongoing?: boolean | null;
  interests?: string[] | null;
  cv_gizli?: string[] | null;
  student_educations?: EgitimSatiri[] | null;
  student_certificates?: SertifikaSatiri[] | null;
};

/** `student_educations` satırı (20261206010000). */
export interface EgitimSatiri {
  id: string;
  student_id: string;
  school: string;
  department: string | null;
  level: string | null;
  start_year: number | null;
  end_year: number | null;
  ongoing: boolean;
  gpa: number | string | null;
  sort_order: number;
  created_at: string;
}

/** `student_certificates` satırı (20261206010000). */
export interface SertifikaSatiri {
  id: string;
  student_id: string;
  name: string;
  issuer: string | null;
  issue_year: number | null;
  issue_month: number | null;
  url: string | null;
  sort_order: number;
  created_at: string;
}

const EGITIM_DUZEYLERI = ['lise', 'on_lisans', 'lisans', 'yuksek_lisans', 'doktora'] as const;
const CV_GIZLI_ALANLAR = ['telefon', 'eposta', 'konum', 'linkedin', 'portfoy', 'foto', 'not', 'ilgi'] as const;
const CALISMA_TURLERI = ['tam_zamanli', 'yari_zamanli', 'staj', 'gonullu', 'serbest', 'donemlik'] as const;

/* Bilinmeyen değer `null`/atılıyor: sunucuda CHECK var ama okuma tarafı da uydurmuyor. */
const egitimDuzeyi = (v: string | null | undefined): EgitimDuzeyi | null =>
  (EGITIM_DUZEYLERI as readonly string[]).includes(v ?? '') ? (v as EgitimDuzeyi) : null;
const calismaTuru = (v: string | null | undefined): CalismaTuru | null =>
  (CALISMA_TURLERI as readonly string[]).includes(v ?? '') ? (v as CalismaTuru) : null;

export function toStudentEducation(row: EgitimSatiri): StudentEducation {
  return {
    id: row.id,
    school: row.school,
    department: row.department ?? '',
    level: egitimDuzeyi(row.level),
    startYear: row.start_year,
    endYear: row.ongoing ? null : row.end_year,
    ongoing: row.ongoing,
    gpa: row.gpa == null ? null : Number(row.gpa),
  };
}

export function toStudentCertificate(row: SertifikaSatiri): StudentCertificate {
  return {
    id: row.id,
    name: row.name,
    issuer: row.issuer ?? '',
    issueYear: row.issue_year,
    issueMonth: row.issue_month,
    url: row.url ?? '',
  };
}

const sirala = <T extends { sort_order: number; created_at: string }>(satirlar: T[] | null | undefined) =>
  [...(satirlar ?? [])].sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at));

export function toStudentProfile(row: StudentRowBundle): StudentProfile {
  const p = row.profiles;
  return {
    id: row.id,
    fullName: p?.full_name ?? '',
    email: p?.email ?? '',
    phone: p?.phone ?? '',
    university: row.university ?? '',
    faculty: row.faculty ?? '',
    department: row.department ?? '',
    /* İkamet ili; NULL kalabilir. pref_cities ile karıştırma — o tercih. */
    city: row.city ?? '',
    /*
      grade_level boşsa BOŞ kalıyor (7 Kasım 2026). Önce en yaygın değere
      ('3. Sınıf') düşülüyordu: kayıtta sınıf sorulmadığı için her yeni
      hesap profilinde, CV'sinde ve şirketin gördüğü kartta girmediği bir
      sınıfla görünüyordu (ölçüldü: işveren niyetli yeni hesapta '3. Sınıf').
    */
    gradeLevel: row.grade_level ?? '',
    graduationYear: row.graduation_year ?? new Date().getFullYear() + 1,
    gpa: num(row.gpa),
    avatarUrl: p?.avatar_url ?? '',
    bio: row.bio ?? '',
    githubUsername: row.github_username ?? undefined,
    linkedinUrl: row.linkedin_url ?? undefined,
    portfolioUrl: row.portfolio_url ?? undefined,
    /* Varsayılan KAPALI: alan yoksa "arıyor" sayılmıyor. */
    isArayan: row.is_arayan ?? false,
    stajArayan: row.staj_arayan ?? false,
    /* 20270310010000: staj/iş tercihleri ve güncellik (hepsi isteğe bağlı). */
    stajTuru: row.staj_turu ?? null,
    stajBaslangic: row.staj_baslangic ?? null,
    stajSuresi: row.staj_suresi ?? null,
    stajCalismaSekli: row.staj_calisma_sekli ?? [],
    isTuru: row.is_turu ?? [],
    isPozisyonlari: row.is_pozisyonlari ?? [],
    isBaslangic: row.is_baslangic ?? null,
    isCalismaSekli: row.is_calisma_sekli ?? [],
    stajOnayAt: row.staj_onay_at ?? null,
    isOnayAt: row.is_onay_at ?? null,
    stajOtomatikPasifAt: row.staj_otomatik_pasif_at ?? null,
    isOtomatikPasifAt: row.is_otomatik_pasif_at ?? null,
    cvPath: row.cv_path ?? undefined,
    skills: (row.student_skills ?? []).map(toStudentSkill),
    softSkills: row.soft_skills,
    languages: (row.student_languages ?? []).map(toStudentLanguage),
    targetRoles: row.target_roles,
    preferences: {
      workType: row.pref_work_type,
      cities: row.pref_cities,
      type: row.pref_type,
      mandatoryInsuranceProvidedByUni: row.pref_uni_provides_insurance,
      earliestStartDate: row.pref_earliest_start ?? '',
      weeklyDaysAvailable: row.pref_weekly_days ?? 5,
      minMonthlyStipend: row.pref_min_stipend ?? undefined,
    },
    projects: (row.student_projects ?? []).map(toStudentProject),
    experiences: [...(row.student_experiences ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
      .map(toStudentExperience),
    earnedBadges: row.earned_badges,
    interfaceLanguage: p?.interface_language ?? undefined,
    contentLanguage: p?.content_language ?? undefined,
    homeCountry: p?.home_country ?? undefined,
    preferredJobCountries: row.preferred_job_countries ?? [],
    educationLevel: egitimDuzeyi(row.education_level),
    educationStartYear: row.education_start_year ?? null,
    educationOngoing: row.education_ongoing ?? null,
    educations: sirala(row.student_educations).map(toStudentEducation),
    certificates: sirala(row.student_certificates).map(toStudentCertificate),
    interests: row.interests ?? [],
    cvGizli: (row.cv_gizli ?? []).filter((a): a is CvGizliAlan =>
      (CV_GIZLI_ALANLAR as readonly string[]).includes(a),
    ),
  };
}

export function toStudentSkill(row: Tables<'student_skills'>): StudentSkill {
  return {
    name: row.name,
    level: row.level,
    category: row.category,
    domain: row.domain ?? undefined,
    verified: row.verified,
    yearsOfExp: row.years_of_exp ?? undefined,
  };
}

export function toStudentLanguage(row: Tables<'student_languages'>): StudentLanguage {
  return {
    id: row.id,
    language: row.language,
    level: row.level,
    proficiencyText: row.proficiency_text ?? row.level,
    verified: row.verified,
  };
}

export function toStudentExperience(row: Tables<'student_experiences'>): StudentExperience {
  return {
    id: row.id,
    position: row.position,
    organization: row.organization,
    startYear: row.start_year,
    startMonth: row.start_month,
    endYear: row.ongoing ? null : row.end_year,
    endMonth: row.ongoing ? null : row.end_month,
    ongoing: row.ongoing,
    description: row.description ?? '',
    employmentType: calismaTuru((row as { employment_type?: string | null }).employment_type),
  };
}

export function toStudentProject(row: Tables<'student_projects'>): StudentProject {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    techStack: row.tech_stack,
    githubUrl: row.github_url ?? undefined,
    liveUrl: row.live_url ?? undefined,
    /* 20261206010000 sütunları; üretilmiş tipler henüz bilmiyor. */
    startYear: (row as { start_year?: number | null }).start_year ?? null,
    endYear: (row as { end_year?: number | null }).end_year ?? null,
    ongoing: (row as { ongoing?: boolean | null }).ongoing ?? false,
  };
}

/**
 * StudentProfile yamasını iki ayrı UPDATE gövdesine böler:
 * kimlik alanları `profiles`'a, akademik/tercih alanları `student_profiles`'a gider.
 *
 * `role` bilerek dışarıda: RLS politikası zaten değişmesine izin vermiyor.
 */
export function splitStudentUpdate(patch: Partial<StudentProfile>) {
  const profilePatch: Partial<Tables<'profiles'>> = {};
  if (patch.fullName !== undefined) profilePatch.full_name = patch.fullName;
  if (patch.phone !== undefined) profilePatch.phone = patch.phone;
  if (patch.avatarUrl !== undefined) profilePatch.avatar_url = patch.avatarUrl;
  if (patch.interfaceLanguage !== undefined) {
    const value=patch.interfaceLanguage?normalizeLanguageCode(patch.interfaceLanguage):null;
    if(patch.interfaceLanguage&&!value)throw new Error('Geçersiz arayüz dili');
    profilePatch.interface_language=value;
  }
  if (patch.contentLanguage !== undefined) {
    const value=patch.contentLanguage?normalizeLanguageCode(patch.contentLanguage):null;
    if(patch.contentLanguage&&!value)throw new Error('Geçersiz içerik dili');
    profilePatch.content_language=value;
  }
  if (patch.homeCountry !== undefined) {
    const value=patch.homeCountry?normalizeCountryCode(patch.homeCountry):null;
    if(patch.homeCountry&&!value)throw new Error('Geçersiz ülke');
    profilePatch.home_country=value;
  }

  const studentPatch: Partial<Tables<'student_profiles'>> = {};
  if (patch.university !== undefined) studentPatch.university = patch.university;
  if (patch.faculty !== undefined) studentPatch.faculty = patch.faculty;
  if (patch.department !== undefined) studentPatch.department = patch.department;
  /*
    Boş dize NULL'a çevriliyor: kolondaki biçim kısıtı ('' reddediliyor,
    20260926130000_ogrenci_sehri) boş dizeyi kabul etmiyor ve "şehir yok"
    tek bir değerle anlatılmalı — cv_path'te olduğu gibi.
  */
  if (patch.city !== undefined) studentPatch.city = patch.city || null;
  if (patch.gradeLevel !== undefined) studentPatch.grade_level = patch.gradeLevel || null;
  if (patch.graduationYear !== undefined) studentPatch.graduation_year = patch.graduationYear;
  if (patch.gpa !== undefined) studentPatch.gpa = patch.gpa;
  if (patch.bio !== undefined) studentPatch.bio = patch.bio;
  if (patch.githubUsername !== undefined)
    studentPatch.github_username = patch.githubUsername || null;
  if (patch.linkedinUrl !== undefined) studentPatch.linkedin_url = patch.linkedinUrl || null;
  if (patch.portfolioUrl !== undefined) studentPatch.portfolio_url = patch.portfolioUrl || null;
  /* CV: boş dize DEĞİL null yazılıyor — "CV yok" tek bir değerle anlatılmalı. */
  if (patch.cvPath !== undefined) studentPatch.cv_path = patch.cvPath || null;
  if (patch.targetRoles !== undefined) studentPatch.target_roles = patch.targetRoles;
  if (patch.softSkills !== undefined) studentPatch.soft_skills = patch.softSkills;
  /*
    CV ALANLARI (20261206010000). Üretilmiş tip henüz bilmediği için yazım
    `ekYama`dan geçiyor; değerler sunucudaki CHECK'lerle aynı biçimde.
  */
  const ekYama = studentPatch as Record<string, unknown>;
  if (patch.educationLevel !== undefined) ekYama.education_level = patch.educationLevel || null;
  if (patch.educationStartYear !== undefined) ekYama.education_start_year = patch.educationStartYear || null;
  if (patch.educationOngoing !== undefined) ekYama.education_ongoing = patch.educationOngoing;
  if (patch.interests !== undefined) {
    /* Tekrar ve boşluk sunucuya gitmiyor; büyük/küçük harf farkı da tekrar sayılıyor. */
    const gorulen = new Set<string>();
    ekYama.interests = patch.interests
      .map((i) => i.trim())
      .filter((i) => {
        const anahtar = i.toLocaleLowerCase('tr-TR');
        if (!i || gorulen.has(anahtar)) return false;
        gorulen.add(anahtar);
        return true;
      })
      .slice(0, 20);
  }
  if (patch.cvGizli !== undefined) ekYama.cv_gizli = [...new Set(patch.cvGizli)];
  if (patch.preferredJobCountries !== undefined) {
    const values=patch.preferredJobCountries.map(value=>normalizeCountryCode(value));
    if(values.some(value=>!value)||new Set(values).size!==values.length)throw new Error('Geçersiz veya tekrarlanan ülke tercihi');
    studentPatch.preferred_job_countries=values as string[];
  }

  if (patch.preferences) {
    const pref = patch.preferences;
    if (pref.workType !== undefined) studentPatch.pref_work_type = pref.workType;
    if (pref.cities !== undefined) studentPatch.pref_cities = pref.cities;
    if (pref.type !== undefined) studentPatch.pref_type = pref.type;
    if (pref.mandatoryInsuranceProvidedByUni !== undefined)
      studentPatch.pref_uni_provides_insurance = pref.mandatoryInsuranceProvidedByUni;
    if (pref.earliestStartDate !== undefined)
      studentPatch.pref_earliest_start = pref.earliestStartDate || null;
    if (pref.weeklyDaysAvailable !== undefined)
      studentPatch.pref_weekly_days = pref.weeklyDaysAvailable;
    if (pref.minMonthlyStipend !== undefined)
      studentPatch.pref_min_stipend = pref.minMonthlyStipend ?? null;
  }

  return { profilePatch, studentPatch };
}

/*
  ÇOCUK TABLO SATIRLARI — toplu kayıt yükündeki biçim.

  `verified` HİÇBİR satırda gönderilmiyor: doğrulama yalnız testten gelir,
  öğrenci kendi becerisini ya da dilini onaylayamaz (RLS de reddediyor).
  `student_id` de gönderilmiyor: sunucu `auth.uid()` kullanıyor.
*/
const yetenekSatiri = (s: StudentProfile['skills'][number]) => ({
  name: s.name,
  level: s.level,
  category: toDbSkillCategory(s.category),
  domain: s.domain ?? null,
  years_of_exp: s.yearsOfExp ?? null,
});

const dilSatiri = (l: NonNullable<StudentProfile['languages']>[number]) => ({
  language: l.language,
  level: l.level,
  proficiency_text: l.proficiencyText || null,
});

const projeSatiri = (project: StudentProfile['projects'][number], index: number) => ({
  title: project.title,
  description: project.description || null,
  tech_stack: project.techStack ?? [],
  github_url: project.githubUrl || null,
  live_url: project.liveUrl || null,
  /* İsteğe bağlı tarih (20261206010000); süren projenin bitişi yok. */
  start_year: project.startYear || null,
  end_year: project.ongoing ? null : project.endYear || null,
  ongoing: Boolean(project.ongoing),
  sort_order: index,
});

/*
  Deneyimler: sunucu tarih sırasını ve 30 üst sınırını kendisi denetliyor
  (20261205010000); arayüz aynı kuralları kaydetmeden önce gösteriyor ki
  kullanıcı sunucu hatasıyla karşılaşmasın.
*/
const deneyimSatiri = (d: NonNullable<StudentProfile['experiences']>[number], index: number) => ({
  position: d.position.trim(),
  organization: d.organization.trim(),
  start_year: d.startYear,
  start_month: d.startMonth,
  end_year: d.ongoing ? null : d.endYear,
  end_month: d.ongoing ? null : d.endMonth,
  ongoing: d.ongoing,
  description: d.description.trim() || null,
  employment_type: d.employmentType || null,
  sort_order: index,
});

const egitimSatiri = (e: NonNullable<StudentProfile['educations']>[number], index: number) => ({
  school: e.school.trim(),
  department: e.department.trim() || null,
  level: e.level || null,
  start_year: e.startYear || null,
  end_year: e.ongoing ? null : e.endYear || null,
  ongoing: e.ongoing,
  gpa: e.gpa ?? null,
  sort_order: index,
});

const sertifikaSatiri = (c: NonNullable<StudentProfile['certificates']>[number], index: number) => ({
  name: c.name.trim(),
  issuer: c.issuer.trim() || null,
  issue_year: c.issueYear || null,
  issue_month: c.issueYear ? c.issueMonth || null : null,
  url: c.url.trim() || null,
  sort_order: index,
});

/**
 * Profil yamasını toplu kayıt yüküne çevirir. Yamada olmayan bölüm
 * yükte de yok: sunucu ona dokunmuyor.
 */
export function profilKayitYuku(patch: Partial<StudentProfile>): Record<string, unknown> {
  const { profilePatch, studentPatch } = splitStudentUpdate(patch);
  const yuk: Record<string, unknown> = {};
  if (Object.keys(profilePatch).length > 0) yuk.profil = profilePatch;
  if (Object.keys(studentPatch).length > 0) yuk.ogrenci = studentPatch;
  if (patch.skills) yuk.yetenekler = patch.skills.map(yetenekSatiri);
  if (patch.languages) yuk.diller = patch.languages.map(dilSatiri);
  if (patch.projects) yuk.projeler = patch.projects.map(projeSatiri);
  if (patch.experiences) yuk.deneyimler = patch.experiences.map(deneyimSatiri);
  if (patch.educations) yuk.egitimler = patch.educations.map(egitimSatiri);
  if (patch.certificates) yuk.sertifikalar = patch.certificates.map(sertifikaSatiri);
  return yuk;
}

// ---------------------------------------------------------------- Şirket

/* Yalnız COMPANY_SELECT'in istediği sütunlar; özel sütunlar (hr_email, vkn…) tipte de yok. */
export type CompanyRowWithMembers = Pick<
  Tables<'companies'>,
  | 'id'
  | 'name'
  | 'slug'
  | 'logo_url'
  | 'cover_url'
  | 'industry'
  | 'size'
  | 'location'
  | 'description'
  | 'website_url'
  | 'rating'
  | 'verified'
  | 'plan'
  | 'created_at'
> & {
  company_members: Array<
    Pick<Tables<'company_members'>, 'recruiter_role' | 'is_owner'> & {
      profiles: Pick<Tables<'profiles'>, 'full_name' | 'email' | 'avatar_url'> | null;
    }
  >;
};

export function toCompanyAccount(row: CompanyRowWithMembers): CompanyAccount {
  const members = row.company_members ?? [];
  const owner = members.find((m) => m.is_owner) ?? members[0];
  return {
    id: row.id,
    name: row.name,
    logo: row.logo_url ?? '',
    industry: row.industry ?? '',
    size: row.size ?? '',
    location: row.location ?? '',
    description: row.description ?? '',
    websiteUrl: row.website_url ?? undefined,
    rating: num(row.rating),
    verified: row.verified,
    recruiterName: owner?.profiles?.full_name ?? '',
    recruiterEmail: owner?.profiles?.email ?? '',
    recruiterRole: owner?.recruiter_role ?? 'Recruiter',
    recruiterAvatar: owner?.profiles?.avatar_url ?? '',
    plan: row.plan,
    createdAt: row.created_at,
  };
}

/**
 * Şirket profili yaması. `verified` ve `rating` bilerek yok —
 * RLS politikası şirketin kendi doğrulama durumunu değiştirmesine izin vermiyor.
 */
export function toCompanyUpdate(patch: Partial<CompanyAccount>) {
  const out: TablesUpdate<'companies'> = {};
  if (patch.name !== undefined) out.name = patch.name;
  if (patch.logo !== undefined) out.logo_url = patch.logo || null;
  if (patch.industry !== undefined) out.industry = patch.industry || null;
  if (patch.size !== undefined) out.size = patch.size || null;
  if (patch.location !== undefined) out.location = patch.location || null;
  if (patch.description !== undefined) out.description = patch.description || null;
  if (patch.websiteUrl !== undefined) out.website_url = patch.websiteUrl || null;
  return out;
}

// ---------------------------------------------------------------- Başvurular

export function toApplicationRecord(row: Tables<'applications'>): ApplicationRecord {
  return {
    /* Sade akış takibi: ilk görüntülenme ve paylaşımın kapsamı. */
    ilkGoruntulenmeAt: (row as Record<string, unknown>).ilk_goruntulenme_at as string | null ?? null,
    contactShareConsentAt: row.contact_share_consent_at ?? null,
    contactShareConsentVersion: (row as Record<string, unknown>).contact_share_consent_version as string | null ?? null,
    id: row.id,
    listingId: row.listing_id,
    studentId: row.student_id,
    appliedAt: row.applied_at,
    updatedAt: row.updated_at,
    statusChangedAt: row.status_changed_at ?? undefined,
    status: row.status,
    matchScore: row.match_score ?? 0,
    coverLetter: row.cover_letter ?? undefined,
    interviewDate: row.interview_date ?? undefined,
    interviewTime: row.interview_time ?? undefined,
    interviewType: row.interview_type ?? undefined,
    interviewLocation: row.interview_location ?? undefined,
    interviewNote: row.interview_note ?? undefined,
    interviewResponse: row.interview_response ?? undefined,
    interviewRespondedAt: row.interview_responded_at ?? undefined,
    offerNote: row.offer_note ?? undefined,
    offerCompensation: row.offer_compensation ?? undefined,
    offerStartDate: row.offer_start_date ?? undefined,
    companyFeedback: row.company_feedback ?? undefined,
    /*
      Paylaşım izni (20261121010000). Üretilmiş tipler henüz kolonu
      tanımıyor; satırdan doğrudan okunuyor.
    */
    paylasimIzniAt: ((row as unknown as { paylasim_izni_at?: string | null }).paylasim_izni_at) ?? undefined,
    applicationMethod: (row as unknown as { application_method?: string }).application_method ?? undefined,
  };
}

// ---------------------------------------------------------------- Quizler

export type QuizRowWithQuestions = Tables<'quizzes'> & {
  quiz_questions_public: Array<Tables<'quiz_questions_public'>>;
};

/**
 * DİKKAT: `correctIndex` istemciye hiç gelmiyor — `quiz_questions_public` view'ında o kolon yok.
 * Arayüz tipi alanı zorunlu tuttuğu için -1 konuyor; puanlama sunucuda yapılmalı.
 */
/** skill_category enum -> Yetenek Doğrulama sayfasının grup kimlikleri. */
const KATEGORI_GRUBU: Record<string, QuizGroup> = {
  'Soft Skills': 'soft_skills',
  Languages: 'languages',
};

export function toSkillQuiz(row: QuizRowWithQuestions): SkillQuiz {
  const questions: QuizQuestion[] = (row.quiz_questions_public ?? [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((q) => ({
      id: q.id ?? '',
      question: q.question ?? '',
      codeSnippet: q.code_snippet ?? undefined,
      options: q.options ?? [],
      /*
        Dogru cevap ve aciklama istemciye HIC gelmiyor: quiz_questions
        uzerinde bu iki sutun icin API rollerine SELECT verilmedi.
        Alanlar tipte istege bagli, burada da doldurulmuyor.
      */
    }));

  return {
    id: row.id,
    skillName: row.skill_name,
    badgeName: row.badge_name,
    badgeIcon: row.badge_icon ?? '🏅',
    /*
      Veritabanindaki skill_category enum'u ile arayuzun gruplama kimlikleri
      ayni degil: enum 'General' / 'Soft Skills' / 'Languages' tutuyor,
      Yetenek Dogrulama sayfasi 'hard_skills' / 'soft_skills' / 'languages'
      bekliyor. Testleri veritabanina tasirken bu esleme atlanmisti ve
      SAYFADA HIC TEST GORUNMUYORDU -- 12 test vardi, uc grup da "0 test"
      diyordu. Ceviri tek yerde, burada.
    */
    category: KATEGORI_GRUBU[row.category] ?? 'hard_skills',
    questions,
  };
}
