/** Üye girişi kapalıyken (lib/acik-site) sitede hesap isteyen kapı kalmıyor. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UYE_GIRISI_ACIK, uyelikIsteyenYolMu } from '../src/lib/acik-site.mjs';
import { ALT_BILGI_SUTUNLARI } from '../src/lib/alt-bilgi-baglantilari.mjs';
import { elciHtml } from '../src/lib/kampus-elcisi.mjs';

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');

test('hesap isteyen adresler tek sayfada; ilan, rehber ve yönetim etkilenmiyor', () => {
  for (const y of ['/cv', '/cv/yazdir', '/profil/ali', '/mesajlar', '/topluluklar/x', '/ayarlar/bildirimler', '/bana-uygun']) {
    assert.ok(uyelikIsteyenYolMu(y), y);
  }
  for (const y of ['/', '/ilan/x', '/rehber', '/yonetim', '/yonetim/ilanlar', '/isveren', '/kaydedilen-firsatlar', '/profilim']) {
    assert.ok(!uyelikIsteyenYolMu(y), y);
  }
  const kapi = app.indexOf('uyelikIsteyenYolMu(temizYol)');
  assert.ok(kapi > 0 && kapi < app.indexOf("if (temizYol === '/ayarlar/kulupler')"));
  assert.match(app, /!UYE_GIRISI_ACIK && sessionReady && !session && uyelikIsteyenYolMu/);
});

test('alt bilgi ve kampüs elçisi sayfası hesap anlatmıyor', { skip: UYE_GIRISI_ACIK }, () => {
  const adresler = ALT_BILGI_SUTUNLARI.flatMap((s) => s.links.map((l) => l.href));
  assert.ok(!adresler.includes('/isveren/ilan-ver'));
  assert.doesNotMatch(elciHtml(), /hesab|giriş yap|davet bağlantı/i);
  assert.match(elciHtml(), /mailto:iletisim@stajimvar\.com/);
});
