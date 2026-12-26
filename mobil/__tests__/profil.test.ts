/**
 * Profil ve CV durumu (mobil B4-2). Sahte istemci; ağ yok, yazma yok.
 * Kural: web'le aynı seçim/dönüştürücü, aynı RPC ve yük, aynı temel bilgi kuralı, CV yalnız kendi klasöründe.
 */
import { profilDolulugu, SEHIR_BICIMI, sehirSorunu, STUDENT_SELECT, TR_CITIES } from '../src/ortak/ortak';
import { cvAdresi, cvSil, cvYukle, ilerlemeHedefi, profilIlerlemesi, profilOku, tamProfilOku, temelBilgileriKaydet } from '../src/veri/profil';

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
  const hatalar = await temelBilgileriKaydet({ university: 'AB', department: '', city: 'İz' }, '', i as never);
  expect(hatalar).toEqual({ university: 'Okulunu yaz.', department: 'Bölümünü yaz.' });
  expect(i.rpc).not.toHaveBeenCalled();
});

test('şehir: sunucu kısıtıyla aynı kural; takılacak değer istek atılmadan alan altında söyleniyor', async () => {
  const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
  const goc = readFileSync('../supabase/migrations/20270405010000_sehir_sapkali_ve_aksanli_harf.sql', 'utf8');
  expect(/city ~ '([^']+)'/.exec(goc)?.[1]).toBe(SEHIR_BICIMI.source);
  for (const x of ['İzmir', 'Ankara', 'Frankfurt am Main', 'Kraków', 'ankara', 'izmir', 'hakkari', 'ANKARA']) expect([x, sehirSorunu(x)]).toEqual([x, null]);
  for (const x of ['zmir', 'berlin', 'İstanbul (Avrupa)']) expect([x, sehirSorunu(x)]).toEqual([x, expect.stringContaining('listeden seç')]);
  expect(TR_CITIES.filter((x) => !SEHIR_BICIMI.test(x))).toEqual([]);
  const i = istemci(null);
  expect(await temelBilgileriKaydet({ university: 'Ankara Üniversitesi', department: 'Hukuk', city: 'zmir' }, '', i as never)).toEqual({ city: sehirSorunu('zmir') });
  expect(i.rpc).not.toHaveBeenCalled();
});

test('temel bilgiler: web\'in RPC\'si ve profilKayitYuku yüküyle, kırpılmış değerlerle kaydedilir', async () => {
  const i = istemci(null);
  expect(await temelBilgileriKaydet({ university: ' ankara universitesi ', department: 'Bilgisayar ', city: ' hakkari' }, '', i as never)).toEqual({});
  expect(i.rpc).toHaveBeenCalledWith('ogrenci_profilini_kaydet', { p: { ogrenci: { university: 'Ankara Üniversitesi', department: 'Bilgisayar', city: 'Hakkâri' } } });
});

test('okul yalnız listeden: uydurma ad istek atılmadan alan altında, kayıtlı eski ad ve yurt dışı okulu kabul', async () => {
  const i = istemci(null);
  const b = { department: 'Hukuk', city: 'İzmir' };
  for (const x of ['Seks okulu', 'Uydurma Üniversitesi']) {
    expect(await temelBilgileriKaydet({ ...b, university: x }, 'Kocaeli', i as never)).toEqual({ university: 'Okulunu listeden seç.' });
  }
  expect(i.rpc).not.toHaveBeenCalled();
  for (const x of ['Kocaeli', 'university of bristol', 'Tabriz University', 'ODTÜ']) {
    expect(await temelBilgileriKaydet({ ...b, university: x }, 'Kocaeli', i as never)).toEqual({});
  }
  expect(i.rpc.mock.calls.map((c) => c[1].p.ogrenci.university)).toEqual(['Kocaeli', 'University of Bristol', 'Tabriz University', 'Orta Doğu Teknik Üniversitesi']);
  i.rpc.mockResolvedValueOnce({ error: { message: 'okul_listede_yok' } });
  await expect(temelBilgileriKaydet({ ...b, university: 'Ege Üniversitesi' }, '', i as never)).rejects.toThrow('Okulunu listeden seç.');
});

test('CV görüntüleme kısa ömürlü imzalı adresle (CV_IMZA_OMRU = 600 sn)', async () => {
  const createSignedUrl = jest.fn().mockResolvedValue({ data: { signedUrl: 'https://imzali' }, error: null });
  const i = { storage: { from: jest.fn(() => ({ createSignedUrl })) } };
  expect(await cvAdresi('u1/profil/cv.pdf', i as never)).toBe('https://imzali');
  expect(i.storage.from).toHaveBeenCalledWith('cvs');
  expect(createSignedUrl).toHaveBeenCalledWith('u1/profil/cv.pdf', 600);
});

