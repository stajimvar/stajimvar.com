/** Log maskeleme (mobil B2b). */
import { maskele } from '../src/veri/maskele';

const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const JWT = `${b64({ alg: 'HS256' })}.${b64({ role: 'authenticated', sub: 'x' })}.${'i'.repeat(30)}`;

test('token, anahtar ve kimlik başlıkları gizleniyor', () => {
  const metin = maskele(new Error(
    `Hata: Authorization: Bearer ${JWT} apikey=${['sb', 'publishable', 'abcdefghijk'].join('_')} ` +
    `{"refresh_token":"r3fr3shT0k3n","access_token":"${JWT}","password":"gizli123"}`,
  ));
  expect(metin).not.toContain(JWT);
  expect(metin).not.toContain('r3fr3shT0k3n');
  expect(metin).not.toContain('gizli123');
  expect(metin).not.toContain('abcdefghijk');
  expect(metin).toContain('[gizli]');
});

test('uzun metin kırpılıyor; tanınmayan girdi boş', () => {
  expect(maskele('a'.repeat(1000))).toHaveLength(301);
  expect(maskele({ x: 1 })).toBe('');
});

test('tireli ve URL kodlu yazımlar da gizleniyor', () => {
  const metin = maskele('access-token=abc123xyz refresh-token: def456uvw apikey%3Dghi789rst');
  for (const gizli of ['abc123xyz', 'def456uvw', 'ghi789rst']) expect(metin).not.toContain(gizli);
});

test('boşluklu başlıklı JWT (eyAi…) da gizleniyor', () => {
  const b = (t: string) => btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const jwt = `${b('{ "alg": "HS256" }')}.${b('{ "sub": "x" }')}.${'w'.repeat(30)}`;
  expect(jwt.startsWith('eyAi')).toBe(true);
  expect(maskele(`hata ${jwt}`)).toBe('hata [jwt]');
});
