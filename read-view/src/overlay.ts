import type { ScaleLinear } from "d3-scale";

export const AXIS_HEIGHT = 32;

const TICK_LENGTH = 6;
const TICK_SPACING_PX = 100;
const FONT = "11px system-ui, sans-serif";
const INK = "#333";
const UNLOADED_SHADE = "rgba(0, 0, 0, 0.06)";

interface OverlayState {
  x: ScaleLinear<number, number>;
  width: number;
  height: number;
  chrom: string;
  loaded?: [number, number];
}

/** Draws the genomic axis and shades the area without loaded data. Sizes in CSS pixels. */
export function drawOverlay(ctx: CanvasRenderingContext2D, dpr: number, state: OverlayState) {
  const { x, width, height, chrom, loaded } = state;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  if (loaded) {
    const [loadedStart, loadedEnd] = loaded.map(x);
    ctx.fillStyle = UNLOADED_SHADE;
    if (loadedStart > 0) ctx.fillRect(0, AXIS_HEIGHT, Math.min(loadedStart, width), height);
    if (loadedEnd < width) ctx.fillRect(Math.max(loadedEnd, 0), AXIS_HEIGHT, width, height);
  }

  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, width, AXIS_HEIGHT);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.font = FONT;
  ctx.lineWidth = 1;

  const ticks = x.ticks(Math.max(2, Math.floor(width / TICK_SPACING_PX)));
  const format = x.tickFormat(ticks.length, ",d");
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.beginPath();
  ctx.moveTo(0, AXIS_HEIGHT - 0.5);
  ctx.lineTo(width, AXIS_HEIGHT - 0.5);
  for (const tick of ticks) {
    const px = Math.round(x(tick)) + 0.5;
    ctx.moveTo(px, AXIS_HEIGHT - TICK_LENGTH);
    ctx.lineTo(px, AXIS_HEIGHT);
    ctx.fillText(format(tick), px, AXIS_HEIGHT - TICK_LENGTH - 2);
  }
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const labelWidth = ctx.measureText(chrom).width + 8;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, labelWidth, AXIS_HEIGHT - TICK_LENGTH - 1);
  ctx.fillStyle = INK;
  ctx.font = `bold ${FONT}`;
  ctx.fillText(chrom, 4, 4);
}
