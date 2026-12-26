import { useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BOLUM_YOK, DONEM_YOK, sadelestir } from '../ortak/ortak';
import { bosluk, kose, yazi } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { sayiMetni } from '../veri/ilan-bicimi';
import type { Bolge } from '../veri/ilan-karti';
import type { IlanOzeti } from '../veri/katalog';
import { BOLUM_SECENEKLERI, panelSecenekleri, TARIH_SECENEKLERI, type PanelSecimi, type Secenek, type Sektor } from '../veri/ilan-suzgeci';
import { SecenekSatiri, SecimKutusu } from './Secim';

/*
  SÜZGEÇ PANELİ — web MatchedInternshipsView'in telefon paneli: aynı bölümler,
  aynı sıra. Bölge hapları ve sıralama panelin altında zaten ekranda, burada
  tekrarlanmıyor; panel açıkken şirket üçlüsü çizilmiyor (şirket listesi burada).
  "Bu aramayı kaydet" yok: uygulamada kayıtlı arama ekranı ve yazma yolu yok.
*/
export function SuzgecPaneli({
  ilanlar,
  bolge,
  secim,
  onSecim,
  sirketler,
  onSirket,
  sektorler,
  acikSayi,
  onTemizle,
  taraniyor,
  adet,
  onKapat,
}: {
  /** Bölgesi süzülmüş, panel süzgeçleri uygulanmamış ilanlar. */
  ilanlar: IlanOzeti[];
  bolge: Bolge;
  secim: PanelSecimi;
  onSecim: (degisen: Partial<PanelSecimi>) => void;
  sirketler: string[];
  onSirket: (ad: string) => void;
  sektorler: Sektor[];
  acikSayi: number;
  onTemizle: () => void;
  taraniyor: boolean;
  adet: number | null | undefined;
  onKapat: () => void;
}) {
  const [sirketAra, setSirketAra] = useState('');
  const o = useMemo(() => panelSecenekleri(ilanlar, secim, sirketler, sektorler), [ilanlar, secim, sirketler, sektorler]);
  const degis = (alan: 'alanlar' | 'calisma' | 'tipler', id: string) =>
    onSecim({ [alan]: secim[alan].includes(id) ? secim[alan].filter((x) => x !== id) : [...secim[alan], id] });
  const kutular = (liste: Secenek[], secili: string[], sec: (id: string) => void) =>
    liste.map((x) => <SecenekSatiri key={x.id} tip="checkbox" etiket={x.etiket} adet={x.adet} secili={secili.includes(x.id)} onPress={() => sec(x.id)} />);
  const sayili = (x: Secenek) => ({ id: x.id, etiket: `${x.etiket} (${x.adet})` });
  const aranan = sadelestir(sirketAra);
  const gorunenSirketler = aranan ? o.sirketler.filter((x) => sadelestir(x.etiket).includes(aranan)) : o.sirketler;

  return (
    <View style={s.panel}>
      {acikSayi > 0 ? (
        <View style={s.ust}>
          <Text style={yazi.kucuk}>{acikSayi} süzgeç açık</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Süzgeçleri temizle" onPress={onTemizle} style={s.temizle}>
            <Text style={s.temizleMetni}>Temizle</Text>
          </Pressable>
        </View>
      ) : null}
      {taraniyor ? (
        <View style={s.tarama}>
          <ActivityIndicator size="small" color={renk.vurgu} />
          <Text style={yazi.kucuk}>Sayılar bütün ilanlar yüklenince kesinleşir.</Text>
        </View>
      ) : null}

      <Blok baslik="Bölüm">
        <SecimKutusu baslik="Bölüm seç" secili={secim.bolum} secenekler={[{ id: '', etiket: 'Tüm bölümler' }, ...BOLUM_SECENEKLERI]} onSec={(bolum) => onSecim({ bolum })} />
        <Text style={s.not}>
          Başka bölüm isteyen ilanlar çıkar. Bölümünü yazan ilanlar önce gelir; bölüm yazmayan ilanlar "{BOLUM_YOK}" başlığıyla sonra, bölümüne yakın olanlar üstte.
        </Text>
      </Blok>

      {o.alanlar.length > 0 ? (
        <Blok baslik="Alan">
          <Kayan adet={o.alanlar.length}>{kutular(o.alanlar, secim.alanlar, (id) => degis('alanlar', id))}</Kayan>
        </Blok>
      ) : null}

      {bolge === 'turkiye' ? (
        <Blok baslik="Şehir">
          <SecimKutusu
            baslik="Şehir seç"
            secili={secim.il}
            secenekler={[
              { id: 'all', etiket: 'Tüm Türkiye' },
              ...o.iller.map(sayili),
              /* Hangi ilde ilan olmadığı ancak bütün katalog gelince biliniyor. */
              ...(taraniyor ? [] : o.ilansizIller.map((il, i) => ({ id: il, etiket: il, baslik: i === 0 ? 'İlanı olmayan iller' : undefined }))),
            ]}
            onSec={(il) => onSecim({ il })}
          />
        </Blok>
      ) : (
        <Blok baslik="Ülke">
          <SecimKutusu
            baslik="Ülke seç"
            secili={secim.ulke}
            secenekler={[{ id: 'all', etiket: bolge === 'yurtdisi' ? 'Tüm yurt dışı' : 'Tüm ülkeler' }, ...o.ulkeler.map(sayili)]}
            onSec={(ulke) => onSecim({ ulke })}
          />
        </Blok>
      )}

      {o.calisma.length > 0 ? <Blok baslik="Çalışma biçimi">{kutular(o.calisma, secim.calisma, (id) => degis('calisma', id))}</Blok> : null}
      {o.tipler.length > 0 ? <Blok baslik="Staj türü">{kutular(o.tipler, secim.tipler, (id) => degis('tipler', id))}</Blok> : null}

      <Blok baslik="Tarih">
        {TARIH_SECENEKLERI.map((x) => (
          <SecenekSatiri key={x.id} tip="radio" etiket={x.etiket} secili={secim.gun === x.id} onPress={() => onSecim({ gun: x.id })} />
        ))}
      </Blok>

      {o.ozellikler.length > 0 ? (
        <Blok baslik="İlan özellikleri">
          {o.ozellikler.map((x) => (
            <SecenekSatiri key={x.id} tip="checkbox" etiket={x.etiket} adet={x.adet} secili={secim[x.id]} onPress={() => onSecim({ [x.id]: !secim[x.id] })} />
          ))}
        </Blok>
      ) : null}

      <Blok baslik="Dönem">
        {o.donemler.length > 0 ? (
          o.donemler.map((x) => (
            <SecenekSatiri key={x.id} tip="radio" etiket={x.etiket} adet={x.adet} secili={secim.donem === x.id} onPress={() => onSecim({ donem: secim.donem === x.id ? '' : x.id })} />
          ))
        ) : (
          <Text style={yazi.ikincil}>{taraniyor ? 'Dönemler yükleniyor…' : DONEM_YOK}</Text>
        )}
      </Blok>

      {o.sirketler.length > 1 ? (
        <Blok baslik="Şirket">
          {o.sirketler.length > 8 ? (
            <TextInput defaultValue="" onChangeText={setSirketAra} placeholder="Şirket ara" placeholderTextColor={renk.soluk} accessibilityLabel="Şirket ara" autoCorrect={false} style={s.girdi} />
          ) : null}
          {gorunenSirketler.length === 0 ? (
            <Text style={yazi.ikincil}>Eşleşen şirket yok.</Text>
          ) : (
            <Kayan adet={gorunenSirketler.length}>{kutular(gorunenSirketler, sirketler, onSirket)}</Kayan>
          )}
        </Blok>
      ) : null}

      <View style={s.blok}>
        <Pressable accessibilityRole="button" onPress={onKapat} style={({ pressed }) => [s.goster, pressed && s.basili]}>
          <Text style={s.gosterMetni}>{typeof adet === 'number' ? `${sayiMetni(adet)} ilanı göster` : 'Sonuçları göster'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Blok({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <View style={s.blok}>
      <Text style={s.blokBasligi} accessibilityRole="header" accessibilityLabel={baslik}>
        {baslik.toLocaleUpperCase('tr')}
      </Text>
      {children}
    </View>
  );
}

/* Uzun liste webdeki gibi kendi içinde 224 piksellik kutuda kayıyor; yoksa alttaki süzgeçler ekranlarca aşağı itilirdi. */
function Kayan({ adet, children }: { adet: number; children: ReactNode }) {
  if (adet <= 5) return <View>{children}</View>;
  return (
    <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={s.kayan}>
      {children}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  panel: { borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, overflow: 'hidden' },
  ust: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: bosluk.l },
  temizle: { minHeight: 44, paddingHorizontal: bosluk.l, justifyContent: 'center' },
  temizleMetni: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: renk.vurguKoyu },
  tarama: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: bosluk.l, paddingTop: bosluk.m },
  blok: { gap: 6, paddingHorizontal: bosluk.l, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: renk.gri },
  blokBasligi: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.6, color: renk.ikincil },
  not: { fontSize: 12, lineHeight: 19, color: renk.soluk },
  kayan: { maxHeight: 230 },
  girdi: { minHeight: 44, paddingHorizontal: bosluk.m, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, fontSize: 15, color: renk.metin },
  goster: { minHeight: 44, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  gosterMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguMetin },
  basili: { opacity: 0.85 },
});
