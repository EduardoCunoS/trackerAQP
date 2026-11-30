// mobile/App.tsx
import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initTokens } from './src/api/tokenStore';
import RutasScreen from './src/screens/Rutas/RutasScreen';

export default function App() {
  useEffect(() => {
    // Inicializar tokens en memoria desde SecureStore al arrancar
    initTokens().catch((err) => {
      console.warn('Error inicializando tokens:', err);
    });
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <RutasScreen />
    </SafeAreaProvider>
  );
}
