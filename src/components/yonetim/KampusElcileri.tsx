/*
  KAMPÜS ELÇİLERİ YÖNETİMİ (28 Aralık 2026) — /yonetim/kampus-elcileri
  Satırları ve kararı yalnız yönetici RPC'leri veriyor
  (kampus_elci_listesi, kampus_elci_basvurusunu_karara_bagla).
*/
import React, { useCallback, useEffect, useState } from 'react';
import { SINIFLAR } from '../../lib/kampus-elcisi.mjs';
import { elciBasvurusunuKarara, elciListesiniGetir, type ElciListeSatiri } from '../../lib/queries/kampus-elcisi';

const sinifAdi = (v: string) => SINIFLAR.find(([k]) => k === v)?.[1] ?? v;
const tarih = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

export const KampusElcileri: React.FC<{ onToast?: (m: string) => void }> = ({ onToast }) => {
  const [satirlar, setSatirlar] = useState<ElciListeSatiri[] | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [aciklama, setAciklama] = useState<Record<string, string>>({});
  const [isleniyor, setIsleniyor] = useState<string | null>(null);

  const yukle = useCallback(() => {
    elciListesiniGetir()
      .then(setSatirlar)
      .catch((h) => setHata((h as Error).message));
  }, []);
  useEffect(yukle, [yukle]);

  const karar = async (id: string, k: 'kabul' | 'red') => {
    setIsleniyor(id);
    try {
      await elciBasvurusunuKarara(id, k, aciklama[id] ?? '');
      onToast?.(k === 'kabul' ? 'Elçi kabul edildi, kod üretildi.' : 'Başvuru reddedildi.');
      yukle();
    } catch (h) {
      onToast?.((h as Error).message);
    } finally {
      setIsleniyor(null);
    }
  };

  if (hata) return <p className="text-sm text-red-700">{hata}</p>;
  if (!satirlar) return <p className="text-sm text-gray-500">Yükleniyor…</p>;

  const bekleyen = satirlar.filter((s) => s.durum === 'bekliyor');
  const elciler = satirlar.filter((s) => s.durum === 'kabul').sort((a, b) => b.buAy - a.buAy || b.toplam - a.toplam);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-gray-900">Kampüs elçileri</h1>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-gray-900">Bu ayın sıralaması ({elciler.length} elçi)</h2>
        {elciler.length === 0 ? (
          <p className="text-sm text-gray-500">Henüz kabul edilen elçi yok.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-gray-500">
              <tr>
                <th className="py-1">Elçi</th>
                <th>Üniversite</th>
                <th>Kod</th>
                <th>Bu ay</th>
                <th>Toplam</th>
              </tr>
            </thead>
            <tbody>
              {elciler.map((s) => (
                <tr key={s.basvuruId} className="border-t">
                  <td className="py-1">{s.ad ?? s.eposta}</td>
                  <td>{s.universite}</td>
                  <td className="font-mono">{s.davetKodu}</td>
                  <td className="font-bold">{s.buAy}</td>
                  <td>{s.toplam}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-gray-900">Bekleyen başvurular ({bekleyen.length})</h2>
        {bekleyen.length === 0 && <p className="text-sm text-gray-500">Bekleyen başvuru yok.</p>}
        {bekleyen.map((s) => (
          <article key={s.basvuruId} className="space-y-2 rounded-2xl border border-gray-200 bg-white p-4 text-sm">
            <p className="font-bold text-gray-900">
              {s.ad ?? 'Adsız'} · {s.eposta}
            </p>
            <p className="text-gray-700">
              {s.universite} · {s.bolum} · {sinifAdi(s.sinif)} · {tarih(s.basvuruTarihi)}
            </p>
            {s.kulupler && <p className="text-gray-700">Kulüpler: {s.kulupler}</p>}
            {s.sosyalHesap && <p className="text-gray-700">Hesap: {s.sosyalHesap}</p>}
            <p className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-gray-800">{s.tanitimPlani}</p>
            <label className="block text-gray-700">
              Öğrenciye gösterilecek not (isteğe bağlı)
              <input
                className="mt-1 w-full rounded-lg border border-gray-300 px-2 py-1"
                maxLength={500}
                value={aciklama[s.basvuruId] ?? ''}
                onChange={(e) => setAciklama({ ...aciklama, [s.basvuruId]: e.target.value })}
              />
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isleniyor === s.basvuruId}
                onClick={() => void karar(s.basvuruId, 'kabul')}
                className="rounded-lg bg-green-600 px-3 py-1.5 font-bold text-white disabled:opacity-50"
              >
                Kabul et
              </button>
              <button
                type="button"
                disabled={isleniyor === s.basvuruId}
                onClick={() => void karar(s.basvuruId, 'red')}
                className="rounded-lg border border-gray-300 px-3 py-1.5 font-bold text-gray-800 disabled:opacity-50"
              >
                Reddet
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
