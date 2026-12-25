import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getConcursos } from '../services/firestoreService';
import { Concurso } from '../types';

export default function Home() {
  const [concursos, setConcursos] = useState<Concurso[]>([]);
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    getConcursos().then(setConcursos);
  }, []);

  return (
    <SafeAreaView style={[styles.container, isDark && styles.containerDark]}>
      <FlatList
        data={concursos}
        keyExtractor={(item) => item.id!}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, isDark && styles.cardDark]}
            onPress={() => router.push(`/explore?concursoId=${item.id}`)}
          >
            <Text style={[styles.cardTitle, isDark && styles.textDark]}>
              {item.nome} ({item.ano})
            </Text>
            <Text style={[styles.text, isDark && styles.textDark]}>
              {item.aberto ? '🟢 Aberto' : '🔴 Fechado'}
            </Text>
            <Text style={[styles.cargos, isDark && styles.cargosDark]}>
              {item.cargos.join(' • ')}
            </Text>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#fff' },
  containerDark: { backgroundColor: '#121212' },
  card: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  cardDark: { borderColor: '#333', backgroundColor: '#1e1e1e' },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#000' },
  text: { color: '#000' },
  textDark: { color: '#fff' },
  cargos: { color: '#666', marginTop: 4 },
  cargosDark: { color: '#aaa' },
});