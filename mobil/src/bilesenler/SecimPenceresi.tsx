import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bosluk } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { Simge } from './Simge';

/*
  TEK SEÇİMLİ ALT PENCERE — webde telefonun kendi seçim kutusunun (`select`)
  açıldığı yerler: paylaşım türü, kulüp kategorisi. İlanlardaki sıralama
  penceresiyle aynı ölçü. Kapalı seçenek gizlenmiyor, sebebi altında
  yazıyor: gizlenseydi kullanıcı neden yalnız bir seçenek gördüğünü bilmezdi.
*/
export interface SecimSecenegi<T extends string> {
  deger: T;
  ad: string;
  kapali?: string;
}

export function SecimPenceresi<T extends string>({
  acik,
  kapat,
  baslik,
  secili,
  secenekler,
  onSec,
}: {
  acik: boolean;
  kapat: () => void;
  baslik: string;
  secili: T;
  secenekler: SecimSecenegi<T>[];
  onSec: (d: T) => void;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={acik} transparent animationType="fade" onRequestClose={kapat} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={s.perde} onPress={kapat} accessibilityRole="button" accessibilityLabel="Seçimi kapat" />
      <View style={[s.kutu, { paddingBottom: bottom + bosluk.m }]} accessibilityViewIsModal>
        <Text style={s.baslik} accessibilityRole="header">
          {baslik}
        </Text>
        {secenekler.map((x) => {
          const etkin = x.deger === secili;
          return (
            <Pressable
              key={x.deger}
              accessibilityRole="radio"
              accessibilityState={{ checked: etkin, disabled: Boolean(x.kapali) }}
              disabled={Boolean(x.kapali)}
              onPress={() => {
                onSec(x.deger);
                kapat();
              }}
              style={({ pressed }) => [s.satir, pressed && s.basili]}
            >
              <View style={s.metinler}>
                <Text style={[s.metin, etkin && s.etkin, x.kapali ? s.soluk : null]}>{x.ad}</Text>
                {x.kapali ? <Text style={s.sebep}>{x.kapali}</Text> : null}
              </View>
              {etkin ? <Simge ad="check" boyut={20} renk={renk.vurgu} /> : null}
            </Pressable>
          );
        })}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  perde: { flex: 1, backgroundColor: 'rgba(15, 23, 43, 0.45)' },
  kutu: { paddingTop: bosluk.l, paddingHorizontal: bosluk.l, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: renk.yuzey },
  baslik: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: renk.metin, marginBottom: 4 },
  satir: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.m, paddingVertical: 4 },
  metinler: { flex: 1, minWidth: 0 },
  metin: { fontSize: 15, lineHeight: 21, color: renk.metin },
  etkin: { fontWeight: '700', color: renk.vurguKoyu },
  soluk: { color: renk.soluk },
  sebep: { fontSize: 13, lineHeight: 18, color: renk.ikincil },
  basili: { opacity: 0.7 },
});
