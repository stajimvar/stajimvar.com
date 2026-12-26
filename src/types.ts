export type SkillCategory =
  | 'hard_skills'
  | 'soft_skills'
  | 'languages'
  | 'Languages'
  | 'Frontend'
  | 'Backend'
  | 'Mobile'
  | 'Data/AI'
  | 'DevOps/Cloud'
  | 'UI/UX Design'
  | 'Cybersecurity'
  | 'Product & Agile'
  | 'Soft Skills'
  | 'General';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type HardSkillDomain =
  | 'Yazılım & Bilişim'
  | 'Tasarım & Görsel'
  | 'Mühendislik & Üretim'
  | 'İşletme, Pazarlama & Finans';

export interface StudentLanguage {
  id: string;
  language: string;
  level: string; // e.g. "B2"
  proficiencyText: string; // e.g. "B2 - Profesyonel Çalışma Yetkinliği / İleri"
  verified?: boolean;
}

export interface StudentSkill {
  name: string;
  level: SkillLevel;
  category: SkillCategory;
  domain?: HardSkillDomain;
  verified?: boolean; // verified through skill quiz/badge
  yearsOfExp?: number;
}

export interface StudentProject {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  githubUrl?: string;
  liveUrl?: string;
  /** İsteğe bağlı tarih (20261206010000). Boşsa CV'de tarih yazılmıyor. */
  startYear?: number | null;
  endYear?: number | null;
  ongoing?: boolean;
}

/** Eğitim düzeyi — veritabanındaki CHECK listesiyle birebir (20261206010000). */
export type EgitimDuzeyi = 'lise' | 'on_lisans' | 'lisans' | 'yuksek_lisans' | 'doktora';

/**
 * EK EĞİTİM — önceki okul, yüksek lisans, değişim programı…
 *
 * Birincil eğitim `StudentProfile.university/department` üzerinde kalıyor:
 * sitenin her yeri onu okuyor ve iki kaynak birbirinden ayrışırdı.
 */
export interface StudentEducation {
  id: string;
  school: string;
  department: string;
  level: EgitimDuzeyi | null;
  startYear: number | null;
  endYear: number | null;
  ongoing: boolean;
  gpa: number | null;
}

export interface StudentCertificate {
  id: string;
  name: string;
  issuer: string;
  issueYear: number | null;
  issueMonth: number | null;
  /** Doğrulama bağlantısı — yalnız http(s), sunucu da denetliyor. */
  url: string;
}

/**
 * CV ÇIKTISINDA GİZLENEBİLEN ALANLAR — profilden silinmiyor, yalnız
 * basılmıyor. Liste veritabanındaki CHECK ile birebir.
 */
export type CvGizliAlan = 'telefon' | 'eposta' | 'konum' | 'linkedin' | 'portfoy' | 'foto' | 'not' | 'ilgi';

/** Deneyimde çalışma türü — veritabanındaki CHECK listesiyle birebir. */
export type CalismaTuru = 'tam_zamanli' | 'yari_zamanli' | 'staj' | 'gonullu' | 'serbest' | 'donemlik';

/**
 * DENEYİM — iş, staj, yarı zamanlı çalışma ya da gönüllülük.
 *
 * Tür ayrı bir alan değil; pozisyonun kendisinde yazılıyor ("Tasarım
 * stajyeri", "Gönüllü eğitmen"). Ay 1–12. Devam eden deneyimin bitişi
 * yok; sunucu da aynı kuralı uyguluyor (20261205010000).
 */
export interface StudentExperience {
  id: string;
  position: string;
  organization: string;
  startYear: number;
  startMonth: number;
  endYear: number | null;
  endMonth: number | null;
  ongoing: boolean;
  description: string;
  /** İsteğe bağlı (20261206010000); boşsa CV'de yazılmıyor. */
  employmentType?: CalismaTuru | null;
}

