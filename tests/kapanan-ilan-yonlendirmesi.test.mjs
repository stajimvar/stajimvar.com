import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ilanIsteginiCoz, kapananIlanHedefiSec, ilanHaritasiUret } from '../src/lib/seo/kenar-ilan.mjs';

/*
  KAPANAN İLAN → İLGİLİ SAYFAYA 301 (19 Aralık 2026)

  Kapanan ilanın adresi 410 yerine şirket, şehir ya da /staj-ilanlari
  sayfasına kalıcı yönleniyor. Veritabanı yok: sahte fetch, istek yoluna
  göre yayındaki okuma ile `kapanan_ilan_hedefi` fonksiyonunu ayırıyor.
*/

const KOK = path.resolve(import.meta.dirname, '..');
const AYAR = { taban: 'https://ornek.supabase.co', anahtar: 'anon-test-anahtari' };
const jsonCevap = (veri, status = 200) =>
  new Response(JSON.stringify(veri), { status, headers: { 'content-type': 'application/json' } });

function sahteGetir({ yayinda = [], hedef = [], hedefHata = false } = {}) {
  const istekler = [];
  const getir = async (adres) => {
    istekler.push(String(adres));
    if (String(adres).includes('/rpc/kapanan_ilan_hedefi')) {
      if (hedefHata) return jsonCevap({ message: 'hata' }, 500);
      return jsonCevap(hedef);
    }
    return jsonCevap(yayinda);
  };
  return { getir, istekler };
}

const coz = (yol, getir, sirketSayfasiVarMi = async () => true) =>
  ilanIsteginiCoz({
    yol,
    ayar: AYAR,
    getir,
    kabukGetir: async () => '<!doctype html><html><head></head><body></body></html>',
    gorselVarMi: async () => true,
    konumEtiketi: (s) => s,
    sirketSayfasiVarMi,
    simdi: Date.parse('2026-12-19T12:00:00Z'),
  });

const ISTANBUL = { il: 'İstanbul', city: 'İstanbul', country_code: 'TR' };

test('seçim: şirketin açık ilanı ve sayfası varsa şirket sayfası', () => {
  assert.equal(kapananIlanHedefiSec({ sirket_slug: 'ornek', sirket_acik_ilan: 3, ...ISTANBUL }, { sirketSayfasiVar: true }), '/sirket/ornek');
});

test('seçim: şirketin açık ilanı yoksa şehir sayfası', () => {
  assert.equal(kapananIlanHedefiSec({ sirket_slug: 'ornek', sirket_acik_ilan: 0, ...ISTANBUL }, { sirketSayfasiVar: true }), '/staj-ilanlari/istanbul');
});

test('seçim: şirket sayfası derlemede yoksa şehir sayfası', () => {
  assert.equal(kapananIlanHedefiSec({ sirket_slug: 'yeni', sirket_acik_ilan: 2, ...ISTANBUL }, { sirketSayfasiVar: false }), '/staj-ilanlari/istanbul');
});

test('seçim: şehir sayfası olmayan il ve yurt dışı → /staj-ilanlari', () => {
  assert.equal(kapananIlanHedefiSec({ sirket_slug: null, sirket_acik_ilan: 0, il: 'Konya', city: 'Konya', country_code: 'TR' }), '/staj-ilanlari');
  assert.equal(kapananIlanHedefiSec({ sirket_slug: 'fifa', sirket_acik_ilan: 0, il: null, city: 'Paris', country_code: 'FR' }), '/staj-ilanlari');
  assert.equal(kapananIlanHedefiSec({ sirket_slug: null, sirket_acik_ilan: 0, il: null, city: null, country_code: null }), '/staj-ilanlari');
});

test('kenar: kapanan ilan 301 + kapanan işareti, hedef okuması önekle', async () => {
  const { getir, istekler } = sahteGetir({ hedef: [{ sirket_slug: 'kuzeyden-icecek', sirket_acik_ilan: 1, ...ISTANBUL }] });
  const sonuc = await coz('/ilan/grafik-tasarim-stajyeri-33c2dff2', getir);
  assert.deepEqual(sonuc, { tur: 301, konum: '/sirket/kuzeyden-icecek', kapanan: true });
  const rpc = istekler.find((a) => a.includes('/rpc/kapanan_ilan_hedefi'));
  assert.ok(rpc && rpc.endsWith('p_kimlik=33c2dff2'), rpc);
});

test('kenar: tam kimlikli eski adres de tam kimlikle soruluyor', async () => {
  const { getir, istekler } = sahteGetir({ hedef: [{ sirket_slug: null, sirket_acik_ilan: 0, ...ISTANBUL }] });
  const sonuc = await coz('/ilan/33c2dff2-1111-4222-8333-944444444444', getir);
  assert.deepEqual(sonuc, { tur: 301, konum: '/staj-ilanlari/istanbul', kapanan: true });
  assert.ok(istekler.some((a) => a.endsWith('p_kimlik=33c2dff2-1111-4222-8333-944444444444')));
});

test('kenar: hedef boşsa (taslak, hiç olmamış, belirsiz önek) 404 kalıyor', async () => {
  const { getir } = sahteGetir({ hedef: [] });
  assert.deepEqual(await coz('/ilan/olmayan-ilan-deadbeef', getir), { tur: 404 });
});

test('kenar: hedef okuması düşerse 404 kalıyor (geçici hata kalıcı 301 olmasın)', async () => {
  const { getir } = sahteGetir({ hedefHata: true });
  assert.deepEqual(await coz('/ilan/grafik-tasarim-stajyeri-33c2dff2', getir), { tur: 404 });
});

test('kenar: biçimi bozuk adres hedef sormuyor', async () => {
  const { getir, istekler } = sahteGetir();
  assert.deepEqual(await coz('/ilan/bozuk-adres', getir), { tur: 404 });
  assert.ok(!istekler.some((a) => a.includes('/rpc/')));
});

test('kenar: yayındaki iki eşleşme (belirsiz önek) hedef sormuyor', async () => {
  const { getir, istekler } = sahteGetir({ yayinda: [{ id: 'a' }, { id: 'b' }] });
  assert.deepEqual(await coz('/ilan/x-33c2dff2', getir), { tur: 404 });
  assert.ok(!istekler.some((a) => a.includes('/rpc/')));
});

test('harita: yalnız yayındaki ilanları okuyor (yönlenen adres haritaya girmiyor)', async () => {
  const { getir, istekler } = sahteGetir({ yayinda: [] });
  await ilanHaritasiUret({ ayar: AYAR, getir });
  assert.ok(istekler[0].includes('status=eq.published'), istekler[0]);
});

test('göç: fonksiyon taslağı vermiyor, yalnız kapanan/arşiv; anonim yürütebiliyor', () => {
  const sql = fs.readFileSync(path.join(KOK, 'supabase/migrations/20270322010000_kapanan_ilan_hedefi.sql'), 'utf8');
  assert.match(sql, /status in \('closed', 'archived'\)/);
  assert.doesNotMatch(sql.replace(/\/\*[\s\S]*?\*\//g, ''), /'draft'/);
  assert.match(sql, /grant execute on function public\.kapanan_ilan_hedefi\(text\) to anon/);
  assert.match(sql, /security definer/);
  assert.match(sql, /set search_path = public, pg_temp/);
});
