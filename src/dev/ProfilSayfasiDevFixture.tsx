import React from 'react';
import { StudentProfileView } from '../components/StudentProfileView';
import { SosyalProfilSayfasi, type PortfolyoSatiri } from '../components/sosyal/SosyalProfilSayfasi';
import { supabase } from '../lib/supabase';
import type { StudentProfile } from '../types';
import { ORNEK_OGRENCI } from './ornek-ogrenci';
import { BEN, BOS, UZUN } from './profil-sayfasi-sahte-sunucu';

/**
 * PROFİL SAYFASI FİKSTÜRÜ (23 Aralık 2026) — `/cv` ve `/profil/<ad>`.
 *
 * İkisi de oturum arkasında; burada GERÇEK bileşenler sahte sunucu
 * cevaplarıyla çiziliyor. `?ziyaretci=1` başkasının profili, `?uzun=1`
 * uzun ad ve okul, `?bos=1` boş profil, `?rozet=0` rozetsiz, `?kapak=1`
 * kapaklı. Üretim paketine girmiyor.
 */
supabase.auth.getSession = (async () => ({ data: { session: { user: { id: BEN } } }, error: null })) as never;
supabase.auth.getUser = (async () => ({ data: { user: { id: BEN } }, error: null })) as never;

const OGRENCI: StudentProfile = {
  ...ORNEK_OGRENCI,
  id: BEN,
  fullName: UZUN ? 'Abdurrahman Denizhan Karacaoğlu Yıldırım' : ORNEK_OGRENCI.fullName,
  stajArayan: !BOS,
  isArayan: !BOS,
  stajOnayAt: new Date().toISOString(),
  isOnayAt: new Date().toISOString(),
  ...(UZUN && { university: 'Ankara Hacı Bayram Veli Üniversitesi Güzel Sanatlar ve Tasarım Fakültesi' }),
  ...(BOS && { university: '', department: '', gradeLevel: '' as const, city: '', avatarUrl: '' }),
};

const git = () => undefined;

export const ProfilSayfasiDevFixture: React.FC = () => {
  const [avatar, setAvatar] = React.useState<string | null | undefined>(undefined);
  const [satir, setSatir] = React.useState<PortfolyoSatiri | null | undefined>(undefined);
  const ziyaretci = new URLSearchParams(window.location.search).get('ziyaretci') === '1';
  return (
    <div className="min-h-screen bg-white sm:bg-[#F9FAFB]">
      {/* Üst çubuk ve alt menü yalnız yer tutuyor: ölçülen y değerleri uygulamadakine yakın olsun. */}
      <div aria-hidden className="h-15 border-b border-gray-200 bg-white" />
      {ziyaretci ? (
        <SosyalProfilSayfasi rotaKullaniciAdi="ornekogrenci" kullaniciId={BEN} oturumHazir onNavigate={git} />
      ) : (
        <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-0 sm:px-6 sm:pt-3 lg:px-8 xl:px-10">
          <StudentProfileView
            student={OGRENCI}
            onUpdateProfile={git}
            onOpenQuiz={git}
            onOpenCv={git}
            sosyalAvatarYolu={avatar}
            sosyalPortfolyoSatiri={satir}
            sosyalPortfolyo={
              <SosyalProfilSayfasi
                gomulu
                rotaKullaniciAdi={null}
                kullaniciId={BEN}
                oturumHazir
                onNavigate={git}
                onAvatarYolu={setAvatar}
                onPortfolyoSatiri={setSatir}
              />
            }
          />
        </main>
      )}
      <div aria-hidden data-fikstur="alt-menu" className="fixed inset-x-0 bottom-0 h-16 border-t border-gray-200 bg-white lg:hidden" />
    </div>
  );
};
