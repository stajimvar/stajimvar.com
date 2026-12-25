import { Pressable, StyleSheet, Text, View } from 'react-native';
import { renk } from '../tema/renkler';
import { Simge, type SimgeAdi } from './Simge';

/* Profil içi sekmeler (web'in tablist'i): 44 dp, simge + ad, seçilide mavi alt çizgi. İki profilde aynı. */
export function ProfilSekmeleri<T extends string>({ sekmeler, secili, onSec }: { sekmeler: { ad: T; metin: string; simge: SimgeAdi }[]; secili: T; onSec: (x: T) => void }) {
  return (
    <View style={s.sekmeler} accessibilityRole="tablist">
      {sekmeler.map((x) => {
        const etkin = secili === x.ad;
        return (
          <Pressable key={x.ad} accessibilityRole="tab" accessibilityState={{ selected: etkin }} onPress={() => onSec(x.ad)} style={[s.sekme, etkin && s.sekmeSecili]}>
            <Simge ad={x.simge} boyut={18} renk={etkin ? renk.vurguKoyu : renk.ikincil} />
            <Text style={[s.metin, etkin && s.metinSecili]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {x.metin}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  sekmeler: { flexDirection: 'row', backgroundColor: renk.yuzey, borderBottomWidth: 1, borderBottomColor: renk.griKenar },
  sekme: { flexGrow: 1, flexShrink: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderBottomWidth: 2, borderBottomColor: 'transparent', paddingHorizontal: 4 },
  sekmeSecili: { borderBottomColor: renk.vurgu },
  metin: { flexShrink: 1, fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.ikincil },
  metinSecili: { color: renk.vurguKoyu },
});
