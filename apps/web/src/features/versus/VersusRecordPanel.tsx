import { RecordSlot, type SlotRecord } from "./VersusRecordSlot";

import ar from "../../components/area.module.css";
import g from "./versusPick.module.css";

/** The Versus area's versus record, under JOIN, read with the page. */
export function VersusRecordPanel({ record }: { record: SlotRecord }) {
  return (
    <section
      className={`${ar.dark} ${ar.record} ${g.record}`}
      aria-labelledby="versus-record"
    >
      <RecordSlot record={record} />
    </section>
  );
}