export interface StudentPreferences {
  workType: 'Remote' | 'Hybrid' | 'On-site' | 'Any';
  cities: string[];
  type: 'Summer Mandatory' | 'Long-term' | 'Voluntary' | 'Part-time' | 'Any';
  mandatoryInsuranceProvidedByUni: boolean; // Üniversite SGK karşılıyor mu
  earliestStartDate: string;
  weeklyDaysAvailable: number; // e.g. 3, 4, 5
  minMonthlyStipend?: number; // TL
}

export interface StudentProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  university: string;
  faculty: string;
  department: string;
  /** Boş: öğrenci sınıfını henüz girmedi (uydurulmuyor). */
  gradeLevel: '1. Sınıf' | '2. Sınıf' | '3. Sınıf' | '4. Sınıf' | 'Yüksek Lisans / Mezun' | '';
  graduationYear: number;
  gpa: number;
  avatarUrl: string;
  bio: string;
  githubUsername?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  /*
    ARAYIŞ DURUMU — AÇIK SEÇİM, VARSAYILAN DEĞİL

    Öğrenci bunları kendisi açıyor ve açtığında profilinin doğrulanmış
    şirketlere görüneceğini bilerek açıyor; arayüz ne paylaşıldığını
    yazıyor. `isOpenToOffers` alanının aksine varsayılan KAPALI: o alan
    kayıtta açık geliyor ve bu yüzden bir rıza kanıtı değil.
  */
  isArayan?: boolean;
  stajArayan?: boolean;
  /*
    Staj ve iş tercihleri (20270310010000) — isteğe bağlı, yalnız ilgili
    arayış açıkken doğrulanmış şirketlere gidiyor. pref_* alanlarından
    AYRI: onlar staj ile işi ayırmıyor ve başka özellikler okuyor.
  */
  stajTuru?: string | null;
  stajBaslangic?: string | null;
  stajSuresi?: string | null;
  stajCalismaSekli?: string[];
  isTuru?: string[];
  isPozisyonlari?: string[];
  isBaslangic?: string | null;
  isCalismaSekli?: string[];
  /* Güncellik: son "hâlâ arıyorum" anı ve otomatik kapanma anı (yalnız sunucu yazar). */
  stajOnayAt?: string | null;
  isOnayAt?: string | null;
  stajOtomatikPasifAt?: string | null;
  isOtomatikPasifAt?: string | null;
  /*
    CV DOSYASININ DEPOLAMA YOLU — ADRES DEĞİL

    `cvs` kovası gizli; burada tutulan şey `{user_id}/profil/<uuid>.pdf`
    gibi bir YOL. Görüntülemek için lib/cv.ts kısa ömürlü imzalı adres
    üretiyor. Buraya public bir URL yazılırsa kova gizli olmaktan çıkar.
  */
  cvPath?: string;
  skills: StudentSkill[];
  softSkills?: string[];
  languages?: StudentLanguage[];
  targetRoles: string[];
  preferences: StudentPreferences;
  projects: StudentProject[];
  /** İsteğe bağlı; boş liste profili, CV'yi ve başvuruyu engellemiyor. */
  experiences?: StudentExperience[];
  earnedBadges: string[];
  interfaceLanguage?: string;
  contentLanguage?: string;
  homeCountry?: string;
  preferredJobCountries?: string[];
  /*
    İKAMET ŞEHRİ — `preferences.cities` DEĞİL

    `preferences.cities` (pref_cities) "çalışmak istediğim şehirler"
    demek; burası "oturduğum il". İkisini karıştırmak, "İstanbul'da staj
    arıyorum" diyen Konyalı öğrenciyi İstanbul şartlı bir bursta uygun
    göstermek olurdu — o yüzden pref_cities buraya ASLA kopyalanmıyor.

    İSTEĞE BAĞLI: boşken şehir boyutu "belirsiz" sayılıyor, "uygun değil"
    değil (firsat-degerlendirme.mjs → opportunityFit).

    Değer TR_CITIES sözlüğünden birebir geliyor; karşılaştırma da birebir
    eşitlik. Serbest metin girilmiyor çünkü Türkçe küçültme tuzağı var:
    'İstanbul'.toLowerCase() 'i̇stanbul' veriyor.
  */
  city?: string;
  /*
    CV ALANLARI (20261206010000) — hepsi isteğe bağlı; eski kayıtlarda yok.
  */
  /** Birincil eğitimin düzeyi (Ön lisans, Lisans…). */
  educationLevel?: EgitimDuzeyi | null;
  educationStartYear?: number | null;
  /** NULL = bilinmiyor; arayüz sınıf bilgisinden türetiyor. */
  educationOngoing?: boolean | null;
  /** Ek eğitimler; birincil eğitim yukarıdaki alanlarda. */
  educations?: StudentEducation[];
  certificates?: StudentCertificate[];
  interests?: string[];
  /** CV'de basılmayacak alanlar. */
  cvGizli?: CvGizliAlan[];
}

