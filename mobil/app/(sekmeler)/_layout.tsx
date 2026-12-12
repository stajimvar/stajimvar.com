import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs, useFocusEffect } from 'expo-router';
import { useCallback, useState, type ComponentProps } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ColorValue } from 'react-native';
import { renk } from '../../src/tema/renkler';
import { okunmamisSayisi } from '../../src/veri/bildirim';
import { useOturum } from '../../src/veri/hesap';

/*
  Beş sekme (kullanıcı kararı). Simgeler @expo/vector-icons · Ionicons
  (B5a): seçili sekmede dolu, diğerlerinde çizgi simge. Ana Sayfa
  başlığında yazı logosu. Bildirim zili (B6-1) yalnız giriş yapmış
  kullanıcıda: misafirin bildirimi yok, boş zil sahte bir özellik olurdu.
  Erişilebilirlik etiketi açık verilir: yoksa simge karakteri etikete karışıyor.
*/
type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

const simge = (dolu: SimgeAdi, cizgi: SimgeAdi) =>
  function SekmeSimgesi({ focused, color, size }: { focused: boolean; color: ColorValue; size: number }) {
    return <Ionicons name={focused ? dolu : cizgi} size={size} color={typeof color === 'string' ? color : undefined} />;
  };

function Logo() {
  return (
    <Image
      source={require('../../assets/logo-yazi.png')}
      style={s.logo}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel="StajımVar"
      accessibilityIgnoresInvertColors
    />
  );
}

/*
  Okunmamış sayısı sunucudan (liste 30 satırla sınırlı). Sekme her
  odaklandığında — bildirimler ekranından dönüş dahil — yeniden okunur;
  Realtime yok. null (okunamadı) ya da 0 ise rozet çizilmez: bilinmeyen
  sayı sıfır gibi gösterilmez.
*/
function Zil({ kullaniciId }: { kullaniciId: string }) {
  const [sayi, setSayi] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      let canli = true;
      okunmamisSayisi(kullaniciId).then((n) => canli && setSayi(n));
      return () => {
        canli = false;
      };
    }, [kullaniciId]),
  );
  const rozet = sayi && sayi > 0 ? (sayi > 99 ? '99+' : String(sayi)) : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rozet ? `Bildirimler, ${rozet} okunmamış` : 'Bildirimler'}
      onPress={() => router.push('/bildirimler')}
      style={({ pressed }) => [s.zil, pressed && s.basili]}
    >
      <Ionicons name="notifications-outline" size={24} color={renk.metin} />
      {rozet ? (
        <View style={s.rozet}>
          <Text style={s.rozetMetni}>{rozet}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function SekmeDuzeni() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  return (
    <Tabs
      screenOptions={{
        headerRight: kullaniciId ? () => <Zil kullaniciId={kullaniciId} /> : undefined,
        headerStyle: { backgroundColor: renk.yuzey },
        headerTitleStyle: { color: renk.metin, fontWeight: '700' },
        tabBarActiveTintColor: renk.vurgu,
        tabBarInactiveTintColor: renk.soluk,
        tabBarStyle: { backgroundColor: renk.yuzey, borderTopColor: renk.kenar },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Ana Sayfa', tabBarAccessibilityLabel: 'Ana Sayfa', headerTitle: Logo, headerTitleAlign: 'center', tabBarIcon: simge('home', 'home-outline') }}
      />
      <Tabs.Screen name="ilanlar" options={{ title: 'İlanlar', tabBarAccessibilityLabel: 'İlanlar', tabBarIcon: simge('briefcase', 'briefcase-outline') }} />
      <Tabs.Screen name="topluluk" options={{ title: 'Topluluk', tabBarAccessibilityLabel: 'Topluluk', tabBarIcon: simge('people', 'people-outline') }} />
      <Tabs.Screen name="mesajlar" options={{ title: 'Mesajlar', tabBarAccessibilityLabel: 'Mesajlar', tabBarIcon: simge('chatbubbles', 'chatbubbles-outline') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarAccessibilityLabel: 'Profil', tabBarIcon: simge('person', 'person-outline') }} />
    </Tabs>
  );
}

/* Logo 988×338; başlık yüksekliğine sığan genişlik. */
const s = StyleSheet.create({
  logo: { width: 120, height: 41 },
  zil: { width: 44, height: 44, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  basili: { opacity: 0.6 },
  rozet: {
    position: 'absolute', top: 4, right: 2, minWidth: 18, height: 18, paddingHorizontal: 4,
    borderRadius: 9, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center',
  },
  rozetMetni: { color: renk.vurguMetin, fontSize: 11, lineHeight: 14, fontWeight: '700' },
});
