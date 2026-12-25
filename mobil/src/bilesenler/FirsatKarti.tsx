import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { firsatDurumu, firsatKategorisi, firsatRozetleri, kisaTarihMetni, opportunityTypeLabel } from '../ortak/ortak';
import { bosluk, kose } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { dogrulanmisTutar, type Firsat } from '../veri/firsat';
import { KATEGORI_GORUNUMU, konumMetni } from '../veri/firsat-suzgeci';
import type { KayitGorunumu } from './ilan-durumu';
import { KaydetDugmesi } from './KaydetDugmesi';
import { Simge, type SimgeAdi } from './Simge';
import { SirketLogosu } from './SirketLogosu';

const DIGER = { tekil: '', zemin: renk.gri, metin: renk.metinKoyu, ton: renk.zemin };

export const firsatiAc = (id: string) => router.push({ pathname: '/firsat/[id]', params: { id } });

export function KategoriEtiketi({ tur }: { tur: string }) {
  const g = KATEGORI_GORUNUMU[firsatKategorisi(tur)] ?? DIGER;
  return (
    <View style={[s.etiket, { backgroundColor: g.zemin }]}>
      <Text style={[s.etiketMetni, { color: g.metin }]}>{g.tekil || opportunityTypeLabel(tur)}</Text>
    </View>
  );
}

/*
  FIRSAT KARTI — web OpportunitiesPage · Card. Solda kategori etiketi ve logo,
  sağda başlık, tür, konum, son başvuru, "Resmî kaynak". Kurum adı başlıkta
  geçiyorsa tekrar yazılmaz. Webden tek fark tutar satırında: mobilde yalnız
  doğrulanmış tutar yazılıyor (kullanıcı kararı, B6-2).
*/
export const FirsatKarti = memo(function FirsatKarti({ firsat: f, kayit, onKaydet }: { firsat: Firsat; kayit: KayitGorunumu; onKaydet: (id: string) => void }) {
  const tutar = dogrulanmisTutar(f, 'kart');
  const tur = [opportunityTypeLabel(f.opportunityType), tutar].filter(Boolean).join(' · ');
  const kapandi = firsatDurumu(f.status, f.applicationDeadline ?? null) === 'expired';
  const tarih = f.applicationDeadline ? kisaTarihMetni(f.applicationDeadline, { yil: false }) : null;
  const takvim = tarih ? `${kapandi ? 'Kapandı' : 'Son başvuru'}: ` : kapandi ? 'Kapandı' : 'Başvuru takvimi için resmî kaynağı kontrol edin';
  const sonGunler = (firsatRozetleri(f) as { id: string; etiket: string }[]).find((r) => r.id === 'son_gunler');
  const kurum = f.organizationName.trim();
  const kurumYaz = kurum && !f.title.toLocaleLowerCase('tr-TR').includes(kurum.toLocaleLowerCase('tr-TR'));
  const konum = konumMetni(f);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[f.title, kurumYaz ? kurum : null, tur, konum, `${takvim}${tarih ?? ''}`, sonGunler?.etiket, f.verifiedAt ? 'Resmî kaynak' : null].filter(Boolean).join(', ')}
        onPress={() => firsatiAc(f.id)}
        style={({ pressed }) => [s.kart, pressed && s.basili]}
      >
        <View style={s.sol}>
          <KategoriEtiketi tur={f.opportunityType} />
          <SirketLogosu ad={kurum || f.title} adres={f.organizationLogoUrl} boyut={80} />
        </View>
        <View style={s.sag}>
          <Text style={s.baslik}>{f.title}</Text>
          {kurumYaz ? <Text style={s.kurum}>{kurum}</Text> : null}
          <Satir simge="tag" metin={tur} buyuk />
          {konum ? <Satir simge="map-pin" metin={konum} /> : null}
          <View style={s.satir}>
            <Simge ad="calendar" boyut={16} renk={renk.silik} />
            <Text style={s.kucuk}>
              {takvim}
              {tarih ? <Text style={s.koyu}>{tarih}</Text> : null}
            </Text>
            {sonGunler ? (
              <View style={s.sonGun}>
                <Simge ad="clock" boyut={13} renk={renk.uyari} />
                <Text style={s.sonGunMetni}>{sonGunler.etiket}</Text>
              </View>
            ) : null}
          </View>
          <View style={s.alt}>
            {f.verifiedAt ? (
              <View style={s.kaynak}>
                <Simge ad="check-circle" boyut={15} renk="#006045" />
                <Text style={s.kaynakMetni}>Resmî kaynak</Text>
              </View>
            ) : (
              <View />
            )}
            {kapandi ? null : (
              <View style={s.detay}>
                <Text style={s.detayMetni}>Detayları Gör</Text>
                <Simge ad="arrow-right" boyut={14} renk={renk.vurguKoyu} />
              </View>
            )}
          </View>
        </View>
      </Pressable>
      <KaydetDugmesi baslik={f.title} nesne="fırsatı" durum={kayit} onPress={() => onKaydet(f.id)} />
    </View>
  );
});

function Satir({ simge, metin, buyuk }: { simge: SimgeAdi; metin: string; buyuk?: boolean }) {
  return (
    <View style={s.satir}>
      <Simge ad={simge} boyut={16} renk={renk.silik} />
      <Text style={[s.kucuk, buyuk && s.tur]}>{metin}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  kart: { flexDirection: 'row', alignItems: 'flex-start', gap: bosluk.m, padding: bosluk.l, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  sol: { alignItems: 'center', gap: 6 },
  etiket: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  etiketMetni: { fontSize: 11, lineHeight: 16, fontWeight: '700' },
  sag: { flex: 1, minWidth: 0 },
  /* Sağ üstte 44 dp yer imi var; başlık altına girmesin. */
  baslik: { paddingRight: 32, fontSize: 16, lineHeight: 22, fontWeight: '600', color: renk.metin },
  kurum: { marginTop: 2, fontSize: 14, lineHeight: 20, color: renk.metinKoyu },
  satir: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 },
  kucuk: { flexShrink: 1, fontSize: 12, lineHeight: 16, color: renk.ikincil },
  tur: { fontSize: 14, lineHeight: 20 },
  koyu: { fontWeight: '600', color: renk.metinKoyu },
  sonGun: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: renk.uyariZemin },
  sonGunMetni: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.uyari },
  alt: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 10 },
  kaynak: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kaynakMetni: { fontSize: 12, lineHeight: 16, color: '#006045' },
  detay: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, paddingHorizontal: 12, borderRadius: kose.tam, backgroundColor: renk.vurguZemin },
  detayMetni: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.vurguKoyu },
  basili: { opacity: 0.85 },
});