export interface CompanyAccount {
  id: string;
  name: string;
  logo: string;
  industry: string;
  size: string;
  location: string;
  description: string;
  websiteUrl?: string;
  rating: number;
  verified: boolean;
  recruiterName: string;
  recruiterEmail: string;
  recruiterRole: string;
  recruiterAvatar: string;
  plan?: 'Enterprise' | 'Startup' | 'Corporate' | 'Free';
  createdAt?: string;
}

export interface InternshipListing {
  id: string;
  companyId?: string;
  companyName: string;
  /** Şirket sayfası adresi için. Yeniden slug üretmek yazım farkı riski taşır. */
  companySlug?: string;
  companyLogo: string;
  /**
   * Kart kapak görseli. İSTEĞE BAĞLI: boşken kart tek sütun çiziliyor,
   * uydurma bir görsel konmuyor. Dekoratif — ilanın kaynağı ya da
   * doğrulanması hakkında bir iddia taşımıyor.
   */
  companyCover?: string;
  companyIndustry: string;
  companySize: string;
  companyLocation: string;
  companyDescription: string;
  companyRating: number;
  title: string;
  department: string;
  workType: 'Remote' | 'Hybrid' | 'On-site';
  city: string;
  countryCode?: string;
  originalLanguage?: string;
  /** Başvuruda sorulan 0–3 soru (şirket ilanı). */
  onElemeSorulari?: string[];
  internationalApplicants?: boolean;
  visaSponsorship?: boolean;
  /*
    STAJ TÜRÜ KABULÜ — ÜÇ DEĞER

      true  kaynakta açık kabul ifadesi
      false kaynakta açık RET ifadesi
      null  kaynak söylemiyor

    İKİSİ BİRBİRİNİ DIŞLAMIYOR: bir ilan hem zorunlu hem gönüllü staj
    kabul edebilir (ölçüldü: üretimde 122 ilanda ikisi de true).
    Önce `boolean` idi ve sütun `not null default true` olduğu için
    "bilinmiyor" ile "kabul ediyor" ayrılamıyordu (göç 20261005010000).
  */
  mandatoryStajAccepted: boolean | null;
  voluntaryStajAccepted: boolean | null;
  stipend: {
    /*
      UC DEGER, UC ANLAM
        true  kaynakta acik ucretli kaniti
        false kaynakta acik ucretsiz kaniti
        null  kaynak soylemiyor

      Onceden `boolean` idi ve veritabani varsayilani false oldugu
      icin "bilinmiyor" ile "ucretsiz" ayni degere dusuyordu.
      Ekranlar yalniz POZITIF bilgiyi basiyor; null hicbir yerde
      "Ucretsiz" diye gorunmuyor.
    */
    isPaid: boolean | null;
    amountText?: string; // e.g. "Asgari Ücret / Aylık Yemek & Yol"
  };
  duration: string; // e.g. "20 İş Günü (Yaz Stajı)", "3-6 Ay Uzun Dönem"
  term: 'Summer 2026' | 'Fall 2026' | 'Long-term 2026' | 'All Year';
  applicationDeadline: string;
  minGradeLevel: string; // e.g. "2. Sınıf ve üzeri"
  requiredSkills: string[];
  preferredSkills: string[];
  description: string;
  responsibilities: string[];
  perks: string[];
  applicantsCount: number;
  postedAt: string;
  /** Kaynağın en son doğrulandığı an; tarama ilanı yeniden gördükçe tazeleniyor. */
  /**
   * Başvuru sayfasının son BAŞARILI kontrolü (source_verified_at).
   * Ham kaydın yeniden görülmesi değil — kullanıcıya verilen söz bu.
   */
  lastSeenAt?: string;
  /** 'acik' | 'kapali' | 'erisilemedi'. Kapanan ilan listede görünmüyor. */
  sourceStatus?: string;

