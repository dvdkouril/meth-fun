/**
 * Decoding of base modification calls (SAM MM/ML tags) into CpG calls on the
 * reference. Port of `cpg_calls` in scripts/extract_region.py.
 */

export interface AlignedRead {
  /** 0-based reference start of the alignment */
  start: number;
  isReverse: boolean;
  /** SEQ as stored in the BAM, i.e. reverse complemented for reverse reads */
  seq: string;
  /** BAM-packed CIGAR: (length << 4) | op */
  cigar: ArrayLike<number>;
  mm: string;
  ml: ArrayLike<number>;
}

export interface CpgCall {
  /** reference position of the CpG's C on the forward strand */
  pos: number;
  pMethyl: number;
  pHydroxy: number;
}

interface ModEntry {
  base: string;
  codes: string[];
  skips: number[];
  mlOffset: number;
}

const COMPLEMENT: Record<string, string> = { A: "T", C: "G", G: "C", T: "A", N: "N" };

const CIGAR_MATCH = 0;
const CIGAR_INS = 1;
const CIGAR_DEL = 2;
const CIGAR_REF_SKIP = 3;
const CIGAR_SOFT_CLIP = 4;
const CIGAR_SEQ_MATCH = 7;
const CIGAR_SEQ_MISMATCH = 8;

export function mlToProbability(ml: number): number {
  return (ml + 0.5) / 256;
}

/**
 * Entries look like `C+m?,3,0,5` or `C+mh.,1,2`: base, strand, one or more mod
 * codes, optional mode flag, then skip counts. With several codes, ML holds one
 * value per code for each position, interleaved.
 */
function parseMM(mm: string): ModEntry[] {
  const entries: ModEntry[] = [];
  let mlOffset = 0;
  for (const text of mm.split(";")) {
    if (!text) continue;
    const [head, ...skipTexts] = text.split(",");
    const base = head[0];
    const strand = head[1];
    const codeText = head.slice(2).replace(/[.?]$/, "");
    const codes = /^\d+$/.test(codeText) ? [codeText] : [...codeText];
    const skips = skipTexts.map(Number);
    // '-' marks calls on the opposite strand (duplex); simplex data only has '+'
    if (strand === "+") entries.push({ base, codes, skips, mlOffset });
    mlOffset += skips.length * codes.length;
  }
  return entries;
}

/**
 * MM counts occurrences of a base in the read as sequenced. For a reverse
 * read, that is the stored SEQ read backwards, with complemented bases.
 */
function baseIndicesInReadOrder(seq: string, base: string, isReverse: boolean): number[] {
  const indices = [];
  if (isReverse) {
    const target = COMPLEMENT[base];
    for (let i = seq.length - 1; i >= 0; i--) {
      if (base === "N" || seq[i] === target) indices.push(i);
    }
  } else {
    for (let i = 0; i < seq.length; i++) {
      if (base === "N" || seq[i] === base) indices.push(i);
    }
  }
  return indices;
}

/** Reference position of each SEQ index, or -1 where the base isn't aligned. */
function referencePositions(read: AlignedRead): Int32Array {
  const positions = new Int32Array(read.seq.length).fill(-1);
  let q = 0;
  let r = read.start;
  for (let i = 0; i < read.cigar.length; i++) {
    const length = read.cigar[i] >>> 4;
    const op = read.cigar[i] & 0xf;
    if (op === CIGAR_MATCH || op === CIGAR_SEQ_MATCH || op === CIGAR_SEQ_MISMATCH) {
      for (let k = 0; k < length; k++) positions[q + k] = r + k;
      q += length;
      r += length;
    } else if (op === CIGAR_INS || op === CIGAR_SOFT_CLIP) {
      q += length;
    } else if (op === CIGAR_DEL || op === CIGAR_REF_SKIP) {
      r += length;
    }
  }
  return positions;
}

/** Probabilities per SEQ index for the given C modification codes. */
function cytosineMods(read: AlignedRead): Map<number, { m: number; h: number }> {
  const mods = new Map<number, { m: number; h: number }>();
  for (const entry of parseMM(read.mm)) {
    if (entry.base !== "C") continue;
    const candidates = baseIndicesInReadOrder(read.seq, "C", read.isReverse);
    let candidate = -1;
    entry.skips.forEach((skip, call) => {
      candidate += skip + 1;
      const q = candidates[candidate];
      if (q === undefined) return;
      const probs = mods.get(q) ?? { m: 0, h: 0 };
      entry.codes.forEach((code, c) => {
        const ml = read.ml[entry.mlOffset + call * entry.codes.length + c];
        if (code === "m") probs.m = mlToProbability(ml);
        if (code === "h") probs.h = mlToProbability(ml);
      });
      mods.set(q, probs);
    });
  }
  return mods;
}

/**
 * CpG calls of one read. CpG context comes from the read sequence, not the
 * reference. Minus-strand calls sit on the G of the CpG and are shifted to the
 * C, so both strands share one coordinate per CpG.
 */
export function cpgCalls(read: AlignedRead): CpgCall[] {
  const { seq, isReverse } = read;
  const refPos = referencePositions(read);
  const calls: CpgCall[] = [];
  for (const [q, { m, h }] of cytosineMods(read)) {
    const r = refPos[q];
    if (r < 0) continue;
    if (isReverse) {
      if (q === 0 || seq[q - 1] !== "C") continue;
      calls.push({ pos: r - 1, pMethyl: m, pHydroxy: h });
    } else {
      if (q + 1 >= seq.length || seq[q + 1] !== "G") continue;
      calls.push({ pos: r, pMethyl: m, pHydroxy: h });
    }
  }
  return calls.sort((a, b) => a.pos - b.pos);
}
