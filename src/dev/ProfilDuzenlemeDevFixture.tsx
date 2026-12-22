import React from 'react';
import { ProfilDuzenleme } from '../components/ProfilDuzenleme';
import { FotografKimligi } from '../components/profil/FotografKimligi';
import { CvOnizleme } from '../components/CvPage';
import type { SkillQuiz, StudentProfile } from '../types';
import { ORNEK_OGRENCI } from './ornek-ogrenci';

/**
 * Profil düzenleme ekranının geliştirme fikstürü (10 Ekim 2026).
 *
 * Ekran giriş arkasında; burada GERÇEK `ProfilDuzenleme` sahte bir
 * öğrenciyle çiziliyor. Kayıt bellekte tutuluyor (300 ms gecikmeyle,
 * gerçek ağ gibi) ve yanında AYNI veriden üretilen CV önizlemesi duruyor:
 * profilde değişen bir şeyin CV'ye anında yansıdığı buradan görülüyor.
 *
 * `?hata=1` kaydı başarısız yapar — hata durumunun ekranını görmek için.
 * Üretim paketine girmiyor.
 */
/* Uygulamadaki fotoğraf parçasının dolu hâli (kamera + kaldır); sosyal sorgu yok. */
const OrnekKimlik: React.FC<{ ogrenci: StudentProfile; fotografKartiEk?: React.ReactNode }> = ({ ogrenci, fotografKartiEk }) => (
  <FotografKimligi ad={ogrenci.fullName} yol={null} yedekAdres={ogrenci.avatarUrl} onDegistir={() => undefined} ek={fotografKartiEk}>
    <button type="button" className="inline-flex min-h-11 items-center text-xs font-semibold text-gray-600 lg:min-h-6">
      Fotoğrafı kaldır
    </button>
  </FotografKimligi>
);

const kayitSayisiIstenen = Number(new URLSearchParams(window.location.search).get('kayit') ?? 0);

export const ProfilDuzenlemeDevFixture: React.FC = () => {
  const [ogrenci, setOgrenci] = React.useState<StudentProfile>(() =>
    /* `?dolu=1`: en uzun gerçek hâl — iki satıra inen ad, yüklü CV, düzeyi boş (kartı açık) tek okul. */
    new URLSearchParams(window.location.search).get('dolu') === '1'
      ? {
          ...ORNEK_OGRENCI,
          fullName: 'Abdurrahman Denizhan Karaca',
          cvPath: 'ornek/cv.pdf',
          /* `&kayit=N`: aynı kayıttan N tane. */
          ...(kayitSayisiIstenen > 0 && {
            experiences: Array.from({ length: kayitSayisiIstenen }, (_, i) => ({ ...ORNEK_OGRENCI.experiences![0], id: `e${i + 1}` })),
            projects: Array.from({ length: kayitSayisiIstenen }, (_, i) => ({ ...ORNEK_OGRENCI.projects![i % 2], id: `p${i + 1}` })),
          }),
          educationLevel: undefined,
          educationStartYear: null,
        }
      : ORNEK_OGRENCI,
  );
  const hataModu = new URLSearchParams(window.location.search).get('hata') === '1';
  /* `?tam=1`: önizleme yok, düzenleme ekranı uygulamadaki gibi tam genişlikte. */
  const tam = new URLSearchParams(window.location.search).get('tam') === '1';

  /* Kaç kez kayıt istendi: tek düğmenin tek istek attığını görmek için. */
  const kayitSayisi = React.useRef(0);
  const guncelle = async (yama: Partial<StudentProfile>) => {
    kayitSayisi.current += 1;
    await new Promise((r) => setTimeout(r, 300));
    if (hataModu) return false;
    setOgrenci((o) => ({ ...o, ...yama }));
    return true;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className={`mx-auto grid max-w-[1440px] gap-6 p-4 xl:px-10 ${tam ? '' : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'}`}>
        <div className="min-w-0 space-y-3" data-fikstur="duzenleme">
          <ProfilDuzenleme
            student={ogrenci}
            onUpdateProfile={guncelle}
            onGeri={() => undefined}
            onCvOlustur={() => undefined}
            fotografVar={Boolean(ogrenci.avatarUrl)}
            fotografKarti={<OrnekKimlik ogrenci={ogrenci} />}
            onHesabiSil={() => undefined}
            /* Bu iki bölüm uygulamada dışarıdan geliyor; menü satırları görünsün diye yer tutuyor. */
            quizzes={[{ id: 'q1', skillName: 'Örnek test', badgeName: 'badge-ornek', questions: [] } as unknown as SkillQuiz]}
            sosyalProfilDuzenleme={<p className="text-sm text-gray-600">Sosyal profil formu (fikstürde yok).</p>}
          />
        </div>
        <div className={`min-w-0 ${tam ? 'hidden' : ''}`} data-fikstur="onizleme">
          <div className="lg:sticky lg:top-4">
            <CvOnizleme student={ogrenci} etiket="CV önizlemesi" etkilesimsiz />
          </div>
        </div>
      </div>
      <pre id="dev-durum" className="sr-only">
        {JSON.stringify({
          kayitSayisi: kayitSayisi.current,
          ad: ogrenci.fullName,
          sehir: ogrenci.city,
          telefon: ogrenci.phone,
          hakkimda: ogrenci.bio,
          baglanti: [ogrenci.linkedinUrl, ogrenci.portfolioUrl],
          diller: ogrenci.languages,
          egitimler: ogrenci.educations,
          sertifikalar: ogrenci.certificates,
          ilgiler: ogrenci.interests,
          gizli: ogrenci.cvGizli,
          beceriler: ogrenci.softSkills,
          programlar: ogrenci.skills.map((s) => s.name),
          deneyimler: ogrenci.experiences,
          projeler: ogrenci.projects,
          egitim: {
            duzey: ogrenci.educationLevel,
            baslangic: ogrenci.educationStartYear,
            suruyor: ogrenci.educationOngoing,
            mezuniyet: ogrenci.graduationYear,
          },
        })}
      </pre>
    </div>
  );
};
