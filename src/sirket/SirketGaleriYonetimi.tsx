import React from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import {
  GALERI_ACIKLAMA_UZUNLUK, GALERI_EN_FAZLA, galeriDosyaHatasi, sirketFotografAciklamasi, sirketFotografiSil,
  sirketFotografiYukle, sirketFotograflari, type SirketFotografi,
} from '../lib/sirket-galerisi';
import {
  ALAN, alanStil, BIRINCIL_DUGME, birincilStil, IKINCIL_DUGME, ikincilStil, KUTU, kutuStil, SIRKET_METIN,
  SIRKET_METIN_IKINCIL, SIRKET_ODAK,
} from './renk';

/**
 * FOTOĞRAF GALERİSİ YÖNETİMİ — /sirket/profil/duzenle (5 Aralık 2026)
 *
 * Ofis, çalışma ortamı, ekip, etkinlik fotoğrafları; şirket sayfasının
 * Fotoğraflar sekmesinde herkese görünüyor. Yükleme ve silme yalnız şirket
 * üyesine açık (sunucuda is_company_member). En fazla 12 fotoğraf, 2 MB.
 *
 * Silme iki adımlı: "Sil" → "Silinsin mi? Evet". Geri alınamıyor.
 */
export const SirketGaleriYonetimi: React.FC<{ companyId: string; sirketAdi: string }> = ({ companyId, sirketAdi }) => {
  const [fotolar, setFotolar] = React.useState<SirketFotografi[] | null>(null);
  const [hata, setHata] = React.useState<string | null>(null);
  const [durum, setDurum] = React.useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = React.useState(false);
  const [silinecek, setSilinecek] = React.useState<string | null>(null);
  const [taslaklar, setTaslaklar] = React.useState<Record<string, string>>({});
  const girdi = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let iptal = false;
    sirketFotograflari(companyId)
      .then((f) => { if (!iptal) setFotolar(f); })
      .catch((e) => { if (!iptal) { setFotolar([]); setHata(e instanceof Error ? e.message : 'Fotoğraflar yüklenemedi.'); } });
    return () => { iptal = true; };
  }, [companyId]);

  const yukle = async (dosyalar: FileList | null) => {
    if (!dosyalar?.length || !fotolar) return;
    setHata(null);
    setDurum(null);
    setYukleniyor(true);
    let liste = fotolar;
    let eklenen = 0;
    for (const dosya of Array.from(dosyalar)) {
      const sorun = galeriDosyaHatasi(dosya, liste.length);
      if (sorun) { setHata(`${dosya.name}: ${sorun}`); break; }
      try {
        const yeni = await sirketFotografiYukle(companyId, dosya, '', liste.length);
        liste = [...liste, yeni];
        setFotolar(liste);
        eklenen += 1;
      } catch (e) {
        setHata(e instanceof Error ? e.message : 'Fotoğraf yüklenemedi.');
        break;
      }
    }
    setYukleniyor(false);
    if (eklenen) setDurum(`${eklenen} fotoğraf eklendi.`);
    if (girdi.current) girdi.current.value = '';
  };

  const sil = async (foto: SirketFotografi) => {
    setHata(null);
    try {
      await sirketFotografiSil(foto);
      setFotolar((l) => (l ?? []).filter((f) => f.id !== foto.id));
      setDurum('Fotoğraf silindi.');
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Fotoğraf silinemedi.');
    }
    setSilinecek(null);
  };

  const aciklamaKaydet = async (foto: SirketFotografi) => {
    const taslak = taslaklar[foto.id];
    if (taslak === undefined || taslak.trim() === (foto.aciklama ?? '')) return;
    try {
      await sirketFotografAciklamasi(foto.id, taslak);
      setFotolar((l) => (l ?? []).map((f) => (f.id === foto.id ? { ...f, aciklama: taslak.trim() || null } : f)));
      setDurum('Açıklama kaydedildi.');
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Açıklama kaydedilemedi.');
    }
  };

  const dolu = (fotolar?.length ?? 0) >= GALERI_EN_FAZLA;

  return (
    <section className={`${KUTU} space-y-4`} style={kutuStil} aria-labelledby="galeri-baslik">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="galeri-baslik" className="text-base font-extrabold" style={{ color: SIRKET_METIN }}>
            Fotoğraf galerisi
          </h2>
          <p className="mt-1 text-sm" style={{ color: SIRKET_METIN_IKINCIL }}>
            Ofis, çalışma ortamı, ekip ve etkinlik fotoğrafları. Şirket sayfanızın Fotoğraflar sekmesinde herkese görünür.
            En fazla {GALERI_EN_FAZLA} fotoğraf, her biri en fazla 2 MB (JPEG, PNG, WEBP).
          </p>
        </div>
        <label className={`${BIRINCIL_DUGME} ${dolu || yukleniyor || !fotolar ? 'pointer-events-none opacity-40' : ''}`} style={birincilStil}>
          <ImagePlus aria-hidden className="h-4 w-4" />
          {yukleniyor ? 'Yükleniyor…' : 'Fotoğraf ekle'}
          <input
            ref={girdi}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={dolu || yukleniyor || !fotolar}
            onChange={(e) => void yukle(e.target.files)}
            className="sr-only"
          />
        </label>
      </div>

      <p role="status" aria-live="polite" className="text-sm font-semibold text-emerald-700">{durum}</p>
      {hata && <p role="alert" className="text-sm font-semibold text-rose-700">{hata}</p>}

      {fotolar === null ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-gray-100" />)}
        </div>
      ) : fotolar.length === 0 ? (
        <p className="rounded-xl bg-gray-50 px-4 py-6 text-center text-sm" style={{ color: SIRKET_METIN_IKINCIL }}>
          Henüz fotoğraf eklemediniz.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {fotolar.map((foto, i) => (
            <li key={foto.id} className="space-y-2">
              <img
                src={foto.adres}
                alt={foto.aciklama || `${sirketAdi} fotoğrafı ${i + 1}`}
                className="aspect-[4/3] w-full rounded-xl border object-cover"
                style={{ borderColor: '#E5E7EB' }}
                loading="lazy"
              />
              <label className="block">
                <span className="sr-only">Fotoğraf {i + 1} açıklaması</span>
                <input
                  value={taslaklar[foto.id] ?? foto.aciklama ?? ''}
                  onChange={(e) => setTaslaklar((t) => ({ ...t, [foto.id]: e.target.value }))}
                  onBlur={() => void aciklamaKaydet(foto)}
                  maxLength={GALERI_ACIKLAMA_UZUNLUK}
                  placeholder="Açıklama (isteğe bağlı)"
                  className={ALAN}
                  style={alanStil}
                />
              </label>
              {silinecek === foto.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-rose-700">Silinsin mi? Geri alınamaz.</span>
                  <button type="button" onClick={() => void sil(foto)} className={`min-h-11 rounded-xl bg-rose-600 px-3 text-sm font-bold text-white hover:bg-rose-700 ${SIRKET_ODAK}`}>
                    Evet, sil
                  </button>
                  <button type="button" onClick={() => setSilinecek(null)} className={IKINCIL_DUGME} style={ikincilStil}>
                    Vazgeç
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setSilinecek(foto.id)} className={IKINCIL_DUGME} style={ikincilStil}>
                  <Trash2 aria-hidden className="h-4 w-4" />
                  Sil
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
