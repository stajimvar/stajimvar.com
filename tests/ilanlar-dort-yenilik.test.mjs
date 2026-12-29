import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BAKILAN_ANAHTARI, EN_COK_BAKILAN, bakilanDeposuKur, bakilanlariCoz } from '../src/lib/bakilan-ilanlar.mjs';
import { benzerIlanlar } from '../src/lib/benzer-ilanlar.mjs';
import { ilanSecimiKur, secimKaydiEkle, secimKaydiOku } from '../src/lib/ilan-secimi.mjs';
import { SUZGEC_DONUSU_OMRU_MS, saklananSuzgecleriAl, suzgecleriSakla, gecmistekiSuzgecler, suzgecleriGecmiseYaz } from '../src/lib/suzgec-donusu.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const gorunum = oku('src/components/MatchedInternshipsView.tsx');
const yan = oku('src/components/IlanYanAyrinti.tsx');
const kaydet = oku('src/components/AramayiKaydet.tsx');

const sahteDepo = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};

test('baktın: yalnız kimlik saklanıyor, sayı sınırlı, en eski önce düşüyor', () => {
  const depo = sahteDepo();
  const b = bakilanDeposuKur(() => depo);
  for (let i = 0; i < EN_COK_BAKILAN + 5; i++) b.ekle(`i${i}`);
  const yazilan = JSON.parse(depo.getItem(BAKILAN_ANAHTARI));
  assert.equal(yazilan.length, EN_COK_BAKILAN);
  assert.equal(b.bakildiMi('i0'), false);
  assert.equal(b.bakildiMi(`i${EN_COK_BAKILAN + 4}`), true);
  assert.equal(bakilanDeposuKur(() => depo).bakildiMi('i10'), true, 'sonraki açılışta da duruyor');
});

test('baktın: depo kapalı ya da bozuksa sessiz geçiyor, haber bir kez gidiyor', () => {
  const b = bakilanDeposuKur(() => {
    throw new Error('kapalı');
  });
  let n = 0;
  b.abone(() => n++);
  b.ekle('x');
  b.ekle('x');
  assert.equal(b.bakildiMi('x'), true);
  assert.equal(n, 1);
  for (const ham of [null, '{', '{"a":1}', '5']) assert.deepEqual(bakilanlariCoz(ham), []);
});

