/** Profildeki "Medya" yalnız fotoğraflı paylaşımlar (29 Aralık 2026, kullanıcı isteği). */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const oku = (y) => readFileSync(new URL(`../src/components/sosyal/${y}.tsx`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('kendi profilinde ve ziyaretçi görünümünde ızgara süzülmüş listeyi alıyor; liste süzülmüyor', () => {
  for (const y of ['SosyalProfilSayfasi', 'SosyalProfilGorunumu']) {
    const k = oku(y);
    assert.match(k, /const fotograflilar = React\.useMemo\(\(\) => paylasimlar\.filter\(fotografliMi\), \[paylasimlar\]\);/, y);
    assert.match(k, /<PaylasimIzgarasi\s+paylasimlar=\{fotograflilar\}\s+bosMetni="Henüz fotoğraf yok\."/, y);
    assert.match(k, /<ProfilPaylasimListesi\s+paylasimlar=\{paylasimlar\}/, y);
  }
  assert.match(oku('PaylasimIzgarasi'), /export const fotografliMi = \(paylasim: SosyalPaylasim\) => paylasim\.gorselSayisi > 0;/);
});

test('"başkası gibi gör" aynı bileşenden; arşiv yazıları göstermeyi sürdürüyor', () => {
  assert.match(oku('DisaridanProfil'), /<SosyalProfilGorunumu/);
  assert.doesNotMatch(oku('SahipListesi'), /fotografliMi/);
  assert.match(oku('PaylasimIzgarasi'), /!paylasim\.kapakYolu && paylasim\.aciklama && \(/);
});

test('yazı paylaşımı Medya’dan kalkınca arşivlemesi kartın menüsünde', () => {
  const m = oku('PaylasimSecenekleri');
  assert.match(m, /onArsivle\(\);/);
  assert.match(m, /Arşivle/);
  assert.match(oku('AkisKarti'), /onArsivle=\{\(\) => setOnay\('arsivle'\)\}/);
  assert.match(oku('PaylasimSil'), /yap: paylasimiArsivle/);
});
