import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { memo, useEffect, useRef, useState, type ComponentProps } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { basHarfler } from '../ortak/ortak';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { istenecekKimlikler } from '../veri/akis-yukleme';
import type { ProfilSayaclari } from '../veri/profil-ozeti';
import { gorselIndir, gorselOnbellektenAl, SOSYAL_AVATAR_KOVASI, type SosyalPaylasim } from '../veri/topluluk';

type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/*
  PROFİL PARÇALARI (mobil Profil v4/v5) — kendi profilinde (Profil sekmesi)
  ve başkasının profilinde (/kisi/[kullaniciAdi]) AYNI bileşenler: üst
  blok (v5), foto, sayaç satırı, bilgi satırı ve ızgara karesi. İki ekran ayrı kopya
  tutsaydı biri değiştiğinde öteki sessizce ayrışırdı (ör. bir sayacın
  yalnız bir ekranda çizilmesi).
*/

/* ------------------------------------------------------------ üst blok */

/*
  ÜST BLOK (Profil v5, referans görsel 14 Aralık 2026): solda büyük foto,
  sağında ad, @kullanıcı adı ve sayaçlar; bilgi satırları fotonun ALTINDA
  tam genişlikte. v4'te satırlar fotonun yanındaki dar sütundaydı; 360
  dp'de okul adı o sütunda 228 dp'ye sıkışıyordu, şimdi 328 dp alıyor.
  Eylem (düğme, arayış) bu bloğun içinde DEĞİL: başkasının profili aynı
  bloğu kullanıyor, sahibe özel parça buradan oraya sızmasın.
  Boş gelen satır çizilmez; değer üretmez, yalnız verileni dizer.
*/
/* Foto çapı (halka dahil). 360 dp: 328 − 92 − 12 = 224 dp sağ sütun; üç sayaç ~74 dp (hesap, cihazda ölçülmedi). */
export const FOTO = 92;

