import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bildirimKisisi } from '../src/lib/bildirim-kisisi.mjs';

/* YORUMLAR (19 Aralık 2026, "Facebook gibi"): yorum + tek seviye yanıt + yorumda kalp. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const GOC = oku('supabase/migrations/20270328010000_paylasim_yorumlari.sql');
const BOLUM = oku('src/components/sosyal/YorumBolumu.tsx');
const KART = oku('src/components/sosyal/AkisKarti.tsx');

test('sunucu: tek kapı, tek seviye yanıt, engel, gizli beğenen kimliği', () => {
  assert.match(GOC, /sosyal_gizli\.paylasim_gorunur\(post_id\)/);
  assert.match(GOC, /'yanit-tek-seviye'/);
  assert.match(GOC, /not sosyal_gizli\.engelli_mi\(sosyal_gizli\.paylasim_sahibi\(post_id\)\)/);
  assert.match(GOC, /create policy "yorum begenisi yalniz sahibine okunur"[\s\S]*?using \(user_id = auth\.uid\(\)\)/);
  assert.match(GOC, /char_length\(btrim\(metin\)\) between 1 and 500/);
  assert.match(oku('.github/workflows/pr-dogrulama.yml'), /supabase\/tests\/paylasim-yorumlari\.test\.sql/);
});

test('bildirimler kişinin fotoğrafıyla çiziliyor', () => {
  const kisi = 'c0a00002-0000-4000-8000-000000000002';
  const yorum = 'c0a0c001-0000-4000-8000-000000000001';
  for (const tur of ['yorum', 'yanit', 'yorumbegeni']) assert.equal(bildirimKisisi(`${tur}:${yorum}:${kisi}`), kisi);
  const kisiTurleri = oku('src/lib/sistem-bildirimi.mjs');
  for (const t of ['paylasim_yorum', 'yorum_yanit', 'yorum_begeni']) assert.match(kisiTurleri, new RegExp(`'${t}'`));
});

test('arayüz: kartta yorum düğmesi ve sayısı, bölümde kalp, Yanıtla, Sil', () => {
  assert.match(KART, /aria-label="Yorumlar"/);
  assert.match(KART, /<YorumBolumu postId=\{paylasim\.id\}/);
  assert.match(BOLUM, /aria-label=\{y\.begendim \? 'Yorum beğenisini kaldır' : 'Yorumu beğen'\}/);
  assert.match(BOLUM, />\s*Yanıtla\s*</);
  assert.match(BOLUM, /\{y\.silebilir && \(/);
  assert.match(oku('src/components/sosyal/PaylasimSayfasi.tsx'), /yorumlarAcikBaslar/);
  for (const p of ['src/components/sosyal/AgimSayfasi.tsx', 'src/components/sosyal/KulupSayfasi.tsx']) {
    assert.match(oku(p), /yorumSayilariGetir\(idler\)/);
  }
});
