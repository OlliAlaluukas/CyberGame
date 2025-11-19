import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, Redirect, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}

// app/_layout.tsx (Nel RootNavigator)

function RootNavigator() {
  const { user, loading } = useAuth();
  const segments = useSegments(); // Devi importare useSegments
  const colorScheme = useColorScheme();

  // 1. GESTIONE CARICAMENTO (Mostra la schermata bianca/splash)
  if (loading) {
    return null; 
  }
  
  // 2. LOGICA DI REDIRECT (Se il caricamento è finito)
  const isAuthenticated = user !== null;
  const inPrivateGroup = segments[0] === '(private)'; 

  if (isAuthenticated && !inPrivateGroup) {
    // Utente loggato ma si trova ancora nello Stack pubblico o in radice.
    return <Redirect href="/(private)/mapScreen" />; 
  }

  if (!isAuthenticated && inPrivateGroup) {
    // Utente non loggato ma si trova nello Stack privato (solo dopo logout).
    return <Redirect href="/(public)/index" />;
  }


  // 3. RENDERIZZAZIONE DEGLI STACK NON CONDIZIONALE
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
          
          {/* Carica entrambi i gruppi. Expo sceglierà la rotta radice valida se non c'è Redirect */}
          <Stack.Screen name="(public)" /> 
          <Stack.Screen name="(private)" /> 
          
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}