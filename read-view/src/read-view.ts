import type { Table } from "apache-arrow";
import { scaleLinear } from "d3-scale";
import { select } from "d3-selection";
import { zoom, zoomIdentity, type ZoomTransform } from "d3-zoom";
import { buildInstances } from "./instances";
import { AXIS_HEIGHT, drawOverlay } from "./overlay";
import { RectRenderer } from "./renderer";


export interface ReadViewOptions {
  chrom: string;
  chromLength: number;
  /** Initially visible region. */
  region: [number, number];
}

export type RegionListener = (start: number, end: number) => void;

export interface ReadView {
  /**
   * @param table one row per CpG call: read_id, row, read_start, read_end,
   *   strand, pos, p_m, p_h
   * @param loaded extent covered by the table; the rest is shaded
   */
  setData(table: Table, loaded: [number, number]): void;
  clearData(): void;
  setChromosome(chrom: string, chromLength: number, region: [number, number]): void;
  setRegion(start: number, end: number): void;
  getRegion(): [number, number];
  /** Text shown over the plot, e.g. why no reads are drawn; null hides it. */
  setMessage(message: string | null): void;
  /** Returns a function that removes the listener. */
  onRegionChange(listener: RegionListener): () => void;
  destroy(): void;
}

const MIN_SPAN_BP = 50;
const MAX_ROW_HEIGHT = 10;
const MIN_CALL_WIDTH = 1;

export async function createReadView(
  container: HTMLElement,
  options: ReadViewOptions,
): Promise<ReadView> {
  const gpuCanvas = stackedCanvas();
  const renderer = await RectRenderer.create(gpuCanvas);
  const overlayCanvas = stackedCanvas();
  overlayCanvas.style.cursor = "grab";
  const overlay = overlayCanvas.getContext("2d")!;
  if (getComputedStyle(container).position === "static") container.style.position = "relative";
  container.append(gpuCanvas, overlayCanvas);

  let chrom = options.chrom;
  let chromLength = options.chromLength;
  let loaded: [number, number] | undefined;
  let rowCount = 0;
  let message: string | null = null;
  const chromScale = scaleLinear().domain([0, chromLength]);
  let transform: ZoomTransform = zoomIdentity;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let frameRequest = 0;
  const listeners = new Set<RegionListener>();

  const visibleScale = () => transform.rescaleX(chromScale);
  const getRegion = () => visibleScale().domain() as [number, number];

  const zoomBehavior = zoom<HTMLCanvasElement, unknown>()
    .scaleExtent([1, chromLength / MIN_SPAN_BP])
    .on("zoom", (event: { transform: ZoomTransform }) => {
      transform = event.transform;
      const [start, end] = getRegion();
      for (const listener of listeners) listener(start, end);
      requestRender();
    });
  const selection = select(overlayCanvas).call(zoomBehavior);

  function setRegion(start: number, end: number) {
    const k = chromLength / Math.max(MIN_SPAN_BP, end - start);
    const t = zoomIdentity.translate(-k * chromScale(start), 0).scale(k);
    selection.call(zoomBehavior.transform, t);
  }

  function setChromosome(name: string, length: number, region: [number, number]) {
    chrom = name;
    chromLength = length;
    chromScale.domain([0, length]);
    zoomBehavior.scaleExtent([1, length / MIN_SPAN_BP]);
    clearData();
    setRegion(region[0], region[1]);
  }

  function setData(table: Table, extent: [number, number]) {
    const instances = buildInstances(table);
    renderer.setData(instances);
    rowCount = instances.rowCount;
    loaded = extent;
    requestRender();
  }

  function clearData() {
    renderer.clearData();
    rowCount = 0;
    loaded = undefined;
    requestRender();
  }

  function resize() {
    const region = width > 0 ? getRegion() : options.region;
    dpr = window.devicePixelRatio || 1;
    width = container.clientWidth;
    height = container.clientHeight;
    if (width === 0 || height === 0) return;
    for (const canvas of [gpuCanvas, overlayCanvas]) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    chromScale.range([0, width]);
    zoomBehavior
      .extent([
        [0, 0],
        [width, height],
      ])
      .translateExtent([
        [0, -Infinity],
        [width, Infinity],
      ]);
    setRegion(region[0], region[1]);
  }

  function requestRender() {
    if (frameRequest) return;
    frameRequest = requestAnimationFrame(() => {
      frameRequest = 0;
      render();
    });
  }

  function render() {
    if (width === 0) return;
    const x = visibleScale();
    const [start, end] = x.domain();
    const plotHeight = height - AXIS_HEIGHT;
    const rowHeight = Math.min(MAX_ROW_HEIGHT, plotHeight / Math.max(1, rowCount));
    renderer.render({
      start,
      bpPerPx: (end - start) / gpuCanvas.width,
      minWidthPx: MIN_CALL_WIDTH * dpr,
      topPx: AXIS_HEIGHT * dpr,
      rowHeightPx: rowHeight * dpr,
    });
    drawOverlay(overlay, dpr, { x, width, height, chrom, loaded, message });
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  resize();

  return {
    setData,
    clearData,
    setChromosome,
    setRegion,
    getRegion,
    setMessage(text) {
      message = text;
      requestRender();
    },
    onRegionChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    destroy() {
      resizeObserver.disconnect();
      cancelAnimationFrame(frameRequest);
      selection.on(".zoom", null);
      renderer.destroy();
      gpuCanvas.remove();
      overlayCanvas.remove();
    },
  };
}

function stackedCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
  });
  return canvas;
}
