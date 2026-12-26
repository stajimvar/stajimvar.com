import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { Simge } from './Simge';

export type SecimSecenegi<T extends string = string> = { id: T; etiket: string; /** Bu satırdan önce yazılan ara başlık. */ baslik?: string };

/*
  Webde telefonun kendi seçim kutusu açılıyor; React Native çekirdeğinde
  karşılığı yok (paket istiyor). Alttan açılan liste: Android geri tuşu ve
  dışına dokunma kapatıyor. 81 il var, liste kayıyor.
*/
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
  secenekler: Array<SecimSecenegi<T>>;
  onSec: (id: T) => void;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={acik} transparent animationType="fade" onRequestClose={kapat} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={s.perde} onPress={kapat} accessibilityRole="button" accessibilityLabel={`${baslik}: kapat`} />
      <View style={[s.pencere, { paddingBottom: bottom + bosluk.m }]} accessibilityViewIsModal>
        <Text style={s.pencereBasligi} accessibilityRole="header">
          {baslik}
        </Text>
        <FlatList
          data={secenekler}
          keyExtractor={(x) => x.id}
          renderItem={({ item: x }) => (
            <View>
              {x.baslik ? <Text style={s.araBaslik}>{x.baslik}</Text> : null}
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: x.id === secili }}
                onPress={() => {
                  onSec(x.id);
                  kapat();
                }}
                style={({ pressed }) => [s.satir, pressed && s.basili]}
              >
                <Text style={[s.metin, x.id === secili && s.etkin]}>{x.etiket}</Text>
                {x.id === secili ? <Simge ad="check" boyut={20} renk={renk.vurgu} /> : null}
              </Pressable>
            </View>
          )}
        />
      </View>
    </Modal>
  );
}

/** Web `<select>` kutusu: seçili değer ve ok; dokununca pencere. */
export function SecimKutusu<T extends string>(p: { baslik: string; secili: T; secenekler: Array<SecimSecenegi<T>>; onSec: (id: T) => void }) {
  const [acik, setAcik] = useState(false);
  const ad = p.secenekler.find((x) => x.id === p.secili)?.etiket ?? p.secili;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${p.baslik}: ${ad}`} accessibilityHint="Seçenekleri açar" onPress={() => setAcik(true)} style={({ pressed }) => [s.kutu, pressed && s.basili]}>
        <Text style={s.kutuMetni} numberOfLines={1}>
          {ad}
        </Text>
        <Simge ad="chevron-down" boyut={16} renk={renk.silik} />
      </Pressable>
      <SecimPenceresi {...p} acik={acik} kapat={() => setAcik(false)} />
    </>
  );
}

/** Onay kutusu ya da tek seçim satırı, sağda ilan sayısı (web SecenekSatiri). */
export function SecenekSatiri({ tip, etiket, adet, birim = 'ilan', secili, onPress }: { tip: 'checkbox' | 'radio'; etiket: string; adet?: number; birim?: string; secili: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole={tip}
      accessibilityState={{ checked: secili }}
      accessibilityLabel={adet === undefined ? etiket : `${etiket}, ${adet} ${birim}`}
      onPress={onPress}
      style={({ pressed }) => [s.secenek, pressed && s.basili]}
    >
      <View style={[s.isaret, tip === 'radio' && s.yuvarlak, secili && s.isaretli]}>
        {secili ? tip === 'radio' ? <View style={s.nokta} /> : <Simge ad="check" boyut={12} renk={renk.vurguMetin} /> : null}
      </View>
      <Text style={[s.secenekMetni, secili && s.etkin]}>{etiket}</Text>
      {adet === undefined ? null : <Text style={s.adet}>{adet}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  basili: { opacity: 0.7 },
  perde: { flex: 1, backgroundColor: 'rgba(15, 23, 43, 0.45)' },
  pencere: { maxHeight: '75%', paddingTop: bosluk.l, paddingHorizontal: bosluk.l, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: renk.yuzey },
  pencereBasligi: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: renk.metin, marginBottom: 4 },
  araBaslik: { marginTop: bosluk.m, fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.soluk },
  satir: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.m },
  metin: { flexShrink: 1, fontSize: 15, lineHeight: 21, color: renk.metin },
  etkin: { fontWeight: '700', color: renk.vurguKoyu },
  kutu: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: bosluk.m, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  kutuMetni: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '500', color: renk.metin },
  secenek: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10 },
  isaret: { width: 16, height: 16, borderRadius: 3, borderWidth: 1, borderColor: renk.soluk, alignItems: 'center', justifyContent: 'center' },
  yuvarlak: { borderRadius: 8 },
  isaretli: { borderColor: renk.vurgu, backgroundColor: renk.vurgu },
  nokta: { width: 6, height: 6, borderRadius: 3, backgroundColor: renk.vurguMetin },
  secenekMetni: { flex: 1, fontSize: 14, lineHeight: 20, color: renk.metinKoyu },
  adet: { fontSize: 12, lineHeight: 16, color: renk.soluk, fontVariant: ['tabular-nums'] },
});
