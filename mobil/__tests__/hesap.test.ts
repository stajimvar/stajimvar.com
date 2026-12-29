/**
 * Hesap (mobil B4-1): giriş, kayıt, şifre sıfırlama, çıkış. Sahte istemci;
 * ağ yok, yazma yok. Kural: web'le aynı meta veri, aynı şifre kuralı, aynı
 * Türkçe hata metni.
 */
import { cikisYap, epostaTemizle, girisEksigi, girisYap, kayitOl, sifreSifirlamaIste } from '../src/veri/hesap';

jest.mock('expo-secure-store', () => ({}));

function istemci(auth: Record<string, jest.Mock>, profil: unknown = { role: 'student', full_name: 'Ada Yılmaz' }) {
  const zincir = { select: jest.fn(), eq: jest.fn(), maybeSingle: jest.fn(() => Promise.resolve({ data: profil, error: null })) };
  zincir.select.mockReturnValue(zincir);
  zincir.eq.mockReturnValue(zincir);
  return { auth, from: jest.fn(() => zincir) } as never;
}
const oturum = { user: { id: 'u1', email: 'ada@test.local' } };

test('giriş: boş alan sunucuya gitmeden söyleniyor', () => {
  expect(girisEksigi('', '')).toBe('E-postanı yaz.');
  expect(girisEksigi('  ', 'x')).toBe('E-postanı yaz.');
  expect(girisEksigi('ada@test.local', '')).toBe('Şifreni yaz.');
  expect(girisEksigi('ada@test.local', ' ')).toBeNull();
});

test('giriş: e-posta kırpılır, rol ve ad profiles satırından okunur', async () => {
  const signInWithPassword = jest.fn().mockResolvedValue({ data: { session: oturum }, error: null });
  const sonuc = await girisYap('  ada@test.local ', 'gizli123', istemci({ signInWithPassword }));
  expect(signInWithPassword).toHaveBeenCalledWith({ email: 'ada@test.local', password: 'gizli123' });
  expect(sonuc).toEqual({ durum: 'giris', kullaniciId: 'u1', eposta: 'ada@test.local', ad: 'Ada Yılmaz', rol: 'student' });
});

test('e-postadaki görünmez karakterler (NUL, denetim, sıfır genişlik) istekten önce ayıklanır; şifreye dokunulmaz', async () => {
  /* Emülatörde ölçülen: e-postada NUL vardı, Auth 500 "Database error querying schema" döndü. */
  const kirli = 'ada\u0000@test.local​﻿\t ';
  const signInWithPassword = jest.fn().mockResolvedValue({ data: { session: oturum }, error: null });
  await girisYap(kirli, 'gizli\u0000123', istemci({ signInWithPassword }));
  expect(signInWithPassword).toHaveBeenCalledWith({ email: 'ada@test.local', password: 'gizli\u0000123' });

  const signUp = jest.fn().mockResolvedValue({ data: { user: { id: 'u2', identities: [{}] }, session: null }, error: null });
  await kayitOl({ ad: 'Ada', eposta: kirli, sifre: 'Guclu-Sifre-42', pazarlamaIzni: false }, istemci({ signUp }));
  expect(signUp.mock.calls[0][0].email).toBe('ada@test.local');

  const resetPasswordForEmail = jest.fn().mockResolvedValue({ error: null });
  await sifreSifirlamaIste(kirli, istemci({ resetPasswordForEmail }));
  expect(resetPasswordForEmail.mock.calls[0][0]).toBe('ada@test.local');

  expect(epostaTemizle('  ad\u0000a@test.local ')).toBe('ada@test.local');
  expect(epostaTemizle('ada.yilmaz+staj@test.local')).toBe('ada.yilmaz+staj@test.local');
});

test('giriş: şirket hesabı rolüyle döner; tanınmayan rol null', async () => {
  const signInWithPassword = jest.fn().mockResolvedValue({ data: { session: oturum }, error: null });
  expect(await girisYap('a@b.c', 'x', istemci({ signInWithPassword }, { role: 'company', full_name: null }))).toMatchObject({ rol: 'company', ad: '' });
  expect(await girisYap('a@b.c', 'x', istemci({ signInWithPassword }, { role: 'hacker' }))).toMatchObject({ rol: null });
});

test('giriş hataları web\'in Türkçe çevirisiyle', async () => {
  const yanlis = jest.fn().mockResolvedValue({ data: { session: null }, error: { message: 'Invalid login credentials' } });
  await expect(girisYap('a@b.c', 'x', istemci({ signInWithPassword: yanlis }))).rejects.toThrow('E-posta veya şifre hatalı.');
  const dogrulanmamis = jest.fn().mockResolvedValue({ data: { session: null }, error: { message: 'Email not confirmed' } });
  await expect(girisYap('a@b.c', 'x', istemci({ signInWithPassword: dogrulanmamis }))).rejects.toThrow(/doğrulaman gerekiyor/);
  const ag = jest.fn().mockRejectedValue(new Error('TypeError: Network request failed'));
  await expect(girisYap('a@b.c', 'x', istemci({ signInWithPassword: ag }))).rejects.toThrow();
});

