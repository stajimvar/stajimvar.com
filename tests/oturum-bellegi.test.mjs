import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bellegeYaz, bellekTemizle, bellektenOku, bellektenSil } from '../src/lib/oturum-bellegi.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('oturum belleği: başka kullanıcı okuyamıyor, çıkışta ve önekle siliniyor', () => {
  bellegeYaz('a', 'akis', 1);
  bellegeYaz('a', 'kulup:x', 2);
  bellegeYaz('a', 'kulupler', 3);
  assert.equal(bellektenOku('a', 'akis'), 1);
  bellektenSil('akis', 'kulup:');
  assert.equal(bellektenOku('a', 'akis'), undefined);
  assert.equal(bellektenOku('a', 'kulup:x'), undefined);
  assert.equal(bellektenOku('a', 'kulupler'), 3);
  assert.equal(bellektenOku('b', 'kulupler'), undefined);
  assert.equal(bellektenOku('a', 'kulupler'), undefined, 'sahip değişince geri gelmiyor');
  bellegeYaz('a', 'akis', 1);
  assert.equal(bellektenOku(null, 'akis'), undefined);
  bellekTemizle();
  assert.equal(bellektenOku('a', 'akis'), undefined);
  assert.doesNotMatch(oku('src/lib/oturum-bellegi.mjs').replace(/\/\*[\s\S]*?\*\//g, ''), /localStorage|sessionStorage/);
  assert.match(oku('src/lib/auth.ts'), /event === 'SIGNED_OUT'\) bellekTemizle\(\)/);
});

test('değişiklik yapan işlemler bayat kaydı siliyor', () => {
  const s = oku('src/lib/queries/sosyal.ts');
  const govde = (ad) => s.match(new RegExp(`export async function ${ad}\\b[\\s\\S]*?\\n}\\n`))[0];
  for (const ad of ['paylasimOlustur', 'yaziPaylas', 'paylasimiArsivle', 'paylasimiGeriYukle']) assert.match(govde(ad), /bellektenSil\('akis', 'kulup:'\)/, ad);
  for (const ad of ['sosyalToplulugaKatil', 'sosyalTopluluktanAyril']) assert.match(govde(ad), /bellektenSil\('kulupler', 'kurucu', 'kulup:'\)/, ad);
  for (const ad of ['baglantiKur', 'baglantiKaldir']) assert.match(govde(ad), /bellektenSil\('baglantilar', 'alan'/, ad);
  assert.match(oku('src/lib/queries/engel.ts'), /bellektenSil\(\)/);
});

test('ortak kulüp: mesaj kapısı sunucudan, sorulamazsa açık; cümle web ve mobilde aynı', () => {
  const m = oku('src/lib/queries/mesajlasma.ts');
  assert.match(m, /db\.rpc\('mesaj_istegi_acik_mi', \{ hedef: hedefId \}\)/);
  assert.match(m, /Boolean\(error\) \|\| data !== false/);
  const cumle = 'Bu kişiye yazmak için aynı ya da yakın alanda olmanız ya da ortak bir kulübünüz olması gerekiyor.';
  assert.ok(m.includes(cumle));
  assert.ok(oku('mobil/src/veri/mesaj.ts').includes(cumle));
  const sohbet = oku('src/components/mesaj/SohbetEkrani.tsx');
  /* İşveren adaya yazabiliyor; RPC yalnız öğrenci kuralını söylüyor. */
  assert.match(sohbet, /ben !== undefined && !ben\?\.sirketId\) return setAsama\('farkliAlan'\)/);
});

test('kulüp belleği "bakıldı" sayılmıyor; baştan tazeleme belleği de yeniliyor', () => {
  const k = oku('src/components/sosyal/KulupAkisi.tsx');
  assert.match(k, /const \[okumaNo, setOkumaNo\] = React\.useState\(0\);/);
  const tazele = k.slice(k.indexOf('const bastanTazele'), k.indexOf('React.useEffect(', k.indexOf('const bastanTazele')));
  assert.match(tazele, /kulupAkisiGetir[\s\S]*?bellegeYaz\(kullaniciId, anahtar, sayfa\)[\s\S]*?setOkumaNo/);
});
