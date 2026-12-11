import { Tabs } from 'expo-router';
import { renk } from '../../src/tema/renkler';

/* Beş sekme (kullanıcı kararı). Simgeler tasarım sistemiyle (B3) gelecek. */
export default function SekmeDuzeni() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: renk.yuzey },
        headerTitleStyle: { color: renk.metin, fontWeight: '700' },
        tabBarActiveTintColor: renk.vurgu,
        tabBarInactiveTintColor: renk.soluk,
        tabBarStyle: { backgroundColor: renk.yuzey, borderTopColor: renk.kenar },
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 13, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa' }} />
      <Tabs.Screen name="ilanlar" options={{ title: 'İlanlar' }} />
      <Tabs.Screen name="topluluk" options={{ title: 'Topluluk' }} />
      <Tabs.Screen name="mesajlar" options={{ title: 'Mesajlar' }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil' }} />
    </Tabs>
  );
}