/* CV yükleme/silme (B4-4c): çağrı sırası tek günlükte izlenir. */
function cvIstemci(kayitHatasi: unknown = null) {
  const gunluk: string[] = [];
  const kova = {
    upload: jest.fn(async (yol: string, bayt: ArrayBuffer) => (gunluk.push(`yukle ${yol.split('/')[1]} ${bayt.byteLength}`), { error: null })),
    remove: jest.fn(async (yollar: string[]) => (gunluk.push(`sil ${yollar[0]}`), { error: null })),
  };
  const rpc = jest.fn(async (_ad: string, arg: { p: { ogrenci: { cv_path: string | null } } }) => (gunluk.push(`kaydet ${arg.p.ogrenci.cv_path}`), { error: kayitHatasi }));
  return { gunluk, kova, i: { rpc, storage: { from: jest.fn(() => kova) } } };
}
const pdf = (bayt: number) => {
  globalThis.fetch = jest.fn(async () => ({ arrayBuffer: async () => new ArrayBuffer(bayt) })) as never;
  return { uri: 'file:///cv.pdf', name: 'cv.pdf', size: bayt, mimeType: 'application/pdf' };
};

test('CV değiştirme: yeni dosya profil klasörüne yüklenir → yol kaydedilir → eski dosya silinir', async () => {
  const { gunluk, kova, i } = cvIstemci();
  const yol = await cvYukle('u1', pdf(2048), 'u1/profil/eski.pdf', i as never);
  expect(yol).toMatch(/^u1\/profil\/.+\.pdf$/);
  expect(kova.upload).toHaveBeenCalledWith(yol, expect.any(ArrayBuffer), { contentType: 'application/pdf' });
  expect(gunluk).toEqual(['yukle profil 2048', `kaydet ${yol}`, 'sil u1/profil/eski.pdf']);
});

test('CV kaydı düşerse yeni dosya geri silinir, eski dosyaya dokunulmaz', async () => {
  const { gunluk, i } = cvIstemci({ message: 'x' });
  await expect(cvYukle('u1', pdf(10), 'u1/profil/eski.pdf', i as never)).rejects.toThrow();
  expect(gunluk).toHaveLength(3);
  expect(gunluk[2]).toBe(`sil ${gunluk[1].slice(7)}`);
  expect(gunluk.join()).not.toContain('eski.pdf');
});

test('sıfır baytlı ya da PDF olmayan dosya yüklenmez (web kuralı cvSorunu, gerçek bayt sayısıyla)', async () => {
  const { kova, i } = cvIstemci();
  await expect(cvYukle('u1', { ...pdf(0), size: 1234 }, null, i as never)).rejects.toThrow('Dosya boş görünüyor.');
  await expect(cvYukle('u1', { ...pdf(10), name: 'cv.docx', mimeType: 'application/msword' }, null, i as never)).rejects.toThrow('Yalnızca PDF');
  await expect(cvYukle('u1', pdf(6 * 1024 * 1024), null, i as never)).rejects.toThrow('5 MB');
  expect(kova.upload).not.toHaveBeenCalled();
});

test('CV silme: önce profil yolu boşaltılır (NULL), sonra dosya silinir', async () => {
  const { gunluk, i } = cvIstemci();
  await cvSil('u1/profil/cv.pdf', i as never);
  expect(gunluk).toEqual(['kaydet null', 'sil u1/profil/cv.pdf']);
});

/* Profil ilerlemesi (B5c): iki tablo ayrı yanıt verir; sosyal satır yalnız avatar_path. */
function ilerlemeIstemci(ogrenci: unknown, sosyal: { data: unknown; error: unknown }) {
  const tablo = (yanit: unknown) => {
    const z = { select: jest.fn(), eq: jest.fn(), maybeSingle: jest.fn(() => Promise.resolve(yanit)) };
    z.select.mockReturnValue(z);
    z.eq.mockReturnValue(z);
    return z;
  };
  const ogrenciT = tablo({ data: ogrenci, error: null });
  const sosyalT = tablo(sosyal);
  return { sosyalT, from: jest.fn((ad: string) => (ad === 'social_profiles' ? sosyalT : ogrenciT)) };
}
/* Fotoğraf dışında her adım dolu; dil boş bırakılırsa sıradaki adım 'dil' olur. */
const dolu = (ek: Record<string, unknown> = {}, kisi: Record<string, unknown> = {}) => satir({
  profiles: { full_name: 'Ada Test', email: 'ada@ornek.com', phone: '5550000000', avatar_url: 'https://foto', ...kisi },
  university: 'ODTÜ', department: 'Bilgisayar', education_level: 'lisans', education_start_year: 2023,
  education_ongoing: true, city: 'Ankara', bio: 'Merhaba',
  student_languages: [{ id: 'd1', language: 'İngilizce', level: 'B2', verified: false }], ...ek,
});

test('ilerleme: avatar_path doluysa fotoğraf tamam; sosyal satır profile_id ile okunur', async () => {
  const i = ilerlemeIstemci(dolu({}, { avatar_url: null }), { data: { avatar_path: 'u1/avatar.jpg' }, error: null });
  const sonuc = await profilIlerlemesi('u1', i as never);
  expect(i.sosyalT.select).toHaveBeenCalledWith('avatar_path');
  expect(i.sosyalT.eq).toHaveBeenCalledWith('profile_id', 'u1');
  expect(sonuc?.adimlar.find((a) => a.anahtar === 'foto')?.tamam).toBe(true);
  expect(sonuc).toMatchObject({ oran: 100, tamam: true });
});

