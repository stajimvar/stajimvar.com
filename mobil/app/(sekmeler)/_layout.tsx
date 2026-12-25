import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Simge, type SimgeAdi } from '../../src/bilesenler/Simge';
import { giriseGit } from '../../src/bilesenler/yonlendirme';
import { renk } from '../../src/tema/renkler';
import { okunmamisSayisi } from '../../src/veri/bildirim';
import { useOturum } from '../../src/veri/hesap';
import { gelenKutusunuDinle, mesajSayaclariniGetir, rozetMetni, useOnPlanda } from '../../src/veri/mesaj';

/*
  BEŞ SEKME — webin telefon alt menüsüyle aynı ad, sıra ve simge
  (25 Aralık 2026, kullanıcı kararı): Ana Sayfa, İlanlar, Topluluk, Rehber,
  Profil. Seçili sekme açık mavi kutu ve mavi simge.
  MESAJLAR SEKMESİ KALKTI, EKRAN DURUYOR: web telefonda mesajlara Topluluk
  başlığının solundaki simgeden giriliyor, burada da öyle. /mesajlar artık
  sekmelerin üstünde açılan bir ekran; bildirim ve sohbet yolları aynı adres.
  Bildirim zili (B6-1) yalnız giriş yapmış kullanıcıda: misafirin bildirimi
  yok; onun yerinde web'deki gibi giriş simgesi.
  Erişilebilirlik etiketi açık verilir: yoksa simge karakteri etikete karışıyor.
*/
const simge = (ad: SimgeAdi) =>
  function SekmeSimgesi({ focused }: { focused: boolean }) {
    return (
      <View style={[s.sekmeKutusu, focused && s.sekmeKutusuEtkin]}>
        <Simge ad={ad} boyut={20} renk={focused ? renk.vurgu : renk.soluk} />
      </View>
    );
  };

