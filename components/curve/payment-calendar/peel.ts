/**
 * Bends a page like paper. The page is copied into thin strips that follow a curl, so its words stay real text and stay
 * sharp. The copies exist only while the paper moves.
 */
const STRIPS = 32;
/** The most the curl may lean, in radians. */
const LEAN = 0.34;
/** How far the paper rolls before it runs straight again: a little short of folding flat. */
const ROLL = 2.7;

export interface Sheet {
  /** p: how much paper is off the pad, in px from the lowest corner. lean: radians, negative lifts the right corner. tear: 0 to 1, leaving the pad. */
  draw(p: number, lean: number, tear: number): void;
  dispose(): void;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const radius = (p: number) => 20 + p * 0.12;
/** Where paper that lay at distance s from the corner is now: along the pad, and above it. */
function place(s: number, p: number): [number, number] {
  const a = p - s, r = radius(p);
  if (a <= 0) return [s, 0];
  if (a < r * ROLL) return [p - r * Math.sin(a / r), r * (1 - Math.cos(a / r))];
  const rest = a - r * ROLL;
  return [p - r * Math.sin(ROLL) - rest * Math.cos(ROLL), r * (1 - Math.cos(ROLL)) + rest * Math.sin(ROLL)];
}

/** How much paper has to be off the pad for its corner to be under the pointer. */
export function pull(dx: number, dy: number, height: number) {
  const lean = clamp(Math.atan2(dx, Math.max(1, -dy)), -LEAN, -0.05), away = Math.max(0, dx * Math.sin(lean) - dy * Math.cos(lean));
  const far = away * 1.07 + Math.min(16, away * 0.3); // the rounded corner and the perspective hold it back by this much
  let low = 0, high = height;
  for (let i = 0; i < 18; i++) { const mid = (low + high) / 2; if (place(0, mid)[0] < far) low = mid; else high = mid; }
  return { p: far ? low : 0, lean };
}

/** An exact, lifeless copy of the page. */
export function copyPage(page: HTMLElement) {
  const copy = page.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  for (const el of [copy, ...copy.querySelectorAll("[id]")]) el.removeAttribute("id");
  return copy;
}

const el = (css: string, parent: HTMLElement) => {
  const d = document.createElement("div");
  d.style.cssText = `position:absolute;${css}`;
  parent.append(d);
  return d;
};

/** stage sits exactly over the page and must have a CSS perspective. under is on the page below and takes the shadow. */
export function mountSheet(stage: HTMLElement, under: HTMLElement, page: HTMLElement, paper: string, behind: string): Sheet {
  const css = getComputedStyle(page), deep = Number(css.getPropertyValue("--shade-strength")) || 1, shine = Number(css.getPropertyValue("--shine-strength")) || 1;
  const dim = (a: number) => `color-mix(in srgb, var(--shade) ${(Math.min(0.92, a * deep) * 100).toFixed(1)}%, transparent)`;
  const w = page.offsetWidth, h = page.offsetHeight, size = Math.ceil(Math.hypot(w, h)) + 4, mid = size / 2;
  const reach = (h / 2) * Math.cos(LEAN) + (w / 2) * Math.sin(LEAN) + 2, top = mid - Math.max(reach, h / 2 + 2), tall = (2 * (mid - top)) / STRIPS;
  const square = `left:${(w - size) / 2}px;top:${(h - size) / 2}px;width:${size}px;height:${size}px;`;
  const frame = el(`${square}transform-style:preserve-3d;`, stage), cast = el(square, under);
  const spread = (w / 2) * Math.sin(LEAN) + 6;
  const base = copyPage(page), rows = [...base.querySelectorAll<HTMLElement>("[data-row]")], live = [...page.querySelectorAll<HTMLElement>("[data-row]")];
  const box = page.getBoundingClientRect(), zoom = box.width / w || 1; // the calendar may sit inside something scaled
  const spans = live.map((row) => { const y = (row.getBoundingClientRect().top - box.top) / zoom; return [y, y + row.offsetHeight] as const; });
  base.style.cssText += ";position:absolute;inset:0;margin:0;";
  // each strip gets an empty page and only the rows it can show: copying whole pages is what makes a phone stutter
  const shell = base.cloneNode(true) as HTMLElement;
  shell.querySelectorAll<HTMLElement>("[data-row]").forEach((row, n) => { row.style.height = `${spans[n]![1] - spans[n]![0]}px`; row.replaceChildren(); });

  const strips = Array.from({ length: STRIPS }, (_, i) => {
    const y = top + i * tall, strip = el(`left:0;top:0;width:100%;height:${tall + 0.7}px;transform-origin:50% 0;transform-style:preserve-3d;will-change:transform;`, frame);
    const side = (front: boolean) => {
      const clip = el(`inset:0;overflow:hidden;${front ? "backface-visibility:hidden;" : "transform:translateZ(-.4px);"}`, strip);
      const sheet = el(`left:${(size - w) / 2}px;top:${(size - h) / 2 - y}px;width:${w}px;height:${h}px;overflow:hidden;`, clip);
      sheet.className = front ? paper : `${paper} ${behind}`;
      if (front) {
        // rows this strip can never show are left empty
        const from = y - (size - h) / 2 - spread, to = from + tall + 2 * spread;
        const copy = shell.cloneNode(true) as HTMLElement;
        copy.querySelectorAll<HTMLElement>("[data-row]").forEach((row, n) => { if (spans[n]![1] >= from && spans[n]![0] <= to) row.replaceWith(rows[n]!.cloneNode(true)); });
        sheet.append(copy);
      }
      return { sheet, shade: el(square, sheet), was: "" };
    };
    const back = side(false), front = side(true);
    return { y, strip, front, back, was: "", flat: false };
  });

  // the part that still lies flat is one piece, so its edges stay clean
  const rest = el(`left:${(size - w) / 2}px;top:${(size - h) / 2}px;width:${w}px;height:${h}px;overflow:hidden;`, frame);
  rest.className = paper;
  rest.append(base);
  const dusk = el(square, rest);

  const light = (roll: number, front: boolean) => {
    const lit = (front ? 1 : -1) * (0.55 * Math.sin(roll) + 0.84 * Math.cos(roll));
    return front ? 0.84 - lit : 0.61 - lit; // over 0 is shade, under 0 is a highlight
  };
  const ink = (v: number) => (v > 0 ? dim(clamp(v * 0.4, 0, 0.52)) : `rgb(255 255 255/${(clamp(-v * 0.8, 0, 0.5) * shine).toFixed(3)})`);

  return {
    draw(p, lean, tear) {
      const low = mid + (w / 2) * Math.abs(Math.sin(lean)) + (h / 2) * Math.cos(lean), r = radius(p);
      const rise = tear * tear;
      stage.style.opacity = String(1 - clamp((tear - 0.35) / 0.6, 0, 1));
      frame.style.transform = `translate3d(0,${-rise * h * 0.5}px,${rise * 60}px) rotate(${lean}rad)`;
      const over = p - Math.min(0, -(place(0, p)[0] - p)); // how far up the lifted part reaches
      const near = (at: number) => (p > 1 && at > p ? 0.42 * Math.min(1, p / 80) * Math.exp(-Math.max(0, at - over) / (r * 0.7)) : 0);
      const edge = strips.find((s) => low - s.y - tall < p)?.y ?? size, c = Math.cos(lean), n = Math.sin(lean);
      const spot = (x: number, y: number) => `${(x * c - y * n + w / 2).toFixed(1)}px ${(x * n + y * c + h / 2).toFixed(1)}px`;
      rest.style.transform = `rotate(${-lean}rad)`;
      rest.style.clipPath = `polygon(${spot(-size, -size)},${spot(size, -size)},${spot(size, edge - mid + 0.7)},${spot(-size, edge - mid + 0.7)})`;
      dusk.style.transform = `rotate(${lean}rad)`;
      dusk.style.background = `linear-gradient(${Array.from({ length: 12 }, (_, i) => { const at = low - edge + ((11 - i) / 11) * r * 7; return `${dim(near(at) * 0.4)} ${(low - at).toFixed(1)}px`; }).join()})`;
      for (const s of strips) {
        const flat = s.y < edge;
        if (flat !== s.flat) { s.flat = flat; s.strip.style.visibility = flat ? "hidden" : ""; }
        if (flat) continue;
        const s1 = low - s.y, s0 = s1 - tall, [a1, z1] = place(s1, p), [a0, z0] = place(s0, p);
        const move = `translate3d(0,${(low - a1).toFixed(2)}px,${z1.toFixed(2)}px) rotateX(${Math.atan2(z0 - z1, a1 - a0).toFixed(4)}rad)`;
        if (move !== s.was) s.strip.style.transform = s.was = move;
        const turn = `rotate(${-lean}rad)`, roll1 = clamp((p - s1) / r, 0, ROLL), roll0 = clamp((p - s0) / r, 0, ROLL);
        for (const front of [true, false]) {
          const side = front ? s.front : s.back;
          if (side.sheet.style.transform !== turn) side.sheet.style.transform = turn;
          const fill = p > 0.5 ? `linear-gradient(${ink(light(roll1, front) + (front ? near(s1) : 0))} ${s.y.toFixed(1)}px,${ink(light(roll0, front) + (front ? near(s0) : 0))} ${(s.y + tall).toFixed(1)}px)` : "none";
          if (fill !== side.was) { side.shade.style.background = side.was = fill; }
          side.shade.style.transform = `rotate(${lean}rad)`;
        }
      }
      const y = low - p, dark = 0.34 * Math.min(1, p / 70) * (1 - tear);
      cast.style.transform = `rotate(${lean}rad)`;
      cast.style.background = `linear-gradient(transparent ${y - r}px,${dim(dark)} ${y}px,${dim(dark * 0.35)} ${y + r}px,transparent ${y + r * 3.2}px)`;
    },
    dispose() { frame.remove(); cast.remove(); stage.style.opacity = ""; },
  };
}
