"use client";

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import * as Tip from "@radix-ui/react-tooltip";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { CurveLink } from "../lib/curve-provider";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./morph-dock.module.css";

export interface MorphDockItem {
  id: string;
  /** Said by screen readers and shown beside the pointer. */
  label: string;
  icon: ReactNode;
  /** What the dock turns into. Without it the item is a plain button or link. */
  panel?: ReactNode | ((close: () => void) => ReactNode);
  /** Width of the panel in pixels. It never grows wider than the space around the dock. */
  width?: number;
  href?: string;
  onSelect?: () => void;
  /** Something new: a number, or true for a dot. */
  badge?: number | boolean;
  /** A thin line before this item. */
  divider?: boolean;
}

export interface MorphDockProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  items: MorphDockItem[];
  /** The id of the open panel, or null. */
  open?: string | null;
  defaultOpen?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** The id of the page people are on. Marked while no panel is open. */
  current?: string;
  /** Stays at the bottom of the window. Otherwise it sits where you put it, and opens upwards. */
  fixed?: boolean;
  "aria-label"?: string;
}

// The row never changes size, so its places can be worked out instead of measured. Kept in step with the CSS.
const ITEM = 44, GAP = 4, PAD = 8, LINE = 9;
const { spring, duration, ease, blur } = motionTokens;

/** Each panel reports its own height, and only while it is the open one: during a quick change the old and new panels are both there. */
function Panel({ item, id, width, way, close, onHeight }: { item: MorphDockItem; id: string; width: number; way: number; close: () => void; onHeight: (height: number) => void }) {
  const reduced = useReducedMotion() ?? false;
  const present = useIsPresent();
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !present) return;
    onHeight(el.offsetHeight);
    const watch = new ResizeObserver(() => onHeight(el.offsetHeight));
    watch.observe(el);
    // Move into the panel: to the field that asks for it, or the panel itself
    const root = el.closest("[data-dock]");
    if (root?.contains(document.activeElement)) (el.querySelector<HTMLElement>("[data-autofocus]") ?? el).focus({ preventScroll: true });
    return () => watch.disconnect();
  }, [present, onHeight]);
  return (
    <motion.div ref={box} id={id} role="group" aria-label={item.label} inert={!present} tabIndex={-1} className={styles.panel} style={{ width }} custom={way}
      variants={{
        enter: (w: number) => reduced ? { opacity: 0 } : { opacity: 0, x: w * 28, y: w ? 0 : 10, filter: `blur(${blur.soft}px)` },
        rest: { opacity: 1, x: 0, y: 0, filter: "blur(0px)", transition: { ...spring.smooth, opacity: { duration: duration.standard, ease: [...ease.enter] }, filter: { duration: duration.standard } } },
        exit: (w: number) => ({ opacity: 0, transition: { duration: duration.instant }, ...(reduced ? {} : { x: w * -20, filter: `blur(${blur.soft}px)`, transition: { duration: duration.fast, ease: [...ease.standard] } }) }),
      }}
      initial="enter" animate="rest" exit="exit">
      {typeof item.panel === "function" ? item.panel(close) : item.panel}
    </motion.div>
  );
}

