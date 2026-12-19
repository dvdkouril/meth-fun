import type { Table } from "apache-arrow";
import { callColor, READ_COLOR, type RGBA8 } from "./colors";

/** One rectangle per instance: start (u32), end (u32), row (u32), color (rgba8). */
export const RECT_STRIDE = 16;

export interface Rects {
  data: ArrayBuffer;
  count: number;
}

export interface ReadInstances {
  reads: Rects;
  calls: Rects;
  rowCount: number;
}

const CPG_WIDTH_BP = 2;

class RectWriter {
  readonly data: ArrayBuffer;
  private readonly u32: Uint32Array;
  private readonly u8: Uint8Array;
  count = 0;

  constructor(capacity: number) {
    this.data = new ArrayBuffer(capacity * RECT_STRIDE);
    this.u32 = new Uint32Array(this.data);
    this.u8 = new Uint8Array(this.data);
  }

  push(start: number, end: number, row: number, color: RGBA8) {
    const word = this.count * (RECT_STRIDE / 4);
    this.u32[word] = start;
    this.u32[word + 1] = end;
    this.u32[word + 2] = row;
    this.u8.set(color, (word + 3) * 4);
    this.count++;
  }

  rects(): Rects {
    return { data: this.data.slice(0, this.count * RECT_STRIDE), count: this.count };
  }
}

function column(table: Table, name: string) {
  const vector = table.getChild(name);
  if (!vector) throw new Error(`read-view: input table has no "${name}" column`);
  return vector.toArray();
}

/** Turns the one-row-per-call table into read bars and call cells. */
export function buildInstances(table: Table): ReadInstances {
  const readId = column(table, "read_id");
  const row = column(table, "row");
  const readStart = column(table, "read_start");
  const readEnd = column(table, "read_end");
  const pos = column(table, "pos");
  const pMethyl = column(table, "p_m");
  const pHydroxy = column(table, "p_h");

  const reads = new RectWriter(table.numRows);
  const calls = new RectWriter(table.numRows);
  const seenReads = new Set<number>();
  let rowCount = 0;

  for (let i = 0; i < table.numRows; i++) {
    if (!seenReads.has(readId[i])) {
      seenReads.add(readId[i]);
      reads.push(readStart[i], readEnd[i], row[i], READ_COLOR);
      rowCount = Math.max(rowCount, row[i] + 1);
    }
    calls.push(pos[i], pos[i] + CPG_WIDTH_BP, row[i], callColor(pMethyl[i], pHydroxy[i]));
  }

  return { reads: reads.rects(), calls: calls.rects(), rowCount };
}
