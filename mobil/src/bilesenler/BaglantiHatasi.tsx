import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { KatalogHataTuru } from '../veri/katalog';
import { renk } from '../tema/renkler';

/* Hata türüne göre kısa Türkçe metin; ham hata gösterilmez. */
export const HATA_METNI: Record<KatalogHataTuru, string> = {
  baglanti: 'İnternet bağlantısı yok.',
  'zaman-asimi': 'Bağlantı çok yavaş, yanıt alınamadı.',
  sunucu: 'İlanlar şu an yüklenemedi.',
};

/*
  sunucuMetni: sunucu hatası cümlesi ekrana göre değişir (bildirimler
  ekranında "İlanlar…" yanlış olurdu). Verilmezse eski metin aynen kalır.
*/
export function BaglantiHatasi({ tur, onTekrar, sunucuMetni }: { tur: KatalogHataTuru; onTekrar: () => void; sunucuMetni?: string }) {
  return (
    <View style={s.kutu}>
      <Text style={s.metin}>{tur === 'sunucu' && sunucuMetni ? sunucuMetni : HATA_METNI[tur]}</Text>
      <Pressable accessibilityRole="button" onPress={onTekrar} style={s.dugme}>
        <Text style={s.dugmeMetni}>Tekrar dene</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: renk.zemin },
  metin: { fontSize: 16, color: renk.metin, textAlign: 'center' },
  dugme: { minHeight: 48, paddingHorizontal: 24, borderRadius: 12, backgroundColor: renk.vurgu, justifyContent: 'center' },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
});
