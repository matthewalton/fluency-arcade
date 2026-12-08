import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { type ComponentRef, useRef } from "react";
import type { ScrollView, View } from "react-native";

type ViewNode = ComponentRef<typeof View>;

/** The gap left above a group the list jumps to. */
const ABOVE = 8;

/**
 * A PROGRESS count's jump to its group, the web's `#group-<label>` link: the
 * Wordbook's scroll and its content take `scroll` and `content`, each group's
 * header view takes `groupRef(label)`, and `jump(label)` scrolls that group
 * to the top. A group that isn't showing (none match the filters) stays put.
 */
export function useGroupJump() {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const content = useRef<ViewNode>(null);
  const groups = useRef(new Map<Label, ViewNode>());

  const groupRef = (label: Label) => (view: ViewNode | null) => {
    if (view) {
      groups.current.set(label, view);
    } else {
      groups.current.delete(label);
    }
  };

  const jump = (label: Label) => {
    const group = groups.current.get(label);

    if (group && content.current) {
      group.measureLayout(content.current, (_x, y) => {
        scroll.current?.scrollTo({ y: Math.max(0, y - ABOVE) });
      });
    }
  };

  return { scroll, content, groupRef, jump };
}

export type GroupJump = Pick<
  ReturnType<typeof useGroupJump>,
  "groupRef" | "jump"
>;
