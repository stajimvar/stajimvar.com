import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Image, StyleSheet, type ColorValue } from 'react-native';
import { renk } from '../../src/tema/renkler';

/*
  Beş sekme (kullanıcı kararı). Simgeler @expo/vector-icons · Ionicons
  (B5a): seçili sekmede dolu, diğerlerinde çizgi simge. Ana Sayfa
  başlığında yazı logosu; bildirim ekranı hazır olana kadar zil yok.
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

export default function SekmeDuzeni() {
  return (
    <Tabs
      screenOptions={{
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
});
