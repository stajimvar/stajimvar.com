import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const sayfa = oku('src/components/OpportunitiesPage.tsx');
const yan = oku('src/components/FirsatYanAyrinti.tsx');

/* 29 Aralık 2026, kullanıcı isteği: burs, program ve yarışma sayfaları İlanlar gibi. */
test('fırsatlar geniş ekranda İlanlar düzeninde: süzgeç, kompakt liste, sağda seçili fırsat', () => {
  assert.match(sayfa, /const yanAyrinti = useCokGenisEkran\(\);/);
  assert.match(sayfa, /grid-cols-\[15rem_26\.875rem_minmax\(0,1fr\)\]/, 'İlanlar ile aynı sütun ölçüleri');
  assert.match(sayfa, /useIlanSecimi\(gorunenIdler, yanAyrinti, false\)/, 'aynı seçim kuralı; "Baktın" yazılmıyor');
  assert.match(sayfa, /<KompaktFirsatKarti/);
  assert.match(sayfa, /<FirsatYanAyrinti/);
  /* Dar ekranda onaylı satır kartı duruyor. */
  assert.match(sayfa, /\) : \(\s*<Card/);
});

test('bölge hapları sayıyı listeyle aynı tabandan alıyor; panelde bölge ikinci kez yok', () => {
  assert.match(sayfa, /const bolgeSayilari = React\.useMemo\(\(\) => \{\s*let liste = taban\.filter\(bolgeDisiSuzgec\);/);
  assert.match(sayfa, /bolgeUstte=\{yanAyrinti\}/);
  assert.match(sayfa, /\{!bolgeUstte && \(\s*<FiltreBlogu baslik="Nerede">/);
});

test('süzgeç adresi yazılırken geçmiş kaydı (seçili fırsat) korunuyor', () => {
  assert.match(sayfa, /window\.history\.replaceState\(window\.history\.state, '', `\$\{path\}\$\{sorgu\}`\)/);
  assert.doesNotMatch(sayfa, /replaceState\(\{\}, ''/);
});

test('yan kutu: tutar yalnız doğrulanmışsa, kart kimliği kancanın aradığı önekte', () => {
  assert.match(yan, /!tutar\.bilinmiyor && tutar\.metin && <BilgiKutusu Ikon=\{Banknote\} etiket="Tutar">/);
  assert.match(yan, /id=\{`internship-card-\$\{item\.id\}`\}/);
  assert.match(yan, /'Fırsatın tamamını gör ve başvur'/);
});
