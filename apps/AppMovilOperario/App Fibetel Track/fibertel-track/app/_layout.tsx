import { Stack } from 'expo-router';
import { AuthProvider } from '../context/AuthContext';
import "../global.css";
import { StatusBar } from 'expo-status-bar';
import 'react-native-gesture-handler';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tecnico)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="(supervisor)" />
      </Stack>
    </AuthProvider>
  );
}
