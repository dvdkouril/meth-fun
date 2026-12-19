import { BamFile, type BamRecord } from "@gmod/bam";
import { makeTable, type Table } from "apache-arrow";
import { cpgCalls } from "./modbam";

export interface Chromosome {
  name: string;
  length: number;
}

export interface RegionData {
  /** One row per CpG call, as expected by createReadView. */
  table: Table;
  start: number;
  end: number;
  readCount: number;
}

const MIN_MAPQ = 10;
const ROW_GAP_BP = 100;
const FLAG_UNMAPPED = 0x4;
const FLAG_SECONDARY = 0x100;
const FLAG_QC_FAIL = 0x200;
const FLAG_DUPLICATE = 0x400;
const FLAG_SUPPLEMENTARY = 0x800;
const SKIPPED_FLAGS =
  FLAG_UNMAPPED | FLAG_SECONDARY | FLAG_QC_FAIL | FLAG_DUPLICATE | FLAG_SUPPLEMENTARY;

/** `s3://bucket/key` → public HTTPS URL; anything else is returned unchanged. */
export function resolveUrl(url: string): string {
  const s3 = url.match(/^s3:\/\/([^/]+)\/(.+)$/);
  return s3 ? `https://${s3[1]}.s3.amazonaws.com/${s3[2]}` : url;
}

/**
 * Reads of a modBAM, fetched by region through its index (HTTP range requests
 * for remote files). Rows are assigned here, not in the renderer, and a read
 * keeps its row across fetches when it can.
 */
export class ModBamSource {
  private readonly rowOfRead = new Map<string, number>();

  private constructor(
    private readonly bam: BamFile,
    readonly chromosomes: Chromosome[],
  ) {}

  static async open(url: string, indexUrl?: string): Promise<ModBamSource> {
    const bamUrl = resolveUrl(url);
    const bam = new BamFile({ bamUrl, baiUrl: resolveUrl(indexUrl ?? `${url}.bai`) });
    await bam.getHeader();
    const chromosomes = (bam.indexToChr ?? []).map(({ refName, length }) => ({
      name: refName,
      length,
    }));
    return new ModBamSource(bam, chromosomes);
  }

  async fetch(chrom: string, start: number, end: number, signal?: AbortSignal): Promise<RegionData> {
    const records = await this.bam.getRecordsForRange(chrom, start, end, { signal });
    const reads = records
      .filter((r) => (r.flags & SKIPPED_FLAGS) === 0 && (r.mq ?? 0) >= MIN_MAPQ)
      .sort((a, b) => a.start - b.start);
    const extents = reads.map((r) => [Math.max(r.start, start), Math.min(r.end, end)]);
    const rows = this.packRows(reads, extents);

    const columns = {
      read_id: [] as number[],
      row: [] as number[],
      read_start: [] as number[],
      read_end: [] as number[],
      strand: [] as number[],
      pos: [] as number[],
      p_m: [] as number[],
      p_h: [] as number[],
    };
    reads.forEach((read, readId) => {
      const mm = read.getTagAlt("MM", "Mm");
      const ml = read.getTagAlt("ML", "Ml");
      if (typeof mm !== "string" || !isNumberArray(ml)) return;
      const calls = cpgCalls({
        start: read.start,
        isReverse: read.strand === -1,
        seq: read.seq,
        cigar: read.NUMERIC_CIGAR,
        mm,
        ml,
      });
      for (const call of calls) {
        if (call.pos < start || call.pos >= end) continue;
        columns.read_id.push(readId);
        columns.row.push(rows[readId]);
        columns.read_start.push(extents[readId][0]);
        columns.read_end.push(extents[readId][1]);
        columns.strand.push(read.strand);
        columns.pos.push(call.pos);
        columns.p_m.push(call.pMethyl);
        columns.p_h.push(call.pHydroxy);
      }
    });

    const table = makeTable({
      read_id: Uint32Array.from(columns.read_id),
      row: Uint16Array.from(columns.row),
      read_start: Uint32Array.from(columns.read_start),
      read_end: Uint32Array.from(columns.read_end),
      strand: Int8Array.from(columns.strand),
      pos: Uint32Array.from(columns.pos),
      p_m: Float32Array.from(columns.p_m),
      p_h: Float32Array.from(columns.p_h),
    });
    return { table, start, end, readCount: reads.length };
  }

  /**
   * Greedy packing; reads must be sorted by start. A read that was placed
   * before goes back to its old row if that row is still free.
   */
  private packRows(reads: BamRecord[], extents: number[][]): number[] {
    const rowEnds: number[] = [];
    const rows = reads.map((read, i) => {
      const [start, end] = extents[i];
      const fits = (row: number) => (rowEnds[row] ?? -Infinity) + ROW_GAP_BP <= start;
      const previous = this.rowOfRead.get(read.name);
      let row = previous !== undefined && fits(previous) ? previous : 0;
      while (!fits(row)) row++;
      rowEnds[row] = end;
      return row;
    });
    this.rowOfRead.clear();
    reads.forEach((read, i) => this.rowOfRead.set(read.name, rows[i]));
    return rows;
  }
}

function isNumberArray(value: unknown): value is ArrayLike<number> {
  return value instanceof Uint8Array || (Array.isArray(value) && typeof value[0] === "number");
}