export function MorphDock({ items, open: openProp, defaultOpen = null, onOpenChange, current, fixed = false, className, "aria-label": label = "Dock", ...rest }: MorphDockProps) {
  const reduced = useReducedMotion() ?? false;
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultOpen);
  const [room, setRoom] = useState(360);
  const [height, setHeight] = useState(0);
  const [stop, setStop] = useState(0);
  const openId = openProp === undefined ? own : openProp;
  const at = items.findIndex((i) => i.id === openId && i.panel != null);
  const active = items[at];

  const setOpen = (next: string | null) => { setOwn(next); onOpenChange?.(next); };
  const close = () => setOpen(null);
  // The focus waits a moment: an Enter that made a choice in the panel would otherwise press the icon it lands on
  const closeToRow = () => { close(); setTimeout(() => row.current?.querySelector<HTMLElement>(`[data-index="${at}"]`)?.focus()); };

  // Where each icon sits, counting the thin lines before it
  const places: number[] = [];
  for (const [i, item] of items.entries()) places.push(i ? places[i - 1]! + ITEM + GAP + (item.divider ? LINE + GAP : 0) : PAD);
  const rowWidth = (places.at(-1) ?? 0) + ITEM + PAD;
  const width = active ? Math.max(rowWidth, Math.min(active.width ?? 340, room)) : rowWidth;
  const marked = active ? at : items.findIndex((i) => i.id === current);

  // Which way the content slides: towards the icon that was pressed
  const [seen, setSeen] = useState({ at, way: 0 });
  if (seen.at !== at) setSeen({ at, way: at < 0 || seen.at < 0 ? 0 : Math.sign(at - seen.at) });
  const way = seen.at === at ? seen.way : 0;

  useEffect(() => {
    const space = fixed ? document.documentElement : root.current?.parentElement;
    if (!space) return;
    const watch = new ResizeObserver(() => setRoom(space.clientWidth - 24));
    watch.observe(space);
    return () => watch.disconnect();
  }, [fixed]);

  const leave = useRef(close);
  useEffect(() => { leave.current = close; });
  useEffect(() => {
    if (!active) return;
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) leave.current(); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [active]);

  const onRowKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: stop + 1, ArrowLeft: stop - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + items.length) % items.length;
    setStop(next);
    row.current?.querySelector<HTMLElement>(`[data-index="${next}"]`)?.focus();
  };

  const still = { duration: 0 };
  return (
    <div {...rest} ref={root} className={`${styles.root}${className ? ` ${className}` : ""}`} data-dock="" data-fixed={fixed || undefined} data-open={active ? "" : undefined} style={{ ...rest.style, width: rowWidth }}
      onKeyDown={(e) => { rest.onKeyDown?.(e); if (e.key === "Escape" && active && !e.defaultPrevented) { e.stopPropagation(); closeToRow(); } }}>
      <motion.div className={styles.shell} initial={false} animate={{ width, height: ITEM + PAD * 2 + (active ? height : 0) }} transition={reduced ? still : spring.morph}>
        <AnimatePresence initial={false} custom={way}>
          {active && <Panel key={active.id} item={active} id={`${id}-panel`} width={width} way={way} close={closeToRow} onHeight={setHeight} />}
        </AnimatePresence>
        <Tip.Provider delayDuration={250} skipDelayDuration={400}>
          <div ref={row} className={styles.row} role="toolbar" aria-label={label} style={{ width: rowWidth }} onKeyDown={onRowKey}>
            <motion.span className={styles.mark} aria-hidden="true" initial={false} animate={{ x: places[marked] ?? PAD, opacity: marked < 0 ? 0 : 1, scale: marked < 0 ? 0.8 : 1 }} transition={reduced ? still : spring.morph} />
            {items.map((item, i) => {
              const badge = item.badge === true ? "" : item.badge || null;
              const shared = {
                className: styles.item, "data-index": i, "data-on": i === marked || undefined, tabIndex: i === Math.min(stop, items.length - 1) ? 0 : -1,
                "aria-label": badge === null ? item.label : `${item.label}, ${badge || "something"} new`, onFocus: () => setStop(i),
              };
              const inside = <><span className={styles.icon} aria-hidden="true">{item.icon}</span>{badge !== null && <span className={styles.badge} data-dot={badge === "" || undefined} aria-hidden="true">{badge}</span>}</>;
              return (
                <Fragment key={item.id}>
                  {item.divider && i > 0 && <span className={styles.line} role="separator" aria-orientation="vertical" />}
                  <Tip.Root {...(active ? { open: false } : {})}>
                    <Tip.Trigger asChild>
                      {item.href && item.panel == null
                        ? <CurveLink {...shared} href={item.href} aria-current={item.id === current ? "page" : undefined} onClick={() => { item.onSelect?.(); close(); }}>{inside}</CurveLink>
                        : <button {...shared} type="button" aria-current={item.panel == null && item.id === current ? "page" : undefined} aria-expanded={item.panel == null ? undefined : i === at} aria-controls={i === at ? `${id}-panel` : undefined}
                            onClick={() => { item.onSelect?.(); setOpen(item.panel == null || i === at ? null : item.id); }}>{inside}</button>}
                    </Tip.Trigger>
                    <Tip.Portal><Tip.Content className={styles.tip} side="top" sideOffset={14}>{item.label}</Tip.Content></Tip.Portal>
                  </Tip.Root>
                </Fragment>
              );
            })}
          </div>
        </Tip.Provider>
      </motion.div>
    </div>
  );
}
