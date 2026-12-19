import { ModBamSource, type Chromosome } from "./bam-source";
import { createReadView, type ReadView } from "./read-view";

export interface ModBamViewerOptions {
  /** modBAM URL (https:// or public s3://) */
  url: string;
  /** defaults to `${url}.bai` */
  indexUrl?: string;
  /** e.g. "chr19:56,830,000-56,845,000"; defaults to the start of the first chromosome */
  region?: string;
  /** Above this visible span no reads are requested. */
  maxSpan?: number;
}

export type ViewerStatus =
  | { state: "loading"; chrom: string; start: number; end: number }
  | { state: "ready"; readCount: number; callCount: number; start: number; end: number }
  | { state: "zoomed-out"; maxSpan: number }
  | { state: "error"; error: unknown };

export interface ModBamViewer {
  readonly chromosomes: Chromosome[];
  /** Accepts "chr:start-end" or just "chr". */
  goTo(region: string): void;
  onStatus(listener: (status: ViewerStatus) => void): () => void;
  destroy(): void;
}

interface Region {
  chrom: string;
  start: number;
  end: number;
}

const DEFAULT_MAX_SPAN = 100_000;
const DEFAULT_SPAN = 20_000;
const DEBOUNCE_MS = 150;

/** "chr19:56,830,000-56,845,000" or "chr19"; coordinates are 0-based like the axis. */
export function parseRegion(text: string, chromosomes: Chromosome[]): Region {
  const match = text.trim().replace(/,/g, "").match(/^([^:\s]+)(?::(\d+)-(\d+))?$/);
  const chromosome = match && chromosomes.find((c) => c.name === match[1]);
  if (!match || !chromosome) throw new Error(`unknown region "${text}"`);
  const start = match[2] ? Number(match[2]) : 0;
  const end = match[3] ? Number(match[3]) : chromosome.length;
  return { chrom: chromosome.name, start, end: Math.min(end, chromosome.length) };
}

/**
 * A read-level view of a modBAM that fetches only the visible region, padded on
 * both sides so short pans need no new request. Zoomed out beyond `maxSpan` it
 * fetches nothing, like IGV's visibility window.
 */
export async function createModBamViewer(
  container: HTMLElement,
  options: ModBamViewerOptions,
): Promise<ModBamViewer> {
  const maxSpan = options.maxSpan ?? DEFAULT_MAX_SPAN;
  const source = await ModBamSource.open(options.url, options.indexUrl);
  const { chromosomes } = source;
  if (chromosomes.length === 0) throw new Error("modBAM header lists no chromosomes");

  let current = options.region
    ? parseRegion(options.region, chromosomes)
    : { chrom: chromosomes[0].name, start: 0, end: DEFAULT_SPAN };
  let loaded: Region | undefined;
  let pending: AbortController | undefined;
  let debounce = 0;
  const listeners = new Set<(status: ViewerStatus) => void>();
  let lastStatus: ViewerStatus | undefined;
  const emit = (status: ViewerStatus) => {
    lastStatus = status;
    listeners.forEach((listener) => listener(status));
  };

  const view: ReadView = await createReadView(container, {
    chrom: current.chrom,
    chromLength: lengthOf(current.chrom),
    region: [current.start, current.end],
  });
  view.onRegionChange((start, end) => {
    current = { chrom: current.chrom, start, end };
    update();
  });

  function lengthOf(chrom: string) {
    return chromosomes.find((c) => c.name === chrom)!.length;
  }

  function isCovered({ chrom, start, end }: Region) {
    return loaded?.chrom === chrom && loaded.start <= start && end <= loaded.end;
  }

  function update() {
    window.clearTimeout(debounce);
    const span = current.end - current.start;
    if (span > maxSpan) {
      pending?.abort();
      view.setMessage(`Zoom in below ${(maxSpan / 1000).toLocaleString()} kb to load reads`);
      emit({ state: "zoomed-out", maxSpan });
      return;
    }
    view.setMessage(null);
    if (isCovered(current)) return;
    debounce = window.setTimeout(load, DEBOUNCE_MS);
  }

  async function load() {
    const { chrom, start, end } = current;
    const span = end - start;
    const padded = {
      chrom,
      start: Math.max(0, Math.floor(start - span)),
      end: Math.min(lengthOf(chrom), Math.ceil(end + span)),
    };
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    emit({ state: "loading", ...padded });
    try {
      const data = await source.fetch(chrom, padded.start, padded.end, controller.signal);
      if (controller.signal.aborted) return;
      loaded = padded;
      view.setData(data.table, [padded.start, padded.end]);
      emit({
        state: "ready",
        readCount: data.readCount,
        callCount: data.table.numRows,
        start: padded.start,
        end: padded.end,
      });
    } catch (error) {
      if (!controller.signal.aborted) emit({ state: "error", error });
    }
  }

  function goTo(text: string) {
    const region = parseRegion(text, chromosomes);
    if (region.chrom !== current.chrom) {
      loaded = undefined;
      current = region;
      view.setChromosome(region.chrom, lengthOf(region.chrom), [region.start, region.end]);
    } else {
      view.setRegion(region.start, region.end);
    }
  }

  update();

  return {
    chromosomes,
    goTo,
    onStatus(listener) {
      listeners.add(listener);
      if (lastStatus) listener(lastStatus);
      return () => listeners.delete(listener);
    },
    destroy() {
      window.clearTimeout(debounce);
      pending?.abort();
      view.destroy();
    },
  };
}
