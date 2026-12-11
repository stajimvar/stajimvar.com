/**
 * Bağlantı ayarı kapısı (mobil B2b). Anahtar biçimleri sahte; gerçek
 * anahtar yok. Sahte değerler çalışma anında birleştiriliyor.
 */
import { AyarHatasi, CANLI_ADRES, ayariDogrula, jwtRolu, oturumAnahtari, yerelAdresMi } from '../src/veri/ayar';

const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const jwt = (rol: string) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ iss: 'supabase', role: rol })}.${'s'.repeat(20)}`;
const PUBLISHABLE = ['sb', 'publishable', 'ornekDeger123456789'].join('_');
const GIZLI = ['sb', 'secret', 'ornekDeger123456789abcdef'].join('_');

test('yayın: canlı adres + publishable anahtar kabul', () => {
  expect(ayariDogrula(CANLI_ADRES, PUBLISHABLE, false)).toEqual({ adres: CANLI_ADRES, anahtar: PUBLISHABLE });
  expect(ayariDogrula(`${CANLI_ADRES}/`, PUBLISHABLE, false).adres).toBe(CANLI_ADRES);
});

test('servis anahtarı her koşulda ret (sb_secret ve service_role JWT)', () => {
  for (const gelistirme of [false, true]) {
    expect(() => ayariDogrula(CANLI_ADRES, GIZLI, gelistirme)).toThrow(AyarHatasi);
    expect(() => ayariDogrula(CANLI_ADRES, jwt('service_role'), gelistirme)).toThrow(AyarHatasi);
    expect(() => ayariDogrula('http://10.0.2.2:54321', jwt('service_role'), gelistirme)).toThrow(AyarHatasi);
  }
});

test('yerel adres yalnız geliştirmede; yayında ret', () => {
  for (const yerel of ['http://10.0.2.2:54321', 'http://127.0.0.1:54321', 'http://localhost:54321']) {
    expect(ayariDogrula(yerel, jwt('anon'), true).adres).toBe(yerel);
    expect(() => ayariDogrula(yerel, jwt('anon'), false)).toThrow(AyarHatasi);
    expect(() => ayariDogrula(yerel, PUBLISHABLE, false)).toThrow(AyarHatasi);
  }
});

test('yabancı adres ve eksik değer ret; anon JWT canlı adreste ret', () => {
  expect(() => ayariDogrula('https://baska.supabase.co', PUBLISHABLE, true)).toThrow(AyarHatasi);
  expect(() => ayariDogrula('http://gdumgdgwlfnohkaucfow.supabase.co', PUBLISHABLE, false)).toThrow(AyarHatasi);
  expect(() => ayariDogrula(undefined, PUBLISHABLE, false)).toThrow('eksik');
  expect(() => ayariDogrula(CANLI_ADRES, '', false)).toThrow('eksik');
  expect(() => ayariDogrula(CANLI_ADRES, jwt('anon'), true)).toThrow(AyarHatasi);
  expect(() => ayariDogrula(CANLI_ADRES, 'rastgele-metin', false)).toThrow(AyarHatasi);
});

test('jwtRolu ve oturum anahtarı', () => {
  expect(jwtRolu(jwt('anon'))).toBe('anon');
  expect(jwtRolu(PUBLISHABLE)).toBeNull();
  expect(oturumAnahtari(CANLI_ADRES)).toBe('sb-gdumgdgwlfnohkaucfow-auth-token');
  expect(oturumAnahtari('http://10.0.2.2:54321')).toBe('sb-10-auth-token');
  expect(oturumAnahtari(CANLI_ADRES)).toMatch(/^[\w.-]+$/);
});

test('geliştirme sınama ekranı için: yalnız yerel adres yerel sayılıyor', () => {
  expect(yerelAdresMi('http://10.0.2.2:54321')).toBe(true);
  expect(yerelAdresMi('http://10.0.2.2:54321/')).toBe(true);
  expect(yerelAdresMi(CANLI_ADRES)).toBe(false);
  expect(yerelAdresMi('https://baska.supabase.co')).toBe(false);
});