test('ilerleme: avatar_path boş, eski avatarUrl doluysa fotoğraf tamam', async () => {
  const sonuc = await profilIlerlemesi('u1', ilerlemeIstemci(dolu(), { data: { avatar_path: null }, error: null }) as never);
  expect(sonuc?.adimlar.find((a) => a.anahtar === 'foto')?.tamam).toBe(true);
  /* Sosyal satır hiç yoksa (data null) da eski adres yeter. */
  const satirsiz = await profilIlerlemesi('u1', ilerlemeIstemci(dolu(), { data: null, error: null }) as never);
  expect(satirsiz?.tamam).toBe(true);
});

test('ilerleme: ikisi de boşsa ilk eksik sıraya göre; yüzde web fonksiyonuyla birebir', async () => {
  /* Ad tek kelime: sıradaki adım fotoğraf değil, ondan önce gelen ad-soyad. */
  const ham = dolu({ student_languages: [] }, { full_name: 'Ada', avatar_url: null });
  const sonuc = await profilIlerlemesi('u1', ilerlemeIstemci(ham, { data: { avatar_path: '' }, error: null }) as never);
  const eksikler = sonuc?.adimlar.filter((a) => !a.tamam).map((a) => a.anahtar);
  expect(eksikler).toEqual(['ad', 'foto', 'dil']);
  expect(sonuc?.adimlar.find((a) => !a.tamam)?.etiket).toBe('adını ve soyadını yaz');
  const web = profilDolulugu((await tamProfilOku('u1', istemci(ham) as never))!, { fotografVar: false });
  expect(sonuc).toEqual(web);
  expect(sonuc).toMatchObject({ oran: 63, tamam: false });
});

test('ilerleme: sosyal satır okunamazsa reddeder (fotoğraf eksik denmez); profil yoksa null', async () => {
  await expect(profilIlerlemesi('u1', ilerlemeIstemci(dolu(), { data: null, error: { message: 'TypeError: Network request failed' } }) as never)).rejects.toThrow();
  expect(await profilIlerlemesi('u1', ilerlemeIstemci(null, { data: { avatar_path: 'u1/a.jpg' }, error: null }) as never)).toBeNull();
});

/* Ekran denetimi kaynak metinden (ana-sayfa.test.ts ile aynı yol). */
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { join } = require('path') as { join: (...p: string[]) => string };

test('ana sayfa: profil kartı yalnız öğrencide, eksikken; odakta yeniden okunur ve Profil sekmesine gider', () => {
  const ana = readFileSync(join(__dirname, '../app/(sekmeler)/index.tsx'), 'utf8');
  for (const parca of ['ogrenciVeIlerleme(ogrenciId)', "oturum.rol === 'student'", 'useFocusEffect(', '!ilerleme.tamam ? <ProfilKarti oran={ilerleme.oran} />']) {
    expect([parca, ana.includes(parca)]).toEqual([parca, true]);
  }
  expect(readFileSync(join(__dirname, '../src/bilesenler/anasayfa/Bolumler.tsx'), 'utf8')).toMatch(/router\.navigate\('\/profil'\)[\s\S]{0,200}Profilini Gör/);
});

/* Hedef (B5c): yalnız şehir mobilde yazılabiliyor; gerisi web profilinde. Sıra web'in profilAdimlari sırası. */
const ANAHTARLAR = ['ad', 'foto', 'sehir', 'telefon', 'eposta', 'tanitim', 'egitim', 'dil'];
const adimlar = (...eksik: string[]) => ANAHTARLAR.map((anahtar) => ({ anahtar, tamam: !eksik.includes(anahtar) }));

test('hedef: yalnız şehir eksikse uygulama içi temel bilgiler', () => {
  expect(ilerlemeHedefi(adimlar('sehir'))).toEqual({ tur: 'uygulama', yol: '/profil/temel-bilgiler' });
  /* Şehir ilk eksikse sonraki eksikler hedefi değiştirmez. */
  expect(ilerlemeHedefi(adimlar('sehir', 'dil'))).toEqual({ tur: 'uygulama', yol: '/profil/temel-bilgiler' });
});

test('hedef: ad, foto, telefon, eposta, tanıtım, eğitim, dil eksikse web; eğitim mobilde tamamlanamıyor', () => {
  for (const a of ['ad', 'foto', 'telefon', 'eposta', 'tanitim', 'egitim', 'dil']) {
    expect([a, ilerlemeHedefi(adimlar(a))]).toEqual([a, { tur: 'web' }]);
  }
});

test('hedef: ilk eksik web sırasıyla seçilir; hepsi tamamsa null', () => {
  expect(ilerlemeHedefi(adimlar('foto', 'sehir'))).toEqual({ tur: 'web' });
  expect(ilerlemeHedefi(adimlar())).toBeNull();
  /* Web fonksiyonunun gerçek sırasıyla: anahtar listesi profilDolulugu ile aynı. */
  expect(profilDolulugu({} as never).adimlar.map((a) => a.anahtar)).toEqual(ANAHTARLAR);
});