  /*
    NORMALİZE ALANLAR — HAM ALANLARIN YANINDA, YERİNE DEĞİL.

    `city` ham metin olarak duruyor ve hiç değişmiyor; `il` onun
    normalize edilmiş karşılığı. Ölçüldü (21 Eylül 2026): Türkiye'deki
    104 ilan 10 farklı ham şehir metni taşıyordu ama 7 gerçek il vardı
    — "İstanbul", "Istanbul", "Atasehir Istanbul" ve "Turkey -
    Istanbul" dört ayrı şehir gibi sayılıyordu.

    Kanıt yoksa NULL: uydurulmuş il ya da tür yok.
  */
  /** Normalize Türkiye ili (81 ilden biri). TR dışında ve kanıt yoksa yok. */
  il?: string;
  /** Ham metinde açıkça geçen ilçe; tahmin edilmiyor. */
  ilce?: string;
  /** true/false/bilinmiyor — şehir metnindeki "REMOTE" şehir sanılmıyor. */
  uzaktan?: boolean;
  /** staj | uzun_donem | trainee | mt | erken_kariyer. Yok = sınıflandırılmadı. */
  ilanTipi?: 'staj' | 'uzun_donem' | 'trainee' | 'mt' | 'erken_kariyer';
  /**
   * acik | belirsiz | erisilemedi — KAYNAĞIN doğrulanma durumu.
   * Gizleme ya da kaldırma kararı DEĞİL; kartta görünür etiket üretir.
   */
  kaynakDurumu?: 'acik' | 'belirsiz' | 'erisilemedi';
  /**
   * gecerli | kirik | dogrulanamadi — BAŞVURU BAĞLANTISININ teknik durumu.
   * Kaynağın güvenilirliği değil. Kırık bağlantı ilanı listeden ÇIKARMAZ.
   */
  applyUrlOk?: 'gecerli' | 'kirik' | 'dogrulanamadi';
  /** İçeriğin son anlamlı değişim anı; sitemap lastmod bundan üretiliyor. */
  contentUpdatedAt?: string;
  /**
   * İlanın alanları (`sectors.id`), en çok 2, birincil önce. Başlıktan ve
   * şirketin sektör metninden sunucuda türetiliyor (20261109010000).
   * Boş ya da yok: ilan alanını söylemiyor (elle kurulan ilan nesnelerinde
   * alan yok; tüketen taraf `?? []` ile okuyor).
   */
  alanIdleri?: string[];
  /** Yayın tarihi kaynağın kendi beyanından mı geliyor. */
  postedAtDogrulandi?: boolean;
  featured?: boolean;
  category?: 'general' | 'public_sector' | 'global';

  // --- Kaynak ve başvuru kanalı (0004 migrasyonu) ---

