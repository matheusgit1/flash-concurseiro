import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

export default function Layout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack
        screenOptions={{
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}>
        <Stack.Screen name="index" options={{ title: 'Concursos Disponiveis' }} />
        <Stack.Screen name="explore" options={{ title: 'Quiz' }} />
         <Stack.Screen name="estudos" options={{ title: 'Estudos avulsos' }} />
      </Stack>
    </ThemeProvider>
  );
}