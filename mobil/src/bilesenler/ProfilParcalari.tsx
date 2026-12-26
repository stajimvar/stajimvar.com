import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { memo, useEffect, useState, type ComponentProps } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { basHarfler } from '../ortak/ortak';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import type { ProfilSayaclari } from '../veri/profil-ozeti';
import { gorselIndir, gorselOnbellektenAl, SOSYAL_AVATAR_KOVASI, type SosyalPaylasim } from '../veri/topluluk';
import { KarsiGorseli } from './KarsiGorseli';
import { Simge } from './Simge';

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
  ÜST BLOK — webin telefon profili (ProfilKimlikKalibi, 25 Aralık 2026):
  72'lik foto solda, ad ve @kullanıcı adı yanında; altında sırayla
  biyografi, bilgi satırı (yan yana, sığmayan alta), sayaçlar ve rozetler.
  Eylem (düğme, arayış) bu bloğun içinde DEĞİL: başkasının profili aynı
  bloğu kullanıyor, sahibe özel parça buradan oraya sızmasın.
  Boş gelen satır çizilmez; değer üretmez, yalnız verileni dizer.
*/
export const FOTO = 72;

export function ProfilUstBlogu({
  ad,
  kullaniciAdi,
  resmiMi,
  avatarYolu,
  logo = null,
  sayac,
  biyografi,
  kurucuAdlari = [],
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
  biyografi: string | null;
  /** Şirket sayfasında fotoğrafın yerine logo. */
  logo?: string | null;
  /** Kurucu Üye rozetinin kulüpleri; yalnız gerçek kayıttan (kurucu_uyeler). */
  kurucuAdlari?: string[];
  okul: string;
  bolumSinif: string;
  sehir: string;
  katilma: string | null;
}) {
  const bilgiVar = Boolean(okul || bolumSinif || sehir || katilma);
  return (
    <View style={s.ustBlok}>
      <View style={s.kimlik}>
        {logo ? <KarsiGorseli ad={ad} logo={logo} boyut={FOTO} /> : <ProfilFotografi ad={ad} yol={avatarYolu} boyut={FOTO} />}
        <View style={s.kimlikMetin}>
          <View style={s.adSatiri}>
            <Text style={s.ad} numberOfLines={2} accessibilityRole="header">
              {ad}
            </Text>
            {/* Tik yalnız sunucudaki resmi_mi true iken (web'deki kural). */}
            {resmiMi ? <Ionicons name="checkmark-circle" size={18} color={renk.vurgu} accessibilityLabel="Doğrulanmış hesap" /> : null}
          </View>
          {kullaniciAdi ? (
            <Text style={s.kullaniciAdi} numberOfLines={1}>
              @{kullaniciAdi}
            </Text>
          ) : null}
        </View>
      </View>
      {biyografi ? <Text style={s.biyografi}>{biyografi}</Text> : null}
      {bilgiVar ? (
        <View style={s.bilgiler}>
          {okul ? <BilgiSatiri simge="school-outline" metin={okul} vurgu /> : null}
          {bolumSinif ? <BilgiSatiri simge="book-outline" metin={bolumSinif} /> : null}
          {sehir ? <BilgiSatiri simge="location-outline" metin={sehir} /> : null}
          {katilma ? <BilgiSatiri simge="calendar-outline" metin={katilma} /> : null}
        </View>
      ) : null}
      <SayacSatiri sayac={sayac} />
      {kurucuAdlari.length ? (
        <View style={s.rozetler}>
          {kurucuAdlari.map((k) => (
            <View key={k} style={s.rozet}>
              <Simge ad="award" boyut={14} renk={renk.uyari} />
              <Text style={s.rozetMetni}>Kurucu Üye · {k}</Text>
            </View>
          ))}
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
  harf — boş bir daire ya da kırık görsel çizilmez. Ölçü iki durumda da
  aynı: foto gelince yerleşim kaymaz.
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

  const ic = boyut;
  return (
    <View
      style={[s.daire, { width: boyut, height: boyut, borderRadius: boyut / 2 }]}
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

/* ------------------------------------------------------------ sayaçlar */

/*
  SAYAÇ SATIRI: web'deki gibi satır içi, "6 paylaşım 3 bağlantı 1 takip". "Takip" kişinin takip ettiği
  sayı (RPC'nin `takip` sütunu, kullanıcı kararı 14 Aralık 2026); takipçi
  sayısı ne okunuyor ne çiziliyor. RPC satır vermediyse ya da hata
  verdiyse (sayac null) satır hiç çizilmez; tek bir bozuk değer yalnız o
  sayacı düşürür.
*/
export function SayacSatiri({ sayac }: { sayac: ProfilSayaclari | null }) {
  if (!sayac) return null;
  const liste = [
    sayac.paylasim != null ? { ad: 'paylaşım', deger: sayac.paylasim } : null,
    sayac.baglanti != null ? { ad: 'bağlantı', deger: sayac.baglanti } : null,
    sayac.takip != null ? { ad: 'takip', deger: sayac.takip } : null,
  ].filter((x): x is { ad: string; deger: number } => x !== null);
  if (!liste.length) return null;
  return (
    <View style={s.sayaclar}>
      {liste.map((x) => (
        <Text key={x.ad} style={s.sayacEtiket}>
          <Text style={s.sayacDeger}>{x.deger}</Text> {x.ad}
        </Text>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------ bilgi satırı */

export function BilgiSatiri({ simge, metin, vurgu }: { simge: SimgeAdi; metin: string; vurgu?: boolean }) {
  return (
    <View style={s.bilgiSatiri}>
      <Ionicons name={simge} size={16} color={renk.soluk} />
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
export const GORUNURLUK_AYARI = { itemVisiblePercentThreshold: 10, minimumViewTime: 100 };

/** Kare boyu ekran genişliğinden: 360 dp'de (360 − 2×2) / 3 = 118 dp. */
export const kareBoyu = (genislik: number) => Math.floor((genislik - ARA * (SUTUN - 1)) / SUTUN);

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
  ustBlok: { gap: 10 },
  /* Ad iki satırda kesilir, simgeyi itmez (flex:1, minWidth:0). */
  kimlik: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  kimlikMetin: { flex: 1, minWidth: 0, gap: 2 },
  adSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  ad: { flexShrink: 1, fontSize: 18, lineHeight: 23, fontWeight: '800', color: renk.metin },
  kullaniciAdi: { fontSize: 14, lineHeight: 20, color: renk.ikincil },
  biyografi: { fontSize: 14, lineHeight: 22, color: renk.metinKoyu },
  bilgiler: { flexDirection: 'row', flexWrap: 'wrap', columnGap: bosluk.m, rowGap: 2 },
  rozetler: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  rozet: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%', borderRadius: kose.tam, borderWidth: 1, borderColor: '#FEE685', backgroundColor: renk.uyariZemin, paddingHorizontal: 10, paddingVertical: 4 },
  rozetMetni: { flexShrink: 1, fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.uyari },

  daire: { overflow: 'hidden', backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  harfZemin: { backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  harf: { fontWeight: '800', color: renk.vurgu },

  sayaclar: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 2 },
  sayacDeger: { fontWeight: '800', color: renk.metin },
  sayacEtiket: { fontSize: 14, lineHeight: 20, color: renk.ikincil },

  bilgiSatiri: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  bilgiMetni: { flexShrink: 1, minWidth: 0, fontSize: 13, lineHeight: 20, color: renk.ikincil },
  bilgiVurgu: { color: renk.vurguKoyu, fontWeight: '500' },

  kare: { backgroundColor: renk.iskelet, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  kareGorsel: { width: '100%', height: '100%' },
  kareMetin: { fontSize: 13, lineHeight: 17, color: renk.metin, padding: bosluk.s, alignSelf: 'stretch' },
  coklu: { position: 'absolute', top: 6, right: 6, backgroundColor: 'rgba(11,27,63,0.45)', borderRadius: kose.s, padding: 3 },
  basili: { opacity: 0.8 },
});
