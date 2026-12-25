import { StyleSheet, Text, View } from 'react-native';
import { bosluk } from '../tema/olcu';
import { renk } from '../tema/renkler';

/* Üst çubukta marka duruyor (web gibi); ekranın adı içeriğin başında. */
export function SayfaBasligi({ baslik, alt }: { baslik: string; alt?: string }) {
  return (
    <View style={s.kutu}>
      <Text style={s.baslik} accessibilityRole="header">{baslik}</Text>
      {alt ? <Text style={s.alt}>{alt}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { gap: 2, marginBottom: bosluk.m },
  baslik: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4, color: renk.metin },
  alt: { fontSize: 14, lineHeight: 20, color: renk.ikincil },
});
