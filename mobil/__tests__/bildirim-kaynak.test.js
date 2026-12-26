/**
 * Bildirimler kaynak denetimi (mobil B6-1). Düz JS: tip denetimine Node
 * tipleri eklemeden dosya okunuyor (kaynak-denetimi.test.js ile aynı neden).
 */
const { readFileSync } = require('fs');
const { join } = require('path');

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');

test('zil yalnız giriş yapmış kullanıcıda', () => {
  const duzen = oku('app/(sekmeler)/_layout.tsx');
  expect(duzen).toMatch(/oturum\.durum === 'giris' \? oturum\.kullaniciId : null/);
  expect(duzen).toMatch(/if \(kullaniciId\) return <Zil kullaniciId=\{kullaniciId\} \/>;/);
  expect(duzen.match(/<Zil /g)).toHaveLength(1);
});

test('bildirim üretilmez, push ve Realtime yok', () => {
  for (const yol of ['src/veri/bildirim.ts', 'app/bildirimler.tsx', 'app/(sekmeler)/_layout.tsx']) {
    const kaynak = oku(yol);
    expect([yol, /\.insert\(/.test(kaynak)]).toEqual([yol, false]);
    expect([yol, /expo-notifications|getExpoPushToken|push_token/i.test(kaynak)]).toEqual([yol, false]);
    expect([yol, /\.channel\(/.test(kaynak)]).toEqual([yol, false]);
  }
  const paket = JSON.parse(oku('package.json'));
  expect(Object.keys({ ...paket.dependencies, ...paket.devDependencies })).not.toContain('expo-notifications');
});

test('bildirim ekranı sunucu hatasında kendi cümlesini gösterir; varsayılan metin değişmedi', () => {
  expect(oku('app/bildirimler.tsx')).toMatch(/sunucuMetni="Bildirimler şu an yüklenemedi\."/);
  expect(oku('src/bilesenler/BaglantiHatasi.tsx')).toMatch(/sunucu: 'İlanlar şu an yüklenemedi\.'/);
});

test('mesaj bildirimi Mesajlar ekranına kutusuyla gider (B6-4)', () => {
  expect(oku('app/bildirimler.tsx')).toMatch(/router\.navigate\(\{ pathname: '\/mesajlar', params: \{ kutu: hedef\.kutu \} \}\)/);
});
