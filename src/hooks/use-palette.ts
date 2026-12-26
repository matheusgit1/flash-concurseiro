import { useColorScheme } from "react-native";
import { Colors } from "@/constants/theme";

export const usePalette = () => Colors[useColorScheme() ?? "light"];
