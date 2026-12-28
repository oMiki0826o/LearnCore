import type { ScatterFigure } from './core.js';
const ns = 'http://www.w3.org/2000/svg';
export function scatterFigure(f: ScatterFigure): HTMLElement {
  const wrap = document.createElement('figure');
  wrap.className = 'question-figure';
  wrap.style.margin = '16px 0';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 320 320');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', f.alt);
  svg.style.width = '100%';
  svg.style.maxWidth = '360px';
  svg.style.display = 'block';
  svg.style.margin = 'auto';
  const add = (tag: string, attrs: Record<string, string | number>, content?: string) => {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    if (content !== undefined) e.textContent = content;
    svg.append(e);
    return e;
  };
  const X = (x: number) => 42 + (250 * (x - f.xMin)) / (f.xMax - f.xMin),
    Y = (y: number) => 278 - (250 * (y - f.yMin)) / (f.yMax - f.yMin);
  const ticks = (a: number, b: number) =>
    Array.from({ length: 11 }, (_, i) => a + ((b - a) * i) / 10);
  for (const x of ticks(f.xMin, f.xMax)) {
    add('line', { x1: X(x), x2: X(x), y1: 28, y2: 278, stroke: 'currentColor', opacity: 0.1 });
    if (Number.isInteger(x))
      add(
        'text',
        { x: X(x), y: 294, 'font-size': 9, 'text-anchor': 'middle', fill: 'currentColor' },
        String(x),
      );
  }
  for (const y of ticks(f.yMin, f.yMax)) {
    add('line', { x1: 42, x2: 292, y1: Y(y), y2: Y(y), stroke: 'currentColor', opacity: 0.1 });
    if (Number.isInteger(y))
      add(
        'text',
        { x: 35, y: Y(y) + 3, 'font-size': 9, 'text-anchor': 'end', fill: 'currentColor' },
        String(y),
      );
  }
  const zx = X(Math.max(f.xMin, Math.min(f.xMax, 0))),
    zy = Y(Math.max(f.yMin, Math.min(f.yMax, 0)));
  add('line', { x1: 42, x2: 292, y1: zy, y2: zy, stroke: 'currentColor', 'stroke-width': 1.4 });
  add('line', { x1: zx, x2: zx, y1: 28, y2: 278, stroke: 'currentColor', 'stroke-width': 1.4 });
  add(
    'text',
    { x: 292, y: 310, 'font-size': 12, 'text-anchor': 'end', fill: 'currentColor' },
    f.xLabel,
  );
  add('text', { x: 42, y: 17, 'font-size': 12, fill: 'currentColor' }, f.yLabel);
  for (const [x, y] of f.points)
    add('circle', { cx: X(x), cy: Y(y), r: 2.8, fill: 'currentColor' });
  wrap.append(svg);
  const caption = document.createElement('figcaption');
  caption.className = 'muted';
  caption.textContent = '依原卷重繪示意，點位近似';
  wrap.append(caption);
  return wrap;
}
