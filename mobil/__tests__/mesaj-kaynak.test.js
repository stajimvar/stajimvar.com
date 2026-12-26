/**
 * Mesajlar kaynak denetimi (mobil B6-4). Düz JS: tip denetimine Node
 * tipleri eklemeden dosya okunuyor (kaynak-denetimi.test.js ile aynı neden).
 *
 * Neyi koruyor: tablolara istemciden yazma yok (sunucu kuralı RPC'de),
 * şikâyet/engelleme bu aşamada yok, Hermes'te garantisi olmayan
 * crypto.randomUUID yok, her Realtime aboneliğinin temizleyicisi bir etki
 * dönüşünde çağrılıyor, yatay çip satırı yok (kullanıcı kuralı).
 */
const { readFileSync } = require('fs');
const { join } = require('path');

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');
/* Yorumlar gerekçe anlatırken yasak sözcükleri anabiliyor; denetim koda bakar. */
const kod = (yol) => oku(yol).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const DOSYALAR = [
  'src/veri/mesaj.ts',
  'app/mesajlar.tsx',
  'app/sohbet/[id].tsx',
  'app/sohbet/yeni.tsx',
  'src/bilesenler/MesajYazmaKutusu.tsx',
  'app/(sekmeler)/_layout.tsx',
  'src/bilesenler/KarsiGorseli.tsx',
];

test.each(DOSYALAR)('%s: mesaj tablolarına yazma, şikâyet, engelleme, crypto yok', (yol) => {
  const k = kod(yol);
  /* .from('mesajlar' | 'sohbetler' | 'sohbet_okumalari') zincirinde yazma yöntemi yok. */
  for (const m of k.matchAll(/\.from\(\s*['"]([a-z_]+)['"]\s*\)([\s\S]{0,400})/g)) {
    if (['mesajlar', 'sohbetler', 'sohbet_okumalari'].includes(m[1])) {
      expect([yol, m[1], /\.(insert|update|delete|upsert)\(/.test(m[2])]).toEqual([yol, m[1], false]);
    }
  }
  expect([yol, /\.(insert|update|delete|upsert)\(/.test(k)]).toEqual([yol, false]);
  expect([yol, /reports|sikayet|şikâyet|engelle/i.test(k)]).toEqual([yol, false]);
  expect([yol, /crypto/.test(k)]).toEqual([yol, false]);
  expect([yol, /createSignedUrl/.test(k)]).toEqual([yol, false]);
});

test('yalnız web\'in RPC yolları çağrılıyor', () => {
  const k = kod('src/veri/mesaj.ts');
  const rpcler = [...k.matchAll(/\.rpc\(\s*'([a-z_]+)'/g)].map((m) => m[1]).sort();
  expect(rpcler).toEqual(
    ['gorusme_davetine_yanit', 'mesaj_gonder', 'mesaj_sayaclari', 'sohbet_istegini_kabul_et', 'sohbet_istegini_sil', 'sohbet_kimligi', 'sohbet_okundu', 'sohbetlerim'].sort(),
  );
  expect([...k.matchAll(/\.from\(\s*'([a-z_]+)'/g)].map((m) => m[1])).toEqual(['mesajlar']);
});

test('Realtime aboneliklerinin temizleyicisi etki dönüşünde çağrılıyor', () => {
  const beklenen = [
    ['app/mesajlar.tsx', 'gelenKutusunuDinle', 'useFocusEffect'],
    ['app/sohbet/[id].tsx', 'sohbetiDinle', 'useFocusEffect'],
    ['app/(sekmeler)/_layout.tsx', 'gelenKutusunuDinle', 'useEffect'],
  ];
  for (const [yol, dinle, etki] of beklenen) {
    const k = kod(yol);
    const cagri = k.indexOf(`const kapat = ${dinle}(`);
    expect([yol, cagri > -1]).toEqual([yol, true]);
    /* Abonelik, ön plan koşuluna bağlı bir etkinin içinde ve dönüşü temizleyici. */
    const etkiBasi = k.lastIndexOf(`${etki}(`, cagri);
    expect([yol, etkiBasi > -1]).toEqual([yol, true]);
    expect([yol, /!onPlanda\) return;/.test(k.slice(etkiBasi, cagri))]).toEqual([yol, true]);
    expect([yol, /^\s*return \(\) => kapat\(\);/m.test(k.slice(cagri, cagri + 2500))]).toEqual([yol, true]);
    /* Abonelik etkinin dışında başka yerde açılmıyor. */
    expect([yol, k.split(`${dinle}(`).length - 1]).toEqual([yol, 1]);
  }
});

test('yatay kayan çip satırı yok; kutu seçici bölümlü KapsamSecici', () => {
  for (const yol of ['app/mesajlar.tsx', 'app/sohbet/[id].tsx']) {
    expect([yol, /horizontal/.test(kod(yol))]).toEqual([yol, false]);
  }
  expect(kod('app/mesajlar.tsx')).toMatch(/<KapsamSecici<SohbetKutusu>/);
});

test('liste ekranı kendi hata cümlesini gösteriyor; misafire giriş, girişliye liste', () => {
  const k = kod('app/mesajlar.tsx');
  expect(k).toMatch(/sunucuMetni="Mesajlar şu an yüklenemedi\."/);
  expect(k).toMatch(/oturum\.durum === 'misafir'/);
  expect(k).toMatch(/router\.push\(\{ pathname: '\/sohbet\/\[id\]', params: \{ id: sohbet\.sohbetId \} \}\)/);
});

test('sekme rozeti yalnız girişte; Realtime kanalı sekme düzeninde doğrudan açılmıyor', () => {
  const k = kod('app/(sekmeler)/_layout.tsx');
  expect(k).toMatch(/return kullaniciId \? rozetMetni\(toplam\) : null;/);
  expect(k).toMatch(/tabBarBadge: mesajRozeti \?\? undefined/);
  expect(/\.channel\(/.test(k)).toBe(false);
});
