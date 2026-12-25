import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { panelSayisi, type FirsatSuzgeci } from '../veri/firsat-suzgeci';
import { sayiMetni } from '../veri/ilan-bicimi';
import { SecenekSatiri } from './Secim';

/*
  FIRSATLAR SÜZGECİ — web Suzgecler'in telefon paneli, alttan açılır. Arama ve
  sıralama ekranın kendisinde durduğu için burada yok: aynı süzgeç iki kez
  çizilmiyor. Kaynak yalnız Burslar'da, katılım yalnız veri varken, kaydedilenler
  yalnız kayıtlar okunabildiyse (web'le aynı koşullar).
*/
export function FirsatSuzgecPaneli({
  acik, kapat, suzgec: s, degis, temizle, adet, kaynak, modVar, kaydedilenVar,
}: {
  acik: boolean;
  kapat: () => void;
  suzgec: FirsatSuzgeci;
  degis: (d: Partial<FirsatSuzgeci>) => void;
  temizle: () => void;
  adet: number;
  kaynak: { kyk: number; diger: number };
  modVar: boolean;
  kaydedilenVar: boolean;
}) {
  const { bottom, top } = useSafeAreaInsets();
  const [temizlikNo, setTemizlikNo] = useState(0);
  const secili = panelSayisi(s);
  const radyo = <A extends 'kaynak' | 'sonGun' | 'bolge' | 'mod'>(alan: A, id: FirsatSuzgeci[A], etiket: string, sayi?: number) => (
    <SecenekSatiri key={id} tip="radio" etiket={etiket} adet={sayi} birim="fırsat" secili={s[alan] === id} onPress={() => degis({ [alan]: id })} />
  );
  return (
    <Modal visible={acik} transparent animationType="slide" onRequestClose={kapat} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={[st.perde, { minHeight: top + 48 }]} onPress={kapat} accessibilityRole="button" accessibilityLabel="Filtreleri kapat" />
      <View style={st.pencere} accessibilityViewIsModal>
        <View style={st.ust}>
          <Text style={st.baslik} accessibilityRole="header">Filtreler</Text>
          {secili > 0 ? (
            <>
              <View style={st.rozet}><Text style={st.rozetMetni}>{secili}</Text></View>
              <Pressable accessibilityRole="button" accessibilityLabel="Filtreleri temizle" onPress={() => {
                  temizle();
                  setTemizlikNo((n) => n + 1);
                }} style={st.temizle}>
                <Text style={st.temizleMetni}>Temizle</Text>
              </Pressable>
            </>
          ) : null}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" style={st.govde}>
          {s.kategori === 'burslar' ? (
            <Blok baslik="Kaynak">
              {radyo('kaynak', '', 'Tümü')}
              {kaynak.kyk > 0 ? radyo('kaynak', 'kyk', 'KYK', kaynak.kyk) : null}
              {kaynak.diger > 0 ? radyo('kaynak', 'diger', 'Diğer kurumlar', kaynak.diger) : null}
            </Blok>
          ) : null}
          {kaydedilenVar ? (
            <Blok baslik="Listem">
              <SecenekSatiri tip="checkbox" etiket="Kaydedilenler" secili={s.kaydedilen} onPress={() => degis({ kaydedilen: !s.kaydedilen })} />
            </Blok>
          ) : null}
          <Blok baslik="Son başvuru tarihi">
            {radyo('sonGun', '', 'Tümü')}
            {radyo('sonGun', '7', '7 gün içinde')}
            {radyo('sonGun', '30', '30 gün içinde')}
          </Blok>
          <Blok baslik="Şehir veya ülke">
            {/* Kontrolsüz: Android'de her tuşta value yazmak girdiyi bozuyor (ilanlar.tsx). Temizle'de anahtar değişip kutu boşalıyor. */}
            <TextInput
              key={temizlikNo}
              defaultValue={s.sehir}
              onChangeText={(sehir) => degis({ sehir })}
              placeholder="Şehir veya ülke"
              placeholderTextColor={renk.soluk}
              accessibilityLabel="Şehir veya ülke"
              autoCorrect={false}
              returnKeyType="done"
              style={st.girdi}
            />
          </Blok>
          <Blok baslik="Nerede">
            {radyo('bolge', '', 'Tümü')}
            {radyo('bolge', 'turkiye', 'Türkiye')}
            {radyo('bolge', 'yurtdisi', 'Yurt dışı')}
          </Blok>
          {modVar ? (
            <Blok baslik="Katılım">
              {radyo('mod', '', 'Tümü')}
              {radyo('mod', 'yuz-yuze', 'Yüz yüze')}
              {radyo('mod', 'cevrim-ici', 'Çevrim içi')}
            </Blok>
          ) : null}
          <Blok baslik="Ayrıca göster">
            <SecenekSatiri tip="checkbox" etiket="Süresi dolanlar" secili={s.arsiv} onPress={() => degis({ arsiv: !s.arsiv })} />
          </Blok>
        </ScrollView>
        <View style={[st.alt, { paddingBottom: bottom + bosluk.m }]}>
          <Pressable accessibilityRole="button" onPress={kapat} style={({ pressed }) => [st.goster, pressed && st.basili]}>
            <Text style={st.gosterMetni}>{adet > 0 ? `${sayiMetni(adet)} fırsatı göster` : 'Sonuçları göster'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Blok({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <View style={st.blok}>
      <Text style={st.blokBasligi} accessibilityRole="header" accessibilityLabel={baslik}>{baslik.toLocaleUpperCase('tr')}</Text>
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  perde: { flexGrow: 1, backgroundColor: 'rgba(15, 23, 43, 0.45)' },
  pencere: { flexShrink: 1, backgroundColor: renk.yuzey },
  ust: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: bosluk.l, borderBottomWidth: 1, borderBottomColor: renk.gri },
  baslik: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: renk.metin },
  rozet: { minWidth: 20, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, backgroundColor: renk.vurgu, alignItems: 'center' },
  rozetMetni: { fontSize: 11, lineHeight: 15, fontWeight: '800', color: renk.vurguMetin },
  temizle: { marginLeft: 'auto', minHeight: 44, paddingHorizontal: bosluk.l, justifyContent: 'center' },
  temizleMetni: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: renk.vurguKoyu },
  govde: { flexGrow: 0 },
  blok: { gap: 4, paddingHorizontal: bosluk.l, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: renk.gri },
  blokBasligi: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, color: renk.ikincil },
  girdi: { minHeight: 44, marginTop: 4, paddingHorizontal: bosluk.m, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, fontSize: 15, color: renk.metin },
  alt: { paddingHorizontal: bosluk.l, paddingTop: bosluk.m },
  goster: { minHeight: 48, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  gosterMetni: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.vurguMetin },
  basili: { opacity: 0.85 },
});
