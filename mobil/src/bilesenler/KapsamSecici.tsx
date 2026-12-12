import { Pressable, StyleSheet, Text, View } from 'react-native';
import { kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { KAPSAMLAR, type Kapsam } from '../veri/katalog';

/*
  Tek seçimli bölümlü düğme: Tümü / Türkiye / Uzaktan. Yalnız katalog
  RPC'sinin sunucuda süzdüğü kapsamlar; ekranda başka konum süzgeci yok.
*/
export function KapsamSecici({ secili, onSec }: { secili: Kapsam; onSec: (k: Kapsam) => void }) {
  return (
    <View style={s.kutu} accessibilityRole="tablist">
      {KAPSAMLAR.map((k) => {
        const aktif = k.id === secili;
        return (
          <Pressable
            key={k.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: aktif }}
            onPress={() => {
              if (!aktif) onSec(k.id);
            }}
            style={[s.dilim, aktif && s.aktif]}
          >
            <Text style={[s.metin, aktif && s.aktifMetin]}>{k.etiket}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { flexDirection: 'row', backgroundColor: renk.iskelet, borderRadius: kose.m, padding: 3 },
  dilim: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: kose.s + 1 },
  aktif: {
    backgroundColor: renk.yuzey,
    shadowColor: renk.metin,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  metin: { fontSize: 14, fontWeight: '600', color: renk.ikincil },
  aktifMetin: { color: renk.vurguKoyu, fontWeight: '700' },
});
