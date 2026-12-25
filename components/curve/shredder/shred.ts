/**
 * Feeds a page through a shredder and back. The page is copied into short pieces of strip, so its words stay real text.
 * Where every piece is depends only on one number, the time since the page went in, so undo is the same thing run backwards.
 */
const STRIPS = 12;
const PIECES = 10;
/** How fast the motor pulls, in px per ms, and how much faster it runs in reverse. */
const SPEED = 0.23, REVERSE = 1.55;
/** Past this part of its height the machine takes the page by itself. */
const TAKES = 0.1;

export interface Parts { root: HTMLElement; air: HTMLElement; slot: HTMLElement; bin: HTMLElement }
export interface Events {
  /** The page left the list, or is on its way back to it. */
  onLeave(id: string): void;
  onReturn(id: string): void;
  /** The whole page is through. */
  onDone(id: string): void;
  /** The page is back in its place, or never left. */
  onHome(id: string): void;
  onBusy(busy: boolean): void;
  /** The page can no longer come back. */
  onForget(id: string): void;
}
type Mode = "hand" | "wait" | "align" | "feed" | "rest" | "back" | "home";
interface Spot { x: number; y: number; scale: number; turn: number }
interface Flight extends Spot {
  id: string; mode: Mode; time: number; from: Spot; clock: number; done: boolean; left: boolean; sheet: HTMLElement; w: number; h: number;
  strips: ReturnType<typeof cut>; hand: { x: number; y: number; dx: number; dy: number; caught: boolean };
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const out = (t: number) => 1 - (1 - t) ** 3, inOut = (t: number) => t * t * (3 - 2 * t);
const div = (css: string, parent: HTMLElement) => { const d = document.createElement("div"); d.style.cssText = css; parent.append(d); return d; };
const copyOf = (page: HTMLElement, w: number, h: number) => {
  const copy = page.cloneNode(true) as HTMLElement;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  for (const e of [copy, ...copy.querySelectorAll("[id]")]) e.removeAttribute("id");
  copy.style.cssText += `;width:${w}px;height:${h}px;visibility:visible;`;
  return copy;
};
/** The same page always falls the same way, or undo would not match. */
const dice = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** The page in strips. draw(t) puts every piece where it is t ms after the page went in. */
function cut(page: HTMLElement, w: number, h: number, scale: number, bin: HTMLElement, gap: number, layer: number, seed: number) {
  const W = w * scale, H = h * scale, wide = W / STRIPS, tall = H / PIECES, binW = bin.clientWidth, binH = bin.clientHeight, roll = dice(seed), through = (H + gap) / SPEED;
  const box = div("position:absolute;inset:0;display:none;", bin), pages = copyOf(page, w, h);
  pages.style.cssText += `;position:absolute;margin:0;transform:scale(${scale});transform-origin:0 0;box-shadow:none;border-radius:0;`;
  const strips = Array.from({ length: STRIPS }, (_, i) => {
    const side = roll() < 0.5 ? -1 : 1, x = binW / 2 - W / 2 + (i + 0.5) * wide;
    const s = {
      x, lean: (roll() - 0.5) * 0.34, curl: 0.002 + roll() * 0.006, phase: roll() * 7, wait: roll() * 170, fall: 330 + roll() * 170,
      restLean: side * (0.75 + roll() * 0.95), restBend: (roll() - 0.5) * 0.012, restTilt: (roll() - 0.5) * 1.1, restCurl: (roll() < 0.5 ? -1 : 1) * (0.011 + roll() * 0.02), restX: 0, restY: 0,
    };
    const pieces = Array.from({ length: PIECES }, (_, k) => {
      const e = div(`position:absolute;left:0;top:0;width:${wide}px;height:${tall + 1.5}px;overflow:hidden;transform-origin:50% 0;`, box), c = pages.cloneNode(true) as HTMLElement;
      e.dataset.piece = "";
      c.style.left = `${-i * wide}px`; c.style.top = `${-k * tall}px`;
      e.append(c);
      return { e, c, shade: div("position:absolute;inset:0;", e), back: false };
    });
    return { ...s, pieces };
  });
  type Strip = (typeof strips)[number];
  const xs = new Float64Array(PIECES + 1), ys = new Float64Array(PIECES + 1), tilt = new Float64Array(PIECES), turn = new Float64Array(PIECES);
  /** Works out the shape of one strip: out is how much of it has left the machine, fallen goes from hanging (0) to lying (1). */
  const shape = (s: Strip, time: number, out: number, fallen: number) => {
    const sway = Math.sin(time * 0.011 + s.phase) * 0.07;
    let mx = 0, my = 0;
    for (let k = 0; k < PIECES; k++) {
      const at = (k + 0.5) * tall, free = Math.max(0, at - (H - out)), mid = at - H / 2;
      tilt[k] = mix(s.curl * free * (1 + sway * 3), s.restTilt + s.restCurl * mid, fallen);
      turn[k] = mix((s.lean + sway) * (free / H), s.restLean + s.restBend * mid, fallen);
      const long = tall * Math.cos(tilt[k]!);
      xs[k + 1] = xs[k]! - Math.sin(turn[k]!) * long; ys[k + 1] = ys[k]! + Math.cos(turn[k]!) * long;
      mx += (xs[k]! + xs[k + 1]!) / 2 / PIECES; my += (ys[k]! + ys[k + 1]!) / 2 / PIECES;
    }
    return [mx, my] as const;
  };
  // where each strip comes to lie: on the floor of the bin, inside its walls
  for (const s of strips) {
    const [mx, my] = shape(s, 0, H, 1), pad = wide / 2 + 5, spread = [...xs].map((v) => v - mx), low = Math.max(...[...ys].map((v) => v - my));
    s.restX = clamp(s.x + (roll() - 0.5) * 90, pad - Math.min(...spread), binW - pad - Math.max(...spread));
    s.restY = binH - low - 7 - layer * 9 - roll() * 20;
  }
  return {
    through, total: through + 170 + 640, box,
    draw(time: number) {
      const out = clamp(time * SPEED - gap, 0, H);
      const show = out > 0 ? "" : "none";
      if (box.style.display !== show) box.style.display = show;
      if (!out) return;
      strips.forEach((s, i) => {
        const since = Math.max(0, time - through - s.wait), drop = clamp(since / s.fall), fallen = inOut(clamp(since / (s.fall * 1.25)));
        const [mx, my] = shape(s, time, out, fallen);
        const fan = (i - (STRIPS - 1) / 2) * 1.5 * (out / H);
        // hanging: held by its top. falling: its middle drops like a weight and lands
        let left = s.x + fan, top = out - H;
        if (since) {
          const lx = left + mx, ly = top + my;
          left = mix(lx, s.restX, inOut(drop)) - mx; top = mix(ly, s.restY, drop * drop) - my;
        }
        s.pieces.forEach((p, k) => {
          const c = Math.cos(tilt[k]!), back = c < 0;
          p.e.style.transform = `translate(${(left + xs[k]! - wide / 2).toFixed(2)}px,${(top + ys[k]!).toFixed(2)}px) rotate(${turn[k]!.toFixed(4)}rad) scaleY(${(Math.abs(c) < 0.04 ? 0.04 : c).toFixed(4)})`;
          if (back !== p.back) { p.back = back; p.c.style.visibility = back ? "hidden" : "visible"; p.e.toggleAttribute("data-back", back); }
          p.shade.style.opacity = (clamp((1 - Math.abs(c)) * 0.55 + (back ? 0.1 : 0) + Math.max(0, Math.sin(tilt[k]!)) * 0.12, 0, 0.6)).toFixed(3);
        });
      });
    },
  };
}

export function createShredder({ root, air, slot, bin }: Parts, events: Events, keep: number) {
  let flights: Flight[] = [], frame = 0, last = 0, busy = false, seed = 7;
  const zoom = () => root.getBoundingClientRect().width / root.offsetWidth || 1; // it may sit inside something scaled
  /** A part's box inside the root, before any animation moves it. */
  const place = (e: HTMLElement) => { let x = 0, y = 0; for (let n: HTMLElement | null = e; n && n !== root; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; };
  const pageOf = (id: string) => root.querySelector<HTMLElement>(`[data-page="${CSS.escape(id)}"]`);
  const mouth = () => { const s = place(slot), b = place(bin); return { x: s.x + s.w / 2, y: s.y + s.h * 0.6, gap: b.y - s.y - s.h * 0.6 }; };
  const size = (f: Flight) => f.w && (bin.clientWidth * 0.4) / f.w;
  const go = (f: Flight, mode: Mode) => { f.mode = mode; f.clock = 0; f.from = { x: f.x, y: f.y, scale: f.scale, turn: f.turn }; if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  /** Lifts a page out of the list. The strips are cut now, so the first pull costs nothing. */
  function lift(id: string): Flight | null {
    const page = pageOf(id);
    if (!page) return null;
    const { x, y, w, h } = place(page), sheet = div(`position:absolute;left:0;top:0;width:${w}px;height:${h}px;`, air), scale = (bin.clientWidth * 0.4) / w;
    sheet.dataset.sheet = "";
    sheet.append(copyOf(page, w, h));
    const spot = { x: x + w / 2, y: y + h / 2, scale: 1, turn: 0 };
    seed += 101;
    const layer = flights.filter((f) => f.mode === "rest").length;
    const f: Flight = { ...spot, from: spot, id, mode: "wait", time: 0, clock: 0, done: false, left: false, sheet, w, h, strips: cut(page, w, h, scale, bin, mouth().gap, layer, seed), hand: { x: 0, y: 0, dx: 0, dy: 0, caught: false } };
    flights.push(f);
    paint(f);
    return f;
  }
  function drop(f: Flight) { f.sheet.remove(); f.strips.box.remove(); flights = flights.filter((o) => o !== f); }
  function paint(f: Flight) {
    const { sheet } = f, slotY = mouth().y, foot = f.y + (f.h * f.scale) / 2, inside = f.mode === "feed" || f.mode === "back" || (f.mode === "hand" && f.hand.caught);
    sheet.style.transform = `translate(${(f.x - f.w / 2).toFixed(2)}px,${(f.y - f.h / 2).toFixed(2)}px) rotate(${f.turn.toFixed(4)}rad) scale(${f.scale.toFixed(4)})`;
    sheet.style.clipPath = inside ? `inset(-60px -60px ${Math.max(0, (foot - slotY) / f.scale).toFixed(2)}px -60px)` : "";
    sheet.style.display = f.mode === "rest" || (inside && foot - slotY >= f.h * f.scale) ? "none" : "";
  }
  /** Moves from where it was to a spot. True when it is there. */
  function glide(f: Flight, to: Spot, ms: number, dt: number) {
    f.clock += dt;
    const t = clamp(f.clock / ms), k = out(t);
    f.x = mix(f.from.x, to.x, k); f.y = mix(f.from.y, to.y, k); f.scale = mix(f.from.scale, to.scale, k); f.turn = mix(f.from.turn, to.turn, k);
    return t === 1;
  }
  const fed = (f: Flight) => { const m = mouth(), high = f.h * f.scale; f.x = m.x + (f.time < f.strips.through ? Math.sin(f.time * 0.11) * 0.45 : 0); f.y = m.y - high / 2 + f.time * SPEED; f.turn = 0; };
  const leave = (f: Flight) => { if (!f.left) { f.left = true; events.onLeave(f.id); } };
  /** Is the slot still taken by another page? */
  const taken = (f: Flight) => flights.some((o) => o !== f && (o.mode === "align" || o.mode === "back" || (o.mode === "feed" && o.time * SPEED < o.h * o.scale + 8)));

  function step(f: Flight, dt: number) {
    const m = mouth(), full = size(f), high = f.h * full;
    if (f.mode === "hand") {
      const { hand } = f, was = f.x;
      f.scale += (full - f.scale) * (1 - Math.exp(-dt / 55));
      const x = hand.x - hand.dx * f.scale, y = hand.y - hand.dy * f.scale, foot = y + (f.h * f.scale) / 2;
      // near the slot the page lines up with it, and the hand pushes it in
      const near = Math.abs(x - m.x) < 74 && foot > m.y - 26 && foot < m.y + high;
      hand.caught = near && !taken(f);
      const pullIn = 1 - Math.exp(-dt / (hand.caught ? 38 : 1));
      f.x = hand.caught ? f.x + (m.x - f.x) * pullIn : x;
      f.y = y;
      const lean = hand.caught ? 0 : clamp((f.x - was) / Math.max(dt, 1) * 0.12, -0.16, 0.16);
      f.turn += (lean - f.turn) * (1 - Math.exp(-dt / 60));
      if (hand.caught && foot - m.y > high * TAKES && Math.abs(f.x - m.x) < 6) { f.scale = full; f.time = (foot - m.y) / SPEED; leave(f); go(f, "feed"); }
    } else if (f.mode === "wait") {
      if (!taken(f)) { leave(f); go(f, "align"); }
    } else if (f.mode === "align") {
      if (glide(f, { x: m.x, y: m.y - high / 2 - 4, scale: full, turn: 0 }, 300, dt)) { f.time = 0; go(f, "feed"); }
    } else if (f.mode === "feed") {
      const rush = flights.some((o) => o.mode === "wait") ? 1.6 : 1;
      f.time = Math.min(f.strips.total, f.time + dt * rush);
      fed(f); f.strips.draw(f.time);
      if (!f.done && f.time * SPEED >= high) { f.done = true; events.onDone(f.id); }
      if (f.time >= f.strips.total) {
        go(f, "rest");
        const lying = flights.filter((o) => o.mode === "rest");
        if (lying.length > keep) forget(lying[0]!);
      }
    } else if (f.mode === "back") {
      f.clock += dt;
      f.time = Math.max(0, f.time - dt * REVERSE * Math.min(1, 0.35 + f.clock / 200));
      fed(f); f.strips.draw(f.time);
      if (f.time <= 0) go(f, "home");
    } else if (f.mode === "home") {
      const page = pageOf(f.id), p = page && place(page);
      if (!p || glide(f, { x: p.x + p.w / 2, y: p.y + p.h / 2, scale: p.w / f.w, turn: 0 }, 340, dt)) { drop(f); events.onHome(f.id); return; }
    }
    paint(f);
  }
  function forget(f: Flight) {
    const { box } = f.strips;
    f.sheet.remove(); flights = flights.filter((o) => o !== f); events.onForget(f.id);
    box.style.transition = "opacity 300ms"; box.style.opacity = "0";
    setTimeout(() => box.remove(), 320);
  }
  function tick(now: number) {
    const dt = Math.min(48, Math.max(0, now - last));
    last = now;
    for (const f of [...flights]) step(f, dt);
    const works = flights.some((f) => (f.mode === "feed" && f.time < f.strips.through) || f.mode === "back");
    if (works !== busy) { busy = works; events.onBusy(works); }
    frame = flights.some((f) => f.mode !== "rest") ? requestAnimationFrame(tick) : 0;
  }
  const inHand = () => flights.find((f) => f.mode === "hand");
  const point = (f: Flight, e: { clientX: number; clientY: number }) => { const r = root.getBoundingClientRect(), z = zoom(); f.hand.x = (e.clientX - r.left) / z; f.hand.y = (e.clientY - r.top) / z; };

  return {
    /** Takes a page in the hand, at the point where it was pressed. */
    grab(id: string, press: { clientX: number; clientY: number }) {
      if (flights.some((f) => f.id === id)) return false;
      const f = lift(id);
      if (!f) return false;
      point(f, press);
      f.hand.dx = f.hand.x - f.x; f.hand.dy = f.hand.y - f.y;
      go(f, "hand");
      return true;
    },
    move(e: { clientX: number; clientY: number }) { const f = inHand(); if (f) point(f, e); },
    /** Lets go: over the machine the page goes in, anywhere else it goes home. */
    release(cancelled = false) {
      const f = inHand();
      if (!f) return;
      const s = place(slot), b = place(bin), over = f.hand.y > s.y - 30 && f.hand.y < b.y + b.h && f.hand.x > b.x && f.hand.x < b.x + b.w;
      f.hand.caught = false;
      go(f, !cancelled && over ? "wait" : "home");
    },
    /** Sends a page through without a hand. */
    send(id: string) { if (flights.some((f) => f.id === id)) return; const f = lift(id); if (f) go(f, "wait"); },
    /** Brings back the last page that went in, even if it is still going. Returns its id. */
    undo(): string | null {
      const f = flights.filter((o) => ["wait", "align", "feed", "rest"].includes(o.mode)).at(-1);
      if (!f) return null;
      air.append(f.sheet);
      if (f.left) events.onReturn(f.id);
      f.left = false;
      go(f, f.mode === "feed" || f.mode === "rest" ? "back" : "home");
      return f.id;
    },
    stop() { cancelAnimationFrame(frame); for (const f of [...flights]) drop(f); },
  };
}
export type Shredding = ReturnType<typeof createShredder>;
