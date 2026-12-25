import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/*
  ALTA SABİT YAZMA KUTUSUNUN GÜVENLİ ALAN PAYI. Klavye açıkken gezinme
  çubuğu klavyenin altında kalıyor; pay durunca kutu ile klavye arasında
  boş bir şerit görünüyordu (emülatörde görüldü).
*/
export function useAltBosluk(): number {
  const { bottom } = useSafeAreaInsets();
  const [klavye, setKlavye] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const ac = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setKlavye(true));
    const kapa = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKlavye(false));
    return () => {
      ac.remove();
      kapa.remove();
    };
  }, []);
  return klavye ? 0 : bottom;
}
