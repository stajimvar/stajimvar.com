import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ColorValue } from 'react-native';
import { renk } from '../../src/tema/renkler';
import { okunmamisSayisi } from '../../src/veri/bildirim';
import { useOturum } from '../../src/veri/hesap';
import { gelenKutusunuDinle, mesajSayaclariniGetir, rozetMetni, useOnPlanda } from '../../src/veri/mesaj';
import { kendiSosyalProfilimiGetir, paylasabilirMi } from '../../src/veri/topluluk';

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

/*
  ANA SAYFA BAŞLIĞI (ana sayfa v3, 14 Aralık 2026): solda "+" (paylaşım
  oluştur), sağda mevcut zil ve büyüteç (birleşik arama). Yalnız index
  sekmesinin headerLeft/headerRight'ı; sekme listesi ve öteki başlıklar aynen.
  "+" yalnız paylaşım yapabilen hesapta: kural paylaşım ekranının kendi
  kapısıyla AYNI fonksiyon (kendiSosyalProfilimiGetir + paylasabilirMi;
  Profil'deki `paylasabilir` de aynı paylasabilirMi'den). Misafirde, profil
  okunamazsa ya da kapı kapalıysa düğme çizilmez: basınca "paylaşamazsın"
  diyen bir düğme sahte bir giriş olurdu. Sekme düzeni odağa her döndüğünde
  yeniden okunur (profil yayına alınınca düğme gelir).
  Büyüteç misafirde de var: arama oturum istemiyor.
*/
function usePaylasabilir(kullaniciId: string | null): boolean {
  const [sonuc, setSonuc] = useState<{ kullaniciId: string; acik: boolean } | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!kullaniciId) return;
      let canli = true;
      kendiSosyalProfilimiGetir(kullaniciId).then(
        (p) => canli && setSonuc({ kullaniciId, acik: paylasabilirMi(p) }),
        () => canli && setSonuc({ kullaniciId, acik: false }),
      );
      return () => {
        canli = false;
      };
    }, [kullaniciId]),
  );
  return Boolean(kullaniciId && sonuc?.kullaniciId === kullaniciId && sonuc.acik);
}

function PaylasimDugmesi() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Paylaşım oluştur"
      onPress={() => router.push('/paylasim-olustur')}
      style={({ pressed }) => [s.sol, pressed && s.basili]}
    >
      <Ionicons name="add" size={28} color={renk.metin} />
    </Pressable>
  );
}

function AnaBaslikSag({ kullaniciId }: { kullaniciId: string | null }) {
  return (
    <View style={s.sagGrup}>
      {kullaniciId ? <Zil kullaniciId={kullaniciId} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ara"
        onPress={() => router.push('/arama')}
        style={({ pressed }) => [s.menu, pressed && s.basili]}
      >
        <Ionicons name="search-outline" size={24} color={renk.metin} />
      </Pressable>
    </View>
  );
}

/*
  MESAJLAR SEKMESİ ROZETİ (B6-4): okunmamisSohbet + bekleyenIstek, web'in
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
  const paylasabilir = usePaylasabilir(kullaniciId);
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
        options={{
          title: 'Ana Sayfa',
          tabBarAccessibilityLabel: 'Ana Sayfa',
          headerTitle: Logo,
          headerTitleAlign: 'center',
          tabBarIcon: simge('home', 'home-outline'),
          /* Yalnız bu sekmede "+" ve büyüteç (ana sayfa v3); zil aynı bileşen. */
          headerLeft: paylasabilir ? () => <PaylasimDugmesi /> : undefined,
          headerRight: () => <AnaBaslikSag kullaniciId={kullaniciId} />,
        }}
      />
      <Tabs.Screen name="ilanlar" options={{ title: 'İlanlar', tabBarAccessibilityLabel: 'İlanlar', tabBarIcon: simge('briefcase', 'briefcase-outline') }} />
      <Tabs.Screen name="topluluk" options={{ title: 'Topluluk', tabBarAccessibilityLabel: 'Topluluk', tabBarIcon: simge('people', 'people-outline') }} />
      <Tabs.Screen
        name="mesajlar"
        options={{
          title: 'Mesajlar',
          tabBarAccessibilityLabel: mesajRozeti ? `Mesajlar, ${mesajRozeti} yeni` : 'Mesajlar',
          tabBarIcon: simge('chatbubbles', 'chatbubbles-outline'),
          tabBarBadge: mesajRozeti ?? undefined,
          tabBarBadgeStyle: { backgroundColor: renk.vurgu, color: renk.vurguMetin, fontSize: 11, fontWeight: '700' },
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: 'Profil',
          tabBarAccessibilityLabel: 'Profil',
          tabBarIcon: simge('person', 'person-outline'),
          /* Yalnız bu sekmede logo + ☰, zil yok (Profil v5); sekme listesi ve öteki başlıklar aynen. */
          headerTitle: Logo,
          headerTitleAlign: 'center',
          headerRight: kullaniciId ? ProfilMenusu : undefined,
        }}
      />
    </Tabs>
  );
}

/* Logo 988×338; başlık yüksekliğine sığan genişlik. */
const s = StyleSheet.create({
  logo: { width: 120, height: 41 },
  zil: { width: 44, height: 44, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  basili: { opacity: 0.6 },
  sagGrup: { flexDirection: 'row', alignItems: 'center' },
  sol: { width: 44, height: 44, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  menu: { width: 44, height: 44, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  rozet: {
    position: 'absolute', top: 4, right: 2, minWidth: 18, height: 18, paddingHorizontal: 4,
    borderRadius: 9, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center',
  },
  rozetMetni: { color: renk.vurguMetin, fontSize: 11, lineHeight: 14, fontWeight: '700' },
});
