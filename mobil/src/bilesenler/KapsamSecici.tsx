import { Pressable, StyleSheet, Text, View } from 'react-native';
import { kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { KAPSAMLAR, type Kapsam } from '../veri/katalog';

/*
  Tek seçimli bölümlü düğme. Varsayılan seçenekler İlanlar'ın kapsamları
  (Tümü / Türkiye / Uzaktan; yalnız katalog RPC'sinin sunucuda süzdüğü
  değerler). Mesajlar (B6-4) aynı bileşeni Sohbetler / İstekler için
  `secenekler` ile kullanıyor: yatay kayan çip satırı yerine ekrana sığan
  tek parça seçici (kullanıcı kuralı).
  Dilim yüksekliği 44: dokunma hedefi alt sınırı (önceden 40'tı).
*/
type Secenek<T extends string> = { id: T; etiket: string };

export function KapsamSecici<T extends string = Kapsam>({
  secili,
  onSec,
  secenekler,
}: {
  secili: T;
  onSec: (k: T) => void;
  secenekler?: readonly Secenek<T>[];
}) {
  const liste = secenekler ?? (KAPSAMLAR as unknown as readonly Secenek<T>[]);
  return (
    <View style={s.kutu} accessibilityRole="tablist">
      {liste.map((k) => {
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
