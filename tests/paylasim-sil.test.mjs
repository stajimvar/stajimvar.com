/**
 * Paylaşımı kalıcı silme (29 Aralık 2026, kullanıcı isteği).
 *
 * `paylasimSil` gerçek kaynaktan çıkarılıp sahte istemciyle ÇALIŞTIRILIYOR;
 * ağ yok. Arayüz tarafı kaynaktan okunuyor.
 */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import ts from 'typescript';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const S = 'src/components/sosyal/';
const sorgular = oku('src/lib/queries/sosyal.ts');

const bas = sorgular.indexOf('export async function paylasimSil(');
const kaynak = sorgular.slice(bas, sorgular.indexOf('\n}\n', bas) + 2).replace('export ', '');
const js = ts.transpileModule(kaynak, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

class SosyalHata extends Error {
  constructor(mesaj, kod) {
    super(mesaj);
    this.kod = kod;
  }
}

function kur({ medya = { data: [{ storage_path: 'u/p/1.webp' }, { storage_path: 'u/p/2.webp' }] }, silme = { data: [{ id: 'p' }] }, depo } = {}) {
  const iz = [];
  const gunluk = [];
  const db = {
    from: (tablo) => ({
      select: () => ({ eq: async (k, v) => (iz.push(`oku ${tablo} ${k}=${v}`), medya) }),
      delete: () => ({ eq: (k, v) => ({ select: async () => (iz.push(`sil ${tablo} ${k}=${v}`), silme) }) }),
    }),
    storage: {
      from: (kova) => ({
        remove: async (yollar) => {
          iz.push(`depo ${kova} ${yollar.join(',')}`);
          if (depo instanceof Error) throw depo;
          return depo ?? { data: yollar.map((name) => ({ name })) };
        },
      }),
    },
  };
  const sil = new Function('db', 'SosyalHata', 'bellektenSil', 'SOSYAL_PAYLASIM_KOVASI', 'console', `${js}; return paylasimSil;`)(
    db, SosyalHata, (...o) => iz.push(`bellek ${o.join(',')}`), 'kova', { error: (...a) => gunluk.push(a) },
  );
  return { sil, iz, gunluk };
}

test('sıra: yollar okunuyor, satır siliniyor, bellek düşüyor, dosyalar en son', async () => {
  const { sil, iz, gunluk } = kur();
  await sil('p');
  assert.deepEqual(iz, ['oku post_media post_id=p', 'sil posts id=p', 'bellek akis,kulup:', 'depo kova u/p/1.webp,u/p/2.webp']);
  assert.equal(gunluk.length, 0);
});

test('sıfır satır başarı değil: hata veriyor, dosyaya ve belleğe dokunmuyor', async () => {
  const { sil, iz } = kur({ silme: { data: [] } });
  await assert.rejects(sil('p'), (h) => h.kod === 'satir-yok' && /kaldırdığı paylaşımlar silinemez/.test(h.message));
  assert.deepEqual(iz, ['oku post_media post_id=p', 'sil posts id=p']);
});

test('sunucu hatasında sade cümle; ham metin kullanıcıya gitmiyor', async () => {
  const { sil, iz, gunluk } = kur({ silme: { data: null, error: { message: 'permission denied' } } });
  await assert.rejects(sil('p'), (h) => h.message === 'Paylaşım silinemedi. Yeniden deneyebilirsin.');
  assert.equal(iz.some((s) => s.startsWith('depo')), false);
  assert.equal(gunluk.length, 1);
});

test('yollar okunamazsa silme hiç başlamıyor', async () => {
  const { sil, iz } = kur({ medya: { data: null, error: { message: 'x' } } });
  await assert.rejects(sil('p'));
  assert.deepEqual(iz, ['oku post_media post_id=p']);
});

test('dosya silinemezse kullanıcıya hata yok ama günlüğe yazılıyor', async () => {
  for (const depo of [{ data: null, error: { message: 'x' } }, { data: [] }, new Error('ağ')]) {
    const { sil, gunluk } = kur({ depo });
    await sil('p');
    assert.equal(gunluk.length, 1);
  }
});

test('yazı paylaşımında depoya istek yok', async () => {
  const { sil, iz } = kur({ medya: { data: [] } });
  await sil('p');
  assert.equal(iz.some((s) => s.startsWith('depo')), false);
});

test('onay: metin, ilk odak Vazgeç, silinirken kilit, tuşlar alttaki katmana ulaşmıyor', () => {
  const onay = oku(`${S}PaylasimSil.tsx`);
  assert.match(onay, /role="alertdialog"/);
  assert.match(onay, /Bu paylaşım silinsin mi\?/);
  assert.match(onay, /Fotoğrafları, beğenileri ve yorumlarıyla birlikte kalıcı olarak silinir\. Geri alınamaz\./);
  assert.match(onay, /else vazgecRef\.current\?\.focus\(\)/);
  assert.equal((onay.match(/disabled=\{siliniyor\}/g) ?? []).length, 2);
  assert.match(onay, /stopImmediatePropagation/);
  assert.match(onay, /addEventListener\('keydown', tusaBas, true\)/);
});

test('"Sil" yalnız sahip dallarında', () => {
  const govde = oku(`${S}PaylasimGovdesi.tsx`);
  assert.match(govde, /\{sahibiMi && silAcik && \(\s*<PaylasimSilOnayi/);
  assert.match(govde, /\{sahibiMi && arsivAsamasi === 'kapali' && \([\s\S]{0,1200}SIL_DUGMESI/);
  assert.match(oku(`${S}KulupPaylasimMenusu.tsx`), /\{benimMi && \(\s*<SilMenuSatiri/);
  assert.match(oku(`${S}KulupPaylasimMenusu.tsx`), /\{silAcik && benimMi && <PaylasimSilOnayi/);
  assert.match(oku(`${S}SahipListesi.tsx`), /onSil=\{kip === 'arsiv' \?/);
  assert.match(oku(`${S}AkisKarti.tsx`), /\{onKaldirildi && \(\s*<PaylasimSecenekleri/);
  /* Ziyaretçi görünümü ve "başkası gibi gör" silme çağrısını hiç vermiyor. */
  for (const d of ['SosyalProfilGorunumu', 'DisaridanProfil', 'ProfildeTopluluk']) assert.doesNotMatch(oku(`${S}${d}.tsx`), /onSilindi|onKaldirildi/);
});

test('silinince liste, öne çıkan ve sayaç birlikte değişiyor', () => {
  const sayfa = oku(`${S}SosyalProfilSayfasi.tsx`);
  const g = sayfa.slice(sayfa.indexOf('const paylasimKaldirildi ='), sayfa.indexOf('const paylasimKaldirildi =') + 900);
  assert.match(g, /setPaylasimlar\(\(onceki\) => onceki\.filter/);
  assert.match(g, /oneCikanId === postId \? \{ \.\.\.v, oneCikanId: null \}/);
  assert.match(g, /setSayacDeneme/);
  assert.match(sayfa, /onKaldirildi=\{paylasimKaldirildi\}/);
  assert.match(sayfa, /onSilindi=\{\(id\) => paylasimKaldirildi\(id, 'sil'\)\}/);
});
