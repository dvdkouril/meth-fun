// Genomic positions arrive as u32. Subtracting the view start in integer
// arithmetic keeps base-pair precision that f32 loses above ~16.7 Mb.
struct View {
  start_bp: u32,
  start_frac: f32,
  bp_per_px: f32,
  min_width_px: f32,
  canvas_size: vec2f,
  top_px: f32,
  row_height_px: f32,
  height_frac: f32,
}

@group(0) @binding(0) var<uniform> view: View;

struct Rect {
  @builtin(vertex_index) corner: u32,
  @location(0) start: u32,
  @location(1) end: u32,
  @location(2) row: u32,
  @location(3) color: vec4f,
}

struct Fragment {
  @builtin(position) position: vec4f,
  @location(0) color: vec4f,
}

fn to_px(pos: u32) -> f32 {
  let offset_bp = bitcast<i32>(pos - view.start_bp);
  return (f32(offset_bp) - view.start_frac) / view.bp_per_px;
}

@vertex
fn vs(rect: Rect) -> Fragment {
  var x0 = to_px(rect.start);
  var x1 = to_px(rect.end);
  if (x1 - x0 < view.min_width_px) {
    let center = 0.5 * (x0 + x1);
    x0 = center - 0.5 * view.min_width_px;
    x1 = center + 0.5 * view.min_width_px;
  }

  let height = view.row_height_px * view.height_frac;
  let y0 = view.top_px + f32(rect.row) * view.row_height_px + 0.5 * (view.row_height_px - height);

  let uv = vec2f(f32(rect.corner & 1u), f32(rect.corner >> 1u));
  let px = vec2f(mix(x0, x1, uv.x), y0 + uv.y * height);
  let clip = vec2f(2.0 * px.x / view.canvas_size.x - 1.0, 1.0 - 2.0 * px.y / view.canvas_size.y);

  var out: Fragment;
  out.position = vec4f(clip, 0.0, 1.0);
  out.color = rect.color;
  return out;
}

@fragment
fn fs(in: Fragment) -> @location(0) vec4f {
  return in.color;
}
