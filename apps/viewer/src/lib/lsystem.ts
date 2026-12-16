// Turtle renderer, ported unchanged in behaviour from the old examples/web-viewer/template.html. Expansion is
// parametric since #28 (./grammar.ts); the turtle reads only module symbols, so parameters do not change the drawing yet.

export { expand } from './grammar';
export type { ProfilePoint } from './grammar';
import type { Module } from './grammar';

export type Segment = [x0: number, y0: number, x1: number, y1: number, width: number];
export type Leaf = [x: number, y: number, angle: number, length: number];

/** Walk the turtle over an expanded word. turns: symbol -> [angle name, sign]; angles: angle name -> degrees. */
export function interpret(
  word: Module[],
  turns: Record<string, [string, number]>,
  angles: Record<string, number>,
  shrink: number,
  widthRatio: number,
): { segs: Segment[]; leaves: Leaf[] } {
  const segs: Segment[] = [], leaves: Leaf[] = [];
  let x = 0, y = 0, a = -90, len = 1, w = 1;
  const st: [number, number, number, number, number][] = [];
  for (const [c, args] of word) {
    if (c === 'F') {
      const nx = x + len * Math.cos(a * Math.PI / 180), ny = y + len * Math.sin(a * Math.PI / 180);
      segs.push([x, y, nx, ny, w]); x = nx; y = ny;
    }
    else if (turns[c]) a += turns[c][1] * (args.length ? args[0] : angles[turns[c][0]]); // `+(x)` turns by x degrees (#24)
    else if (c === '[') { st.push([x, y, a, len, w]); w *= widthRatio; }
    else if (c === ']') [x, y, a, len, w] = st.pop()!;
    else if (c === "'") len *= shrink;
    else if (c === 'L') leaves.push([x, y, a, len]);
  }
  return { segs, leaves };
}

export function render(cv: HTMLCanvasElement, segs: Segment[], leaves: Leaf[]) {
  const dpr = devicePixelRatio || 1;
  cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
  const g = cv.getContext('2d')!;
  g.clearRect(0, 0, cv.width, cv.height);
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [a, b, c, d] of segs) { x0 = Math.min(x0, a, c); y0 = Math.min(y0, b, d); x1 = Math.max(x1, a, c); y1 = Math.max(y1, b, d); }
  const k = 0.9 * Math.min(cv.width / (x1 - x0 || 1), cv.height / (y1 - y0 || 1));
  const ox = cv.width / 2 - k * (x0 + x1) / 2, oy = cv.height / 2 - k * (y0 + y1) / 2;
  g.lineCap = 'round'; g.strokeStyle = '#3d5a2a';
  for (const [a, b, c, d, ww] of segs) {
    g.lineWidth = Math.max(0.5, ww * 2 * dpr);
    g.beginPath(); g.moveTo(ox + k * a, oy + k * b); g.lineTo(ox + k * c, oy + k * d); g.stroke();
  }
  g.fillStyle = '#6b9a3f';
  for (const [lx, ly, la, ll] of leaves) {
    g.save(); g.translate(ox + k * lx, oy + k * ly); g.rotate(la * Math.PI / 180);
    g.beginPath(); g.ellipse(k * ll * 0.6, 0, k * ll * 0.6, k * ll * 0.2, 0, 0, 7); g.fill(); g.restore();
  }
}
