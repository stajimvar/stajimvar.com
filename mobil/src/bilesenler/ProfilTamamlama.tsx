import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { SITE_ADRESI } from '../veri/ilan-bicimi';
import { ilerlemeHedefi, profilIlerlemesi } from '../veri/profil';

type Ilerleme = NonNullable<Awaited<ReturnType<typeof profilIlerlemesi>>>;

/*
  PROFİL TAMAMLAMA (Profil sekmesi; v3'te "Ne arıyorsun?" kartının altında): ana sayfadaki
  ProfilIlerlemesi'yle aynı kaynak ve aynı kural — profilIlerlemesi (web'in
  profilDolulugu'su) ve ilerlemeHedefi. Ana sayfa dosyasına dokunulmadığı
  için bileşen burada; mantık veri katmanında tek yerde kalıyor.
  · Yalnız öğrenci hesabında çağrılır (çağıran rolü süzer).
  · Yüklenirken, hata olursa, profil satırı yoksa ya da profil tamamsa
    hiçbir şey çizilmez: yanlış ya da boş bir yüzde göstermektense satır
    yer kaplamaz. Uydurma yüzde yok.
  · Sonuç kullanıcı kimliğine bağlı: hesap değişince öncekinin yüzdesi
    görünmez. Ekrana her dönüşte yeniden okunur.
  · Hedef ilk eksik adıma göre: mobilde yazılabilen adım uygulama içinde,
    diğerleri web profilinde; dışarı açıldığı simgeden (open-outline) ve
    rolden (link) belli. Adrese kişisel veri ya da kimlik girmez.
*/
export function ProfilTamamlama({ kullaniciId }: { kullaniciId: string }) {
  const [sonuc, setSonuc] = useState<{ kullaniciId: string; ilerleme: Ilerleme } | null>(null);

  useFocusEffect(
    useCallback(() => {
      let canli = true;
      profilIlerlemesi(kullaniciId).then(
        (ilerleme) => canli && setSonuc(ilerleme ? { kullaniciId, ilerleme } : null),
        () => canli && setSonuc(null),
      );
      return () => {
        canli = false;
      };
    }, [kullaniciId]),
  );

  if (!sonuc || sonuc.kullaniciId !== kullaniciId || sonuc.ilerleme.tamam) return null;
  const { oran, adimlar } = sonuc.ilerleme;
  const sirada = adimlar.find((a) => !a.tamam)?.etiket ?? '';
  const hedef = ilerlemeHedefi(adimlar);
  if (!hedef) return null;
  const web = hedef.tur === 'web';
  const git = () => {
    if (hedef.tur === 'uygulama') router.push(hedef.yol);
    /* Tarayıcı açılamazsa sessiz kalır; satır uygulamayı çökertmez. */
    else Linking.openURL(`${SITE_ADRESI}/profil`).catch(() => undefined);
  };
  return (
    <Pressable
      accessibilityRole={web ? 'link' : 'button'}
      accessibilityLabel={`Profilin yüzde ${oran} tamam, sırada: ${sirada}. ${web ? "stajimvar.com'da düzenle" : 'Profili düzenle'}`}
      onPress={git}
      style={({ pressed }) => [s.satir, pressed && s.basili]}
    >
      <View style={s.metinler}>
        <Text style={s.oran}>Profilin %{oran} tamam</Text>
        {/* Etiket web'deki gibi küçük harfle ("şehrini seç"); uzun olursa iki satıra kırılır. */}
        <Text style={yazi.ikincil} numberOfLines={2}>
          Sırada: {sirada}
        </Text>
        {/* Çubuk yalnız gerçek oranı çizer; erişilebilirlik etiketinde yüzde zaten var. */}
        <View style={s.cubuk} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={[s.dolu, { width: `${oran}%` as const }]} />
        </View>
      </View>
      <Ionicons name={web ? 'open-outline' : 'chevron-forward'} size={20} color={renk.soluk} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  satir: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    backgroundColor: renk.yuzey,
    /* v3: artık beyaz profil yüzeyinde duruyor; kenar çizgisi olmadan satır zeminden ayrılmıyordu. */
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.m,
    paddingHorizontal: bosluk.m,
    paddingVertical: bosluk.s,
  },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  oran: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  cubuk: { height: 6, borderRadius: kose.tam, backgroundColor: renk.iskelet, overflow: 'hidden', marginTop: bosluk.xs },
  dolu: { height: 6, borderRadius: kose.tam, backgroundColor: renk.vurgu },
  basili: { opacity: 0.8 },
});
