import { StyleSheet, Text, TextInput, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';

/* Hesap ekranlarının (giriş, kayıt, şifre sıfırlama) ortak başlığı, alanı ve biçimi (mobil B4-1). */
export const BASLIK = (title: string) => ({
  headerShown: true,
  title,
  headerStyle: { backgroundColor: renk.yuzey },
  headerTintColor: renk.vurgu,
  headerTitleStyle: { color: renk.metin, fontWeight: '700' as const },
});

export function Alan(p: {
  etiket: string;
  deger: string;
  degis: (d: string) => void;
  gizli?: boolean;
  klavye?: 'email-address' | 'default';
  otomatik?: 'email' | 'password' | 'new-password' | 'name';
  onSubmit?: () => void;
}) {
  return (
    <View style={s.alan}>
      <Text style={[yazi.ikincil, s.etiket]}>{p.etiket}</Text>
      <TextInput
        value={p.deger}
        onChangeText={p.degis}
        secureTextEntry={p.gizli}
        keyboardType={p.klavye ?? 'default'}
        autoComplete={p.otomatik}
        autoCapitalize={p.otomatik === 'name' ? 'words' : 'none'}
        autoCorrect={false}
        onSubmitEditing={p.onSubmit}
        style={s.girdi}
        accessibilityLabel={p.etiket}
      />
    </View>
  );
}

export const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.xl, gap: bosluk.l },
  alan: { gap: bosluk.xs },
  etiket: { fontWeight: '600' },
  girdi: {
    minHeight: 48,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.m,
    paddingHorizontal: bosluk.m,
    fontSize: 16,
    color: renk.metin,
  },
  hata: { color: '#B91C1C', fontSize: 14, lineHeight: 20 },
  bilgi: { backgroundColor: renk.vurguZemin, borderRadius: kose.m, padding: bosluk.l, gap: bosluk.s },
  dugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  basili: { opacity: 0.8 },
  baglanti: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
  /* Metin içi bağlantı: çevredeki metnin boyutunu korur. */
  metinIciBaglanti: { color: renk.vurgu, fontWeight: '700' },
  alt: { flexDirection: 'row', gap: bosluk.s, alignItems: 'center', justifyContent: 'center', marginTop: bosluk.m },
});
