import { useMemo } from "react";
import { useColorScheme } from "react-native";
import type { MarkdownStyleMap } from "@ronradtke/react-native-markdown-display";
import { Colors, Fonts, Spacing } from "@/constants/theme";

export const useMarkdownStyles = () => {
  const scheme = useColorScheme() ?? "light";
  const palette = Colors[scheme];

  const markdownStyles = useMemo<MarkdownStyleMap>(
    () => ({
      body: {
        color: palette.text,
        fontSize: 15,
        lineHeight: 24,
        fontFamily: Fonts?.sans,
      },
      heading1: { color: palette.text, fontSize: 24, fontWeight: "700", marginBottom: Spacing.two },
      heading2: { color: palette.text, fontSize: 20, fontWeight: "700", marginBottom: Spacing.two },
      heading3: { color: palette.text, fontSize: 17, fontWeight: "700", marginBottom: Spacing.two },
      paragraph: { marginBottom: Spacing.two },
      strong: { fontWeight: "700" },
      em: { fontStyle: "italic" },
      link: { color: palette.primary },
      blockquote: {
        backgroundColor: palette.backgroundElement,
        borderLeftColor: palette.backgroundSelected,
        borderLeftWidth: 3,
        paddingHorizontal: Spacing.two,
        marginBottom: Spacing.two,
      },
      bullet_list: { marginBottom: Spacing.two },
      ordered_list: { marginBottom: Spacing.two },
      list_item: { marginBottom: Spacing.one },
      bullet_list_icon: { color: palette.textSecondary },
      ordered_list_icon: { color: palette.textSecondary },
      code_inline: {
        backgroundColor: palette.backgroundElement,
        color: palette.text,
        borderRadius: 4,
        paddingHorizontal: Spacing.one,
      },
      code_block: {
        backgroundColor: palette.backgroundElement,
        color: palette.text,
        borderColor: palette.backgroundSelected,
        borderRadius: 8,
      },
      fence: {
        backgroundColor: palette.backgroundElement,
        borderColor: palette.backgroundSelected,
        borderRadius: 8,
        overflow: "hidden",
      },
      fence_code: { backgroundColor: palette.backgroundElement, color: palette.text },
      fence_token: { color: palette.text },
      table: { borderColor: palette.backgroundSelected },
      th: { color: palette.text },
      td: { color: palette.text },
      tr: { borderBottomColor: palette.backgroundSelected },
      hr: { backgroundColor: palette.backgroundSelected },
    }),
    [palette]
  );

  return { markdownStyles, colorScheme: scheme };
};
