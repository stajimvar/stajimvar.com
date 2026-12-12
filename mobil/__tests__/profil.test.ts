/**
 * Profil ve CV durumu (mobil B4-2). Sahte istemci; ağ yok, yazma yok.
 * Kural: web'le aynı seçim/dönüştürücü, aynı RPC ve yük, aynı temel bilgi kuralı, CV yalnız kendi klasöründe.
 */
import { STUDENT_SELECT } from '../src/ortak/ortak';
import { cvAdresi, profilOku, tamProfilOku, temelBilgileriKaydet } from '../src/veri/profil';

jest.mock('expo-secure-store', () => ({}));

function istemci(ogrenci: unknown) {
  const z = { select: jest.fn(), eq: jest.fn(), maybeSingle: jest.fn(() => Promise.resolve({ data: ogrenci, error: null })) };
  z.select.mockReturnValue(z);
  z.eq.mockReturnValue(z);
  return {
    z,
    from: jest.fn(() => z),
    rpc: jest.fn().mockResolvedValue({ error: null }),
  };
}

const satir = (ek: Record<string, unknown> = {}) => ({
  id: 'u1', profiles: { full_name: 'Ada Test', avatar_url: 'https://foto' },
  student_skills: [], student_languages: [], student_projects: [], ...ek,
});

test('tam profil: web seçimi ve dönüştürücüsüyle tek sorgu; satır yoksa null', async () => {
  const i = istemci(satir({ university: 'ODTÜ', department: 'Bilgisayar', cv_path: 'u1/profil/cv.pdf' }));
  const p = await tamProfilOku('u1', i as never);
  expect(i.from).toHaveBeenCalledWith('student_profiles');
  expect(i.z.select).toHaveBeenCalledWith(STUDENT_SELECT);
  expect(i.z.eq).toHaveBeenCalledWith('id', 'u1');
  expect(p).toMatchObject({ id: 'u1', fullName: 'Ada Test', avatarUrl: 'https://foto', university: 'ODTÜ', cvPath: 'u1/profil/cv.pdf', skills: [] });
  expect(await tamProfilOku('u1', istemci(null) as never)).toBeNull();
});

test('profil kartı özeti; CV yolu yalnız öğrencinin kendi klasöründeyse kabul edilir', async () => {
  const p = await profilOku('u1', istemci(satir({ university: 'ODTÜ', department: 'Bilgisayar', grade_level: '3', city: 'Ankara', cv_path: 'u1/profil/cv.pdf' })) as never);
  expect(p).toMatchObject({ ad: 'Ada Test', okul: 'ODTÜ', bolum: 'Bilgisayar', sinif: '3', sehir: 'Ankara', cvYolu: 'u1/profil/cv.pdf' });
  const yabanci = await profilOku('u1', istemci(satir({ cv_path: 'u2/profil/cv.pdf' })) as never);
  expect(yabanci.cvYolu).toBeNull();
  const bos = await profilOku('u1', istemci(null) as never);
  expect(bos).toMatchObject({ okul: '', cvYolu: null });
});

test('temel bilgiler: eksikse web kuralıyla hata döner ve istek atılmaz', async () => {
  const i = istemci(null);
  const hatalar = await temelBilgileriKaydet({ university: 'AB', department: '', city: 'İz' }, i as never);
  expect(hatalar).toEqual({ university: 'Okulunu yaz.', department: 'Bölümünü yaz.' });
  expect(i.rpc).not.toHaveBeenCalled();
});

test('temel bilgiler: web\'in RPC\'si ve profilKayitYuku yüküyle, kırpılmış değerlerle kaydedilir', async () => {
  const i = istemci(null);
  expect(await temelBilgileriKaydet({ university: ' ODTÜ ', department: 'Bilgisayar ', city: ' Ankara' }, i as never)).toEqual({});
  expect(i.rpc).toHaveBeenCalledWith('ogrenci_profilini_kaydet', { p: { ogrenci: { university: 'ODTÜ', department: 'Bilgisayar', city: 'Ankara' } } });
});

test('CV görüntüleme kısa ömürlü imzalı adresle (CV_IMZA_OMRU = 600 sn)', async () => {
  const createSignedUrl = jest.fn().mockResolvedValue({ data: { signedUrl: 'https://imzali' }, error: null });
  const i = { storage: { from: jest.fn(() => ({ createSignedUrl })) } };
  expect(await cvAdresi('u1/profil/cv.pdf', i as never)).toBe('https://imzali');
  expect(i.storage.from).toHaveBeenCalledWith('cvs');
  expect(createSignedUrl).toHaveBeenCalledWith('u1/profil/cv.pdf', 600);
});
