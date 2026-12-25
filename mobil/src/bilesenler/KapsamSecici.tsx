import { Pressable, StyleSheet, Text, View } from 'react-native';
import { kose } from '../tema/olcu';
import { renk } from '../tema/renkler';

/*
  Tek seçimli bölümlü düğme (Mesajlar, Topluluk, paylaşım kitlesi): yatay
  kayan çip satırı yerine ekrana sığan tek parça seçici (kullanıcı kuralı).
  Dilim yüksekliği 44: dokunma hedefi alt sınırı.
*/
type Secenek<T extends string> = { id: T; etiket: string };

export function KapsamSecici<T extends string>({
  secili,
  onSec,
  secenekler,
}: {
  secili: T;
  onSec: (k: T) => void;
  secenekler: readonly Secenek<T>[];
}) {
  return (
    <View style={s.kutu} accessibilityRole="tablist">
      {secenekler.map((k) => {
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
  dilim: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: kose.s + 1 },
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
