import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { gosterilecekBasvuru, ilanEtiketleri, sonBasvuruDurumu } from '../../ortak/ortak';
import { bosluk, golge, kose } from '../../tema/olcu';
import { renk, ton } from '../../tema/renkler';
import { sayiMetni } from '../../veri/ilan-bicimi';
import type { IlanOzeti } from '../../veri/katalog';
import type { KayitGorunumu } from '../ilan-durumu';
import { KaydetDugmesi } from '../KaydetDugmesi';
import { Simge, type SimgeAdi } from '../Simge';
import { SirketLogosu } from '../SirketLogosu';

/*
  ANA SAYFA İLAN KARTI — web AnaSayfaVitrini · IlanKarti'nin telefon hali.
  Etiket, kalan süre ve başvuru sayısı kuralları ortak modülde
  (ilan-kart-etiketleri): koşulu tutmayan parça yer de tutmuyor.
  Kalan süre hapı varsa haplar logonun altına, tam genişliğe iniyor (web'de
  logonun yanına sığmadığı ölçülmüştü).
*/
const ETIKET: Record<string, { simge: SimgeAdi; zemin: string; metin: string }> = {
  'one-cikan': { simge: 'star', zemin: renk.vurgu, metin: renk.vurguMetin },
  'son-cagri': { ...ton.gul, simge: 'clock' },
  yeni: { ...ton.mor, simge: 'zap' },
  'uzun-donem': { ...ton.amber, simge: 'calendar' },
};
const CALISMA: Record<string, { metin: string; simge: SimgeAdi }> = {
  Remote: { metin: 'Uzaktan', simge: 'wifi' },
  Hybrid: { metin: 'Hibrit', simge: 'dizustu' },
  'On-site': { metin: 'Ofiste', simge: 'bina' },
};

