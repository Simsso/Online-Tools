// Points are stored normalized to [0, 1] relative to the canvas, with the origin in the top-left corner
// (y grows downwards), exactly like the original tool.

// Converts a pointer position (CSS pixels relative to the canvas) into a normalized point.
export function normalize(offsetX, offsetY, width, height) {
  const clamp = (v) => Math.min(1, Math.max(0, v));
  return { x: clamp(offsetX / width), y: clamp(offsetY / height) };
}

/**
 * One line per point, e.g. "(0;0.12345;0.67890)".
 * @param {{x:number,y:number}[]} points normalized, top-left origin
 * @param {{separator:string, decimals:number, idOffset:number, showId:boolean, parentheses:boolean, yUp?:boolean}} s
 */
export function formatPoints(points, s) {
  const decimals = Math.min(20, Math.max(0, Number.isFinite(s.decimals) ? Math.trunc(s.decimals) : 5));
  const offset = Number.isFinite(s.idOffset) ? Math.trunc(s.idOffset) : 0;
  return points.map((p, i) => {
    const y = s.yUp ? 1 - p.y : p.y;
    const body = (s.showId ? `${i + offset}${s.separator}` : '') + p.x.toFixed(decimals) + s.separator + y.toFixed(decimals);
    return s.parentheses ? `(${body})` : body;
  }).join('\n');
}
