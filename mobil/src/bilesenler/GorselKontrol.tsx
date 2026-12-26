import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { GORSEL_KONTROL_ADRESI, GorselKoprusu, gezinmeSerbestMi, kontrolKokeni, type GorselDenetleyici } from '../veri/gorsel-denetimi';

/*
  GÖRÜNMEZ GÖRSEL DENETLEYİCİ — yalnız paylaşım oluşturma ekranında, ilk
  fotoğraf seçilince bağlanıyor (model o zaman iniyor; web'deki karar).

  Yetkisi en aza indirildi: tek adres; üçüncü taraf çerezi, dosya, konum ve
  depolama kapalı. Sayfaya yalnız fotoğraf baytları ve sıra numarası gidiyor.
  Önbellek AÇIK: model her ekran açılışında yeniden inmesin. Gizli kip yok,
  Android'de uygulamanın bütün WebView çerezlerini siliyor.

  Kutu 1x1 ve neredeyse saydam, `display: none` değil: gizlenen WebView'i
  Android duraklatabiliyor.
*/
export type GorselKontrolKolu = { denetle: GorselDenetleyici };

export function GorselKontrol({ ref }: { ref: Ref<GorselKontrolKolu> }) {
  const web = useRef<WebView<object>>(null);
  /* null: WebView kapalı (yükleme hatası ya da çökme); sonraki denetim yeniden açar. */
  const [surum, setSurum] = useState<number | null>(0);
  const acilis = useRef(0);
  const [kopru] = useState(
    () =>
      new GorselKoprusu({
        enjekte: (betik) => web.current?.injectJavaScript(betik),
        yenile: () => {
          acilis.current += 1;
          setSurum(acilis.current);
        },
      }),
  );
  const dustu = () => {
    kopru.bozuldu();
    setSurum(null);
  };

  useImperativeHandle(ref, () => ({ denetle: kopru.denetle }), [kopru]);
  useEffect(() => () => kopru.bozuldu(), [kopru]);

  if (surum === null) return null;
  return (
    <View style={s.gizli} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <WebView<object>
        key={surum}
        ref={web}
        source={{ uri: GORSEL_KONTROL_ADRESI }}
        originWhitelist={[kontrolKokeni()]}
        /* İzin listesi önek eşliyor (…com.baska.site geçerdi); kesin karar burada. */
        onShouldStartLoadWithRequest={(istek) => gezinmeSerbestMi(istek.url)}
        onMessage={(e) => kopru.mesaj(e.nativeEvent.data, e.nativeEvent.url)}
        onError={dustu}
        onHttpError={dustu}
        onRenderProcessGone={dustu}
        onContentProcessDidTerminate={dustu}
        domStorageEnabled={false}
        thirdPartyCookiesEnabled={false}
        sharedCookiesEnabled={false}
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        geolocationEnabled={false}
        mixedContentMode="never"
        setSupportMultipleWindows={false}
        javaScriptCanOpenWindowsAutomatically={false}
        webviewDebuggingEnabled={__DEV__}
      />
    </View>
  );
}

const s = StyleSheet.create({
  gizli: { position: 'absolute', left: 0, bottom: 0, width: 1, height: 1, opacity: 0.01, overflow: 'hidden' },
});
