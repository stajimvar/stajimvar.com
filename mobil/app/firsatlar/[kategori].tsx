import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { IskeletListesi } from '../../src/bilesenler/Iskelet';
import { Rozet } from '../../src/bilesenler/Rozet';
import { SirketLogosu } from '../../src/bilesenler/SirketLogosu';
import { firsatRozetleri, opportunityAmount, opportunityTypeLabel } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { kategoriBul, kategoriFirsatlari, sonBasvuruRozeti, type Firsat } from '../../src/veri/firsat';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';

/*
  KATEGORİ LİSTESİ (mobil B6-2): kategorinin açık fırsatları, web'in
  varsayılan sırasıyla. Ek süzgeç ya da sıralama seçeneği yok; kategori
  bir önceki ekranda seçildi. Geçersiz kategori adresinde istek atılmaz.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; firsatlar: Firsat[] };

export default function KategoriFirsatlari() {
  const { kategori } = useLocalSearchParams<{ kategori: string }>();
  const k = kategoriBul(kategori);
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const kimlik = k?.kimlik ?? null;

  const yukle = useCallback(
    (yenileme = false) => {
      if (!kimlik) return;
      if (yenileme) setYenileniyor(true);
      else setDurum({ durum: 'yukleniyor' });
      kategoriFirsatlari(kimlik)
        .then(
          (firsatlar) => setDurum({ durum: 'veri', firsatlar }),
          (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
        )
        .finally(() => setYenileniyor(false));
    },
    [kimlik],
  );

  useEffect(() => {
    yukle();
  }, [yukle]);

  if (!k) {
    return (
      <View style={s.orta}>
        <Stack.Screen options={BASLIK('Fırsatlar')} />
        <Text style={[yazi.govde, s.ortaMetin]}>Bu kategori bulunamadı.</Text>
      </View>
    );
  }

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK(k.etiket)} />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <IskeletListesi adet={3} />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Fırsatlar şu an yüklenemedi." />
      ) : (
        <FlatList
          data={durum.firsatlar}
          keyExtractor={(f) => f.id}
          contentContainerStyle={s.icerik}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.m }} />}
          renderItem={({ item }) => <FirsatKarti firsat={item} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={<Text style={[yazi.govde, s.bos]}>Bu kategoride şu an başvurusu açık fırsat yok.</Text>}
        />
      )}
    </View>
  );
}

/*
  FIRSAT KARTI: web kartının hiyerarşisi (OpportunitiesPage). Kurum adı
  başlıkta zaten geçiyorsa tekrar yazılmaz. Tutar yalnız kartSatiri
  doluysa: doğrulanmamış rakam ve "doğrulanamadı" cümlesi kartta yok.
  "Son 3 gün" rozeti atlanıyor: aynı bilgiyi son başvuru rozeti ("2 gün
  kaldı", uyarı tonunda) zaten söylüyor. Kaydedilen fırsatlar da bu kartı
  kullanıyor.
*/
export function FirsatKarti({ firsat: f }: { firsat: Firsat }) {
  const tur = opportunityTypeLabel(f.opportunityType);
  const tutar: string | null = opportunityAmount(f).kartSatiri;
  const son = sonBasvuruRozeti(f);
  const rozetler = (firsatRozetleri(f) as { id: string; etiket: string }[]).filter((r) => r.id !== 'son_gunler');
  const kurumBasliktaMi = f.title.toLocaleLowerCase('tr-TR').includes(f.organizationName.trim().toLocaleLowerCase('tr-TR'));
  const etiket = [f.title, kurumBasliktaMi ? null : f.organizationName, tur, tutar, son?.metin, ...rozetler.map((r) => r.etiket)]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiket}
      onPress={() => router.push({ pathname: '/firsat/[id]', params: { id: f.id } })}
      style={({ pressed }) => [s.kart, pressed && s.basili]}
    >
      <View style={s.ust}>
        <SirketLogosu ad={f.organizationName || f.title} adres={f.organizationLogoUrl} />
        <View style={s.metinler}>
          <Text style={yazi.kartBasligi} numberOfLines={3}>{f.title}</Text>
          {kurumBasliktaMi || !f.organizationName ? null : (
            <Text style={yazi.ikincil} numberOfLines={2}>{f.organizationName}</Text>
          )}
          <Text style={yazi.ikincil}>{tutar ? `${tur} · ${tutar}` : tur}</Text>
        </View>
      </View>
      {son || rozetler.length ? (
        <View style={s.rozetler}>
          {son ? <Rozet metin={son.metin} tur={son.yakin ? 'uyari' : 'notr'} /> : null}
          {rozetler.map((r) => <Rozet key={r.id} metin={r.etiket} tur="vurgu" />)}
        </View>
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl, backgroundColor: renk.zemin },
  ortaMetin: { color: renk.ikincil, textAlign: 'center' },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  ust: { flexDirection: 'row', gap: bosluk.m },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  rozetler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
  basili: { opacity: 0.85 },
});
