import shaderCode from "./rects.wgsl?raw";
import { RECT_STRIDE, type ReadInstances, type Rects } from "./instances";

const VIEW_UNIFORM_SIZE = 48;
const READ_HEIGHT_FRAC = 0.35;
const CALL_HEIGHT_FRAC = 0.8;
const BACKGROUND = { r: 1, g: 1, b: 1, a: 1 };

/** Everything in device pixels; start is a genomic coordinate, possibly fractional. */
export interface Frame {
  start: number;
  bpPerPx: number;
  minWidthPx: number;
  topPx: number;
  rowHeightPx: number;
}

interface Layer {
  buffer: GPUBuffer;
  count: number;
  uniform: GPUBuffer;
  bindGroup: GPUBindGroup;
  heightFrac: number;
}

export class RectRenderer {
  private readonly layers: Layer[] = [];

  private constructor(
    private readonly device: GPUDevice,
    private readonly context: GPUCanvasContext,
    private readonly pipeline: GPURenderPipeline,
  ) {}

  static async create(canvas: HTMLCanvasElement): Promise<RectRenderer> {
    if (!navigator.gpu) throw new Error("read-view: WebGPU is not available in this browser");
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) throw new Error("read-view: no WebGPU adapter found");
    const device = await adapter.requestDevice();

    const context = canvas.getContext("webgpu");
    if (!context) throw new Error("read-view: could not get a WebGPU canvas context");
    const format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device, format, alphaMode: "opaque" });

    const module = device.createShaderModule({ code: shaderCode });
    const pipeline = device.createRenderPipeline({
      layout: "auto",
      vertex: {
        module,
        entryPoint: "vs",
        buffers: [
          {
            arrayStride: RECT_STRIDE,
            stepMode: "instance",
            attributes: [
              { shaderLocation: 0, offset: 0, format: "uint32" },
              { shaderLocation: 1, offset: 4, format: "uint32" },
              { shaderLocation: 2, offset: 8, format: "uint32" },
              { shaderLocation: 3, offset: 12, format: "unorm8x4" },
            ],
          },
        ],
      },
      fragment: { module, entryPoint: "fs", targets: [{ format }] },
      primitive: { topology: "triangle-strip" },
    });

    return new RectRenderer(device, context, pipeline);
  }

  setData(instances: ReadInstances) {
    this.clearLayers();
    this.layers.push(this.createLayer(instances.reads, READ_HEIGHT_FRAC));
    this.layers.push(this.createLayer(instances.calls, CALL_HEIGHT_FRAC));
  }

  render(frame: Frame) {
    const canvas = this.context.canvas as HTMLCanvasElement;
    const startBp = Math.floor(frame.start);
    for (const layer of this.layers) {
      const uniform = new ArrayBuffer(VIEW_UNIFORM_SIZE);
      const u32 = new Uint32Array(uniform);
      const f32 = new Float32Array(uniform);
      u32[0] = startBp;
      f32[1] = frame.start - startBp;
      f32[2] = frame.bpPerPx;
      f32[3] = frame.minWidthPx;
      f32[4] = canvas.width;
      f32[5] = canvas.height;
      f32[6] = frame.topPx;
      f32[7] = frame.rowHeightPx;
      f32[8] = layer.heightFrac;
      this.device.queue.writeBuffer(layer.uniform, 0, uniform);
    }

    const encoder = this.device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        {
          view: this.context.getCurrentTexture().createView(),
          clearValue: BACKGROUND,
          loadOp: "clear",
          storeOp: "store",
        },
      ],
    });
    pass.setPipeline(this.pipeline);
    for (const layer of this.layers) {
      if (layer.count === 0) continue;
      pass.setBindGroup(0, layer.bindGroup);
      pass.setVertexBuffer(0, layer.buffer);
      pass.draw(4, layer.count);
    }
    pass.end();
    this.device.queue.submit([encoder.finish()]);
  }

  destroy() {
    this.clearLayers();
    this.device.destroy();
  }

  private createLayer(rects: Rects, heightFrac: number): Layer {
    const buffer = this.device.createBuffer({
      size: Math.max(rects.data.byteLength, RECT_STRIDE),
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    });
    this.device.queue.writeBuffer(buffer, 0, rects.data);
    const uniform = this.device.createBuffer({
      size: VIEW_UNIFORM_SIZE,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    const bindGroup = this.device.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: uniform } }],
    });
    return { buffer, count: rects.count, uniform, bindGroup, heightFrac };
  }

  private clearLayers() {
    for (const layer of this.layers) {
      layer.buffer.destroy();
      layer.uniform.destroy();
    }
    this.layers.length = 0;
  }
}
