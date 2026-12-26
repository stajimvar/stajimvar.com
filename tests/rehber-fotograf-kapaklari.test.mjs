import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const KOK = path.resolve(import.meta.dirname, '..');
const KAPAK_DIZINI = path.join(KOK, 'public', 'rehber-gorselleri');
const kaynaklar = JSON.parse(readFileSync(path.join(KAPAK_DIZINI, 'kaynak.json'), 'utf8'));
const sluglar = readdirSync(KAPAK_DIZINI)
  .filter((ad) => ad.endsWith('.webp'))
  .map((ad) => ad.replace(/\.webp$/, ''))
  .sort();

test('her rehber kapağı fotoğraf kaynağıyla kayıtlı', () => {
  /*
    SABİT SAYI KALDIRILDI

    Burada `71` yazıyordu ve rehber eklendiği gün eskiyordu: işveren
    rehberlerinin beş kapağı klasöre girince test kırmızı döndü
    (76 bulundu, 71 bekleniyordu) — oysa beş kapak da gerçek bir
    rehbere ait ve eksik olan onlardı.

    Sabit sayının koruduğu şey "kaç kapak var" değil, HER KAPAĞIN BİR
    KAYNAK KAYDI OLMASI ve tersinin de doğru olması. İkisi de aşağıda
    zaten ölçülüyor; klasör büyüdükçe kapsam kendiliğinden büyüyor.
  */
  assert.ok(sluglar.length > 0, 'kapak klasörü boş olmamalı');
  assert.deepEqual(Object.keys(kaynaklar).sort(), sluglar);
  for (const slug of sluglar) {
    assert.equal(kaynaklar[slug].tur, 'ai-photorealistic', `${slug}: ortak fotoğraf dili dışında`);
    assert.equal(kaynaklar[slug].lisans, 'generated', `${slug}: eski stok fotoğraf kaydı kaldı`);
    assert.ok(kaynaklar[slug].kaynak, `${slug}: kaynak yok`);
  }
});

test('rehber kapaklarının tamamı 16:9 ve AVIF + WebP', async () => {
  for (const slug of sluglar) {
    for (const uzanti of ['avif', 'webp']) {
      const dosya = path.join(KAPAK_DIZINI, `${slug}.${uzanti}`);
      assert.ok(existsSync(dosya), `${slug}.${uzanti} eksik`);
      const meta = await sharp(dosya).metadata();
      assert.equal(meta.width, 720, `${slug}.${uzanti}: genişlik 720 değil`);
      assert.equal(meta.height, 405, `${slug}.${uzanti}: yükseklik 405 değil`);
    }
  }
});

test('aynı fotoğraf iki rehberde kullanılmıyor', () => {
  const gorulen = new Map();
  for (const slug of sluglar) {
    const ozet = createHash('sha256')
      .update(readFileSync(path.join(KAPAK_DIZINI, `${slug}.webp`)))
      .digest('hex');
    assert.ok(!gorulen.has(ozet), `${slug} ile ${gorulen.get(ozet)} aynı kapağı kullanıyor`);
    gorulen.set(ozet, slug);
  }
});

test('ikonlu kapak üreticisi yeniden görsellerin üstüne yazamaz', () => {
  const paket = JSON.parse(readFileSync(path.join(KOK, 'package.json'), 'utf8'));
  assert.equal(paket.scripts['rehber-kapaklari'], undefined);
});

test('kart kapak URLleri tümü yenilenen fotoğraf sürümünü taşır', () => {
  /*
    Adres 20 Aralık 2026'dan beri lib/lcp-gorselleri.mjs'te: ön render
    rehber kapağını aynı adresle `preload` ediyor.
  */
  const kart = readFileSync(path.join(KOK, 'src/components/RehberKartlari.tsx'), 'utf8');
  assert.match(kart, /rehberKapagi\(rehber\.slug, 'avif'\)/);
  assert.match(kart, /rehberKapagi\(rehber\.slug, 'webp'\)/);
  const ortak = readFileSync(path.join(KOK, 'src/lib/lcp-gorselleri.mjs'), 'utf8');
  assert.match(ortak, /REHBER_KAPAK_SURUMU = 'rehber-fotograf-20260907-tam'/);
});
