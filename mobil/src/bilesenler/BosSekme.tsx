import { StyleSheet, Text, View } from 'react-native';
import { renk } from '../tema/renkler';

/* B1 yer tutucusu: sekmenin içeriği kendi aşamasında gelecek. */
export function BosSekme({ baslik }: { baslik: string }) {
  return (
    <View style={s.sayfa}>
      <Text style={s.baslik}>{baslik}</Text>
      <Text style={s.not}>Bu bölüm hazırlanıyor.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin, padding: 24 },
  baslik: { fontSize: 22, fontWeight: '700', color: renk.metin },
  not: { marginTop: 8, fontSize: 15, color: renk.ikincil },
});
