import { useRouter } from "expo-router";
import { Text, TouchableOpacity } from "react-native";
import { usePalette } from "@/hooks/use-palette";
import { estudosStyles as styles } from "./estudos.styles";

type BackLinkProps = {
  label?: string;
};

export const BackLink = ({ label = "Voltar" }: BackLinkProps) => {
  const router = useRouter();
  const palette = usePalette();

  return (
    <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
      <Text style={{ color: palette.textSecondary }}>← {label}</Text>
    </TouchableOpacity>
  );
};
