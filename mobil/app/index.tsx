import { Redirect } from 'expo-router';
import { useOturum } from '../src/veri/hesap';

/* Açılış (mobil B4-1): oturum varsa sekmeler, yoksa hoş geldin ekranı. */
export default function Giris() {
  const oturum = useOturum();
  if (oturum.durum === 'yukleniyor') return null;
  return <Redirect href={oturum.durum === 'giris' ? '/(sekmeler)' : '/hosgeldin'} />;
}
