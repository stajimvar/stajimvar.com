import React, { useState } from 'react';
import { BOLUMLER } from '../data/bolumler';
import { GOMULU_BOLUMLERI, gomuluKodu } from '../lib/gomulu-ilanlar.mjs';

/*
  GÖMÜLÜ İLAN KUTUCUĞU KODU (27 Aralık 2026) — /kariyer-merkezleri-icin

  Kariyer merkezi bölüm seçiyor (isteğe bağlı), sayfasına yapıştıracağı
  <iframe> kodunu kopyalıyor. Kod lib/gomulu-ilanlar.mjs'ten.
*/
const SECENEKLER = GOMULU_BOLUMLERI.map((slug: string) => ({
  slug,
  ad: BOLUMLER.find((b) => b.slug === slug)?.ad ?? slug,
})).sort((a: { ad: string }, b: { ad: string }) => a.ad.localeCompare(b.ad, 'tr'));

export const GomuluKodUretici: React.FC = () => {
  const [bolum, setBolum] = useState<string>('');
  const [oldu, setOldu] = useState(false);
  const kod = gomuluKodu({ bolum: bolum || null });
  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-gray-800">
        Bölüm (isteğe bağlı)
        <select
          value={bolum}
          onChange={(e) => setBolum(e.target.value)}
          className="mt-1 block w-full min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-sm"
        >
          <option value="">Tüm alanlar</option>
          {SECENEKLER.map((b: { slug: string; ad: string }) => (
            <option key={b.slug} value={b.slug}>
              {b.ad}
            </option>
          ))}
        </select>
      </label>
      <pre className="whitespace-pre-wrap break-all rounded-xl bg-gray-50 p-3 text-xs text-gray-800">{kod}</pre>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(kod).then(() => {
            setOldu(true);
            setTimeout(() => setOldu(false), 2000);
          });
        }}
        className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 hover:bg-gray-50"
      >
        {oldu ? 'Kopyalandı' : 'Kodu kopyala'}
      </button>
    </div>
  );
};
