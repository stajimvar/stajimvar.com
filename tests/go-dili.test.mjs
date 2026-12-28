import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { goDiliGeciyorMu } from '../src/lib/go-dili.mjs';

/*
  28 Aralık 2026: IN-VR'ın iş geliştirme ilanında "Go (Golang)" becerisi
  çıkıyordu. Yayındaki 19 "Go" etiketli ilanın cümleleri burada: gündelik
  "go" sayılmıyor, dil olarak yazılmış "Go" kaçmıyor.
*/
test('İngilizce "go" sözü programlama dili sayılmıyor', () => {
  for (const m of [
    "Whatever avenue you go down, you'll gain experience",
    'Du treibst strategische Go-to-Market-, Growth',
    'The Go-To-Market Strategy Team',
    'a willingness to go the extra mile',
    'Go Boldに挑戦できる方',
    'Jacob’s, go ahead!, Carr’s',
    'go beyond their job, Python bilgisi',
    'Google Analytics, kategori yönetimi',
    '',
    null,
  ]) {
    assert.equal(goDiliGeciyorMu(m), false, String(m));
  }
});

test('Golang ve açık programlama bağlamı sayılıyor', () => {
  for (const m of [
    'Experience with golang is a plus',
    'Ruby, Java, Javascript, Go, and Scala',
    'languages such as Go, PHP, or Java',
    'Go、Python、PHP、JavaScript',
    'Go - Beginner level',
    'Go programlama dili',
    'Beceriler: Docker, Go',
    'Python\n• Go\nSQL',
  ]) {
    assert.equal(goDiliGeciyorMu(m), true, m);
  }
});

test('CV okuma "Go"yu alt dizeyle aramıyor', () => {
  const kod = readFileSync(new URL('../src/lib/resumeParser.ts', import.meta.url), 'utf8');
  assert.match(kod, /if \(beceri === 'Go \(Golang\)'\) return goDiliGeciyorMu\(metin\);/);
  assert.equal((kod.match(/beceriGeciyorMu\(s, /g) ?? []).length, 2);
});
