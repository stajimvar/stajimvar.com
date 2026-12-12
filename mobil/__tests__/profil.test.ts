/**
 * Profil ve CV durumu (mobil B4-2). Sahte istemci; ağ yok, yazma yok.
 * Kural: web'le aynı RPC ve yük, aynı temel bilgi kuralı, CV yalnız kendi klasöründe.
 */
import { cvAdresi, profilOku, temelBilgileriKaydet } from '../src/veri/profil';

jest.mock('expo-secure-store', () => ({}));

function istemci(ogrenci: unknown, ad: unknown = { full_name: 'Ada Test' }) {
  const tablo = (veri: unknown) => {
    const z = { select: jest.fn(), eq: jest.fn(), maybeSingle: jest.fn(() => Promise.resolve({ data: veri, error: null })) };
    z.select.mockReturnValue(z);
    z.eq.mockReturnValue(z);
    return z;
  };
  return {
    from: jest.fn((t: string) => tablo(t === 'profiles' ? ad : ogrenci)),
    rpc: jest.fn().mockResolvedValue({ error: null }),
    storage: { from: jest.fn(() => ({ createSignedUrl: jest.fn().mockResolvedValue({ data: { signedUrl: 'https://imzali' }, error: null }) })) },
  };
}

test('profil okunur; CV yolu yalnız öğrencinin kendi klasöründeyse kabul edilir', async () => {
  const p = await profilOku('u1', istemci({ university: 'ODTÜ', department: 'Bilgisayar', grade_level: '3', city: 'Ankara', cv_path: 'u1/profil/cv.pdf' }) as never);
  expect(p).toMatchObject({ ad: 'Ada Test', okul: 'ODTÜ', bolum: 'Bilgisayar', sinif: '3', sehir: 'Ankara', cvYolu: 'u1/profil/cv.pdf' });
  const yabanci = await profilOku('u1', istemci({ cv_path: 'u2/profil/cv.pdf' }) as never);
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
