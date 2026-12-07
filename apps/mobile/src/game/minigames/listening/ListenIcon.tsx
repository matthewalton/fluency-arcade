import { PixelArt } from "@/components/ui/PixelArt";

/** The web's 16 × 16 speaker, with sound waves while the word is said. */
const SAYING = [
  "0000000000000000",
  "0000000000000000",
  "0000000100000100",
  "0000001100000010",
  "0000011100010010",
  "0000111100001010",
  "0111111101001010",
  "0111111101001010",
  "0111111101001010",
  "0111111101001010",
  "0000111100001010",
  "0000011100010010",
  "0000001100000010",
  "0000000100000100",
  "0000000000000000",
  "0000000000000000",
] as const;
/** One short line when it is quiet. */
const QUIET = [
  "0000000000000000",
  "0000000000000000",
  "0000000100000000",
  "0000001100000000",
  "0000011100000000",
  "0000111100000000",
  "0111111101000000",
  "0111111101000000",
  "0111111101000000",
  "0111111101000000",
  "0000111100000000",
  "0000011100000000",
  "0000001100000000",
  "0000000100000000",
  "0000000000000000",
  "0000000000000000",
] as const;

/** Listening's pixel speaker. Decorative: REPLAY names the button. */
export function ListenIcon({
  saying,
  px,
  color,
}: {
  saying: boolean;
  px: number;
  color: string;
}) {
  return <PixelArt rows={saying ? SAYING : QUIET} px={px} color={color} />;
}
