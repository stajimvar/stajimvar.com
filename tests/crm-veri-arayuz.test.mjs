import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  VERI_ALANLARI, VERI_DURUMLARI, bicimHatasi, dolulukAraligindaMi, epostaTuru, guncellemeSablonu, guncellemeSatirlari,
  guncellemeSutunu, sadeDeger,
} from '../src/lib/crm-veri.mjs';

/*
  CRM VERİ ZENGİNLEŞTİRME ARAYÜZÜ (20270222010000): istemci kuralları
  sunucuyla aynı, CSV başlıkları tanınıyor, iki adımlı uygulama ve
  çakışma onayı arayüzde duruyor, gönderim ya da tarama yok.
*/

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const kod = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const GOC = oku('supabase/migrations/20270222010000_crm_veri_zenginlestirme.sql');

test('alanlar, durumlar ve rol kelimeleri sunucuyla aynı', () => {
  const sunucuAlanlari = GOC.match(/crm_veri_alanlari\(\)[\s\S]*?array\[([\s\S]*?)\]::text\[\]/)[1].match(/'([a-z_]+)'/g).map((x) => x.slice(1, -1));
  assert.deepEqual(VERI_ALANLARI.map(([k]) => k), sunucuAlanlari);
  for (const [k] of VERI_DURUMLARI) assert.match(GOC, new RegExp(`'${k}'`));
  const sunucuRoller = GOC.match(/roller text\[\] := array\[([\s\S]*?)\];/)[1].match(/'([a-z]+)'/g).map((x) => x.slice(1, -1)).sort();
  const istemci = kod(oku('src/lib/crm-veri.mjs')).match(/const ROLLER = new Set\(\[([\s\S]*?)\]\)/)[1].match(/'([a-z]+)'/g).map((x) => x.slice(1, -1)).sort();
  assert.deepEqual(istemci, sunucuRoller);
});

test('e-posta türü: ad.soyad kişisel, rol adresi kurumsal, diğeri belirsiz', () => {
  assert.equal(epostaTuru('ayse.yilmaz@firma.com'), 'kisisel');
  assert.equal(epostaTuru('ik@firma.com'), 'kurumsal');
  assert.equal(epostaTuru('hr.turkey@firma.com'), 'kurumsal');
  assert.equal(epostaTuru('kariyer2@firma.com'), 'kurumsal');
  assert.equal(epostaTuru('ayse@firma.com'), 'belirsiz');
  assert.match(bicimHatasi('ik_eposta', 'ayse.yilmaz@firma.com'), /Kişisel iş adresi/);
  assert.equal(bicimHatasi('ik_eposta', 'ik@firma.com'), null);
  assert.equal(bicimHatasi('genel_eposta', 'ayse@firma.com'), null, 'belirsiz engellenmiyor');
});

test('biçim denetimi', () => {
  assert.equal(bicimHatasi('web_sitesi', 'https://firma.com.tr'), null);
  assert.match(bicimHatasi('web_sitesi', 'firma.com'), /http/);
  assert.equal(bicimHatasi('linkedin_url', 'https://tr.linkedin.com/company/firma'), null);
  assert.match(bicimHatasi('linkedin_url', 'https://linkedin.com/in/ayse'), /LinkedIn/);
  assert.equal(bicimHatasi('telefon', '+90 (212) 000 00 00'), null);
  assert.match(bicimHatasi('telefon', '123'), /Telefon/);
  assert.equal(sadeDeger('web_sitesi', 'https://www.Firma.com/'), 'firma.com');
  assert.equal(sadeDeger('telefon', '+90 212 000'), '90212000');
});

test('CSV güncelleme başlıkları, ekran adları koda çevriliyor', () => {
  assert.equal(guncellemeSutunu('CRM_ID'), 'crm_id');
  assert.equal(guncellemeSutunu('Şirket adı'), 'sirket_adi');
  assert.equal(guncellemeSutunu('İK E-posta'), 'ik_eposta');
  assert.equal(guncellemeSutunu('telefon_kaynak_url'), 'telefon_kaynak_url');
  assert.equal(guncellemeSutunu('LinkedIn_durum'), 'linkedin_url_durum');
  assert.equal(guncellemeSutunu('kaynak_url'), 'kaynak_url');
  const r = guncellemeSatirlari('crm_id;telefon;telefon_durum;kaynak\nabc;0212 000 00 00;Doğrulandı;Şirketin web sitesi\n');
  assert.deepEqual(r.satirlar, [{ crm_id: 'abc', telefon: '0212 000 00 00', telefon_durum: 'dogrulandi', kaynak: 'sirket_sitesi' }]);
  const sablon = guncellemeSablonu();
  assert.ok(sablon.includes('ik_eposta_kaynak_url') && sablon.includes('crm_id'));
  assert.ok(sablon.every((b) => guncellemeSutunu(b) === b), 'şablon başlıkları kendi kendini tanıyor');
});

test('doluluk aralıkları', () => {
  assert.ok(dolulukAraligindaMi(0, '0-25'));
  assert.ok(!dolulukAraligindaMi(25, '0-25'));
  assert.ok(dolulukAraligindaMi(100, '75-100'));
  assert.ok(dolulukAraligindaMi(44, ''));
});

test('arayüz: iki adım, çakışma onayı, doğrulandı için URL, ön izlemede hiçbir hücre seçili değil', () => {
  const sekme = kod(oku('src/components/yonetim/CrmVeriSekmesi.tsx'));
  assert.match(sekme, /Şirket kaydına uygula/);
  assert.match(sekme, /disabled=\{calisiyor \|\| \(cakisma && !uzerineYaz\)\}/);
  assert.match(sekme, /Şirket kaydındaki değerin üzerine yaz/);
  assert.match(sekme, /urlEksik/);
  assert.match(sekme, /Kişiler sekmesine git/);
  const sayfa = kod(oku('src/components/yonetim/CrmVeriSayfasi.tsx'));
  assert.match(sayfa, /setSecili\(new Set\(\)\)/);
  assert.match(sayfa, /veriToplu\(s, null\)/, 'ön izleme seçimsiz çağrılıyor');
  for (const f of ['CrmVeriSekmesi.tsx', 'CrmVeriSayfasi.tsx']) {
    const s = kod(oku(`src/components/yonetim/${f}`));
    assert.doesNotMatch(s, /fetch\(|api\.resend|functions\.invoke|yakında/i, `${f}: dış istek ya da "yakında" yok`);
  }
});

test('menü, yol ve şirket detayının /veri adresi bağlı', () => {
  assert.match(oku('src/components/yonetim/YonetimKabuk.tsx'), /kimlik: 'crmveri'[^}]*grup: 'crm'/);
  assert.ok(oku('src/components/yonetim/YonetimPaneli.tsx').includes("etkin === 'crmveri'"));
  assert.ok(oku('src/App.tsx').includes("'/yonetim/crmveri'"));
  assert.match(oku('src/components/yonetim/CrmSirketlerSayfasi.tsx'), /parca\[1\] === 'veri'/);
});
