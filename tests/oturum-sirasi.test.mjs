import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/*
  İKİ HESAP KARIŞMASIN (26 Aralık 2026)

  Canlıda oldu (sunucu kaydıyla doğrulandı): A hesabı açık telefonda B'nin
  onay bağlantısı açıldı. A'nın geç dönen profil yanıtı B'nin üstüne yazıldı;
  ekran A, belirteç B idi. RLS A'nın satırını B'ye vermediği için sayfa
  "Öğrenci profilini oluştur" dedi ve yazma denemeleri 403 aldı.

  Burada gerçek `src/lib/auth.ts` derlenip koşuluyor; yalnız supabase
  istemcisi taklit. Yanıtların dönüş sırasını test belirliyor.
*/

const KOK = path.resolve(import.meta.dirname, '..');
let auth;
let gecici;

test.before(async () => {
  gecici = await mkdtemp(path.join(os.tmpdir(), 'oturum-sirasi-'));
  const cikti = path.join(gecici, 'auth.mjs');
  const esbuild = await import('esbuild');
  await (esbuild.build || esbuild.default.build)({
    entryPoints: [path.join(KOK, 'src/lib/auth.ts')],
    outfile: cikti,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
    define: { 'import.meta.env': '{}' },
    plugins: [
      {
        name: 'taklit-supabase',
        setup(b) {
          b.onResolve({ filter: /^\.\/supabase$/ }, () => ({ path: 'taklit', namespace: 'taklit' }));
          b.onLoad({ filter: /.*/, namespace: 'taklit' }, () => ({
            contents: `export const supabase = new Proxy({}, { get: (_, p) => globalThis.__taklitSupabase[p] });`,
          }));
        },
      },
    ],
  });
  auth = await import(pathToFileURL(cikti).href);
});

test.after(async () => {
  delete globalThis.__taklitSupabase;
  if (gecici) await rm(gecici, { recursive: true, force: true });
});

const oturum = (id) => ({ user: { id, email: `${id}@ornek.invalid`, created_at: '2026-01-01', user_metadata: {} } });
/* Sözlerin zinciri bitsin. */
const bekle = async () => {
  for (let i = 0; i < 5; i += 1) await new Promise((c) => setImmediate(c));
};

/** Taklit sunucu + App'in dinleyicisi. `cevapla(kimlik)` o hesabın sıradaki profil isteğini döndürüyor. */
function kur(ilk) {
  const s = { oturum: ilk ? oturum(ilk) : null, okumaHatasi: null, istekler: [] };
  const dinleyenler = new Set();
  globalThis.__taklitSupabase = {
    auth: {
      getSession: async () =>
        s.okumaHatasi ? { data: { session: null }, error: s.okumaHatasi } : { data: { session: s.oturum }, error: null },
      onAuthStateChange: (f) => {
        dinleyenler.add(f);
        return { data: { subscription: { unsubscribe: () => dinleyenler.delete(f) } } };
      },
    },
    from: () => ({
      select: () => ({
        eq: (_, kimlik) => ({
          maybeSingle: () => new Promise((coz) => s.istekler.push({ kimlik, coz })),
        }),
      }),
    }),
  };

  const yayinlar = [];
  const birak = auth.onAuthChange((kullanici, bilgi) => yayinlar.push({ id: kullanici?.userId ?? null, ...bilgi }));

  return {
    s,
    yayinlar,
    birak,
    ekran: () => yayinlar.at(-1)?.id,
    /** auth-js gibi: geri çağrıların sözü bekleniyor. */
    olay: (ad, id) => Promise.all([...dinleyenler].map((f) => f(ad, id ? oturum(id) : null))),
    cevapla: async (kimlik, veri = { role: 'student', full_name: kimlik }) => {
      const sira = s.istekler.findIndex((i) => i.kimlik === kimlik);
      assert.notEqual(sira, -1, `${kimlik} için bekleyen istek yok`);
      s.istekler.splice(sira, 1)[0].coz({ data: veri, error: null });
      await bekle();
    },
    bekleyen: () => s.istekler.map((i) => i.kimlik),
  };
}

test('A geç, B erken biter: ekranda B kalıyor (canlıdaki sıra)', async () => {
  const e = kur('A');
  await bekle();
  void e.olay('TOKEN_REFRESHED', 'A');
  await bekle();
  e.s.oturum = oturum('B');
  void e.olay('SIGNED_IN', 'B');
  await bekle();
  await e.cevapla('B');
  assert.equal(e.ekran(), 'B');
  while (e.bekleyen().includes('A')) await e.cevapla('A');
  assert.equal(e.ekran(), 'B', "A'nın geç yanıtı B'nin üstüne yazıldı");
  e.birak();
});

test('A ekrandayken B açılıyor; ters sırada da B kazanıyor', async () => {
  const e = kur('A');
  await bekle();
  await e.cevapla('A');
  assert.equal(e.ekran(), 'A');
  e.s.oturum = oturum('B');
  void e.olay('SIGNED_IN', 'B');
  await bekle();
  await e.cevapla('B');
  assert.equal(e.ekran(), 'B');
  assert.deepEqual(e.yayinlar.map((y) => y.id), ['A', 'B']);
  e.birak();
});

test('çıkıştan sonra dönen okuma girişli göstermiyor', async () => {
  const e = kur('A');
  await bekle();
  void e.olay('SIGNED_IN', 'A');
  await bekle();
  e.s.oturum = null;
  await e.olay('SIGNED_OUT');
  await bekle();
  while (e.bekleyen().length) await e.cevapla('A');
  assert.equal(e.ekran(), null);
  e.birak();
});

