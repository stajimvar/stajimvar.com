import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/*
  Şema işini tetikleyen yollar.

  Yalnızca `supabase/` altı yetmiyor: migration DEFTERİNİ değiştiren
  dosyalar da buraya ait. Onarım listeleri ve kapı betikleri depoda başka
  yerde duruyor ve onlara dokunan bir commit şema işini çalıştırmazsa,
  düzeltme yazılır ama hiç uygulanmaz — 30 Ağustos'ta listedeki bir hata
  düzeltildi ve düzeltmeyi taşıyan commit `supabase/` altına dokunmadığı
  için iş atlandı, defter bozuk kaldı.
*/
const SUPABASE_PATHS = [
  'supabase/migrations/',
  'supabase/functions/',
  'supabase/config.toml',
  'supabase/templates/',
  'scripts/auth-eposta-sablonlari.mjs',
  '.github/workflows/supabase-production.yml',
  'scripts/sql/elle-uygulananlar.txt',
  'scripts/sql/gecmisten-dusulenler.txt',
  'scripts/supabase-history-gate.mjs',
  'scripts/supabase-onarim-plani.mjs',
];

/*
  MOBİL UYGULAMA WEB YAYINI TETİKLEMEZ (B0)

  `mobil/` altındaki Expo uygulaması web derlemesine girmiyor. Yalnız oraya
  dokunan bir commit'in tip/test/derleme + RLS regresyonu + Cloudflare
  yayınını baştan çalıştırması hem zaman kaybı hem de gereksiz bir üretim
  yayını.

  `onlyMobileChanged` yalnızca DEĞİŞEN HER YOL `mobil/` altındaysa doğru.
  Karma commit'lerde (mobil + web, mobil + Supabase) yanlış kalıyor; böylece
  o commit'ler bugünkü davranışla aynen yayınlanıyor. Boş liste de yanlış:
  neyin değiştiği bilinmiyorsa yayın atlanmaz.

  `supabaseChanged` mantığına dokunulmadı.
*/
const MOBILE_PREFIX = 'mobil/';

export function classifyChangedPaths(paths) {
  const changedPaths = Array.isArray(paths) ? paths.filter((path) => typeof path === 'string') : [];
  return {
    supabaseChanged: changedPaths.some((path) => SUPABASE_PATHS.some((prefix) => path === prefix || path.startsWith(prefix))),
    appChanged: changedPaths.some((path) => !path.startsWith('supabase/') && !path.startsWith(MOBILE_PREFIX)),
    onlyMobileChanged: changedPaths.length > 0 && changedPaths.every((path) => path.startsWith(MOBILE_PREFIX)),
  };
}

function isSha(value) {
  return typeof value === 'string' && /^[0-9a-f]{40}$/i.test(value) && !/^0{40}$/i.test(value);
}

function gitOutput(args) {
  return execFileSync('git', args, { encoding: 'buffer', stdio: ['ignore', 'pipe', 'ignore'] });
}

function commitExists(sha) {
  try {
    execFileSync('git', ['cat-file', '-e', `${sha}^{commit}`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function changedPathsFromGit(before, head) {
  if (!isSha(head) || !commitExists(head)) throw new Error('GitHub SHA doğrulanamadı; güvenli değişiklik sınıflandırması yapılamadı.');
  const base = isSha(before) && commitExists(before) ? before : null;
  const output = base ? gitOutput(['diff', '--name-only', '-z', base, head]) : gitOutput(['ls-tree', '-r', '--name-only', '-z', head]);
  return output.toString('utf8').split('\0').filter(Boolean);
}

function writeOutputs(result) {
  const lines =
    `supabase_changed=${result.supabaseChanged}\n` +
    `app_changed=${result.appChanged}\n` +
    `yalniz_mobil=${result.onlyMobileChanged}\n`;
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, lines, 'utf8');
  else process.stdout.write(lines);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  writeOutputs(classifyChangedPaths(changedPathsFromGit(process.env.GITHUB_EVENT_BEFORE, process.env.GITHUB_SHA)));
}