test('kayıt: meta veri web\'le birebir (KVKK damgası dahil), rol student', async () => {
  const signUp = jest.fn().mockResolvedValue({ data: { user: { identities: [{}], created_at: 'x', updated_at: 'x' }, session: null }, error: null });
  const sonuc = await kayitOl({ ad: ' Ada Yılmaz ', eposta: ' ada@test.local ', sifre: 'gizli123', pazarlamaIzni: false }, istemci({ signUp }));
  expect(signUp).toHaveBeenCalledWith({
    email: 'ada@test.local',
    password: 'gizli123',
    options: { data: { full_name: 'Ada Yılmaz', role: 'student', kvkk_consent: true, kvkk_consent_version: '2026-12-v4', marketing_consent: false } },
  });
  expect(sonuc).toEqual({ dogrulamaGerekli: true, mevcutHesapMesaji: null });
});

test('kayıt: bülten izni verilirse izin metni sürümü de gider', async () => {
  const signUp = jest.fn().mockResolvedValue({ data: { user: { identities: [{}] }, session: { user: {} } }, error: null });
  const sonuc = await kayitOl({ ad: 'Ada', eposta: 'a@test.local', sifre: 'gizli123', pazarlamaIzni: true }, istemci({ signUp }));
  expect(signUp.mock.calls[0][0].options.data).toMatchObject({ marketing_consent: true, marketing_consent_metin_surumu: expect.any(Number) });
  expect(sonuc.dogrulamaGerekli).toBe(false);
});

test('kayıt: zayıf şifre ve boş ad istek atmadan reddedilir (web kuralı)', async () => {
  const signUp = jest.fn();
  await expect(kayitOl({ ad: 'Ada', eposta: 'a@b.c', sifre: 'kisa1', pazarlamaIzni: false }, istemci({ signUp }))).rejects.toThrow('Şifre en az 8 karakter olmalı.');
  await expect(kayitOl({ ad: 'Ada', eposta: 'a@b.c', sifre: 'harfsizdeğil', pazarlamaIzni: false }, istemci({ signUp }))).rejects.toThrow('Şifre en az bir rakam içermeli.');
  await expect(kayitOl({ ad: '  ', eposta: 'a@b.c', sifre: 'gizli123', pazarlamaIzni: false }, istemci({ signUp }))).rejects.toThrow('Adını ve soyadını yaz.');
  expect(signUp).not.toHaveBeenCalled();
});

test('kayıt: e-posta zaten kayıtlıysa "oluşturuldu" denmez', async () => {
  const signUp = jest.fn().mockResolvedValue({ data: { user: { identities: [] }, session: null }, error: null });
  const sonuc = await kayitOl({ ad: 'Ada', eposta: 'a@test.local', sifre: 'gizli123', pazarlamaIzni: false }, istemci({ signUp }));
  expect(sonuc.mevcutHesapMesaji).toEqual(expect.any(String));
  expect(sonuc.mevcutHesapMesaji).not.toMatch(/oluşturuldu/);
});

test('şifre sıfırlama bağlantısı web\'deki /sifre-yenile sayfasına gider', async () => {
  const resetPasswordForEmail = jest.fn().mockResolvedValue({ error: null });
  await sifreSifirlamaIste(' ada@test.local ', istemci({ resetPasswordForEmail }));
  expect(resetPasswordForEmail).toHaveBeenCalledWith('ada@test.local', { redirectTo: 'https://stajimvar.com/sifre-yenile' });
  const sinir = jest.fn().mockResolvedValue({ error: { message: 'email rate limit exceeded' } });
  await expect(sifreSifirlamaIste('a@b.c', istemci({ resetPasswordForEmail: sinir }))).rejects.toThrow(/çok fazla e-posta/);
});

test('çıkış: yalnız bu cihaz; oturum depoda duruyorsa hata Türkçeleşir, gitmişse başarı', async () => {
  const signOut = jest.fn().mockResolvedValue({ error: null });
  await cikisYap(istemci({ signOut }));
  expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  const hatali = jest.fn().mockResolvedValue({ error: { message: 'TypeError: Network request failed' } });
  await expect(cikisYap(istemci({ signOut: hatali }), async () => ({ durum: 'var', kullaniciId: 'u1', eposta: '' }))).rejects.toThrow('Bağlantı kurulamadı. İnternetini kontrol et.');
  await expect(cikisYap(istemci({ signOut: hatali }), async () => ({ durum: 'yok' }))).resolves.toBeUndefined();
});
