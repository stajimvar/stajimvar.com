import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* YAZI PAYLAŞIMI (19 Aralık 2026, "X gibi"): fotoğrafsız, en çok 280 karakter. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const GOC = oku('supabase/migrations/20270327010000_yazi_paylasimi.sql');
const SORGU = oku('src/lib/queries/sosyal.ts');
const KUTU = oku('src/components/sosyal/YaziPaylasimKutusu.tsx');

test('sunucu: boş medya yalnız 1..280 karakter metinle yayına çıkıyor', () => {
  assert.match(GOC, /if adet = 0 then/);
  assert.match(GOC, /'yazi-bos'/);
  assert.match(GOC, /char_length\(hedef\.aciklama\) > 280[\s\S]*?'yazi-280'/);
  assert.match(GOC, /if adet > 10 then/);
  assert.match(oku('.github/workflows/pr-dogrulama.yml'), /supabase\/tests\/yazi-paylasimi\.test\.sql/);
});

test('istemci: yaziPaylas aynı üç adımlı yolu boş medyayla kullanıyor', () => {
  assert.match(SORGU, /export const YAZI_EN_FAZLA = 280;/);
  assert.match(SORGU, /db\.rpc\('sosyal_paylasim_tamamla', \{ p_post_id: postId, p_medya: \[\] \}\)/);
  assert.match(KUTU, /\{metin\.length\}\/\{YAZI_EN_FAZLA\}/);
  assert.match(KUTU, /etiket="Fotoğraf"/);
});

test('akış, profil ızgarası ve paylaşım ayrıntısı metni gösteriyor', () => {
  assert.match(oku('src/components/sosyal/AkisKarti.tsx'), /paylasim\.gorselSayisi === 0 \?/);
  assert.match(oku('src/components/sosyal/PaylasimIzgarasi.tsx'), /!paylasim\.kapakYolu && paylasim\.aciklama &&/);
  assert.match(oku('src/components/sosyal/PaylasimGovdesi.tsx'), /\{paylasim\.aciklama \?\? 'Bu paylaşımda görsel yok\.'\}/);
  for (const p of ['src/components/sosyal/AgimSayfasi.tsx', 'src/components/sosyal/KulupSayfasi.tsx']) {
    assert.match(oku(p), /<YaziPaylasimKutusu/);
  }
});
