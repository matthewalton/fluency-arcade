import styles from "./game.module.css";

/**
 * The game's name on a dark plate set into the board's top edge (design
 * round 41, option B, `GameHeadB*`): the screen's heading. Put it first in
 * the board, before the HUD row.
 */
export function NamePlate({ name }: { name: string }) {
  return <h1 className={styles.namePlate}>{name}</h1>;
}
