import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { renk } from '../src/tema/renkler';

export default function KokDuzen() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin } }} />
    </>
  );
}
