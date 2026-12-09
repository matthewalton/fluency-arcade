import { type ComponentRef, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { AccountInitial } from "./AccountInitial";
import { AccountMenu } from "./AccountMenu";
import { authClient } from "./authClient";

/** A guest's pixel person, the web's 7 × 8. */
const PERSON = [
  "0011100",
  "0111110",
  "0111110",
  "0011100",
  "0000000",
  "0111110",
  "1111111",
  "1111111",
] as const;

/** The menu's width, and its gap below the button. */
const MENU_WIDTH = 290;
const DROP = 10;

/**
 * The hub's corner (round 54, option B, R54BApp): one button, the
 * account's initial or a guest's person, opening the account menu under
 * it. The edge turns yellow while the menu is open. Tapping outside the
 * menu or the device's back closes it.
 */
export function AccountCorner({ packId }: { packId: string }) {
  const t = useTranslations();
  // No wait for the session check: it can hang offline, and SOUND and
  // LANGUAGE need no server. Until a stored session is read the corner is
  // a guest's, the same size, so nothing jumps.
  const { data } = authClient.useSession();
  const button = useRef<ComponentRef<typeof View>>(null);
  // Where the menu opens, measured from the button; null while closed.
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);

  const name = data ? (data.user.username ?? data.user.name) : null;

  const open = () => {
    button.current?.measureInWindow((x, y, width, height) => {
      setAt({ top: y + height + DROP, right: x + width });
    });
  };

  const close = () => {
    setAt(null);
  };

  return (
    <>
      <Pressable
        ref={button}
        accessibilityRole="button"
        accessibilityLabel={
          name == null
            ? t("account.guestMenuAria")
            : t("account.accountAria", { name })
        }
        accessibilityState={{ expanded: at != null }}
        onPress={open}
        style={[styles.button, at != null && styles.open]}
      >
        {name == null ? (
          <PixelArt rows={PERSON} px={2} color={colors.board} />
        ) : (
          <AccountInitial name={name} />
        )}
      </Pressable>
      <Modal
        transparent
        visible={at != null}
        animationType="none"
        statusBarTranslucent
        onRequestClose={close}
      >
        <Pressable
          accessibilityLabel={t("title.close")}
          onPress={close}
          style={StyleSheet.absoluteFill}
        />
        {at != null && (
          <View
            accessibilityViewIsModal
            style={[styles.menu, { top: at.top, left: at.right - MENU_WIDTH }]}
          >
            <AccountMenu name={name} packId={packId} onClose={close} />
          </View>
        )}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 44,
    borderWidth: BORDER,
    borderColor: colors.line,
  },
  open: { borderColor: colors.accent },
  menu: {
    position: "absolute",
    width: MENU_WIDTH,
    gap: 4,
    padding: 14,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
});
