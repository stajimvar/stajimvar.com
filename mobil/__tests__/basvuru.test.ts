/**
 * Gerçek başvuru (mobil B4-4d): web'in basvuruGonder'i doğru girdiyle
 * çağrılır; hazırlık okuması profil şartını web'le aynı kurar. Sahte
 * istemci; ağ yok, yazma yok.
 */
import { basvuruGonder, KVKK_VERSION } from '../src/ortak/ortak';
import { basvuruHazirligi, basvuruyuGonder } from '../src/veri/basvuru';

jest.mock('expo-secure-store', () => ({}));
jest.mock('../src/ortak/ortak', () => ({ ...jest.requireActual('../src/ortak/ortak'), basvuruGonder: jest.fn() }));
const gonder = basvuruGonder as jest.Mock;

const profil = {
  id: 'u1', fullName: 'Ada Test', university: 'ODTÜ', department: 'Bilgisayar', avatarUrl: '',
  cvPath: 'u1/profil/cv.pdf', skills: [], languages: [], preferences: { cities: [] },
} as never;
const ilan = { id: 'l1', title: 'Stajyer', companyName: 'Örnek', applicationMethod: 'internal', applicationChannelId: undefined, requiredSkills: [], bonusSkills: [] } as never;

beforeEach(() => gonder.mockReset());

test('gönderim web\'in basvuruGonder\'iyle: KVKK sürümü, profil kopyası, mobil kaynak, kendi klasöründeki CV', async () => {
  gonder.mockResolvedValue({ basvuru: { id: 'b1' }, cvEklenemedi: false, paylasimIzniKaydedilemedi: false });
  const cevaplar = [{ soru: 'Neden?', cevap: 'Çünkü' }];
  await basvuruyuGonder({ ilan, profil, riza: true, paylasimIzni: true, cevaplar }, {} as never);
  const girdi = gonder.mock.calls[0][1];
  expect(girdi).toMatchObject({
    listingId: 'l1', studentId: 'u1', applicationMethod: 'internal', contactShareConsent: true,
    consentVersion: KVKK_VERSION, createdVia: 'mobil', paylasimIzni: true, profilCvYolu: 'u1/profil/cv.pdf', onElemeCevaplari: cevaplar,
  });
  expect(girdi.profileSnapshot).toMatchObject({ ad: 'Ada Test', universite: 'ODTÜ', bolum: 'Bilgisayar' });
  expect(typeof girdi.matchScore).toBe('number');

  await basvuruyuGonder({ ilan, profil: { ...(profil as object), cvPath: 'u2/profil/cv.pdf' } as never, riza: true, paylasimIzni: false }, {} as never);
  expect(gonder.mock.calls[1][1].profilCvYolu).toBeNull();
});

test('web\'in Türkçe hata mesajları korunur; ham sunucu hatası çevrilir', async () => {
  gonder.mockRejectedValueOnce(new Error('Bu ilana zaten başvurdunuz.'));
  await expect(basvuruyuGonder({ ilan, profil, riza: true, paylasimIzni: false }, {} as never)).rejects.toThrow('Bu ilana zaten başvurdunuz.');
  gonder.mockRejectedValueOnce(new Error('Başvuru gönderilemedi: new row violates row-level security policy'));
  await expect(basvuruyuGonder({ ilan, profil, riza: true, paylasimIzni: false }, {} as never)).rejects.toThrow(/^Başvuru gönderilemedi\. /);
});

function hazirlikIstemcisi(p: { sosyal?: unknown; sosyalHata?: boolean; onceki?: unknown; profilSatiri?: unknown }) {
  const zincir = (sonuc: unknown) => {
    const z: Record<string, jest.Mock> = {};
    for (const ad of ['select', 'eq']) z[ad] = jest.fn(() => z);
    z.maybeSingle = jest.fn(() => Promise.resolve(sonuc));
    return z;
  };
  return {
    from: jest.fn((t: string) =>
      t === 'student_profiles'
        ? zincir({ data: p.profilSatiri ?? { id: 'u1', profiles: { avatar_url: null }, student_skills: [], student_languages: [], student_projects: [] }, error: null })
        : t === 'social_profiles'
          ? zincir(p.sosyalHata ? { data: null, error: { message: 'x' } } : { data: p.sosyal ?? null, error: null })
          : zincir({ data: p.onceki ?? null, error: null }),
    ),
  };
}

test('hazırlık: fotoğraf sosyal profilden ya da profiles.avatar_url\'den; okunamazsa engellenmez; önceki başvuru görülür', async () => {
  expect((await basvuruHazirligi('u1', 'l1', hazirlikIstemcisi({}) as never)).fotografVar).toBe(false);
  expect((await basvuruHazirligi('u1', 'l1', hazirlikIstemcisi({ sosyal: { avatar_path: 'u1/a.jpg' } }) as never)).fotografVar).toBe(true);
  const avatarli = { id: 'u1', profiles: { avatar_url: 'https://foto' }, student_skills: [], student_languages: [], student_projects: [] };
  expect((await basvuruHazirligi('u1', 'l1', hazirlikIstemcisi({ profilSatiri: avatarli }) as never)).fotografVar).toBe(true);
  expect((await basvuruHazirligi('u1', 'l1', hazirlikIstemcisi({ sosyalHata: true }) as never)).fotografVar).toBe(true);
  expect((await basvuruHazirligi('u1', 'l1', hazirlikIstemcisi({ onceki: { id: 'b1' } }) as never)).zatenBasvurdu).toBe(true);
});