export function VitrinKarti({
  ilan,
  onPress,
  kayit,
  onKaydet,
  onayli = false,
  uyum = null,
  vurgulu = false,
  basvuruldu = false,
  simdi,
}: {
  ilan: IlanOzeti;
  onPress: () => void;
  kayit: KayitGorunumu;
  onKaydet: () => void;
  onayli?: boolean;
  uyum?: number | null;
  vurgulu?: boolean;
  basvuruldu?: boolean;
  simdi?: Date;
}) {
  const { width } = useWindowDimensions();
  const son = sonBasvuruDurumu(ilan.ham.applicationDeadline, simdi);
  const etiketler = ilanEtiketleri(ilan.ham, { simdi }).slice(0, basvuruldu ? 1 : 2);
  const basvuru = gosterilecekBasvuru(ilan.ham.applicantsCount);
  const calisma = CALISMA[ilan.ham.workType];
  /* "Bugün son gün!" tarihin kendisi; yanına bugünün tarihi yazılmıyor. */
  const tarih = son && !son.bugun ? son.metin : null;
  const hapZemini = { backgroundColor: vurgulu ? renk.yuzey : renk.hap };
  const basvuruMetni =
    basvuru != null ? (
      <View style={s.basvuru}>
        <Simge ad="users" boyut={12} renk={renk.vurguKoyu} />
        <Text style={s.basvuruMetni}>{sayiMetni(basvuru)} başvuru</Text>
      </View>
    ) : null;
  const haplar = (
    <View style={s.haplar}>
      {ilan.sehir ? (
        <View style={[s.hap, hapZemini]}>
          <Simge ad="map-pin" boyut={12} renk={renk.ikincil} />
          <Text style={s.hapMetni} numberOfLines={1}>{ilan.sehir}</Text>
        </View>
      ) : null}
      {calisma ? (
        <View style={[s.hap, hapZemini]}>
          <Simge ad={calisma.simge} boyut={12} renk={renk.ikincil} />
          <Text style={s.hapMetni}>{calisma.metin}</Text>
        </View>
      ) : null}
      {tarih ? (
        <View style={[s.hap, hapZemini]}>
          <Simge ad="clock" boyut={12} renk={renk.ikincil} />
          <Text style={s.hapMetni}>{tarih}</Text>
        </View>
      ) : null}
      {son?.kalanMetni ? (
        <View style={[s.hap, { backgroundColor: son.yakin ? ton.gul.zemin : ton.mavi.zemin }]}>
          <Simge ad="takvimSaat" boyut={12} renk={son.yakin ? ton.gul.metin : ton.mavi.metin} />
          <Text style={[s.hapMetni, s.kalin, { color: son.yakin ? ton.gul.metin : ton.mavi.metin }]}>{son.kalanMetni}</Text>
        </View>
      ) : null}
      {uyum == null ? basvuruMetni : null}
    </View>
  );
  const altta = Boolean(son?.kalanMetni);
  const etiket = [
    ilan.baslik,
    onayli ? `${ilan.sirket} (onaylı şirket)` : ilan.sirket,
    ...etiketler.map((e) => e.etiket),
    ilan.sehir,
    calisma?.metin,
    tarih && `Son başvuru: ${tarih}`,
    son?.kalanMetni,
    basvuru != null && `${sayiMetni(basvuru)} başvuru`,
    uyum != null && `Sana uygunluk yüzde ${uyum}`,
    basvuruldu && 'Başvuruldu',
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiket}
        onPress={onPress}
        style={({ pressed }) => [s.kart, vurgulu && s.vurgulu, pressed && s.basili]}
      >
        <View style={s.ust}>
          <SirketLogosu ad={ilan.sirket} adres={ilan.logo} boyut={width < 368 ? 56 : 64} yuvarlak />
          <View style={s.metinler}>
            {etiketler.length > 0 ? (
              <View style={[s.etiketler, s.kaydetPayi]}>
                {etiketler.map((e) => {
                  const g = ETIKET[e.id];
                  return (
                    <View key={e.id} style={[s.etiket, { backgroundColor: g.zemin }]}>
                      <Simge ad={g.simge} boyut={12} renk={g.metin} />
                      <Text style={[s.etiketMetni, { color: g.metin }]}>{e.etiket}</Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
            <Text style={[s.baslik, s.kaydetPayi]} numberOfLines={2}>{ilan.baslik}</Text>
            <View style={[s.sirketSatiri, s.kaydetPayi]}>
              <Text style={s.sirket} numberOfLines={1}>{ilan.sirket}</Text>
              {onayli ? <Simge ad="onayli" boyut={16} renk={renk.vurgu} /> : null}
              {basvuruldu ? (
                <View style={s.basvuruldu}>
                  <Simge ad="check-circle" boyut={12} renk={ton.yesil.metin} />
                  <Text style={s.basvurulduMetni}>Başvuruldu</Text>
                </View>
              ) : null}
            </View>
            {altta ? null : <View style={s.yandaki}>{haplar}</View>}
          </View>
        </View>
        {altta ? haplar : null}
        {uyum != null ? (
          <View style={s.uyum}>
            <Simge ad="target" boyut={12} renk={ton.yesil.metin} />
            <Text style={s.uyumMetni}>Sana Uygunluk</Text>
            <View style={s.uyumIzi}>
              <View style={[s.uyumDolu, { width: `${uyum}%` }]} />
            </View>
            <Text style={s.uyumYuzde}>%{uyum}</Text>
            {basvuruMetni}
          </View>
        ) : null}
      </Pressable>
      <KaydetDugmesi baslik={ilan.baslik} durum={kayit} onPress={onKaydet} />
    </View>
  );
}

const s = StyleSheet.create({
  kart: { gap: bosluk.s, padding: bosluk.m, backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, ...golge },
  vurgulu: { backgroundColor: renk.vurguZemin, borderColor: '#BEDBFF' },
  basili: { opacity: 0.85 },
  ust: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  metinler: { flex: 1, minWidth: 0 },
  kaydetPayi: { paddingRight: 40 },
  etiketler: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 4 },
  etiket: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: kose.tam },
  etiketMetni: { fontSize: 11, lineHeight: 16, fontWeight: '600' },
  baslik: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  sirketSatiri: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  sirket: { flexShrink: 1, fontSize: 12, lineHeight: 16, color: renk.ikincil },
  basvuruldu: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, borderRadius: kose.tam, backgroundColor: ton.yesil.zemin },
  basvurulduMetni: { fontSize: 11, lineHeight: 16, fontWeight: '500', color: ton.yesil.metin },
  yandaki: { marginTop: 8 },
  haplar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 },
  hap: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%', paddingHorizontal: 8, paddingVertical: 4, borderRadius: kose.tam },
  hapMetni: { flexShrink: 1, fontSize: 11, lineHeight: 16, fontWeight: '500', color: renk.ikincil },
  kalin: { fontWeight: '600' },
  basvuru: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  basvuruMetni: { fontSize: 11, lineHeight: 16, fontWeight: '600', color: renk.vurguKoyu },
  uyum: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  uyumMetni: { fontSize: 11, lineHeight: 16, fontWeight: '600', color: ton.yesil.metin },
  uyumIzi: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: renk.kenar },
  uyumDolu: { height: 6, borderRadius: 3, backgroundColor: ton.yesil.simge },
  uyumYuzde: { fontSize: 11, lineHeight: 16, fontWeight: '700', color: renk.metin },
});