/*
  Marka web Logo.tsx gibi YAZI, görsel değil: sistem yazı tipi (webin yığını da
  Roboto / San Francisco), 28 piksel, 900, harf aralığı -0,03em. Web pikseli
  sabit; büyük yazı ayarında 56'lık başlıktan taşmasın diye ölçeklenmiyor.
*/
function Logo() {
  return (
    <Text style={s.logo} allowFontScaling={false} numberOfLines={1} accessibilityRole="header" accessibilityLabel="StajımVar">
      Stajım<Text style={s.logoVar}>Var</Text>
    </Text>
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
      <Simge ad="bell" boyut={24} renk={renk.metin} />
      {rozet ? (
        <View style={s.rozet}>
          <Text style={s.rozetMetni}>{rozet}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/*
  PROFİL BAŞLIĞI (Profil v5, referans görsel 14 Aralık 2026): solda "+",
  ortada yazı logosu, sağda ☰ (menu-outline; v4'teki dişlinin yerine)
  → "Hesap ve Ayarlar". Profil başlığında ZİL YOK: görselde yok ve
  bildirimlere öteki dört sekmenin başlığından erişiliyor (screenOptions).
  "+" burada değil, profil.tsx'te setOptions ile: görünme koşulu
  (paylasabilir) o ekranın zaten yaptığı okumadan geliyor; burada ikinci
  bir okuma iki kopyayı ayrıştırabilirdi. Misafirde ☰ çizilmez: hesap
  ayarı olmayan kullanıcıya boş bir menü sahte olurdu.
*/
function ProfilMenusu() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Hesap ve Ayarlar"
      onPress={() => router.push('/hesap-ayarlar')}
      style={({ pressed }) => [s.menu, pressed && s.basili]}
    >
      <Ionicons name="menu-outline" size={28} color={renk.metin} />
    </Pressable>
  );
}

/* Başlığın sağı: girişte zil, misafirde giriş simgesi (web telefon başlığı). */
function BaslikSag({ kullaniciId }: { kullaniciId: string | null }) {
  if (kullaniciId) return <Zil kullaniciId={kullaniciId} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Giriş yap" onPress={giriseGit} style={({ pressed }) => [s.menu, pressed && s.basili]}>
      <Simge ad="user" boyut={24} renk={renk.metin} />
    </Pressable>
  );
}

/* Topluluk başlığının solu: mesajlar. Rozet eski sekme rozetinin sayısı. */
function MesajDugmesi({ rozet }: { rozet: string | null }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rozet ? `Mesajlar, ${rozet} yeni` : 'Mesajlar'}
      onPress={() => router.navigate('/mesajlar')}
      style={({ pressed }) => [s.sol, pressed && s.basili]}
    >
      <Simge ad="message-circle" boyut={24} renk={renk.metin} />
      {rozet ? (
        <View style={s.rozet}>
          <Text style={s.rozetMetni}>{rozet}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/*
  MESAJ ROZETİ (B6-4): Topluluk başlığındaki simgede ve Topluluk sekmesinde
  (öteki sekmelerdeyken de görünsün). okunmamisSohbet + bekleyenIstek, web'in
  üst çubuk düğmesiyle aynı toplam. Sayılar SUNUCUDAN (`mesaj_sayaclari`);
  alınamazsa null ve rozet çizilmez (0 uydurulmaz). Yenileme: sekme düzeni
  odağa her döndüğünde (sohbetten dönüş: okundu işareti gelen kutusu olayı
  üretmiyor), ön plana dönüşte ve gelen kutusu olayında. Olay yükünden sayı
  hesaplanmaz; olay yalnız yeniden okuma tetikler. Kanal yalnız girişte ve
  ön plandayken açık.
*/
function useMesajRozeti(kullaniciId: string | null) {
  const [toplam, setToplam] = useState<number | null>(null);
  const onPlanda = useOnPlanda();
  const sira = useRef(0);
  const yenile = useCallback(() => {
    const benim = ++sira.current;
    if (!kullaniciId) {
      setToplam(null);
      return;
    }
    mesajSayaclariniGetir().then((x) => {
      if (benim === sira.current) setToplam(x ? x.okunmamisSohbet + x.bekleyenIstek : null);
    });
  }, [kullaniciId]);

  useFocusEffect(yenile);

  /* İlk çalışmadaki okuma odak etkisinde; burada yalnız ön plana dönüşte. */
  const ilk = useRef(true);
  useEffect(() => {
    if (!kullaniciId || !onPlanda) return;
    if (ilk.current) ilk.current = false;
    else yenile();
    const kapat = gelenKutusunuDinle(yenile);
    return () => kapat();
  }, [kullaniciId, onPlanda, yenile]);

  return kullaniciId ? rozetMetni(toplam) : null;
}

export default function SekmeDuzeni() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const mesajRozeti = useMesajRozeti(kullaniciId);
  const alan = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerTitle: Logo,
        headerTitleAlign: 'center',
        headerRight: () => <BaslikSag kullaniciId={kullaniciId} />,
        /* Web telefon başlığı 56 piksel; sistem çubuğu payı üstüne ekleniyor. */
        headerStyle: { height: 56 + alan.top, backgroundColor: renk.yuzey, borderBottomWidth: 1, borderBottomColor: renk.griKenar, elevation: 0, shadowOpacity: 0 },
        tabBarActiveTintColor: renk.vurguKoyu,
        tabBarInactiveTintColor: renk.soluk,
        tabBarStyle: { height: 57 + alan.bottom, paddingTop: 5, backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.griKenar, elevation: 0 },
        tabBarIconStyle: { width: 48, height: 28 },
        tabBarLabelStyle: { fontSize: 10, lineHeight: 14, fontWeight: '600' },
        /* Alt menü yazısı 10 dp; büyük yazı ayarında etiket komşusuna binmesin (web de sabit piksel). */
        tabBarAllowFontScaling: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa', tabBarAccessibilityLabel: 'Ana Sayfa', tabBarIcon: simge('home') }} />
      <Tabs.Screen name="ilanlar" options={{ title: 'İlanlar', tabBarAccessibilityLabel: 'İlanlar', tabBarIcon: simge('briefcase') }} />
      <Tabs.Screen
        name="topluluk"
        options={{
          title: 'Topluluk',
          tabBarAccessibilityLabel: mesajRozeti ? `Topluluk, ${mesajRozeti} yeni mesaj` : 'Topluluk',
          tabBarIcon: simge('users'),
          tabBarBadge: mesajRozeti ?? undefined,
          tabBarBadgeStyle: { backgroundColor: renk.vurgu, color: renk.vurguMetin, fontSize: 11, fontWeight: '700' },
          /* Misafirin mesajı yok; simge yalnız girişte. */
          headerLeft: kullaniciId ? () => <MesajDugmesi rozet={mesajRozeti} /> : undefined,
        }}
      />
      <Tabs.Screen name="rehber" options={{ title: 'Rehber', tabBarAccessibilityLabel: 'Rehber', tabBarIcon: simge('book-open') }} />
      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profil',
          tabBarAccessibilityLabel: 'Profil',
          tabBarIcon: simge('user'),
          /* Yalnız bu sekmede ☰, zil yok (Profil v5). */
          headerRight: kullaniciId ? ProfilMenusu : undefined,
        }}
      />
    </Tabs>
  );
}

/* Logo 988×338; başlık yüksekliğine sığan genişlik. */
const s = StyleSheet.create({
  logo: { fontSize: 28, lineHeight: 36, fontWeight: '900', letterSpacing: -0.84, color: '#101828', includeFontPadding: false, textAlignVertical: 'center' },
  logoVar: { color: renk.vurgu },
  zil: { width: 44, height: 44, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  basili: { opacity: 0.6 },
  sekmeKutusu: { width: 48, height: 28, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sekmeKutusuEtkin: { backgroundColor: renk.vurguZemin },
  sol: { width: 44, height: 44, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  menu: { width: 44, height: 44, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  rozet: {
    position: 'absolute', top: 4, right: 2, minWidth: 18, height: 18, paddingHorizontal: 4,
    borderRadius: 9, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center',
  },
  rozetMetni: { color: renk.vurguMetin, fontSize: 11, lineHeight: 14, fontWeight: '700' },
});
