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
        <Stack.Screen name="index" options={{ title: 'Concursos Disponiveis', header: () => null }} />
        <Stack.Screen name="explore" options={{ title: 'Quiz', header: () => null }} />
        <Stack.Screen name="estudos" options={{ title: 'Estudos avulsos', header: () => null }} />
      </Stack>
    </ThemeProvider>
  );
}