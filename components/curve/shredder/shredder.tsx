"use client";

import { useCallback, useEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { createShredder, type Shredding } from "./shred";
import styles from "./shredder.module.css";

export interface ShredderItem {
  id: string;
  /** Shown under the page and said by screen readers. */
  name: string;
  /** What is on the page: a thumbnail, a picture or your own markup. It fills a 3 by 4 sheet. */
  page: ReactNode;
}

export interface ShredderProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  items: ShredderItem[];
  /** A page is all the way through. Delete it here, or mark it as deleted. */
  onShred?: (item: ShredderItem) => void;
  /** Undo brought a page back that onShred was called for. */
  onRestore?: (item: ShredderItem) => void;
  /** How many of the last pages can still be brought back. */
  undoLimit?: number;
  /** Shown when every page is gone. */
  emptyText?: string;
}

/** How long a finger rests before it picks a page up. Sooner than that, it scrolls. */
const HOLD = 150;

export function Shredder({ items, onShred, onRestore, undoLimit = 3, emptyText = "Nothing left to shred", className, ...rest }: ShredderProps) {
  const reduced = useReducedMotion() ?? false;
  const root = useRef<HTMLDivElement>(null), air = useRef<HTMLDivElement>(null), slot = useRef<HTMLDivElement>(null), bin = useRef<HTMLDivElement>(null);
  const machine = useRef<Shredding | null>(null);
  const [gone, setGone] = useState<string[]>([]);
  const [flying, setFlying] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [undoable, setUndoable] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const press = useRef<{ id: string; x: number; y: number; held: boolean; dragged: boolean; timer?: ReturnType<typeof setTimeout> } | null>(null);
  const skipClick = useRef(false);
  /** Pages the app has been told about, and every item seen, so one that the app removed can still be handed back. */
  const told = useRef(new Set<string>());
  const known = useRef(new Map<string, ShredderItem>());
  const latest = useRef({ onShred, onRestore });
  useEffect(() => { latest.current = { onShred, onRestore }; for (const i of items) known.current.set(i.id, i); });

  const nameOf = (id: string) => known.current.get(id)?.name ?? "";
  const tell = useCallback((id: string) => { const item = known.current.get(id); if (item) { told.current.add(id); latest.current.onShred?.(item); } }, []);
  const bringBack = useCallback((id: string) => {
    setGone((l) => l.filter((i) => i !== id));
    const item = known.current.get(id);
    if (item && told.current.delete(id)) latest.current.onRestore?.(item);
  }, []);

  useEffect(() => {
    if (!root.current || !air.current || !slot.current || !bin.current) return;
    const without = (id: string) => (l: string[]) => l.filter((i) => i !== id);
    const made = createShredder({ root: root.current, air: air.current, slot: slot.current, bin: bin.current }, {
      onLeave: (id) => { if (press.current?.id === id) press.current = null; setGone((l) => [...l, id]); setUndoable((l) => [...l, id]); setPicked(without(id)); setSaid(`${nameOf(id)} shredded`); },
      onReturn: bringBack,
      onDone: tell,
      onHome: (id) => setFlying(without(id)),
      onBusy: setBusy,
      onForget: (id) => { setUndoable(without(id)); setFlying(without(id)); },
    }, Math.max(0, undoLimit));
    machine.current = made;
    return () => { made.stop(); machine.current = null; };
  }, [undoLimit, bringBack, tell]);

  // A finger that holds a page must not scroll the list. React's own touch handlers cannot stop that.
  useEffect(() => {
    const el = root.current;
    const stay = (e: TouchEvent) => { if (press.current?.held) e.preventDefault(); };
    el?.addEventListener("touchmove", stay, { passive: false });
    return () => el?.removeEventListener("touchmove", stay);
  }, []);

  const shown = items.filter((i) => !gone.includes(i.id));
  const tile = (id: string) => root.current?.querySelector<HTMLElement>(`[data-tile="${CSS.escape(id)}"]`);

  const shred = (ids: string[]) => {
    // the keyboard keeps its place: on to the next page that stays
    if (ids.some((id) => tile(id) === document.activeElement)) {
      const at = shown.findIndex((i) => tile(i.id) === document.activeElement), stays = (i: ShredderItem) => !ids.includes(i.id);
      const next = shown.slice(at).find(stays) ?? shown.slice(0, at).findLast(stays);
      if (next) tile(next.id)?.focus(); else root.current?.focus();
    } else if (root.current?.contains(document.activeElement)) root.current?.focus({ preventScroll: true }); // the button goes away
    setPicked([]);
    if (reduced) {
      setGone((l) => [...l, ...ids]);
      setUndoable((l) => [...l, ...ids].slice(-Math.max(1, undoLimit)));
      setSaid(ids.length > 1 ? `${ids.length} pages shredded` : `${nameOf(ids[0]!)} shredded`);
      ids.forEach(tell);
      return;
    }
    setFlying((l) => [...l, ...ids]);
    for (const id of ids) machine.current?.send(id);
  };
  const undo = () => {
    const id = reduced ? undoable.at(-1) : machine.current?.undo();
    if (!id) return;
    if (reduced) bringBack(id);
    setUndoable((l) => l.filter((i) => i !== id));
    setSaid(`${nameOf(id)} is back`);
    if (undoable.length < 2) root.current?.focus({ preventScroll: true });
  };

  const lift = (e: { clientX: number; clientY: number }) => {
    const p = press.current;
    if (!p || p.dragged || !machine.current?.grab(p.id, { clientX: p.x, clientY: p.y })) return;
    p.dragged = true;
    setFlying((l) => [...l, p.id]);
    machine.current.move(e);
  };
  const onDown = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    skipClick.current = false;
    if (e.button || !e.isPrimary || reduced) return;
    const p = { id, x: e.clientX, y: e.clientY, held: e.pointerType === "mouse", dragged: false, timer: undefined as ReturnType<typeof setTimeout> | undefined };
    press.current = p;
    if (p.held) e.currentTarget.setPointerCapture(e.pointerId);
    else {
      const { currentTarget: el, pointerId } = e;
      // the tile leaves the page while the finger is still down, and its touches then reach nothing but the tile
      const stay = (t: TouchEvent) => { if (p.held) t.preventDefault(); };
      el.addEventListener("touchmove", stay, { passive: false });
      for (const end of ["touchend", "touchcancel"]) el.addEventListener(end, () => el.removeEventListener("touchmove", stay), { once: true });
      p.timer = setTimeout(() => { p.held = true; try { el.setPointerCapture(pointerId); } catch { /* the finger has left */ } }, HOLD);
    }
  };
  const onMove = (e: PointerEvent) => {
    const p = press.current;
    if (!p) return;
    if (p.dragged) machine.current?.move(e);
    else if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 5) { if (p.held) lift(e); else { clearTimeout(p.timer); press.current = null; } }
  };
  const onUp = (cancelled: boolean) => {
    const p = press.current;
    clearTimeout(p?.timer);
    press.current = null;
    if (p?.dragged) { skipClick.current = true; machine.current?.release(cancelled); }
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    rest.onKeyDown?.(e);
    if (e.defaultPrevented) return;
    const at = (e.target as HTMLElement).closest<HTMLElement>("[data-tile]")?.dataset.tile;
    if ((e.key === "Delete" || e.key === "Backspace") && at) { e.preventDefault(); shred(picked.length ? picked : [at]); }
    else if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey) && !e.shiftKey && undoable.length) { e.preventDefault(); undo(); }
    else if (e.key === "Escape" && picked.length) setPicked([]);
  };

  return (
    <div tabIndex={-1} {...rest} ref={root} className={`${styles.root}${className ? ` ${className}` : ""}`} onKeyDown={onKey}>
      <div className={styles.desk}>
        <ul className={styles.list} aria-label="Pages">
          {shown.map((item) => (
            <motion.li key={item.id} layout={reduced ? false : "position"} transition={motionTokens.spring.smooth}>
              <button type="button" className={styles.tile} data-tile={item.id} data-flying={flying.includes(item.id) || undefined} aria-pressed={picked.includes(item.id)} aria-label={item.name}
                onPointerDown={(e) => onDown(e, item.id)} onPointerMove={onMove} onPointerUp={() => onUp(false)} onPointerCancel={() => onUp(true)} onContextMenu={(e) => { if (press.current) e.preventDefault(); }}
                onClick={() => { if (skipClick.current) { skipClick.current = false; return; } setPicked((l) => (l.includes(item.id) ? l.filter((i) => i !== item.id) : [...l, item.id])); }}>
                <span className={styles.page} data-page={item.id} aria-hidden="true">{item.page}</span>
                <span className={styles.name} aria-hidden="true">{item.name}</span>
              </button>
            </motion.li>
          ))}
        </ul>
        {!shown.length && <p className={styles.empty}>{emptyText}</p>}
      </div>
      <div className={styles.machine} data-busy={busy || undefined}>
        <div className={styles.top}><div ref={slot} className={styles.slot} /></div>
        <div className={styles.front}>
          <span className={styles.light} aria-hidden="true" />
          <p className={styles.say} role="status">{picked.length ? `${picked.length} selected` : said || "Drop a page in"}</p>
          {picked.length > 0
            ? <button type="button" className={styles.key} data-main="" onClick={() => shred(shown.filter((i) => picked.includes(i.id)).map((i) => i.id))}>Shred</button>
            : undoable.length > 0 && <button type="button" className={styles.key} onClick={undo}>Undo</button>}
        </div>
        <div className={styles.bin}><div ref={bin} className={styles.inside} aria-hidden="true" /></div>
      </div>
      <div ref={air} className={styles.air} aria-hidden="true" />
    </div>
  );
}
