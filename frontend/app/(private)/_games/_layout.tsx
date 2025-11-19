import { Stack } from 'expo-router';

export default function GamesLayout() {
  // Un semplice Stack è sufficiente per avvolgere le rotte interne
  return <Stack screenOptions={{ headerShown: false }} />;
}