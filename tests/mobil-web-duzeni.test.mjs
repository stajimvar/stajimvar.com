import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Telefondaki web sitesi masaüstü düzenine yetişti (21 Aralık 2026). */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Topluluk: telefonda ikinci paylaşımdan sonra kulüpler ve tanışabileceğin kişiler', () => {
  const agim = oku('src/components/sosyal/AgimSayfasi.tsx');
  assert.match(agim, /const mobilOneriler = !genisEkran \? \(/);
  assert.match(agim, /\{sira === Math\.min\(1, gosterilenAkis\.length - 1\) && mobilOneriler\}/);
});

test('Profiller: geniş ekran altında "Hakkında" sekmesi sağ sütun kartlarını gösteriyor', () => {
  const sahip = oku('src/components/sosyal/SosyalProfilSayfasi.tsx');
  assert.match(sahip, /React\.useContext\(ProfilHakkindaIcerigi\)/);
  assert.match(sahip, /t\.id === 'hakkinda' \? 'xl:hidden' : ''/);
  assert.match(oku('src/components/StudentProfileView.tsx'), /<ProfilHakkindaIcerigi\.Provider value=\{yanKartlar\}>/);
  const ziyaretci = oku('src/components/sosyal/SosyalProfilGorunumu.tsx');
  assert.match(ziyaretci, /<ZiyaretciYanSutun profil=\{profil\} onNavigate=\{onNavigate\} \/>/);
});

test('Ana sayfa: telefonda da vitrin; tek sütunda sıralı', () => {
  const app = oku('src/App.tsx');
  assert.match(app, /const anaSayfaVitriniGoster = kabukRolu === 'student' && temizYol === '\/' && !stajIlanlariAdresi;/);
  const vitrin = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
  assert.match(vitrin, /grid grid-cols-1 gap-3 px-4 pt-3 sm:px-0 lg:grid-cols-\[minmax\(0,3fr\)_minmax\(300px,1fr\)\]/);
  for (const sira of ['order-1', 'order-2', 'order-3', 'order-4', 'order-5', 'order-6', 'order-7']) assert.ok(vitrin.includes(sira), sira);
});
