import { Pressable, StyleSheet, Text, View } from 'react-native';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { sonBasvuruEtiketi, yayinEtiketi } from '../veri/ilan-bicimi';
import type { IlanOzeti } from '../veri/katalog';
import { Rozet } from './Rozet';
import { SirketLogosu } from './SirketLogosu';

/*
  İLAN KARTI (İlanlar ve Ana Sayfa ortak).
  Hiyerarşi: başlık → şirket → konum/çalışma şekli + yayın tarihi → rozetler.
  Her satır yalnız katalogdaki gerçek alandan; alan boşsa satır/rozet yok.
  onPress verilirse kart ilan ayrıntısını açar (mobil B3c).
*/
export function IlanKarti({ ilan, simdi, onPress }: { ilan: IlanOzeti; simdi?: Date; onPress?: () => void }) {
  const gun = yayinEtiketi(ilan.yayin, simdi);
  /* Kaynak tarihi yoksa eklenme tarihi: web'deki gibi "yayın" denmez. */
  const yayin = gun && !ilan.yayinDogrulandi ? `Eklendi · ${gun}` : gun;
  const son = sonBasvuruEtiketi(ilan.sonBasvuru, simdi);
  const yer = [ilan.konum, ilan.calisma].filter(Boolean).join(' · ');
  const rozetVar = Boolean(ilan.tip || ilan.ucretli || son);
  return (
    <Pressable
      style={({ pressed }) => [s.kart, pressed && s.basili]}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={[ilan.baslik, ilan.sirket, yer, yayin].filter(Boolean).join(', ')}
    >
      <View style={s.ust}>
        <SirketLogosu ad={ilan.sirket} adres={ilan.logo} />
        <View style={s.metinler}>
          <Text style={yazi.kartBasligi} numberOfLines={2}>{ilan.baslik}</Text>
          <Text style={[yazi.ikincil, s.sirket]} numberOfLines={1}>{ilan.sirket}</Text>
        </View>
      </View>
      {yer || yayin ? (
        <View style={s.alt}>
          <Text style={[yazi.ikincil, s.yer]} numberOfLines={1}>{yer}</Text>
          {yayin ? <Text style={yazi.kucuk}>{yayin}</Text> : null}
        </View>
      ) : null}
      {rozetVar ? (
        <View style={s.rozetler}>
          {ilan.tip ? <Rozet metin={ilan.tip} tur="vurgu" /> : null}
          {ilan.ucretli ? <Rozet metin="Ücretli" tur="basari" /> : null}
          {son ? <Rozet metin={son.metin} tur={son.yakin ? 'uyari' : 'notr'} /> : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  kart: {
    backgroundColor: renk.yuzey,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.kenar,
    padding: bosluk.l,
    gap: bosluk.m,
  },
  ust: { flexDirection: 'row', gap: bosluk.m, alignItems: 'flex-start' },
  metinler: { flex: 1, minWidth: 0 },
  sirket: { marginTop: 2, fontWeight: '600' },
  alt: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  yer: { flex: 1 },
  rozetler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  basili: { backgroundColor: renk.zemin },
});