test('baktın yalnız kullanıcının seçiminde ve ilan sayfasında yazılıyor', () => {
  const kanca = oku('src/lib/ilan-secimi-kancasi.ts');
  assert.equal(kanca.split('bakilanIlanlar.ekle(').length, 2);
  assert.match(kanca, /const sec = React\.useCallback\([\s\S]{0,200}bakilanIlanlar\.ekle\(id\)/);
  assert.match(oku('src/components/ListingPage.tsx'), /if \(acilanId\) bakilanIlanlar\.ekle\(acilanId\);/);
  assert.match(yan, /useBakildi\(ilan\.id\) && !secili && !basvuruldu/);
  assert.match(oku('src/components/InternshipCard.tsx'), /useBakildi\(listing\.id\) && sade && !basvuruldu/);
});

test('dış başvuru yalnız "Başvurdum" kaydından; okunamazsa etiket yok', () => {
  const k = oku('src/lib/dis-basvurular.ts');
  assert.match(k, /s\.channel === 'external' && s\.listingId && s\.personalStatus !== 'vazgectim'/);
  assert.match(k, /\.catch\(\(\) => undefined\)/);
  assert.match(gorunum, /useDisBasvurular\(anaGiris \? null : \(student\?\.id \?\? null\)\)/);
});

const ilan = (id, ek = {}) => ({ id, title: 'İlan', description: '', alanIdleri: ['a'], il: 'İstanbul', city: 'İstanbul', countryCode: 'TR', postedAt: '2026-12-01', ...ek });
const idler = (l) => l.map((x) => x.id);

test('benzer: ortak alan şart, il önce; kendisi, kapanan ve alanı farklı olan yok', () => {
  const ben = ilan('ben');
  const adaylar = [
    ben,
    ilan('ankara', { il: 'Ankara', city: 'Ankara', postedAt: '2026-12-20' }),
    ilan('istanbul'),
    ilan('baska-alan', { alanIdleri: ['b'] }),
    ilan('dolmus', { applicationDeadline: '2026-12-27' }),
    ilan('kapali', { sourceStatus: 'kapali' }),
    ilan('yurtdisi', { il: null, city: 'Berlin', countryCode: 'DE', postedAt: '2026-12-25' }),
  ];
  assert.deepEqual(idler(benzerIlanlar(ben, adaylar, { bugun: '2026-12-28' })), ['istanbul', 'ankara', 'yurtdisi']);
  assert.deepEqual(benzerIlanlar(ben, [ben, ilan('x', { alanIdleri: ['b'] })], { bugun: '2026-12-28' }), []);
  assert.equal(benzerIlanlar(ben, Array.from({ length: 9 }, (_, i) => ilan(`n${i}`)), { bugun: '2026-12-28' }).length, 3);
});

test('benzer: alan yoksa metindeki bölüm, o da yoksa il', () => {
  const b = ilan('b', { alanIdleri: [], description: 'Makine Mühendisliği öğrencileri' });
  const uyan = ilan('u', { alanIdleri: [], il: 'Ankara', city: 'Ankara', description: 'Mechanical Engineering' });
  assert.deepEqual(idler(benzerIlanlar(b, [uyan, ilan('v', { alanIdleri: [] })], { bugun: '2026-12-28' })), ['u']);
  const bos = ilan('bos', { alanIdleri: [] });
  assert.deepEqual(idler(benzerIlanlar(bos, [ilan('ayni-il'), ilan('oteki', { il: 'Ankara', city: 'Ankara' })], { bugun: '2026-12-28' })), ['ayni-il']);
});

test('liste dışı seçim: benzer ilan açılıyor, liste uzayınca kalıyor, süzgeçle düşüyor', () => {
  const s = ilanSecimiKur();
  s.listeyiYaz(['a', 'b']);
  s.sec('disari');
  assert.equal(s.oku(), 'disari');
  assert.equal(s.disaridaMi(), true);
  s.listeyiYaz(['a', 'b', 'c']);
  assert.equal(s.oku(), 'disari');
  s.listeyiYaz(['b']);
  assert.equal(s.oku(), 'b');
  const kayit = secimKaydiOku(secimKaydiEkle(null, 'disari', null, true));
  assert.deepEqual(kayit, { id: 'disari', ust: null, disarida: true });
  const d = ilanSecimiKur(kayit.id, true);
  d.listeyiYaz(['a', 'b']);
  assert.equal(d.oku(), 'disari', 'ilan sayfasından geri dönüşte');
});

test('girişten dönüş: süzgeçler bir kez geri geliyor, eskiyen gelmiyor', () => {
  const depo = sahteDepo();
  suzgecleriSakla({ donem: 'Yaz' }, () => depo, 1000);
  assert.deepEqual(saklananSuzgecleriAl(() => depo, 2000), { donem: 'Yaz' });
  assert.equal(saklananSuzgecleriAl(() => depo, 2000), null);
  suzgecleriSakla({ donem: 'Yaz' }, () => depo, 1000);
  assert.equal(saklananSuzgecleriAl(() => depo, 1000 + SUZGEC_DONUSU_OMRU_MS), null);
});

test('aramayı kaydet: ekranda tek düğme, e-posta kapalı, kaydedilemeyen adıyla yazıyor', () => {
  assert.match(gorunum, /onToast && \(anaGiris \|\| !genisEkran\) &&/);
  assert.match(gorunum, /const kaydetSatiriVar = Boolean\(!anaGiris && genisEkran && onToast && aramaEtkin\);/);
  assert.match(kaydet, /const \[eposta, setEposta\] = React\.useState\(false\);/);
  assert.match(kaydet, /Seçili ama kaydedilemeyen: \{kaydedilemeyen\.join\(', '\)\}/);
  for (const ad of ['Çalışma türü', 'Sektör', 'Son başvuru tarihi', 'Sana uygun', 'Şehir: Diğer']) {
    assert.ok(gorunum.slice(gorunum.indexOf('const kaydedilemeyenSuzgecler')).includes(`'${ad}'`), ad);
  }
});

test('daha fazla filtre: gizli grupta seçim varsa sayısı düğmede', () => {
  assert.match(gorunum, /aria-expanded=\{dahaFazlaFiltre\}/);
  assert.match(gorunum, /!dahaFazlaFiltre && gizliSecimSayisi > 0 && ` \(\$\{gizliSecimSayisi\} seçili\)`/);
  assert.match(gorunum, /useState\(gizliSecimSayisi > 0\)/);
});

test('ilandan geri dönüş: süzgeçler listenin geçmiş kaydında, öteki durum korunuyor', () => {
  const gecmis = { state: { listeAdimi: 2 }, replaceState(s) { this.state = s; } };
  assert.deepEqual(gecmistekiSuzgecler(() => gecmis), {});
  suzgecleriGecmiseYaz({ selectedCity: 'Bursa' }, () => gecmis);
  assert.deepEqual(gecmis.state, { listeAdimi: 2, ilanSuzgecleri: { selectedCity: 'Bursa' } });
  assert.equal(gecmistekiSuzgecler(() => gecmis).selectedCity, 'Bursa');
  assert.deepEqual(gecmistekiSuzgecler(() => null), {});
});
