import { sendPasswordReset, sifreSorunu, signIn, signUpStudent, signUpCompany } from '../lib/auth';
import { UYGUNSUZ_AD_MESAJI, uygunsuzAdMi } from '../lib/uygunsuz-ad.mjs';
import { mevcutHesapMetni } from '../lib/kayit-mevcut-hesap.mjs';
import { ESLESME_RIZA_METNI } from '../lib/eslesme-riza.mjs';
import { OAuthDugmeleri } from './OAuthDugmeleri';
import React, { useState } from 'react';
import {
  X,
  LogIn,
  UserPlus,
  Mail,
  Lock,
  User,
  Building2,
  CheckCircle2,
  Sparkles,
  MapPin,
  Briefcase,
  Globe,
  Users,
  ShieldCheck,
  ChevronRight,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Logo } from './Logo';
import { ILAN_GONDERME_EPOSTASI, UYE_GIRISI_ACIK, UYELIK_YENILENIYOR, YENI_UYELIK_ACIK } from '../lib/acik-site.mjs';
import { useModalErisim } from '../lib/modal-erisim';
import { CompanyAccount } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  allCompanies: CompanyAccount[];
  activeCompanyId: string;
  onSelectCompany: (companyId: string) => void;
  onCreateCompany: (newCompany: CompanyAccount) => void;
  /**
   * Giriş/kayıt başarılı.
   *
   * `userId` de veriliyor: giriş sonrası nereye gidileceğini hesabın
   * şirket üyeliği belirliyor (company_members) ve çağıran o sorguyu
   * ancak kimlikle atabiliyor. Oturum `onAuthChange` ile biraz sonra
   * geliyor; yönlendirmeyi onu beklemek geciktiriyordu.
   */
  onSuccess: (
    role: 'student' | 'company' | 'admin',
    name: string,
    userId?: string,
    /**
     * Kayıtta seçilen niyet.
     *
     * "İşverenim" diyen kişinin sıradaki adımı şirketini sahiplenmek;
     * düğme de bunu söylüyor ("Devam Et — Şirketini Bul"). Niyet
     * verilmezse çağıran eski davranışını sürdürüyor.
     */
    niyet?: 'ogrenci' | 'isveren',
  ) => void;
  /** Şirket kaydı akışı hazır olana kadar kapalı. */
  allowCompanySignUp?: boolean;
  /**
   * Pencerenin KİME göründüğü.
   *
   * Arkadaki hesap ikisinde de aynı — tek kullanıcı sistemi. Değişen tek
   * şey metin. Ölçüldü: şirket sayfasındaki "Giriş yap" düğmesi "Öğrenci
   * Hesabınıza Giriş Yapın" başlıklı bir pencere açıyordu ve kayıt
   * tarafında "Öğrenci Hesabı Oluştur" yazıyordu. İşveren için bu, akışın
   * yanlış yerde olduğunu söyleyen bir işaret; güveni orada kaybediyor.
   */
  baglam?: 'ogrenci' | 'isveren';
  /** OAuth dönüşünde gidilecek site içi adres. */
  oauthDonusYolu?: string;
  /**
   * Dış başvuruya basan misafire neden üye olması gerektiği (lib/uyelik-notu).
   * Verilmezse pencere eskisi gibi.
   */
  uyelikNotu?: { baslik: string; aciklama: string; maddeler: string[] } | null;
  /** /isveren'e uygulama içi geçiş; verilmezse bağlantı olağan yolla açılıyor. */
  onIsverenSayfasi?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  allowCompanySignUp = false,
  baglam = 'ogrenci',
  oauthDonusYolu,
  uyelikNotu = null,
  onIsverenSayfasi,
  onClose,
  initialMode = 'login',
  allCompanies,
  activeCompanyId,
  onSelectCompany,
  onCreateCompany,
  onSuccess,
}) => {
  /*
    Üçüncü kip: şifre sıfırlama. Giriş ekranında "Şifremi unuttum" yoktu ve
    sendPasswordReset kodda dururken hiçbir yerden çağrılmıyordu — yani
    şifresini unutan kullanıcının hesabına dönme yolu yoktu.
  */
  const [mode, setMode] = useState<'login' | 'register' | 'sifirla'>(initialMode);
  /* Şifre alanları görünür/gizli. Yazarken hatayı görmek yazım hatasını önlüyor. */
  const [sifreGoster, setSifreGoster] = useState(false);

  /*
    Modal kapanınca bileşen ağaçta kalıyor; `useState(initialMode)` yalnızca
    ilk kurulumda çalıştığı için "Kayıt Ol" düğmesi, daha önce giriş sekmesi
    açılmışsa yine giriş sekmesini gösteriyordu. Her açılışta senkron.
  */
  React.useEffect(() => {
    if (isOpen) setMode(initialMode);
  }, [isOpen, initialMode]);
  const [role, setRole] = useState<'student' | 'company'>('student');

  /*
    KAYITTA NE İÇİN GELDİĞİ SORULUYOR (kullanıcı kararı, 23 Eylül 2026)

    Kayıt formunun hangi dili konuşacağını HANGİ KAPIDAN gelindiği
    belirliyordu: işveren sayfasından gelen "Yetkili adı soyadı" ve
    "Kurumsal e-posta" görüyor, ana sayfadan gelen öğrenci formunu
    görüyordu. Giriş tek kapıya indikten sonra bu bağlam görünmez bir
    şey hâline geldi — aynı pencerede "Kayıt Ol" sekmesine geçen kişi
    neye kaydolduğunu seçemiyordu.

    Artık açıkça soruluyor. Geldiği kapı seçimi ÖN İŞARETLİYOR (işveren
    sayfasından gelen "İşverenim" seçili başlıyor), ama değiştirilebilir.

    Hesap yine tek tip: seçim METNİ ve kayıttan sonra nereye
    gidileceğini belirliyor, veritabanındaki rolü değil. `role ===
    'company'` ayrı bir şey: o, henüz açılmamış olan gerçek şirket
    hesabı akışı.
  */
  const [kayitTuru, setKayitTuru] = useState<'ogrenci' | 'isveren'>(
    baglam === 'isveren' ? 'isveren' : 'ogrenci',
  );
  React.useEffect(() => {
    if (isOpen) setKayitTuru(baglam === 'isveren' ? 'isveren' : 'ogrenci');
  }, [isOpen, baglam]);

  /*
    Kurumsal dil: kayıtta SEÇİME, girişte geldiği kapıya bakıyor. Girişte
    form zaten aynı; değişen tek şey ayıracın yazısı.
  */
  const isverenBaglami =
    role !== 'company' && (mode === 'register' ? kayitTuru === 'isveren' : baglam === 'isveren');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  // Company Register Specific State
  const [companyName, setCompanyName] = useState('');
  const [companyIndustry, setCompanyIndustry] = useState('Yazılım & Bilişim');
  const [companySize, setCompanySize] = useState('50-250 Çalışan');
  const [companyLocation, setCompanyLocation] = useState('İstanbul (Maslak) / Hibrit');
  const [recruiterName, setRecruiterName] = useState('');
  const [recruiterRole, setRecruiterRole] = useState('Yetenek Kazanımı & İK Uzmanı');
  const [companyDesc, setCompanyDesc] = useState('');

  // Selected company during login
  const [selectedCompId, setSelectedCompId] = useState<string>(activeCompanyId || allCompanies[0]?.id || '');

  // Auth durumu
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  /*
    Pazarlama izni AYRI ve İSTEĞE BAĞLI. Önce kayıt olmanın önünde zorunlu ve
    genel bir "staj eşleştirmesine onay" kutusu vardı: hizmetin kendisi için
    verilen bilgiyle, isteğe bağlı bildirimleri tek kutuda topluyordu. Açık
    rıza "belirli bir konuya ilişkin" olmalı; artık aktarım rızası başvuru
    anında, o ilana özel alınıyor (ApplyDialog).
  */
  const [bildirimIzni, setBildirimIzni] = useState(false);

  /* Odak yönetimi, ESC, focus trap ve arka plan kilidi. */
  const kutuRef = useModalErisim<HTMLDivElement>(isOpen, onClose);

  if (!isOpen) return null;

  /*
    ÜYELİK KAPALI (30 Aralık 2026): form yerine durum. Giriş formu yalnız
    /yonetim adresinde açılıyor; yönetici oradan giriyor.
  */
  const yonetimde = window.location.pathname.startsWith('/yonetim');
  const kipKapali = mode === 'register' ? !YENI_UYELIK_ACIK : !UYE_GIRISI_ACIK && !yonetimde;
  if (kipKapali) {
    const isveren = baglam === 'isveren';
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
        <div
          ref={kutuRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-basligi"
          className="relative my-8 w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 text-center shadow-2xl sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            className="absolute right-4 top-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors hover:text-gray-900"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="mb-3 inline-block">
            <Logo size="md" />
          </div>
          <h3 id="auth-modal-basligi" className="text-xl font-black tracking-tight text-gray-900">
            {UYELIK_YENILENIYOR.baslik}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            {isveren ? UYELIK_YENILENIYOR.isveren : UYELIK_YENILENIYOR.ogrenci}
          </p>
          {isveren ? (
            <a
              href={`mailto:${ILAN_GONDERME_EPOSTASI}?subject=${encodeURIComponent('Staj ilanı')}`}
              className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
            >
              {ILAN_GONDERME_EPOSTASI}
            </a>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="mt-5 min-h-12 w-full cursor-pointer rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
            >
              İlanlara bakmaya devam et
            </button>
          )}
          {UYE_GIRISI_ACIK || yonetimde ? (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="mt-2 min-h-12 w-full cursor-pointer rounded-xl border border-gray-300 px-4 text-sm font-bold text-gray-700 hover:bg-gray-50"
            >
              Zaten üyeyim, giriş yap
            </button>
          ) : (
            !isveren && (
              <p className="mt-4 text-xs leading-relaxed text-gray-500">
                {UYELIK_YENILENIYOR.hesapTalebi}{' '}
                <a href={`mailto:${ILAN_GONDERME_EPOSTASI}`} className="font-semibold text-blue-700 hover:underline">
                  {ILAN_GONDERME_EPOSTASI}
                </a>
              </p>
            )
          )}
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setInfoMessage(null);
    setSubmitting(true);

    try {
      if (mode === 'sifirla') {
        await sendPasswordReset(email);
        /*
          E-postanın kayıtlı olup olmadığını SÖYLEMİYORUZ: "bu e-posta
          kayıtlı değil" cevabı, hangi adreslerin sistemde olduğunu
          dışarıdan sorgulanabilir hâle getiriyor.
        */
        setInfoMessage(
          'Bu adres kayıtlıysa şifre yenileme bağlantısını gönderdik. Gelen kutunu ve spam klasörünü kontrol et.'
        );
        return;
      }

      if (mode === 'register') {
        const sorun = sifreSorunu(password);
        if (sorun) {
          setAuthError(sorun);
          return;
        }
        /* Küfürlü ad (19 Aralık 2026); sunucu da aynı kuralla reddediyor. */
        if (uygunsuzAdMi(fullName)) {
          setAuthError(UYGUNSUZ_AD_MESAJI);
          return;
        }
      }

      if (mode === 'login') {
        const result = await signIn(email, password);
        onSuccess(result.role, result.displayName, result.userId);
        onClose();
        return;
      }

      if (role === 'student') {
        const result = await signUpStudent({
          email,
          password,
          fullName: fullName.trim(),
          marketingConsent: bildirimIzni,
          niyet: kayitTuru,
        });
        /*
          E-POSTA ZATEN KAYITLI (7 Kasım 2026): Supabase hata dönmüyor; yeni
          hesap açılmadı. "Hesabın oluşturuldu" demek, işveren hesabı açtığını
          sanan kişiyi eski öğrenci hesabına sokuyordu (ölçüldü). Durum
          açıkça söyleniyor; işveren bağlamında sahiplenme yolu da.
        */
        const mevcut = (result as any).mevcutHesap;
        if (mevcut === 'dogrulanmis') {
          setAuthError(mevcutHesapMetni(mevcut, kayitTuru === 'isveren'));
          return;
        }
        if (mevcut === 'dogrulanmamis') {
          setInfoMessage(mevcutHesapMetni(mevcut, kayitTuru === 'isveren'));
          return;
        }
        if ((result as any).needsEmailConfirmation) {
          setInfoMessage(
            'Hesabın oluşturuldu. Giriş yapabilmek için e-postana gönderdiğimiz doğrulama bağlantısına tıkla.'
          );
          return;
        }
        onSuccess('student', result.displayName, result.userId, kayitTuru);
        onClose();
        return;
      }

      const result = await signUpCompany({
        email,
        password,
        companyName: companyName.trim(),
        industry: companyIndustry,
        size: companySize,
        location: companyLocation,
        description: companyDesc.trim(),
        recruiterName: recruiterName.trim(),
        recruiterRole: recruiterRole.trim(),
        marketingConsent: bildirimIzni,
      });
      if ((result as any).needsEmailConfirmation) {
        setInfoMessage(
          'Şirket hesabın oluşturuldu. E-postana gönderilen doğrulama bağlantısına tıkladıktan sonra giriş yapabilirsin.'
        );
        return;
      }
      onSuccess('company', result.displayName);
      onClose();
    } catch (err: any) {
      setAuthError(err?.message ?? 'Beklenmeyen bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Eski demo akışı (referans için korundu, artık çağrılmıyor) ---
  const legacyDemoSubmit = () => {
    if (role === 'company') {
      if (mode === 'login') {
        const foundCompany = allCompanies.find((c) => c.id === selectedCompId) || allCompanies[0];
        if (foundCompany) {
          onSelectCompany(foundCompany.id);
          onSuccess('company', foundCompany.name);
        } else {
          onSuccess('company', 'Şirket Portalı');
        }
      } else {
        // Register new company
        const newCompany: CompanyAccount = {
          id: `company-${Date.now()}`,
          name: companyName.trim() || 'Yeni Teknoloji Şirketi',
          logo: 'https://images.unsplash.com/photo-1572021335469-31706a17aaef?w=120&auto=format&fit=crop&q=80',
          industry: companyIndustry,
          size: companySize,
          location: companyLocation,
          description: companyDesc.trim() || `${companyName} kurumsal şirketi stajyer ve genç yetenek yetiştirme programı.`,
          rating: 5.0,
          verified: true,
          recruiterName: recruiterName.trim() || 'İK Yöneticisi',
          recruiterEmail: email.trim() || 'ik@sirket.com',
          recruiterRole: recruiterRole.trim() || 'Talent Acquisition Partner',
          recruiterAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          plan: 'Corporate',
          createdAt: new Date().toISOString().split('T')[0],
        };
        onCreateCompany(newCompany);
        onSuccess('company', newCompany.name);
      }
    } else {
      // Student login / register
      const finalName = fullName.trim() || 'Ahmet Yılmaz';
      onSuccess('student', finalName);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200 overflow-y-auto">
      <div
        ref={kutuRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-basligi"
        className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-gray-200 shadow-2xl relative my-8 animate-in zoom-in-95 duration-200"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Pencereyi kapat"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:text-gray-900 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-6">
          <div className="inline-block mb-3">
            <Logo size="md" />
          </div>
          {/*
            GİRİŞTE TEK KAPI (kullanıcı kararı, 23 Eylül 2026)

            Giriş ekranı üç ayrı başlık gösteriyordu — "Öğrenci Hesabınıza
            Giriş Yapın", "İşveren girişi", "Şirket Hesabınıza Giriş
            Yapın" — oysa ARKADAKİ HESAP AYNI: tek kullanıcı sistemi,
            şirket erişimini `company_members` veriyor. Üç tabela, olmayan
            üç kapıyı işaret ediyordu: işveren hesabıyla öğrenci
            kapısından giren insan "yanlış yerdeyim" diye geri dönüyordu.

            Giriş artık herkes için aynı; nereye düşeceğini hesabın
            kendisi söylüyor (bkz. App.tsx → handleAuthSuccess).

            KAYIT AYNI KALDI: orada gerçekten iki farklı şey toplanıyor
            (öğrencide ad, şirkette kurum bilgileri ve İK kimliği).
          */}
          <h3 id="auth-modal-basligi" className="text-xl font-black text-gray-900 tracking-tight">
            {mode === 'login'
              ? 'StajımVar’a giriş yap'
              : role === 'company'
              ? 'Kurumsal Şirket Hesabı Oluşturun'
              : isverenBaglami
              ? 'İşveren hesabınızı oluşturun'
              : 'Öğrenci Hesabı Oluşturun'}
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            {mode === 'login'
              ? 'Tek giriş: hesabın şirkete bağlıysa işveren paneline, değilse öğrenci profiline gidiyorsun.'
              : role === 'company'
              ? 'Her şirketin kendine ait bağımsız yetenek havuzu, ilan yönetimi ve İK paneli bulunur.'
              : isverenBaglami
              ? 'Şirketinizi doğrulayın, ücretsiz ilan yayınlayın ve başvuruları tek panelden yönetin.'
              : /*
                  VAAT, GERÇEKLE AYNI OLMALI

                  Burada "tek tıkla başvurun" yazıyordu. Başvuru şu an
                  StajımVar üzerinden iletilmiyor; kullanıcı kurumun kendi
                  sayfasına gidiyor ve Hakkımızda sayfası da bunu açıkça
                  söylüyor. Kayıt ekranının söylediğiyle sitenin yaptığı
                  çelişince kaybedilen şey kayıt değil, güven oluyor.
                */
                'İlanları kaydet, başvurularını işaretleyip takip et, yeni fırsatlardan haberdar ol.'}
          </p>
        </div>

        {/*
          OAUTH SEKMELERİN ÜSTÜNDE

          İşveren yetkilisi kurumsal e-postasını zaten Google Workspace ya
          da Microsoft 365 üzerinden kullanıyor; yeni bir şifre uydurtmak
          huninin en kırılgan noktasına bir engel daha koymak demek.

          Şifre sıfırlama kipinde çizilmiyor: orada yapılacak tek iş
          e-posta yazmak ve sağlayıcı düğmesi kafa karıştırır.

          DİKKAT: bu düğmeler ŞİRKET DOĞRULAMASI DEĞİL. Kişinin o e-posta
          adresine sahip olduğunu kanıtlıyorlar, şirketi temsil ettiğini
          değil. İlan yayınlama ve aday erişimi sahiplenme onayına bağlı
          kalmaya devam ediyor.
        */}
        {uyelikNotu && mode !== 'sifirla' && (
          <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-left">
            <p className="text-sm font-bold text-blue-900">{uyelikNotu.baslik}</p>
            <p className="mt-1 text-xs leading-relaxed text-blue-900">{uyelikNotu.aciklama}</p>
            <ul className="mt-1.5 space-y-0.5 text-xs leading-relaxed text-blue-900">
              {uyelikNotu.maddeler.map((m) => (
                <li key={m} className="flex gap-1.5">
                  <span aria-hidden>•</span>
                  {m}
                </li>
              ))}
            </ul>
          </div>
        )}
        {mode !== 'sifirla' && (
          <div className="mb-4">
            <OAuthDugmeleri
              donusYolu={oauthDonusYolu}
              onHata={(mesaj) => setAuthError(mesaj || null)}
              ayiriciMetni={isverenBaglami ? 'veya kurumsal e-posta ile' : 'veya e-posta ile'}
            />
          </div>
        )}

        {/*
          ROL SEÇİCİ — ŞİRKET SEKMESİ KAPALI.

          Buradaki eski açıklama yanlıştı: "başvuru üzerine gönderilen
          doğrulama bağlantısı" diye bir akış yok. Gerçek akış şu:

            kayıt ol → /sirket/<slug> sayfasından sahiplenme talebi gönder
            → yönetici onaylar (approve_company_claim) → şirket portalı açılır

          Sebep güvenlik: rol kayıt sırasında istemciden gelseydi, kendini
          şirket ilan eden herkes teklife açık öğrenci profillerini okurdu.

          `allowCompanySignUp` hiçbir yerden true geçilmiyor ve geçilmemeli:
          arkasındaki signUpCompany() zaten ilk satırda hata fırlatıyor.
          Bayrağı açmak bozuk bir form göstermek olur.

          İşverenin gireceği kapı: /isveren/ilan-ver (IsverenGirisi.tsx).
        */}
        {allowCompanySignUp && (
        <div className="flex items-center gap-2 mb-4 bg-gray-100 p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => setRole('student')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              role === 'student'
                ?'bg-white text-blue-600 shadow-xs ring-1 ring-blue-500/20'
                :'text-gray-600 hover:text-gray-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Öğrenci / Aday</span>
          </button>
          <button
            type="button"
            onClick={() => setRole('company')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              role === 'company'
                ?'bg-white text-blue-600 shadow-xs ring-1 ring-blue-500/20'
                :'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Şirket / İK Portalı</span>
          </button>
        </div>
        )}

        {/*
          ŞİFRE SIFIRLAMA KİPİ

          Ayrı bir sekme değil: kullanıcı buraya "Şifremi unuttum"a basarak
          geliyor ve tek yapacağı şey e-postasını yazmak. Sekme yapmak,
          hiç kullanılmayacak üçüncü bir sekmeyi kalıcı olarak göstermek
          olurdu.
        */}
        {mode === 'sifirla' ? (
          <div className="mb-5 rounded-xl bg-blue-50 border border-blue-100 p-3">
            <p className="text-sm font-bold text-blue-900">Şifreni mi unuttun?</p>
            <p className="mt-0.5 text-xs text-blue-800 leading-relaxed">
              E-posta adresini yaz; yenileme bağlantısını gönderelim.
            </p>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthError(null);
                setInfoMessage(null);
              }}
              className="mt-2 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              &larr; Girişe dön
            </button>
          </div>
        ) : (
        <div className="flex border-b border-gray-200 mb-5">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 pb-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
              mode === 'login'
                ?'border-blue-600 text-blue-600 font-black'
                :'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{role === 'company' ? 'Şirket Hesabıyla Giriş' : 'Giriş Yap'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`flex-1 pb-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border-b-2 ${
              mode === 'register'
                ?'border-blue-600 text-blue-600 font-black'
                :'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{role === 'company' ? 'Yeni Şirket Kaydı' : 'Kayıt Ol'}</span>
          </button>
        </div>
        )}

        {/*
          İŞVERENE NE OLDUĞUNU SÖYLE

          Hesap kişisel kimlikle açılıyor ve şirket yetkisi ancak
          doğrulamadan sonra geliyor. Bunu söylemezsek işveren "ben şirket
          hesabı açtım" sanıp panelde aday göremeyince akışın bozuk
          olduğunu düşünüyor. Güvenlik modeli aynı kalıyor, değişen tek şey
          kullanıcının ne beklediği.
        */}
        {mode === 'register' && role !== 'company' && (
          <div className="mb-4" role="radiogroup" aria-label="Ne için hesap açıyorsun">
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['ogrenci', 'Öğrenciyim', 'Staj ve burs arıyorum'],
                  ['isveren', 'İşverenim', 'İlan vereceğim'],
                ] as const
              ).map(([deger, baslik, alt]) => {
                const secili = kayitTuru === deger;
                return (
                  <button
                    key={deger}
                    type="button"
                    role="radio"
                    aria-checked={secili}
                    onClick={() => setKayitTuru(deger)}
                    className={`cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                      secili
                        ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                        : 'border-gray-200 bg-white hover:bg-gray-50'
                    }`}
                  >
                    <span className="block text-sm font-bold text-gray-900">{baslik}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-gray-600">{alt}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isverenBaglami && mode === 'register' && (
          <p className="mb-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-relaxed text-blue-900">
            Hesabınız kişisel kimliğinizle oluşturulur. Aday erişimi, şirket doğrulamasından sonra
            etkinleşir.
          </p>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {/* Company Login Mode: Quick Select Company Account */}
          {role === 'company' && mode === 'login' && (
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-gray-700 mb-1.5">
                  Giriş Yapılacak Şirket Hesabı Seçin:
                </label>
                <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                  {allCompanies.map((comp) => {
                    const isSelected = selectedCompId === comp.id;
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => {
                          setSelectedCompId(comp.id);
                          setEmail(comp.recruiterEmail);
                        }}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ?'border-blue-500 bg-blue-50/70 text-blue-900 ring-1 ring-blue-500/20'
                            :'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <img
                          src={comp.logo}
                          alt={comp.name}
                          className="w-8 h-8 rounded-lg object-cover bg-white shadow-2xs shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-xs text-gray-900 truncate">
                              {comp.name}
                            </span>
                            {comp.verified && (
                              <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0"/>
                            )}
                          </div>
                          <span className="text-[10px] text-gray-500 block truncate">
                            {comp.recruiterName} ({comp.recruiterRole})
                          </span>
                        </div>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0"/>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="auth-email-sirket-giris" className="block font-bold text-gray-700 mb-1">
                  Kurumsal Yetkili E-posta
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email-sirket-giris"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email || (allCompanies.find((c) => c.id === selectedCompId)?.recruiterEmail ?? '')}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ik@sirketiniz.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  Şifre
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    /*
                      Buraya "demo1234" gömülüydü: form her açıldığında dolu
                      geliyordu ve kullanıcı kendi şifresini yazdığını
                      sanabiliyordu. Gerçek bir alan artık.
                    */
                    name="password"
                    type={sifreGoster ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Company Register Mode: Full Corporate Profile Setup */}
          {role === 'company' && mode === 'register' && (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              <div>
                <label htmlFor="auth-companyName" className="block font-bold text-gray-700 mb-1">
                  Şirket / Kurum Adı *
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-companyName"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Örn: Akbank Tech / Getir / ASELSAN"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="auth-companyIndustry" className="block font-bold text-gray-700 mb-1">
                    Sektör *
                  </label>
                  <select
                    id="auth-companyIndustry"
                    value={companyIndustry}
                    onChange={(e) => setCompanyIndustry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  >
                    <option value="Yazılım & Bilişim">Yazılım & Bilişim</option>
                    <option value="Fintech & Bankacılık">Fintech & Bankacılık</option>
                    <option value="E-Ticaret & Perakende">E-Ticaret & Perakende</option>
                    <option value="Savunma & Havacılık">Savunma & Havacılık</option>
                    <option value="Oyun Geliştirme (Gaming)">Oyun Geliştirme (Gaming)</option>
                    <option value="Otomotiv & Sanayi">Otomotiv & Sanayi</option>
                    <option value="Telekomünikasyon">Telekomünikasyon</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="auth-companySize" className="block font-bold text-gray-700 mb-1">
                    Şirket Ölçeği
                  </label>
                  <select
                    id="auth-companySize"
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  >
                    <option value="1-20 Çalışan (Startup)">1-20 (Startup)</option>
                    <option value="50-250 Çalışan">50-250 Çalışan</option>
                    <option value="500-1000 Çalışan">500-1000 Çalışan</option>
                    <option value="1000+ Çalışan (Enterprise)">1000+ (Kurumsal)</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="auth-companyLocation" className="block font-bold text-gray-700 mb-1">
                  Şirket Lokasyonu & Çalışma Modeli
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-companyLocation"
                    type="text"
                    value={companyLocation}
                    onChange={(e) => setCompanyLocation(e.target.value)}
                    placeholder="Örn: İstanbul (Levent) / Hibrit"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="auth-recruiterName" className="block font-bold text-gray-700 mb-1">
                    İK / Yetkili Ad Soyad *
                  </label>
                  <input
                    id="auth-recruiterName"
                    type="text"
                    required
                    value={recruiterName}
                    onChange={(e) => setRecruiterName(e.target.value)}
                    placeholder="Adınız Soyadınız"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="auth-recruiterRole" className="block font-bold text-gray-700 mb-1">
                    Yetkili Ünvanı
                  </label>
                  <input
                    id="auth-recruiterRole"
                    type="text"
                    value={recruiterRole}
                    onChange={(e) => setRecruiterRole(e.target.value)}
                    placeholder="Örn: İK Lideri"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-email-sirket-kayit" className="block font-bold text-gray-700 mb-1">
                  Kurumsal E-Posta *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email-sirket-kayit"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ik@sirketiniz.com"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password-sirket-kayit" className="block font-bold text-gray-700 mb-1">
                  Şifre Belirleyin *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password-sirket-kayit"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Student Form (Login / Register) */}
          {mode === 'sifirla' && (
            <div>
              <label htmlFor="auth-email-sifirla" className="block font-bold text-gray-700 mb-1">
                E-posta adresin
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email-sifirla"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isverenBaglami ? 'ad.soyad@sirket.com' : 'ad.soyad@ornek.com'}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          )}

          {role === 'student' && mode !== 'sifirla' && (
            <div className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-fullName" className="block font-bold text-gray-700 mb-1">
                    {isverenBaglami ? 'Yetkili adı soyadı *' : 'Ad Soyad *'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-fullName"
                    name="name"
                    autoComplete="name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Adınız Soyadınız"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email-ogrenci" className="block font-bold text-gray-700 mb-1">
                  {isverenBaglami ? 'Kurumsal e-posta' : 'Öğrenci / Kişisel E-Posta'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email-ogrenci"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isverenBaglami ? 'ad.soyad@sirket.com' : 'ad.soyad@ornek.com'}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password-ogrenci" className="block font-bold text-gray-700 mb-1">
                  Şifre
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password-ogrenci"
                    name="password"
                    type={sifreGoster ? 'text' : 'password'}
                    /*
                      Girişte current-password, kayıtta new-password: parola
                      yöneticisi ikisini ayırt edebilsin. Alanlar name ve
                      autocomplete taşımadığı sürece tarayıcı ne dolduruyor
                      ne de kaydediyordu.
                    */
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setSifreGoster((g) => !g)}
                    aria-label={sifreGoster ? 'Şifreyi gizle' : 'Şifreyi göster'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    {sifreGoster ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'register' && (
                  <p className="mt-1 text-[11px] text-gray-500">
                    En az 8 karakter, bir harf ve bir rakam.
                  </p>
                )}
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('sifirla');
                      setAuthError(null);
                      setInfoMessage(null);
                    }}
                    className="mt-1.5 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    Şifremi unuttum
                  </button>
                )}
              </div>
            </div>
          )}

          {/*
            Kayıt, hiçbir onay kutusuna bağlı değil. Aydınlatma metni bir
            BİLGİLENDİRME; okunması için kutu işaretletmek, verilmeyen bir
            rızayı kayda geçirmek olurdu. İletişim bilgisinin şirkete
            aktarılmasına açık rıza, başvuru sırasında ve o ilana özel
            alınıyor.
          */}
          {mode === 'register' && (
            <div className="space-y-2.5">
              <p className="text-[11px] leading-relaxed text-gray-500">
                {isverenBaglami ? (
                  <>
                    {/*
                      İŞVEREN TEMSİLCİSİNE UYGUN METİN

                      Buradaki cümle öğrenciye yazılmıştı: "verilerin staj
                      ilanlarını eşleştirebilmek için işlenir". İşveren
                      yetkilisi ilan eşleştirilmek için kayıt olmuyor;
                      şirketini sahiplenmek için oluyor. Yanlış hedefe
                      yazılmış bir aydınlatma metni, aydınlatmıyor.
                    */}
                    Hesap yetkili kişi adına açılıyor; ad, soyad ve kurumsal e-posta bilgin
                    şirket doğrulaması ve seninle iletişim için işleniyor. Ayrıntısı{' '}
                  </>
                ) : (
                  <>
                    Hesap oluşturduğunda kişisel verilerin, staj ilanlarını eşleştirebilmek
                    için işlenir. Ayrıntısı{' '}
                  </>
                )}
                <a
                  href="/kvkk-aydinlatma-metni"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-blue-600 hover:underline"
                >
                  aydınlatma metninde
                </a>
                .{' '}
                {isverenBaglami
                  ? 'Aday bilgilerine erişim, şirket doğrulaması tamamlanmadan açılmıyor.'
                  : 'Bilgilerin, sen başvuru sırasında ayrıca izin vermeden hiçbir şirketle paylaşılmaz; iletişim bilgilerin ise ancak bir teklifi kabul edersen açılır.'}{' '}
                Hesap açarak{' '}
                <a
                  href="/kullanim-kosullari"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-blue-600 hover:underline"
                >
                  kullanım koşullarını
                </a>{' '}
                kabul etmiş olursun.
              </p>

              {/*
                Bülten kutusu YALNIZCA öğrencide.

                İşveren yetkilisine "bölümüme uygun ilanları ve bursları
                almak istiyorum" diye sormak, onu aday sanmak demek. Kutu
                işverende hiç çizilmiyor ve izin de sorulmuyor.
              */}
              {!isverenBaglami && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50 border border-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bildirimIzni}
                    onChange={(e) => setBildirimIzni(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded accent-blue-600 shrink-0 cursor-pointer"
                  />
                  <span className="text-[11px] leading-relaxed text-gray-600">
                    {ESLESME_RIZA_METNI}.{' '}
                    <span className="text-gray-400">(isteğe bağlı)</span>
                  </span>
                </label>
              )}
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-[11px] font-medium text-red-700"
            >
              {authError}
            </div>
          )}

          {infoMessage && (
            <div
              role="status"
              className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-700"
            >
              {infoMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && (
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            )}
            {submitting ? (
              <span>Lütfen bekle...</span>
            ) : mode === 'sifirla' ? (
              <>
                <Mail className="w-4 h-4" />
                <span>Yenileme bağlantısı gönder</span>
              </>
            ) : mode === 'login' ? (
              <>
                <LogIn className="w-4 h-4" />
                <span>
                  {role === 'company'
                    ? `${allCompanies.find((c) => c.id === selectedCompId)?.name || 'Şirket'} Hesabına Giriş Yap`
                    : 'Giriş Yap'}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>
                  {role === 'company'
                    ? 'Şirket Hesabını Başlat'
                    : isverenBaglami
                    ? 'Devam Et — Şirketini Bul'
                    : 'Öğrenci Hesabı Oluştur'}
                </span>
              </>
            )}
          </button>
        </form>
        {/* Yalnız girişte: kayıtta "İşverenim" seçeneği aynı işi görüyor. */}
        {mode === 'login' && role !== 'company' && baglam === 'ogrenci' && (
          <a
            href="/isveren"
            onClick={(e) => {
              if (!onIsverenSayfasi || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              onIsverenSayfasi();
            }}
            className="mt-2 flex min-h-11 items-center justify-center gap-1 rounded-xl text-sm text-gray-600 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Şirket misin? <span className="font-semibold text-blue-700">İlan ver</span>
          </a>
        )}
      </div>
    </div>
  );
};
