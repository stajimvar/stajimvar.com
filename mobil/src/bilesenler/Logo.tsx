import { StyleSheet, Text } from 'react-native';
import { renk } from '../tema/renkler';

/*
  Marka web Logo.tsx gibi YAZI, görsel değil: sistem yazı tipi (webin yığını da
  Roboto / San Francisco), 28 piksel, 900, harf aralığı -0,03em. Web pikseli
  sabit; büyük yazı ayarında 56'lık başlıktan taşmasın diye ölçeklenmiyor.
*/
export function Logo() {
  return (
    <Text style={s.logo} allowFontScaling={false} numberOfLines={1} accessibilityRole="header" accessibilityLabel="StajımVar">
      Stajım<Text style={s.logoVar}>Var</Text>
    </Text>
  );
}

/** İçerik ekranlarının başlığı: web gibi ortada logo; geri oku yığının kendisinden. `ad` ekran okuyucu ve geri düğmesi için. */
export const LOGO_BASLIK = (ad: string) => ({
  headerShown: true,
  title: ad,
  headerTitle: Logo,
  headerTitleAlign: 'center' as const,
  headerBackButtonDisplayMode: 'minimal' as const,
  headerStyle: { backgroundColor: renk.yuzey },
  headerTintColor: renk.metin,
});

const s = StyleSheet.create({
  logo: { fontSize: 28, lineHeight: 36, fontWeight: '900', letterSpacing: -0.84, color: '#101828', includeFontPadding: false, textAlignVertical: 'center' },
  logoVar: { color: renk.vurgu },
});