  /** İlan nereden geldi: dış kaynaktan toplandı / şirket girdi / editör ekledi. */
  origin: 'scraped' | 'internal' | 'manual';
  /**
   * Başvuru nasıl yapılır:
   * - `email_application`: StajımVar'da toplanır, doğrulanmış İK adresine iletilir
   * - `external`: kullanıcı resmî siteye yönlendirilir (Kariyer Kapısı vb.)
   * - `internal`: şirket üye, başvuru tamamen platform içinde
   */
  applicationMethod: 'email_application' | 'external' | 'internal';
  /** `external` yönteminde başvurunun yapılacağı resmî adres. */
  applyUrl?: string;
  /** İlanın kaynaktaki adresi — "kaynağı gör" bağlantısı için. */
  sourceUrl?: string;
  /**
   * StajımVar editörünün yazdığı özet ve bilgi kutusu (`ilan_ozetleri`).
   * Yalnız ilan sayfası sorgusu getiriyor; varsa ilan sayfası reklama açık.
   */
  editorOzeti?: {
    ozet: string;
    bolumler: string[] | null;
    ucret: string | null;
    zorunlu_staj: string | null;
    son_basvuru: string | null;
    rehber: string | null;
  };
  /**
   * Şirketin resmî kaynağında görünen ilan adı.
   *
   * `title` kullanıcıya gösterilen ad ve çevrilmiş olabilir; bu alan
   * kaynağın kendi başlığı ve çeviri onu değiştirmiyor. Şirketin
   * StajımVar'da kendi açtığı ilanlarda boş.
   */
  sourceTitle?: string;
  /**
   * Doğrulanmış başvuru kanalının kimliği. Kanalın kendisi (e-posta adresi)
   * istemciye hiç inmiyor — gönderim server-side yapılıyor.
   * Doluysa kanal doğrulanmıştır; veritabanı tetikleyicisi bunu garanti ediyor.
   */
  applicationChannelId?: string;
  insuranceNote?: string;
  /*
    SİGORTAYI SAĞLAYAN TARAF

    `undefined` = kaynak söylemiyor. 'yok' ile AYNI ŞEY DEĞİL: bilinmeyen
    sigortayı "sigortasız" göstermek, zorunlu staj arayan öğrenci için
    yanlış bilgi olurdu (göç 20261001010000).
  */
  insuranceProvider?: 'isveren' | 'universite' | 'aday' | 'yok';
}

export interface MatchBreakdown {
  coreSkillsMatchScore: number; // 0-100
  bonusSkillsScore: number; // 0-100
  locationScore: number; // 0-100
  availabilityScore: number; // 0-100
  overallScore: number; // 0-100
  matchedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedPreferredSkills: string[];
  missingPreferredSkills: string[];
  isEligibleForMandatory: boolean;
  isWorkTypeCompatible: boolean;
  /**
   * İlanda hiç beceri şartı yoksa uyum hesaplanamaz.
   * "Şart yok" ile "bütün şartları karşılıyor" aynı şey değildir —
   * bu ayrım yapılmazsa şartsız ilanlar listenin başına çıkar.
   * `false` olduğunda arayüz yüzde göstermemeli.
   */
  isScorable: boolean;
  verdict:
    | 'Excellent Match'
    | 'Great Match'
    | 'Good Potential'
    | 'Skill Gap Exists'
    | 'Insufficient Data';
  summaryInsight: string;
}

