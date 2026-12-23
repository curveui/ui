"use client";
import { useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Check, ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import { animate } from "motion/react";
import { SlotText } from "@/components/curve/slot-text/slot-text";
import { addDays, addMonths, localToday, sameDay, show, weeksOf } from "./dates";
import { copyPage, mountSheet, pull, type Sheet } from "./peel";
import styles from "./payment-calendar.module.css";

export interface Payment {
  id: string;
  name: string;
  amount: number;
  /** The day it is taken, "2026-12-18". With repeat, the first time. */
  date: string;
  repeat?: "monthly" | "yearly";
  /** Days on which it did not go through. Other days before today count as paid. */
  failed?: string[];
  /** Fills a square tile: an app icon, a picture or an SVG. Without it, the first letter is shown. */
  icon?: ReactNode;
}
export interface PaymentCalendarProps extends HTMLAttributes<HTMLDivElement> {
  payments: Payment[];
  /** "2026-12". Use with onMonthChange to control it. */
  month?: string;
  defaultMonth?: string;
  onMonthChange?: (month: string) => void;
  /** "2026-12-17". Defaults to today where the reader is. */
  today?: string;
  currency?: string;
  locale?: string;
  /** 0 is Sunday. */
  weekStartsOn?: 0 | 1 | 6;
  /** The chosen days and what falls on them; null when nothing is chosen. */
  onSelectionChange?: (selection: { from: string; to: string; total: number } | null) => void;
}
type Status = "paid" | "due" | "failed";
interface Due { key: string; day: string; status: Status; payment: Payment }

/** Every payment in one month, in order. */
function duesIn(payments: Payment[], month: string, today: string): Due[] {
  return payments.flatMap((payment) => {
    const { date, repeat, failed } = payment, first = date.slice(0, 7);
    if (month < first || (month > first && (!repeat || (repeat === "yearly" && month.slice(5) !== first.slice(5))))) return [];
    const day = sameDay(date, month), status: Status = failed?.includes(day) ? "failed" : day < today ? "paid" : "due";
    return [{ key: `${payment.id}-${day}`, day, status, payment }];
  }).sort((a, b) => a.day.localeCompare(b.day));
}
const words: Record<Status, string> = { paid: "paid", due: "due", failed: "did not go through" };
/** A steady, slightly careless angle for each sticker. */
const tilt = (id: string) => ([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) % 9) - 4;
const Tile = ({ payment, className }: { payment: Payment; className?: string }) => <span className={[styles.tile, className].filter(Boolean).join(" ")} aria-hidden="true">{payment.icon ?? payment.name.slice(0, 1)}</span>;

export function PaymentCalendar({ payments, month: given, defaultMonth, onMonthChange, today: now, currency = "USD", locale = "en-US", weekStartsOn = 1, onSelectionChange, className, ...rest }: PaymentCalendarProps) {
  const [today] = useState(() => now ?? localToday());
  const [own, setOwn] = useState(defaultMonth ?? today.slice(0, 7));
  const month = given ?? own;
  // the page on the pad can be a month ahead while the one above it is being peeled
  const [ahead, setAhead] = useState<string | null>(null);
  const shown = ahead ?? month;
  const [range, setRange] = useState<[string, string] | null>(null);
  const [cursor, setCursor] = useState(today);
  const [moving, setMoving] = useState(false);
  const page = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), under = useRef<HTMLDivElement>(null);
  const sheet = useRef<Sheet | null>(null), run = useRef<{ stop: () => void; done: () => void } | null>(null);
  const hold = useRef<{ x: number; y: number; id: number; p: number; lean: number; moved: boolean; taken: boolean } | null>(null);
  const picking = useRef<string | null>(null);

  const money = useMemo(() => new Intl.NumberFormat(locale, { style: "currency", currency }), [locale, currency]);
  const weeks = useMemo(() => weeksOf(shown, weekStartsOn), [shown, weekStartsOn]);
  const onPage = useMemo(() => duesIn(payments, shown, today), [payments, shown, today]);
  const dues = useMemo(() => duesIn(payments, month, today), [payments, month, today]);
  const [from, to] = range ? [...range].sort() as [string, string] : ["", ""];
  const focusable = cursor.slice(0, 7) === shown ? cursor : `${shown}-01`;
  const name = (m: string) => show(`${m}-01`, locale, { month: "long" });

  const chosen = range ? dues.filter((d) => d.day >= from && d.day <= to) : null;
  const open = dues.filter((d) => d.status !== "paid"), current = month === today.slice(0, 7);
  const list = chosen ?? (open.length ? open : dues);
  const total = list.reduce((n, d) => n + d.payment.amount, 0);
  const days = (a: string, b: string) => (a === b ? show(a, locale, { month: "long", day: "numeric" }) : `${show(a, locale, { month: "short", day: "numeric" })} to ${show(b, locale, { month: "short", day: "numeric" })}`);
  const caption = range ? days(from, to) : !open.length && dues.length ? `Paid in ${name(month)}` : current ? "Left to pay this month" : `Due in ${name(month)}`;

  const choose = (next: [string, string] | null) => {
    setRange(next);
    if (!onSelectionChange) return;
    if (!next) return onSelectionChange(null);
    const [a, b] = [...next].sort() as [string, string];
    onSelectionChange({ from: a, to: b, total: dues.filter((d) => d.day >= a && d.day <= b).reduce((n, d) => n + d.payment.amount, 0) });
  };
  const commit = (next: string) => {
    if (range) choose(null);
    if (given === undefined) setOwn(next);
    onMonthChange?.(next);
  };
  const clear = () => { sheet.current?.dispose(); sheet.current = null; run.current = null; setMoving(false); };
  const settle = () => { if (run.current) { run.current.stop(); run.current.done(); } };
  const play = (ms: number, ease: [number, number, number, number], step: (q: number) => void, done: () => void) => {
    const a = animate(0, 1, { duration: ms / 1000, ease, onUpdate: step, onComplete: () => run.current?.done() });
    run.current = { stop: () => a.stop(), done };
  };
  /** Lifts the page off the pad, from wherever it is now, and lets it go. */
  const tearOff = (p: number, lean: number) => {
    const h = page.current!.offsetHeight, end = h * 1.12;
    play(p ? 560 : 620, p ? [0.3, 0.15, 0.3, 1] : [0.36, 0.1, 0.3, 1], (q) => {
      const at = p + (end - p) * q;
      sheet.current?.draw(at, lean + (-0.07 - lean) * q, Math.min(1, Math.max(0, (at / h - 0.72) / 0.4)));
    }, clear);
  };
  /** Gets the strips made while the finger is still going down, so the page can follow at once. */
  const ready = () => { if (sheet.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return; lift(); sheet.current!.draw(0, -LEAN_START, 0); };
  const unready = () => { if (sheet.current && !run.current && !hold.current) clear(); };
  const lift = () => { sheet.current = mountSheet(stage.current!, under.current!, page.current!, styles.sheet!, styles.behind!); };

  const turn = (by: 1 | -1) => {
    settle();
    const next = addMonths(month, by), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !page.current || !stage.current) return commit(next);
    if (by > 0) {
      ready();
      flushSync(() => { setMoving(true); commit(next); });
      return tearOff(0, -LEAN_START);
    }
    // going back: the earlier page comes down over the one that is there now
    clear();
    const below = copyPage(page.current);
    below.classList.add(styles.below!);
    flushSync(() => { setMoving(true); commit(next); });
    lift();
    under.current!.prepend(below);
    const h = page.current.offsetHeight, end = h * 1.12;
    sheet.current!.draw(end, -0.07, 1);
    play(620, [0.3, 0.1, 0.2, 1], (q) => { const at = end * (1 - q); sheet.current?.draw(at, -0.07 - (LEAN_START - 0.07) * q, Math.min(1, Math.max(0, (at / h - 0.72) / 0.4))); }, () => { below.remove(); clear(); });
  };
  useEffect(() => () => { run.current?.stop(); sheet.current?.dispose(); sheet.current = null; run.current = null; }, []);

  /* The corner: drag it to peel the page, press it to turn the page. */
  const grab = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    settle();
    e.currentTarget.setPointerCapture(e.pointerId);
    hold.current = { x: e.clientX, y: e.clientY, id: e.pointerId, p: 0, lean: -LEAN_START, moved: false, taken: false };
    ready();
  };
  const drag = (e: ReactPointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId || h.taken) return;
    const zoom = page.current!.getBoundingClientRect().width / page.current!.offsetWidth || 1, dx = (e.clientX - h.x) / zoom, dy = (e.clientY - h.y) / zoom;
    if (!h.moved) {
      if (Math.hypot(dx, dy) < 4) return;
      h.moved = true;
      ready();
      flushSync(() => { setMoving(true); setAhead(addMonths(month, 1)); });
    }
    const tall = page.current!.offsetHeight, next = pull(dx, dy, tall);
    h.p = next.p; h.lean = next.lean;
    sheet.current?.draw(h.p, h.lean, 0);
    if (Math.hypot(Math.min(0, dx), Math.min(0, dy)) < tall * ENOUGH) return;
    // far enough to know what they want: the page does the rest, even while the finger is still down
    h.taken = true;
    flushSync(() => { setAhead(null); commit(addMonths(month, 1)); });
    tearOff(h.p, h.lean);
  };
  const drop = (e: ReactPointerEvent) => {
    const h = hold.current;
    if (!h || h.id !== e.pointerId) return;
    if (h.taken) return;
    if (!h.moved) { hold.current = null; if (e.type === "pointercancel") unready(); return; } // the click turns the page
    const { p, lean } = h;
    play(260, [0.22, 1, 0.36, 1], (q) => sheet.current?.draw(p * (1 - q), lean, 0), () => { flushSync(() => setAhead(null)); clear(); });
  };
  const press = () => {
    if (hold.current?.moved) { hold.current = null; return; }
    hold.current = null;
    turn(1);
  };

  /* Days: press one, or run across several. */
  const dayAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-day]")?.dataset.day;
  const pickStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    const day = dayAt(e.clientX, e.clientY);
    if (e.button || !day || e.shiftKey || moving) return;
    picking.current = day;
  };
  const pickMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!picking.current || !(e.buttons & 1)) return;
    const day = dayAt(e.clientX, e.clientY);
    if (day && page.current?.contains(e.target as Node) && (day !== picking.current || range) && (range?.[1] !== day || range[0] !== picking.current)) { setCursor(day); choose([picking.current, day]); }
  };
  const pick = (day: string, extend: boolean) => {
    const start = picking.current;
    picking.current = null;
    if (start && start !== day) return; // it was a run, already chosen
    setCursor(day);
    if (extend) return choose([range?.[0] ?? cursor, day]);
    choose(range && range[0] === day && range[1] === day ? null : [day, day]);
  };
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const here = (e.target as HTMLElement).dataset.day ?? focusable;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (e.key === "Escape" && range) { e.preventDefault(); return choose(null); }
    if (!step && e.key !== "PageUp" && e.key !== "PageDown") return;
    e.preventDefault();
    const by = e.key === "PageUp" ? -1 : e.key === "PageDown" ? 1 : 0;
    const next = by ? sameDay(here, addMonths(month, by)) : addDays(here, step!), over = by || next.slice(0, 7).localeCompare(month);
    if (over) turn(over > 0 ? 1 : -1);
    flushSync(() => setCursor(next));
    if (!over && e.shiftKey) choose([range?.[0] ?? here, next]);
    page.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus({ preventScroll: true });
  };

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")} {...rest}>
      <div className={styles.sum}>
        <SlotText className={styles.total} value={total} format={(v) => money.format(v)} announce={false} />
        <p className={styles.caption}>{caption}</p>
        <p className={styles.spoken} aria-live="polite">{`${caption}: ${money.format(total)}`}</p>
      </div>

      <div className={styles.pad} data-moving={moving || undefined}>
        <span className={styles.binding} aria-hidden="true" />
        <div ref={page} className={`${styles.sheet} ${styles.page}`}>
          <div data-row="" className={styles.head}>
            <h3 aria-live="off">{name(shown)} <span>{shown.slice(0, 4)}</span></h3>
            <button type="button" aria-label="Previous month" onClick={() => turn(-1)}><ChevronLeft aria-hidden="true" /></button>
            <button type="button" aria-label="Next month" onPointerDown={() => { if (!run.current) ready(); }} onPointerLeave={unready} onPointerCancel={unready} onClick={() => turn(1)}><ChevronRight aria-hidden="true" /></button>
          </div>
          <div role="grid" aria-label={`Payments, ${name(shown)} ${shown.slice(0, 4)}`} aria-multiselectable="true" className={styles.grid} onKeyDown={keys} onPointerDown={pickStart} onPointerMove={pickMove}>
            <div role="row" className={styles.names}>{weeks[0]!.map((d) => <span key={d} role="columnheader" aria-label={show(d, locale, { weekday: "long" })}>{show(d, locale, { weekday: "short" })}</span>)}</div>
            {weeks.map((week) => (
              <div key={week[0]} role="row" data-row="" className={styles.week}>
                {week.map((day) => {
                  if (day.slice(0, 7) !== shown) return <span key={day} role="gridcell" className={styles.other}>{Number(day.slice(8))}</span>;
                  const here = onPage.filter((d) => d.day === day), on = Boolean(range) && day >= from && day <= to, bad = here.some((d) => d.status === "failed"), paid = here.length > 0 && here.every((d) => d.status === "paid");
                  return (
                    <span key={day} role="gridcell" aria-selected={on} className={styles.cell} data-on={on || undefined} data-first={day === from || undefined} data-last={day === to || undefined}>
                      <button type="button" data-day={day} tabIndex={day === focusable ? 0 : -1} aria-current={day === today ? "date" : undefined} className={styles.day} onClick={(e) => pick(day, e.shiftKey)}
                        aria-label={[show(day, locale, { weekday: "long", month: "long", day: "numeric" }), ...here.map((d) => `${d.payment.name} ${money.format(d.payment.amount)}, ${words[d.status]}`)].join(". ")}>
                        {here.length ? (
                          <span className={styles.stickers} data-many={here.length > 1 || undefined}>
                            {here.slice(0, 2).map((d) => <span key={d.key} className={styles.sticker} style={{ rotate: `${tilt(d.payment.id)}deg` }}><Tile payment={d.payment} /></span>)}
                            <span className={styles.tag} data-status={bad ? "failed" : paid ? "paid" : "due"}>{bad ? <TriangleAlert aria-hidden="true" /> : paid ? <Check aria-hidden="true" /> : null}{Number(day.slice(8))}</span>
                          </span>
                        ) : <span className={styles.number}>{Number(day.slice(8))}</span>}
                      </button>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div ref={under} className={styles.under} aria-hidden="true" />
        <button type="button" tabIndex={-1} className={styles.corner} aria-label="Peel the page" onPointerDown={grab} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop} onClick={press} />
        <div ref={stage} className={styles.stage} aria-hidden="true" />
      </div>

      <div className={styles.list}>
        <p className={styles.listHead}>{range ? "On these days" : open.length ? "Still to pay" : "Paid"}{range && <button type="button" onClick={() => choose(null)}>Show the month</button>}</p>
        {list.length ? (
          <ul key={`${month}-${from}-${to}`}>
            {list.map((d) => (
              <li key={d.key}>
                <Tile payment={d.payment} className={styles.small} />
                <span className={styles.who}><span>{d.payment.name}</span><span data-status={d.status}>{d.status === "failed" ? "Failed, " : ""}{d.day === today ? "Today" : d.day === addDays(today, 1) ? "Tomorrow" : show(d.day, locale, { weekday: "short", month: "short", day: "numeric" })}</span></span>
                <span className={styles.amount}>{money.format(d.payment.amount)}</span>
              </li>
            ))}
          </ul>
        ) : <p className={styles.none}>Nothing is due.</p>}
      </div>
    </div>
  );
}
/** How much the curl leans when the page turns by itself. */
const LEAN_START = 0.24;
/** How far to pull before the page turns by itself, as a part of its height. */
const ENOUGH = 0.1;

export default PaymentCalendar;
