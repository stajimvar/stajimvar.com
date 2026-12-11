/**
 * BİR SAAT OKUNMAMIŞ MESAJ E-POSTASI (20270308010000, mobil A6)
 *
 * Veritabanı kuralları (bir saat, okundu, tercih, seri başına tek e-posta,
 * istek hariç, beş eski tür) supabase/tests/mesaj-epostasi.test.sql'de.
 * Burada şablon, iki göndericinin aynılığı ve eski türlerin regresyonu.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { MESAJ_KONUSU, govdeKur, konuKur, mesajHtml } from '../scripts/bildirim-epostasi.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');
const goc = oku('supabase/migrations/20270308010000_mesaj_epostasi.sql');
const kod = goc.replace(/\/\*[\s\S]*?\*\//g, '');
const edge = oku('supabase/functions/eposta-tetik/index.ts');

const satir = { id: 'n1', alici: 'a@ornek.test', tur: 'yeni_mesaj', baslik: 'Ayşe sana mesaj gönderdi.', govde: 'GIZLI-METIN', hedef: '/mesajlar' };

test('mesaj e-postası metinsiz: gövde alanı hiç kullanılmıyor', () => {
  const html = govdeKur(satir);
  assert.equal(konuKur(satir), 'Okunmamış bir mesajın var');
  assert.match(html, /Ayşe sana mesaj gönderdi\./);
  assert.match(html, /mesajın içeriği e-postada yer almaz/);
  assert.match(html, /https:\/\/stajimvar\.com\/ayarlar\/bildirimler/);
  assert.doesNotMatch(html, /GIZLI-METIN/);
  assert.doesNotMatch(mesajHtml.toString(), /govde/);
});

test('iki gönderici (anında tetik ve GitHub yedeği) aynı metni kullanıyor', () => {
  assert.ok(edge.includes(`const MESAJ_KONUSU = '${MESAJ_KONUSU}';`));
  const satirlar = (kaynak, ad) => {
    const bas = kaynak.indexOf(ad);
    return kaynak.slice(bas, kaynak.indexOf("].join('\\n')", bas)).split('\n').map((s) => s.trim()).filter((s) => s.startsWith("'") || s.startsWith('`'));
  };
  const betik = satirlar(oku('scripts/bildirim-epostasi.mjs'), 'export function mesajHtml(b)').map((s) => s.replace('kacir(b.baslik)', 'kacir(baslik)'));
  assert.deepEqual(satirlar(edge, 'function mesajHtml(baslik'), betik);
  assert.match(edge, /const html = mesaj \? mesajHtml\(b\.baslik\)/);
  assert.match(edge, /mesaj \? MESAJ_KONUSU : tekSatir\(b\.baslik/);
});

test('beş eski türün e-postası birebir aynı (A6 öncesi parmak izleri)', () => {
  const ONCEKI = {
    yeni_basvuru: '24616955ad4c16bf',
    takip_ilan: 'b7ab4746b8ba6399',
    sirket_onaylandi: '40942d14b5d23e68',
    sahiplenme_onaylandi: '40942d14b5d23e68',
    haftalik_ozet: '263833743540db6c',
  };
  for (const [tur, iz] of Object.entries(ONCEKI)) {
    const b = { id: 'n1', alici: 'a@ornek.test', tur, baslik: 'Başlık <b>', govde: 'Gövde', hedef: '/sirket/basvuranlar' };
    assert.equal(createHash('sha256').update(`${konuKur(b)}|${govdeKur(b)}`).digest('hex').slice(0, 16), iz, tur);
  }
});

test('göç: istek hariç, okundu ve tercih kuralı, anında tetik değişmiyor, yedek dosyası var', () => {
  assert.match(kod, /'haftalik_ozet', 'yeni_mesaj'\]\)/);
  assert.doesNotMatch(kod, /'mesaj_istegi'/);
  assert.match(kod, /or \(n\.type = 'yeni_mesaj' and not t\.mesaj_eposta\)/);
  assert.match(kod, /eposta_son_hata = 'okundu'/);
  assert.match(kod, /and \(n\.type <> 'yeni_mesaj' or n\.read_at is null\)/);
  assert.match(kod, /new\.eposta_sonraki_at := now\(\) \+ interval '1 hour';/);
  assert.doesNotMatch(kod, /eposta_tetikle_bildirim|create table/);
  for (const m of goc.matchAll(/\/\*[\s\S]*?\*\//g)) assert.ok(!m[0].includes(';'));
  const geri = oku('supabase/geri-al/20270308010000_mesaj_epostasi.sql');
  assert.match(geri, /md5 7768155aed67414400d559574c705dc8/);
  assert.match(geri, /array\['yeni_basvuru', 'takip_ilan', 'sirket_onaylandi', 'sahiplenme_onaylandi', 'haftalik_ozet'\]\)/);
  assert.match(geri, /cron\.unschedule\('mesaj-epostasi'\)/);
});

test('ayar: herkes (öğrenci ve işveren) mesaj e-postasını kapatabiliyor', () => {
  assert.match(oku('src/sirket/EpostaTercihleri.tsx'), /\| 'mesaj_eposta';/);
  assert.match(oku('src/App.tsx'), /\{session\.userId && \(\s*<section className="space-y-2">\s*<h2 className="text-base font-bold text-gray-900">Mesajlar<\/h2>[\s\S]{0,400}alan="mesaj_eposta"/);
});