export function ProfilUstBlogu({
  ad,
  kullaniciAdi,
  resmiMi,
  avatarYolu,
  sayac,
  okul,
  bolumSinif,
  sehir,
  katilma,
}: {
  ad: string;
  /** null: @satırı çizilmez (kendi profilinde okunamadı; başkasında ad zaten @kullanıcı adı). */
  kullaniciAdi: string | null;
  resmiMi: boolean;
  avatarYolu: string | null;
  sayac: ProfilSayaclari | null;
  okul: string;
  bolumSinif: string;
  sehir: string;
  katilma: string | null;
}) {
  const bilgiVar = Boolean(okul || bolumSinif || sehir || katilma);
  return (
    <View style={s.ustBlok}>
      <View style={s.kimlik}>
        <ProfilFotografi ad={ad} yol={avatarYolu} boyut={FOTO} />
        <View style={s.kimlikMetin}>
          <View style={s.adSatiri}>
            <Text style={s.ad} numberOfLines={2} accessibilityRole="header">
              {ad}
            </Text>
            {/* Tik yalnız sunucudaki resmi_mi true iken (web'deki kural). */}
            {resmiMi ? <Ionicons name="checkmark-circle" size={18} color={renk.vurgu} accessibilityLabel="Doğrulanmış hesap" /> : null}
          </View>
          {kullaniciAdi ? (
            <Text style={yazi.ikincil} numberOfLines={1}>
              @{kullaniciAdi}
            </Text>
          ) : null}
          <SayacSatiri sayac={sayac} />
        </View>
      </View>
      {bilgiVar ? (
        <View style={s.bilgiler}>
          {okul ? <BilgiSatiri simge="school-outline" metin={okul} vurgu /> : null}
          {bolumSinif ? <BilgiSatiri simge="book-outline" metin={bolumSinif} /> : null}
          {sehir ? <BilgiSatiri simge="location-outline" metin={sehir} /> : null}
          {katilma ? <BilgiSatiri simge="calendar-outline" metin={katilma} /> : null}
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------ fotoğraf */

/*
  PROFİL FOTOĞRAFI. Dosya özel `sosyal-avatar` kovasında; gösterileceği
  anda kullanıcının OTURUMUYLA indirilir (gorselIndir, kova parametresi).
  İmzalı adres yok: web'in ölçümünde imza ömrü boyunca RLS yeniden
  sorulmadı (engel/bağlantı kaldırma sonrası eski imza 200 döndü).
  Yol yoksa, iniyorken, indirme düşerse ya da görsel çözülemezse baş
  harf — boş bir daire ya da kırık görsel çizilmez. Mavi halka iki
  durumda da aynı: foto gelince yerleşim kaymaz.
  Dekoratif: ad hemen yanında yazılı.
*/
export function ProfilFotografi({ ad, yol, boyut }: { ad: string; yol: string | null; boyut: number }) {
  const [adres, setAdres] = useState<string | null | undefined>(() => (yol ? gorselOnbellektenAl(yol, SOSYAL_AVATAR_KOVASI) : undefined));
  const [bozuk, setBozuk] = useState(false);
  useEffect(() => {
    setBozuk(false);
    if (!yol) {
      setAdres(undefined);
      return;
    }
    const hazir = gorselOnbellektenAl(yol, SOSYAL_AVATAR_KOVASI);
    if (hazir !== undefined) {
      setAdres(hazir);
      return;
    }
    setAdres(undefined);
    let canli = true;
    gorselIndir(yol, undefined, SOSYAL_AVATAR_KOVASI).then((a) => canli && setAdres(a));
    return () => {
      canli = false;
    };
  }, [yol]);

  const ic = boyut - 2 * (HALKA + ARALIK);
  return (
    <View
      style={[s.halka, { width: boyut, height: boyut, borderRadius: boyut / 2 }]}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {adres && !bozuk ? (
        <Image
          source={{ uri: adres }}
          resizeMode="cover"
          onError={() => setBozuk(true)}
          style={{ width: ic, height: ic, borderRadius: ic / 2 }}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={[s.harfZemin, { width: ic, height: ic, borderRadius: ic / 2 }]}>
          <Text style={[s.harf, { fontSize: Math.round(ic * 0.34) }]}>{basHarfler(ad)}</Text>
        </View>
      )}
    </View>
  );
}

const HALKA = 2;
const ARALIK = 2;

/* ------------------------------------------------------------ sayaçlar */

/*
  SAYAÇ SATIRI: Paylaşım | Bağlantı | Takip. "Takip" kişinin takip ettiği
  sayı (RPC'nin `takip` sütunu, kullanıcı kararı 14 Aralık 2026); takipçi
  sayısı ne okunuyor ne çiziliyor. RPC satır vermediyse ya da hata
  verdiyse (sayac null) satır hiç çizilmez; tek bir bozuk değer yalnız o
  sayacı düşürür ve kalanlar eşit esnekle tüm genişliği alır.
*/
export function SayacSatiri({ sayac }: { sayac: ProfilSayaclari | null }) {
  if (!sayac) return null;
  const liste = [
    sayac.paylasim != null ? { ad: 'Paylaşım', deger: sayac.paylasim } : null,
    sayac.baglanti != null ? { ad: 'Bağlantı', deger: sayac.baglanti } : null,
    sayac.takip != null ? { ad: 'Takip', deger: sayac.takip } : null,
  ].filter((x): x is { ad: string; deger: number } => x !== null);
  if (!liste.length) return null;
  return (
    <View style={s.sayaclar}>
      {liste.map((x, i) => (
        <View key={x.ad} style={[s.sayac, i > 0 && s.sayacAyrac]} accessible accessibilityLabel={`${x.deger} ${x.ad}`}>
          <Text style={s.sayacDeger} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {x.deger}
          </Text>
          {/* v5'te sayaçlar fotonun yanındaki ~224 dp'lik sütunda: büyük yazı ölçeğinde etiket kırılmasın, küçülsün. */}
          <Text style={s.sayacEtiket} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {x.ad}
          </Text>
        </View>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------ bilgi satırı */

export function BilgiSatiri({ simge, metin, vurgu }: { simge: SimgeAdi; metin: string; vurgu?: boolean }) {
  return (
    <View style={s.bilgiSatiri}>
      <Ionicons name={simge} size={16} color={vurgu ? renk.vurgu : renk.ikincil} />
      <Text style={[s.bilgiMetni, vurgu && s.bilgiVurgu]} numberOfLines={2}>
        {metin}
      </Text>
    </View>
  );
}

/* ------------------------------------------------------------ ızgara */

/* Izgara: 3 sütun, kareler arası 2 dp; bir satır ötesi önden istenir. */
export const SUTUN = 3;
export const ARA = 2;
const ONDEN_ISTENEN = SUTUN;
export const GORUNURLUK_AYARI = { itemVisiblePercentThreshold: 10, minimumViewTime: 100 };

/** Kare boyu ekran genişliğinden: 360 dp'de (360 − 2×2) / 3 = 118 dp. */
export const kareBoyu = (genislik: number) => Math.floor((genislik - ARA * (SUTUN - 1)) / SUTUN);

/**
 * Görünen karelerin (ve bir satır ötesinin) kimlikleri. Ekran dışındaki
 * kare indirme başlatmaz (topluluk akışıyla aynı kalıp, Y6 ölçümü).
 * FlatList onViewableItemsChanged'ın değişmesini desteklemiyor: ref'le sabit.
 */
export function useIzgaraGorunurlugu(liste: SosyalPaylasim[]) {
  const [istenebilir, setIstenebilir] = useState<Set<string>>(() => new Set());
  const listeRef = useRef(liste);
  listeRef.current = liste;
  const gorunurlukDegisti = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const idler = istenecekKimlikler(
      viewableItems.map((v) => v.index),
      listeRef.current.map((p) => p.id),
      ONDEN_ISTENEN,
    );
    if (!idler.length) return;
    setIstenebilir((k) => (idler.every((id) => k.has(id)) ? k : new Set([...k, ...idler])));
  }).current;
  return { istenebilir, gorunurlukDegisti };
}

/*
  IZGARA KARESİ. Görsel topluluk akışıyla aynı yoldan: gorselIndir (oturumla
  özel kovadan, imzalı adres yok) + paylaşılan önbellek. `etkin` false iken
  indirme BAŞLAMAZ (ekran dışındaki kare); önbellekte varsa yine görünür.
  Görselsiz paylaşımda açıklamanın ilk satırları. Çok görselde köşede
  çoklu simgesi; sayı erişilebilirlik etiketinde.
*/
export const PaylasimKaresi = memo(function PaylasimKaresi({ paylasim, boyut, etkin }: { paylasim: SosyalPaylasim; boyut: number; etkin: boolean }) {
  const kapak = paylasim.kapakYolu;
  const [adres, setAdres] = useState<string | null | undefined>(() => (kapak ? gorselOnbellektenAl(kapak) : undefined));
  useEffect(() => {
    if (!kapak) return;
    const hazir = gorselOnbellektenAl(kapak);
    if (hazir !== undefined) {
      setAdres(hazir);
      return;
    }
    if (!etkin) return;
    let canli = true;
    gorselIndir(kapak).then((a) => canli && setAdres(a));
    return () => {
      canli = false;
    };
  }, [kapak, etkin]);
  const etiket = [paylasim.aciklama?.trim() || 'Paylaşım', paylasim.gorselSayisi > 1 ? `${paylasim.gorselSayisi} fotoğraf` : null].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={etiket}
      onPress={() => router.push({ pathname: '/paylasim/[id]', params: { id: paylasim.id } })}
      style={({ pressed }) => [{ width: boyut, height: boyut }, s.kare, pressed && s.basili]}
    >
      {kapak ? (
        adres ? (
          <Image source={{ uri: adres }} resizeMode="cover" style={s.kareGorsel} accessibilityIgnoresInvertColors />
        ) : adres === null ? (
          <Ionicons name="image-outline" size={24} color={renk.soluk} />
        ) : null
      ) : (
        <Text style={s.kareMetin} numberOfLines={5}>
          {paylasim.aciklama ?? ''}
        </Text>
      )}
      {paylasim.gorselSayisi > 1 ? (
        <View style={s.coklu} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Ionicons name="copy-outline" size={16} color={renk.yuzey} />
        </View>
      ) : null}
    </Pressable>
  );
});

const s = StyleSheet.create({
  ustBlok: { gap: bosluk.m },
  /* Ad iki satırda kesilir, simgeyi itmez (flex:1, minWidth:0). */
  kimlik: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  kimlikMetin: { flex: 1, minWidth: 0, gap: 2 },
  adSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  ad: { flexShrink: 1, fontSize: 20, lineHeight: 26, fontWeight: '800', color: renk.metin },
  bilgiler: { gap: 6 },

  halka: { borderWidth: HALKA, borderColor: renk.vurgu, padding: ARALIK, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' },
  harfZemin: { backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  harf: { fontWeight: '800', color: renk.vurgu },

  /* Sayaçlar eşit esnek: biri okunamazsa ötekiler tüm genişliği alır, boşluk kalmaz. */
  sayaclar: { flexDirection: 'row', marginTop: bosluk.xs },
  sayac: { flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: bosluk.xs, paddingHorizontal: 2 },
  sayacAyrac: { borderLeftWidth: 1, borderLeftColor: renk.kenar },
  sayacDeger: { fontSize: 20, lineHeight: 26, fontWeight: '800', color: renk.metin },
  sayacEtiket: { fontSize: 14, lineHeight: 19, color: renk.metin },

  bilgiSatiri: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  bilgiMetni: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 19, color: renk.metin },
  bilgiVurgu: { color: renk.vurgu, fontWeight: '600' },

  kare: { backgroundColor: renk.iskelet, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  kareGorsel: { width: '100%', height: '100%' },
  kareMetin: { fontSize: 13, lineHeight: 17, color: renk.metin, padding: bosluk.s, alignSelf: 'stretch' },
  coklu: { position: 'absolute', top: 6, right: 6, backgroundColor: 'rgba(11,27,63,0.45)', borderRadius: kose.s, padding: 3 },
  basili: { opacity: 0.8 },
});
