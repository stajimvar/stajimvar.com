import { StyleSheet, View, type DimensionValue } from 'react-native';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';

/*
  Yükleme yer tutucusu: gerçek kartla aynı ölçü, sahte metin yok.
  BİLEREK SABİT: sonsuz döngülü nabız animasyonu arayüzü hiç "boşta"
  bırakmıyordu; Android erişilebilirlik/otomasyon araçları (uiautomator)
  ekranı okuyamıyordu (Pixel_8, 12 Aralık 2026).
*/
function Cubuk({ en, boy = 12, kare }: { en: DimensionValue; boy?: number; kare?: boolean }) {
  return <View style={{ width: en, height: boy, borderRadius: kare ? 12 : 6, backgroundColor: renk.iskelet }} />;
}

export function IlanKartiIskeleti() {
  return (
    <View style={s.kart} importantForAccessibility="no-hide-descendants">
      <View style={s.ust}>
        <Cubuk en={48} boy={48} kare />
        <View style={s.metinler}>
          <Cubuk en="90%" boy={14} />
          <Cubuk en="60%" boy={14} />
          <Cubuk en="40%" />
        </View>
      </View>
      <Cubuk en="50%" />
    </View>
  );
}

export function IskeletListesi({ adet = 4 }: { adet?: number }) {
  return (
    <View style={s.liste} accessible accessibilityLabel="Yükleniyor">
      {Array.from({ length: adet }, (_, i) => <IlanKartiIskeleti key={i} />)}
    </View>
  );
}

const s = StyleSheet.create({
  liste: { gap: bosluk.m },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  ust: { flexDirection: 'row', gap: bosluk.m },
  metinler: { flex: 1, gap: bosluk.s, paddingTop: 2 },
});
