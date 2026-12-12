import test from 'node:test';
import assert from 'node:assert/strict';
/* Çeviri B4-0'dan beri saf ortak modülde: tablo kaynaktan kesilmeden doğrudan çağrılıyor. */
import { translateError as cevir } from '../src/lib/auth-sozlesmesi.mjs';

test('süresi dolmuş e-posta bağlantısı "iptal edildi" sayılmıyor', () => {
  const t = cevir('access_denied Email link is invalid or has expired');
  assert.match(t, /süresi dolmuş/);
  assert.match(cevir('otp_expired'), /süresi dolmuş/);
  assert.match(cevir('access_denied User denied'), /iptal edildi/);
});

test('proje e-posta sınırı ve öteki Supabase mesajları Türkçe', () => {
  assert.match(cevir('email rate limit exceeded'), /çok fazla e-posta gönderiliyor/);
  assert.match(cevir('New password should be different from the old password.'), /eskisinden farklı/);
  assert.match(cevir('Password is known to be weak and easy to guess'), /yaygın/);
  assert.match(cevir('Signups not allowed for this instance'), /kayıt alınmıyor/);
  assert.match(cevir('Invalid login credentials'), /hatalı/);
});
