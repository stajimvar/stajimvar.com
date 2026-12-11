import { Redirect } from 'expo-router';

/* Açılış: oturum yönetimi gelene kadar (B2) hep hoş geldin ekranı. */
export default function Giris() {
  return <Redirect href="/hosgeldin" />;
}
