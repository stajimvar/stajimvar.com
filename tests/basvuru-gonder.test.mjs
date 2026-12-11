/**
 * BAŞVURU GÖNDERİMİ — ORTAK İŞLEVİN DAVRANIŞI (11 Aralık 2026, mobil A2)
 *
 * `src/lib/basvuru-gonder.ts` web ve mobilin TEK başvuru yolu. Sahte bir
 * Supabase istemcisiyle (ağ yok) sıra, hata ve yazılan alanlar sınanıyor.
 * Bu testler eskiden App.tsx ve queries/index.ts içindeki davranışın
 * birebir aynısını bağlıyor:
 *   · CV kopyası başvurudan ÖNCE; çıkarılamazsa başvuru yine gider.
 *   · Çift başvuru (23505) "Bu ilana zaten başvurdunuz." olarak fırlar ve
 *     paylaşım izni denenmez.
 *   · Paylaşım izni başvurudan SONRA ayrı istekle; düşerse başvuru geçerli.
 *   · Rıza yoksa profil kopyası yazılmaz; dış ilanda CV kopyası yazılmaz.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { basvuruGonder, basvuruKaydiOlustur } from '../src/lib/basvuru-gonder.ts';

function sahteIstemci({ cvIndirHata = false, insertHata = null, izinHata = false } = {}) {
  const cagrilar = [];
  const yazilan = {};
  const client = {
    storage: {
      from: (kova) => ({
        download: async (yol) => {
          cagrilar.push(`cv-indir:${kova}:${yol}`);
          return cvIndirHata ? { data: null, error: new Error('yok') } : { data: new Blob(['%PDF']), error: null };
        },
        upload: async (yol) => {
          cagrilar.push(`cv-yukle:${kova}`);
          yazilan.cvYolu = yol;
          return { data: { path: yol }, error: null };
        },
      }),
    },
    from: (tablo) => ({
      insert: (satir) => {
        cagrilar.push(`insert:${tablo}`);
        yazilan.satir = satir;
        return {
          select: () => ({
            single: async () => (insertHata
              ? { data: null, error: insertHata }
              : { data: { id: 'b1', listing_id: satir.listing_id, student_id: satir.student_id, status: 'applied', match_score: satir.match_score }, error: null }),
          }),
        };
      },
    }),
    rpc: async (ad, args) => {
      cagrilar.push(`rpc:${ad}`);
      yazilan.rpc = args;
      return izinHata ? { data: null, error: { message: 'izin' } } : { data: '2026-12-11T10:00:00Z', error: null };
    },
  };
  return { client, cagrilar, yazilan };
}

const TEMEL = {
  listingId: 'i1',
  studentId: 'o1',
  matchScore: 71.6,
  applicationMethod: 'internal',
  contactShareConsent: true,
  consentVersion: 'v-test',
  profileSnapshot: { ad: 'Ad Soyad' },
};

test('sıra: CV kopyası → başvuru → paylaşım izni', async () => {
  const { client, cagrilar, yazilan } = sahteIstemci();
  const sonuc = await basvuruGonder(client, { ...TEMEL, profilCvYolu: 'o1/profil/cv.pdf', paylasimIzni: true });
  assert.deepEqual(cagrilar, ['cv-indir:cvs:o1/profil/cv.pdf', 'cv-yukle:cvs', 'insert:applications', 'rpc:basvuru_paylasim_izni']);
  assert.match(yazilan.cvYolu, /^o1\/basvurular\//);
  assert.equal(yazilan.satir.cv_snapshot_path, yazilan.cvYolu);
  assert.deepEqual(yazilan.rpc, { p_basvuru: 'b1', p_acik: true });
  assert.equal(sonuc.basvuru.paylasimIzniAt, '2026-12-11T10:00:00Z');
  assert.equal(sonuc.cvEklenemedi, false);
  assert.equal(sonuc.paylasimIzniKaydedilemedi, false);
});

test('CV kopyası çıkarılamazsa başvuru yine gider', async () => {
  const { client, cagrilar, yazilan } = sahteIstemci({ cvIndirHata: true });
  const sonuc = await basvuruGonder(client, { ...TEMEL, profilCvYolu: 'o1/profil/cv.pdf' });
  assert.ok(cagrilar.includes('insert:applications'));
  assert.equal(yazilan.satir.cv_snapshot_path, null);
  assert.equal(sonuc.cvEklenemedi, true);
});

test('çift başvuru aynen fırlar, paylaşım izni denenmez', async () => {
  const { client, cagrilar } = sahteIstemci({ insertHata: { code: '23505', message: 'duplicate' } });
  await assert.rejects(() => basvuruGonder(client, { ...TEMEL, paylasimIzni: true }), /^Error: Bu ilana zaten başvurdunuz\.$/);
  assert.ok(!cagrilar.some((c) => c.startsWith('rpc:')));
});

test('profil şartı hatası sunucunun metniyle', async () => {
  const { client } = sahteIstemci({ insertHata: { code: 'P0001', message: 'Başvuru için profilinde fotoğraf eksik.' } });
  await assert.rejects(() => basvuruGonder(client, TEMEL), /Başvuru için profilinde fotoğraf eksik\. Pencerede tamamlayıp yeniden dene\./);
});

test('paylaşım izni yazılamazsa başvuru geçerli kalır', async () => {
  const { client } = sahteIstemci({ izinHata: true });
  const sonuc = await basvuruGonder(client, { ...TEMEL, paylasimIzni: true });
  assert.equal(sonuc.basvuru.id, 'b1');
  assert.equal(sonuc.paylasimIzniKaydedilemedi, true);
});

test('izin istenmediyse ve CV yoksa yalnız kayıt yazılır', async () => {
  const { client, cagrilar } = sahteIstemci();
  await basvuruGonder(client, TEMEL);
  assert.deepEqual(cagrilar, ['insert:applications']);
});

test('yazılan alanlar web ile aynı: rıza, teslim durumu, yüzey', async () => {
  const { client, yazilan } = sahteIstemci();
  await basvuruKaydiOlustur(client, TEMEL);
  assert.equal(yazilan.satir.match_score, 72);
  assert.equal(yazilan.satir.contact_share_consent_version, 'v-test');
  assert.equal(yazilan.satir.email_delivery_status, 'not_required');
  assert.deepEqual(yazilan.satir.profile_snapshot, { ad: 'Ad Soyad' });
  assert.equal(yazilan.satir.created_via, 'web');
  assert.ok(!('cv_path' in yazilan.satir));
});

test('rıza yoksa StajımVar başvurusu gönderilmez; dış ilanda kopya yazılmaz', async () => {
  const { client, cagrilar } = sahteIstemci();
  await assert.rejects(() => basvuruKaydiOlustur(client, { ...TEMEL, contactShareConsent: false }), /izin vermeden başvuru gönderilemez/);
  assert.deepEqual(cagrilar, []);

  const dis = sahteIstemci();
  await basvuruKaydiOlustur(dis.client, { ...TEMEL, applicationMethod: 'external', contactShareConsent: false, cvSnapshotPath: 'o1/basvurular/x.pdf' });
  assert.equal(dis.yazilan.satir.profile_snapshot, null);
  assert.equal(dis.yazilan.satir.cv_snapshot_path, null);
  assert.equal(dis.yazilan.satir.email_delivery_status, 'skipped_unverified');
});

test('boş profil kopyası yazılmaz; ön eleme cevapları en çok 3; rızalı dış ilanda da kopya yok', async () => {
  const bos = sahteIstemci();
  await basvuruKaydiOlustur(bos.client, { ...TEMEL, profileSnapshot: {} });
  assert.equal(bos.yazilan.satir.profile_snapshot, null);

  const cevap = (i) => ({ soru: `s${i}`, cevap: `c${i}` });
  const uc = sahteIstemci();
  await basvuruKaydiOlustur(uc.client, { ...TEMEL, onElemeCevaplari: [1, 2, 3, 4].map(cevap) });
  assert.deepEqual(uc.yazilan.satir.on_eleme_cevaplari, [1, 2, 3].map(cevap));

  const dis = sahteIstemci();
  await basvuruKaydiOlustur(dis.client, { ...TEMEL, applicationMethod: 'external', onElemeCevaplari: [cevap(1)] });
  assert.equal(dis.yazilan.satir.profile_snapshot, null);
  assert.equal(dis.yazilan.satir.on_eleme_cevaplari, null);
});
