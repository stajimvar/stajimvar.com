import React from 'react';
import { AtSign, Check, Globe, Link2, Lock, Mail, MapPin, Pencil, Phone, User } from 'lucide-react';
import { AutocompleteField } from '../AutocompleteField';
import { TR_CITIES } from '../../data/turkeyData';
import { adYazimi } from '../../lib/ad';
import { ODAK_HALKASI } from '../../lib/renk-token';
import { HAKKIMDA_UZUNLUGU } from '../../lib/profil-taslagi.mjs';
import { ALAN, IPUCU } from './form-siniflari';
import { Alan, IstegeBagli, type BolumProps } from './ortak';

/* Alanın solundaki süs ikonu; etiket zaten yazılı, ikon bilgi taşımıyor. */
const IKONLU = `${ALAN} pl-10`;
const Ikonlu: React.FC<{ ikon: React.ReactNode; children: React.ReactNode }> = ({ ikon, children }) => (
  <div className="relative">
    {children}
    <span aria-hidden className="pointer-events-none absolute left-3 top-0 flex h-11 items-center lg:h-10 text-blue-600 [&>svg]:h-[18px] [&>svg]:w-[18px]">
      {ikon}
    </span>
  </div>
);

/*
  KİŞİSEL BİLGİLER (11 Ekim 2026)

  Ad ve soyad ayrı alan; kayıtta `full_name` olarak birleşiyor (son kelime
  soyad: "Ayşe Nur Kaya" → Ayşe Nur / Kaya). Hesapta zaten olan bilgi
  (ad, e-posta, telefon) önceden dolu geliyor. E-posta giriş e-postası:
  burada değiştirilmiyor.
*/
export const KisiselBilgiler: React.FC<BolumProps & { eposta: string }> = ({ t, degistir, hata, eposta }) => {
  const k = t.kisisel;
  const yaz = (alan: keyof typeof k, deger: string) => degistir((o) => ({ ...o, kisisel: { ...o.kisisel, [alan]: deger } }));
  const tamAd = [k.ad.trim(), k.soyad.trim()].filter(Boolean).join(' ');
  const duzgun = tamAd ? adYazimi(tamAd) : '';
  return (
    <div className="space-y-3 lg:space-y-2.5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Alan id="ad" etiket="Ad" hata={hata('ad')}>
          <Ikonlu ikon={<User />}>
            <input
              id="ad"
              type="text"
              autoComplete="given-name"
              aria-invalid={Boolean(hata('ad')) || undefined}
              value={k.ad}
              onChange={(e) => yaz('ad', e.target.value)}
              className={IKONLU}
            />
          </Ikonlu>
        </Alan>
        <Alan id="soyad" etiket="Soyad" hata={hata('soyad')}>
          <Ikonlu ikon={<User />}>
            <input
              id="soyad"
              type="text"
              autoComplete="family-name"
              value={k.soyad}
              onChange={(e) => yaz('soyad', e.target.value)}
              className={IKONLU}
            />
          </Ikonlu>
        </Alan>
      </div>
      {duzgun && duzgun !== tamAd && (
        <button
          type="button"
          onClick={() => {
            const parca = duzgun.split(' ');
            degistir((o) => ({
              ...o,
              kisisel: { ...o.kisisel, ad: parca.slice(0, -1).join(' ') || parca[0], soyad: parca.length > 1 ? parca[parca.length - 1] : '' },
            }));
          }}
          className={`-mt-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline ${ODAK_HALKASI}`}
        >
          <Check aria-hidden className="h-4 w-4" />
          {duzgun} olarak yaz
        </button>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Alan id="sehir" etiket="Şehir" hata={hata('sehir')}>
          <Ikonlu ikon={<MapPin />}>
            <AutocompleteField
              id="sehir"
              value={k.sehir}
              onChange={(v) => yaz('sehir', v)}
              options={TR_CITIES}
              placeholder="Yaşadığın il"
              className={IKONLU}
              klavyeDuzeni
            />
          </Ikonlu>
        </Alan>
        <Alan id="telefon" etiket="Telefon" hata={hata('telefon')}>
          <Ikonlu ikon={<Phone />}>
            <input
              id="telefon"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              aria-invalid={Boolean(hata('telefon')) || undefined}
              value={k.telefon}
              onChange={(e) => yaz('telefon', e.target.value)}
              placeholder="05XX XXX XX XX"
              className={IKONLU}
            />
          </Ikonlu>
        </Alan>
      </div>

      <div>
        <span className="mb-1 block text-sm font-semibold text-gray-900">E-posta</span>
        <Ikonlu ikon={<Mail />}>
          <p className="min-h-11 break-all rounded-xl border border-gray-200 bg-gray-50 py-2.5 lg:min-h-10 lg:py-2 pl-10 pr-10 text-sm text-gray-700">
            {eposta || '—'}
          </p>
          <Lock aria-hidden className="absolute right-3 top-3.5 h-4 lg:top-3 w-4 text-gray-500" />
        </Ikonlu>
        <p className={IPUCU}>Giriş yaptığın e-posta; buradan değiştirilemez. CV’nde bu adres yazar.</p>
      </div>

      <Alan
        id="bio"
        etiket="Hakkımda"
        hata={hata('bio')}
        ipucu={
          <span className="flex justify-between gap-3">
            <span>CV’nin en üstünde görünür.</span>
            <span className="shrink-0 tabular-nums">
              {k.hakkimda.trim().length} / {HAKKIMDA_UZUNLUGU}
            </span>
          </span>
        }
      >
        <Ikonlu ikon={<Pencil />}>
          <textarea
            id="bio"
            rows={3}
            maxLength={HAKKIMDA_UZUNLUGU}
            value={k.hakkimda}
            onChange={(e) => yaz('hakkimda', e.target.value)}
            placeholder="Örn. Giyim üretim teknolojisi öğrencisiyim; üretim planlamaya ve kalite kontrole ilgi duyuyorum."
            className={`${IKONLU} field-sizing-content min-h-20 py-2.5`}
          />
        </Ikonlu>
      </Alan>
      <p className={IPUCU}>
        Telefon ve e-posta herkese açık profilinde görünmez; yalnız başvurduğun ilanın şirketiyle, sen izin verirsen
        paylaşılır.
      </p>
    </div>
  );
};

/*
  BAĞLANTILAR — hepsi isteğe bağlı; boş bırakmak profili eksik yapmıyor.
  Boş bağlantı CV'de yazılmıyor. Instagram yok (kullanıcı kararı).
*/
export const Baglantilar: React.FC<BolumProps> = ({ t, degistir, hata }) => {
  const b = t.baglanti;
  const yaz = (alan: keyof typeof b, deger: string) => degistir((o) => ({ ...o, baglanti: { ...o.baglanti, [alan]: deger } }));
  return (
    <div className="space-y-3 min-[87.5rem]:grid min-[87.5rem]:grid-cols-2 min-[87.5rem]:gap-3 min-[87.5rem]:space-y-0">
      <Alan id="baglanti-linkedin" etiket={<>LinkedIn <IstegeBagli /></>} hata={hata('baglanti-linkedin')}>
        <Ikonlu ikon={<Link2 />}>
          <input
            id="baglanti-linkedin"
            type="url"
            inputMode="url"
            autoComplete="url"
            aria-invalid={Boolean(hata('baglanti-linkedin')) || undefined}
            value={b.linkedin}
            onChange={(e) => yaz('linkedin', e.target.value)}
            placeholder="linkedin.com/in/adin"
            className={IKONLU}
          />
        </Ikonlu>
      </Alan>
      <Alan
        id="baglanti-portfolyo"
        etiket={<>Portföy veya kişisel web sitesi <IstegeBagli /></>}
        hata={hata('baglanti-portfolyo')}
      >
        <Ikonlu ikon={<Globe />}>
          <input
            id="baglanti-portfolyo"
            type="url"
            inputMode="url"
            aria-invalid={Boolean(hata('baglanti-portfolyo')) || undefined}
            value={b.portfolyo}
            onChange={(e) => yaz('portfolyo', e.target.value)}
            placeholder="ornek.com"
            className={IKONLU}
          />
        </Ikonlu>
      </Alan>
      <Alan id="baglanti-github" etiket={<>GitHub kullanıcı adı <IstegeBagli /></>} hata={hata('baglanti-github')}>
        <Ikonlu ikon={<AtSign />}>
          <input
            id="baglanti-github"
            type="text"
            autoCapitalize="none"
            aria-invalid={Boolean(hata('baglanti-github')) || undefined}
            value={b.github}
            onChange={(e) => yaz('github', e.target.value)}
            placeholder="kullaniciadi"
            className={IKONLU}
          />
        </Ikonlu>
      </Alan>
    </div>
  );
};
