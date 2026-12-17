/**
 * Burslar ekranının iki parçası (ana sayfa v2): "Burslar" kyk, diğer
 * burslar ve yurt dışı; "Diğer Fırsatlar" destek/gençlik ve yarışmalar.
 * Yeni kategori yok, her kategori tam bir parçada.
 */
import { BURS_SEKMELERI, FIRSAT_KATEGORILERI, sekmeKategorileri } from '../src/veri/firsat';

jest.mock('expo-secure-store', () => ({}));

test('parçalar: sıra, etiket ve kategori eşlemesi', () => {
  expect(BURS_SEKMELERI.map((t) => t.etiket)).toEqual(['Burslar', 'Diğer Fırsatlar']);
  expect(sekmeKategorileri('burslar').map((k) => k.kimlik)).toEqual(['kyk', 'diger-burslar', 'yurt-disi']);
  expect(sekmeKategorileri('diger').map((k) => k.kimlik)).toEqual(['destek-genclik', 'yarismalar']);
});

test('her kategori tam bir parçada; parçalarda olmayan ya da uydurma kategori yok', () => {
  const hepsi = BURS_SEKMELERI.flatMap((t) => [...t.kategoriler]);
  expect([...hepsi].sort()).toEqual(FIRSAT_KATEGORILERI.map((k) => k.kimlik).sort());
  expect(new Set(hepsi).size).toBe(hepsi.length);
});

test('tasarımdaki alt başlıklar (üniversite/vakıf/şirket bursları) veride yok, eklenmedi', () => {
  const etiketler = FIRSAT_KATEGORILERI.map((k) => k.etiket).join(' ');
  expect(etiketler).not.toMatch(/Üniversite Burs|Vak[ıi]f|Şirket Burs/i);
});
