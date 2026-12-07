import { StyleSheet, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { colors } from "@/theme/theme";

/** The open book's frame and its pages, the web's `BookIcon`. */
const FRAME_ROWS = [
  "1110111",
  "1001001",
  "1001001",
  "1001001",
  "1001001",
  "1111111",
] as const;
const PAGE_ROWS = [
  "0000000",
  "0110110",
  "0110110",
  "0110110",
  "0110110",
  "0000000",
] as const;

/** The Wordbook's pixel book: an open book in `color`, its pages in the accent colour. Decorative. */
export function BookArt({ px, color }: { px: number; color: string }) {
  return (
    <View>
      <PixelArt rows={FRAME_ROWS} px={px} color={color} />
      <View style={styles.pages}>
        <PixelArt rows={PAGE_ROWS} px={px} color={colors.accent} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pages: { position: "absolute", top: 0, left: 0 },
});