export interface ApplicationRecord {
  id: string;
  listingId: string;
  studentId: string;
  appliedAt: string;
  updatedAt?: string; // applications.updated_at — durum değiştikçe tetikleyici günceller
  /*
    applications.status_changed_at — YALNIZCA durum değiştiğinde
    damgalanıyor (stamp_application_status_change). `updated_at` her
    yazımda oynadığı için "süreç ilerledi" demenin doğru ölçüsü bu.
    Hiç durum değişmediyse NULL: uydurulmuyor.
  */
  statusChangedAt?: string;
  /*
    SADE AKIŞ TAKİBİ (20261202010000)

    `ilkGoruntulenmeAt`: şirketin aday ayrıntısını İLK kez başarıyla
    açtığı an. Liste görünümü ve ön yükleme sayılmıyor. NULL = kaydımız
    yok; "görüntülenmedi" demiyoruz çünkü bu alan eklenmeden önceki
    bakışlar ölçülmedi.
  */
  ilkGoruntulenmeAt?: string | null;
  /** İletişim paylaşımı onayı — öğrenci sonradan açıp kapatabiliyor. */
  contactShareConsentAt?: string | null;
  contactShareConsentVersion?: string | null;
  status:
    | 'submitted'
    | 'under_review'
    | 'technical_assessment'
    | 'interview_scheduled'
    | 'offer_extended'
    /* Öğrencinin kararı. Şirket bu iki değeri YAZAMIYOR — kapı
       public.teklife_yanit_ver işlevi. */
    | 'offer_accepted'
    | 'offer_declined'
    | 'rejected'
    | 'withdrawn';
  matchScore: number;
  /* Şirketin teklif metni. Genel nottan (companyFeedback) ayrı: teklifin
     şartları, öğrenci karar verirken üzerine yazılmamalı. */
  offerNote?: string;
  /* Teklif edilen başlangıç tarihi. Opsiyonel. */
  offerStartDate?: string;
  /*
    Gerçek teklifteki ücret metni. Serbest metin, çünkü ilandaki
    karşılığı da serbest metin. Boşsa ilandaki ücret geçerli.
  */
  offerCompensation?: string;
  /* GÖRÜŞME DAVETİ. Eski kayıtlarda hepsi boş olabilir. */
  interviewTime?: string;
  interviewType?: string;
  interviewLocation?: string;
  interviewNote?: string;
  /*
    Öğrencinin davete yanıtı: 'accepted' | 'declined' | tanımsız.
    Durumun kendisi değil, `interview_scheduled` durumunun içindeki
    olgu. Şirket bu alanı yazamıyor.
  */
  interviewResponse?: string;
  interviewRespondedAt?: string;
  coverLetter?: string;
  interviewDate?: string;
  /*
    interviewNotes KALDIRILDI. Sirketin dahili notu artik application_notes
    tablosunda; basvuru satirinda durdugu surece ogrenci kendi satirini
    okurken onu da goruyordu. Adaya gosterilecek metin company_feedback.
  */
  companyFeedback?: string;
  /*
    Öğrencinin bu başvurunun şirketine sosyal profil paylaşımlarını ve
    görsellerini gösterme izni (isteğe bağlı, geri alınabilir). Yoksa
    tanımsız: eski başvurular izinsiz.
  */
  paylasimIzniAt?: string;
  /* Başvurunun yolu: yalnız 'internal' başvuru şirkete iletiliyor. */
  applicationMethod?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  codeSnippet?: string;
  options: string[];
  /*
    correctIndex ve explanation ARTIK ISTEMCIYE GELMIYOR.

    Ikisi de sunucuda kaliyor: quiz_questions uzerinde bu iki sutun icin
    hicbir API rolune SELECT verilmedi. Puanlama submit_quiz_attempt
    fonksiyonunda yapiliyor ve dogru cevap yalnizca sonuc ekraninda,
    fonksiyonun donusunde geliyor.
  */
  correctIndex?: number;
  explanation?: string;
}

export type QuizGroup = 'hard_skills' | 'soft_skills' | 'languages';

export interface SkillQuiz {
  id: string;
  skillName: string;
  badgeName: string;
  badgeIcon: string;
  /*
    Yetenek Doğrulama sayfasının GRUP kimliği — veritabanındaki
    `skill_category` enum'u değil. İkisi karıştırıldığında sayfada hiç test
    görünmüyordu; çeviri mappers.ts içinde tek yerde yapılıyor.
  */
  category: QuizGroup;
  questions: QuizQuestion[];
}
