#!/usr/bin/env node
/**
 * TEK SEFERLİK E-POSTA (7 Aralık 2026, kullanıcı isteği)
 *
 * Yöneticinin yazdığı tek bir e-postayı, sitenin otomatik e-postalarıyla
 * aynı gönderenden (basvuru@stajimvar.com, Resend) TEK BİR alıcıya gönderir.
 * İlk kullanım: ilan doğrulaması için işverene yazılan e-posta.
 *
 * NASIL ÇALIŞIYOR
 *   .github/workflows/tek-eposta.yml (yalnız elle, workflow_dispatch).
 *   Alıcı, konu ve metin girdi olarak geliyor ve betiğe ORTAM DEĞİŞKENİ
 *   olarak veriliyor (komut satırına gömülmüyor). Resend anahtarı
 *   GitHub'ın production ortamı sırlarında; kimse görmüyor.
 *
 * SINIRLAR
 *   - Tek alıcı (virgül, noktalı virgül, boşluk yok): toplu gönderim değil.
 *   - Yanıt adresi iletisim@stajimvar.com (basvuru@ kutusu okunmuyor).
 *   - Aynı alıcı + konu + metin için aynı idempotency anahtarı: iş yeniden
 *     çalıştırılırsa Resend aynı e-postayı ikinci kez göndermiyor.
 *   - --kuru: hiçbir şey göndermeden denetleyip özet yazar.
 */

import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const EPOSTA = /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]{2,}$/;
export const YANIT_ADRESI = 'iletisim@stajimvar.com';

/** Girdileri denetler; hata metinleri listesi döner (boşsa geçerli). */
export function denetle({ alici, konu, metin }) {
  const h = [];
  const a = String(alici ?? '').trim();
  if (!EPOSTA.test(a)) h.push('Alıcı tek bir geçerli e-posta adresi olmalı');
  const k = String(konu ?? '').trim();
  if (k.length < 3 || k.length > 200) h.push('Konu 3-200 karakter olmalı');
  if (/[\r\n]/.test(k)) h.push('Konu tek satır olmalı');
  const m = String(metin ?? '').trim();
  if (m.length < 10 || m.length > 8000) h.push('Metin 10-8000 karakter olmalı');
  return h;
}

/* Workflow girdisinde gerçek satır sonu yerine "\n" gelebilir. */
export function metniCoz(metin) {
  return String(metin ?? '').replace(/\r\n/g, '\n').replace(/\\n/g, '\n').trim();
}

const kacis = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Düz metinden sade HTML: boş satır paragraf, tek satır sonu <br>. */
export function htmlYap(metin) {
  const paragraflar = metniCoz(metin).split(/\n{2,}/).map((p) =>
    `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1c1917">${kacis(p).replace(/\n/g, '<br>')}</p>`);
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#ffffff;font-family:Arial,Helvetica,sans-serif">`
    + `<div style="max-width:600px">${paragraflar.join('')}</div></body></html>`;
}

export function idempotencyAnahtari({ alici, konu, metin }) {
  return 'tek-eposta-' + createHash('sha256').update(`${alici.trim().toLowerCase()}\n${konu.trim()}\n${metniCoz(metin)}`).digest('hex').slice(0, 40);
}

function maskele(a) {
  const [y, d] = a.split('@');
  return `${y.slice(0, 2)}***@${d}`;
}

async function ana() {
  const kuru = process.argv.includes('--kuru');
  const girdi = { alici: process.env.EPOSTA_ALICI, konu: process.env.EPOSTA_KONU, metin: process.env.EPOSTA_METIN };
  const hatalar = denetle(girdi);
  if (hatalar.length) {
    console.error(`::error::${hatalar.join(' · ')}`);
    process.exit(1);
  }
  const alici = girdi.alici.trim();
  const konu = girdi.konu.trim();
  const metin = metniCoz(girdi.metin);
  const gonderen = process.env.RESEND_FROM || 'StajımVar <basvuru@stajimvar.com>';
  console.log(`Alıcı: ${maskele(alici)} · Konu: ${konu} · Metin: ${metin.length} karakter · Gönderen: ${gonderen} · Yanıt: ${YANIT_ADRESI}`);
  if (kuru) {
    console.log('Kuru çalıştırma: e-posta gönderilmedi.');
    return;
  }
  if (!process.env.RESEND_API_KEY) {
    console.error('::error::RESEND_API_KEY tanımlı değil');
    process.exit(1);
  }
  const y = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'content-type': 'application/json',
      'Idempotency-Key': idempotencyAnahtari({ alici, konu, metin }),
    },
    body: JSON.stringify({ from: gonderen, to: [alici], reply_to: YANIT_ADRESI, subject: konu, text: metin, html: htmlYap(metin) }),
  });
  const govde = await y.text();
  if (!y.ok) {
    console.error(`::error::Resend HTTP ${y.status}: ${govde.slice(0, 300)}`);
    process.exit(1);
  }
  let kimlik = '';
  try { kimlik = JSON.parse(govde).id ?? ''; } catch { /* yanıt gövdesi JSON değilse kimlik boş kalır */ }
  console.log(`Gönderildi. Resend ileti kimliği: ${kimlik}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  ana().catch((e) => {
    console.error(`::error::${e.message}`);
    process.exit(1);
  });
}
