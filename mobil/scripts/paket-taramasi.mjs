#!/usr/bin/env node
/**
 * PAKET TARAMASI — GERÇEK ANAHTAR SIZINTISI (mobil B2b)
 *
 * Düz kelime değil, anahtar BİÇİMİ aranır; böylece güvenlik denetim
 * kodumuzdaki "sb_secret_" öneki ya da "service_role" metni yanlış alarm
 * vermez, gerçek bir anahtar ise yakalanır:
 *   · sb_secret_ + en az 20 karakter        → HATA
 *   · JWT (eyJ….eyJ….imza), role=service_role → HATA
 *   · başka JWT (yalnız yayın paketinde)      → HATA (pakette JWT olmamalı)
 * Yayın paketinde ayrıca (--yayin):
 *   · yerel Supabase adresi ve @test.local    → HATA (yalnız geliştirmede olmalı)
 *
 * Kullanım: node scripts/paket-taramasi.mjs [--yayin] <dosya|klasör>...
 * Çıkış kodu 1 = sızıntı. Bulunan değerin kendisi YAZDIRILMAZ (yalnız dosya ve tür).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const GIZLI = /sb_secret_[A-Za-z0-9_-]{20,}/;
const JWT = /eyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g;
const YEREL = ['10.0.2.2:54321', '127.0.0.1:54321', 'localhost:54321', '@test.local'];
const ATLA = new Set(['node_modules', '.expo', 'android', 'ios', '.git', '__tests__']);
const UZANTI = /\.(js|mjs|cjs|jsx|ts|tsx|json|hbc|map)$/;

function rol(govdeB64) {
  try {
    const govde = JSON.parse(Buffer.from(govdeB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    return typeof govde.role === 'string' ? govde.role : '';
  } catch {
    return '';
  }
}

/** Saf tarama: test edilebilir. */
export function tara(icerik, { yayin = false } = {}) {
  const bulgular = [];
  if (GIZLI.test(icerik)) bulgular.push('sb_secret anahtarı');
  for (const m of icerik.matchAll(JWT)) {
    const r = rol(m[1]);
    if (r === 'service_role') bulgular.push('service_role JWT');
    else if (yayin) bulgular.push(`JWT (rol: ${r || 'bilinmiyor'})`);
  }
  if (yayin) for (const y of YEREL) if (icerik.includes(y)) bulgular.push(`yerel değer: ${y}`);
  return bulgular;
}

function dosyalar(yol, liste = []) {
  const bilgi = statSync(yol);
  if (bilgi.isFile()) {
    if (UZANTI.test(yol)) liste.push(yol);
    return liste;
  }
  for (const ad of readdirSync(yol)) if (!ATLA.has(ad)) dosyalar(join(yol, ad), liste);
  return liste;
}

if (process.argv[1] && process.argv[1].endsWith('paket-taramasi.mjs')) {
  const yayin = process.argv.includes('--yayin');
  const hedefler = process.argv.slice(2).filter((a) => a !== '--yayin');
  let sorun = 0;
  let sayi = 0;
  for (const hedef of hedefler) {
    for (const dosya of dosyalar(hedef)) {
      sayi += 1;
      for (const bulgu of tara(readFileSync(dosya).toString('latin1'), { yayin })) {
        sorun += 1;
        console.error(`::error::Paket taraması: ${bulgu} — ${dosya}`);
      }
    }
  }
  console.log(`Paket taraması (${yayin ? 'yayın' : 'kaynak'}): ${sayi} dosya, ${sorun} sorun.`);
  if (sayi === 0) {
    console.error('::error::Paket taraması: taranacak dosya bulunamadı.');
    process.exit(1);
  }
  process.exit(sorun ? 1 : 0);
}
