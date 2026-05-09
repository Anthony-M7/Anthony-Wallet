import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { PaperProvider, MD3DarkTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useColorScheme } from '@/components/useColorScheme'; 
import { initDatabase, seedDatabase } from '../services/database';

// 1. Definimos un tema personalizado para Paper que se vea moderno
const customTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#00FFFF', // Cian para resaltar
    background: '#121212', // Fondo oscuro profesional
    surface: '#1E1E1E', // Tarjetas
  },
};

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  // 1. 👇 CREAMOS UN ESTADO PARA LA BASE DE DATOS 👇
  const [dbReady, setDbReady] = useState(false);

  // Manejo de errores de fuentes
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  // 2. Un solo efecto para inicializar TODO antes de entrar a la app
  useEffect(() => {
    async function prepare() {
      if (loaded) {
        try {
          // resetDatabase();
          // Inicializamos la "memoria" de la app
          initDatabase();
          seedDatabase();
          
          // 2. 👇 AVISAMOS QUE LA DB ESTÁ LISTA 👇
          setDbReady(true);

          console.log("Base de datos y semillas listas ✅");
        } catch (e) {
          console.error("Error al preparar la app ❌", e);
        } finally {
          // Ocultamos el Splash solo cuando todo terminó
          await SplashScreen.hideAsync();
        }
      }
    }
    prepare();
  }, [loaded]);

  // 3. 👇 AHORA ESPERAMOS POR LAS FUENTES Y LA DB 👇
  if (!loaded || !dbReady) {
    return null; // Mantenemos la pantalla oculta hasta que todo esté listo
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    // 3. SafeAreaProvider es vital para manejar el notch correctamente
    <SafeAreaProvider>
      <PaperProvider theme={customTheme}> 
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>
        </ThemeProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}