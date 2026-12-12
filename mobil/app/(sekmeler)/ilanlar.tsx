import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { renk } from '../../src/tema/renkler';
import { supabaseAl } from '../../src/veri/istemci';
import { ilanYukleyici, ilkIlanSayfasi, type YuklemeSonucu } from '../../src/veri/katalog';

/*
  İLANLAR (mobil B2c): canlı katalogdan ilk sayfa, salt okunur. Katalog kaç
  ilan döndürürse o kadar listelenir. Tasarım ve önbellek sonraki aşamada.
*/
export default function IlanlarSekmesi() {
  const yukleyici = useMemo(() => ilanYukleyici(() => ilkIlanSayfasi(supabaseAl())), []);
  const [durum, setDurum] = useState<YuklemeSonucu | { durum: 'yukleniyor' }>({ durum: 'yukleniyor' });

  const yukle = useCallback(() => {
    setDurum({ durum: 'yukleniyor' });
    yukleyici.yukle().then((sonuc) => {
      if (sonuc) setDurum(sonuc); /* null: eski istek, yok sayılır */
    });
  }, [yukleyici]);

  useEffect(() => {
    yukle();
  }, [yukle]);

  if (durum.durum === 'yukleniyor') {
    return (
      <View style={s.orta}>
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="İlanlar yükleniyor" />
      </View>
    );
  }
  if (durum.durum === 'hata') return <BaglantiHatasi tur={durum.tur} onTekrar={yukle} />;
  if (durum.ilanlar.length === 0) {
    return (
      <View style={s.orta}>
        <Text style={s.bos}>Şu an yayında ilan yok.</Text>
      </View>
    );
  }
  return (
    <FlatList
      data={durum.ilanlar}
      keyExtractor={(ilan) => ilan.id}
      contentContainerStyle={s.liste}
      renderItem={({ item }) => (
        <View style={s.satir}>
          <Text style={s.baslik} numberOfLines={2}>{item.baslik}</Text>
          <Text style={s.alt} numberOfLines={1}>
            {item.sirket}
            {item.sehir ? ` · ${item.sehir}` : ''}
          </Text>
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: renk.zemin },
  bos: { fontSize: 16, color: renk.ikincil },
  liste: { padding: 16, gap: 10, backgroundColor: renk.zemin },
  satir: { backgroundColor: renk.yuzey, borderRadius: 12, borderWidth: 1, borderColor: renk.kenar, padding: 14 },
  baslik: { fontSize: 16, fontWeight: '700', color: renk.metin },
  alt: { marginTop: 4, fontSize: 14, color: renk.ikincil },
});