test('hızlı A → B → A: son oturum A, B yanıtı ne zaman dönerse dönsün', async () => {
  const e = kur('A');
  await bekle();
  await e.cevapla('A');
  e.s.oturum = oturum('B');
  void e.olay('SIGNED_IN', 'B');
  await bekle();
  e.s.oturum = oturum('A');
  void e.olay('SIGNED_IN', 'A');
  await bekle();
  while (e.bekleyen().length) await e.cevapla(e.bekleyen()[0]);
  assert.equal(e.ekran(), 'A');
  e.birak();
});

test('B okunurken gelen eski A olayı B okumasını düşürmüyor', async () => {
  const e = kur('A');
  await bekle();
  await e.cevapla('A');
  e.s.oturum = oturum('B');
  void e.olay('SIGNED_IN', 'B');
  void e.olay('TOKEN_REFRESHED', 'A');
  await bekle();
  await e.cevapla('B');
  assert.equal(e.ekran(), 'B');
  e.birak();
});

test('öteki sekmeden geç gelen eski hesap olayı güncel oturumu ezmiyor', async () => {
  /* Yayın kanalı sırayı korumuyor: depoda B varken A'nın yenileme olayı sonradan geliyor. */
  const e = kur('B');
  await bekle();
  await e.cevapla('B');
  void e.olay('TOKEN_REFRESHED', 'A');
  await bekle();
  while (e.bekleyen().length) await e.cevapla(e.bekleyen()[0]);
  assert.equal(e.ekran(), 'B');

  await e.olay('SIGNED_OUT');
  await bekle();
  while (e.bekleyen().length) await e.cevapla(e.bekleyen()[0]);
  assert.equal(e.ekran(), 'B', 'depoda B oturumu dururken eski çıkış olayı misafir bıraktı');
  e.birak();
});

test('INITIAL_SESSION da kimliği duyuruyor, boş gelirse girişli kişiyi düşürmüyor', async () => {
  const e = kur('A');
  void e.olay('INITIAL_SESSION', 'A');
  await bekle();
  assert.deepEqual(e.bekleyen(), ['A'], 'aynı kişi için iki okuma');
  await e.cevapla('A');
  void e.olay('INITIAL_SESSION');
  await bekle();
  assert.equal(e.ekran(), 'A');
  e.birak();
});

test('geri çağrı profil yanıtını beklemiyor (auth-js bildirim zinciri kilitlenmesin)', async () => {
  const e = kur(null);
  await bekle();
  assert.equal(e.ekran(), null);
  e.s.oturum = oturum('A');
  const sonuc = await Promise.race([
    e.olay('SIGNED_IN', 'A').then(() => 'döndü'),
    new Promise((c) => setTimeout(() => c('bekliyor'), 100)),
  ]);
  assert.equal(sonuc, 'döndü');
  await e.cevapla('A');
  assert.equal(e.ekran(), 'A');
  e.birak();
});

test('aynı kişinin tekrar olayları ikinci okuma yapmıyor; satır yoksa sonraki olay yeniden deniyor', async () => {
  const e = kur('A');
  await bekle();
  await e.cevapla('A');
  for (const ad of ['SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED']) await e.olay(ad, 'A');
  await bekle();
  assert.deepEqual(e.bekleyen(), []);
  assert.equal(e.yayinlar.length, 1);
  e.birak();

  const y = kur('A');
  await bekle();
  await y.cevapla('A', null);
  assert.equal(y.ekran(), null);
  await y.olay('SIGNED_IN', 'A');
  await bekle();
  await y.cevapla('A');
  assert.equal(y.ekran(), 'A');
  y.birak();
});

test('emniyet: ekrandaki kişi güncel oturum değilse eşitleniyor, oturum okunamıyorsa hüküm verilmiyor', async () => {
  const e = kur('A');
  await bekle();
  await e.cevapla('A');
  assert.equal(await auth.oturumGuncelMi('A'), true);

  /* Olay hiç gelmedi (donmuş sekme) ama depoda artık B var. */
  e.s.oturum = oturum('B');
  assert.equal(await auth.oturumGuncelMi('A'), false);
  await bekle();
  await e.cevapla('B');
  assert.equal(e.ekran(), 'B');

  e.s.okumaHatasi = new Error('ağ yok');
  await assert.rejects(auth.oturumGuncelMi('B'));
  assert.equal(e.ekran(), 'B');
  e.s.okumaHatasi = null;

  e.s.oturum = null;
  assert.equal(await auth.oturumGuncelMi('B'), false);
  assert.equal(e.ekran(), null);
  e.birak();
});

test('App: hesap değişince baştan kuruluyor, "yok" ve yazma öncesi oturum soruluyor', () => {
  const app = readFileSync(path.join(KOK, 'src/App.tsx'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(app, /if \(onceki && yeni && onceki !== yeni\.userId\) \{\s*onHesapDegisti\(yeni\);\s*return;/);
  assert.match(app, /if \(onceki && !yeni\) hesapVerisiniBirak\(\);/);
  assert.match(app, /key=\{kurulum\.no\}/);
  /* Profil yalnız denetimli okuyucudan geçiyor: import + okuyucunun kendisi. */
  assert.equal(app.match(/\bfetchStudentProfile\b/g).length, 2);
  const olustur = app.slice(app.indexOf('const ogrenciProfiliniOlustur ='));
  assert.ok(
    olustur.indexOf('oturumGuncelMi(kullanici)') > 0 &&
      olustur.indexOf('oturumGuncelMi(kullanici)') < olustur.indexOf('ogrenciProfiliniAc(kullanici)'),
  );
});

test('abonelik bırakılınca geç dönen okuma haber vermiyor', async () => {
  const e = kur('A');
  await bekle();
  e.birak();
  await e.cevapla('A');
  assert.equal(e.yayinlar.length, 0);
});
