"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ComponentPropsWithoutRef, CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./accent-picker.module.css";

export interface AccentOption {
  /** What `onValueChange` receives when this swatch is picked, such as "blue". */
  value: string;
  /** Accessible name and tooltip, such as "Blue". */
  label: string;
  /** Any color the picker can read: hex or oklch(). */
  color: string;
}

/**
 * Pick an accent from a row of swatches, or any color from the last one. The custom swatch opens a compact OKLCH picker: a tone area
 * at the chosen hue (lightness down; across, how vivid as a share of the most that lightness and hue can be on screen), a hue slider
 * and a hex field. Every point of the area is a color a screen can show, and lightness stays steady while the hue changes.
 */
export interface AccentPickerProps extends Omit<ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> {
  /** A preset's `value`, or a hex color for a custom pick. */
  value?: string;
  defaultValue?: string;
  /** Receives a preset's `value`, or the custom color as hex (#rrggbb). */
  onValueChange?: (value: string) => void;
  /** The preset swatches. Defaults to Curve UI's eight accents. */
  options?: AccentOption[];
  /** Show the custom swatch and its picker. */
  custom?: boolean;
  /** Group name for assistive tech. */
  label?: string;
  size?: "sm" | "md";
}

export const defaultAccents: AccentOption[] = [
  { value: "neutral", label: "Graphite", color: "oklch(33% 0 0)" },
  { value: "blue", label: "Blue", color: "#0562ef" },
  { value: "violet", label: "Violet", color: "#7747ff" },
  { value: "rose", label: "Rose", color: "#ed4e9d" },
  { value: "coral", label: "Coral", color: "#f15f55" },
  { value: "orange", label: "Orange", color: "#f48120" },
  { value: "amber", label: "Amber", color: "#f3ad20" },
  { value: "green", label: "Green", color: "#0db879" },
];

/* ---------------------------------------------------------------- OKLCH ⇄ sRGB */
export type Oklch = { l: number; c: number; h: number };
type Rgb = [number, number, number];

/** Widest chroma the tone area shows. sRGB tops out near 0.32 (blue); past that there is nothing to pick. */
const C_MAX = 0.33;
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

function oklchToLinear({ l, c, h }: Oklch): Rgb {
  const a = c * Math.cos((h * Math.PI) / 180), b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

function linearToOklch([r, g, b]: Rgb): Oklch {
  const L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const l = 0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S;
  const A = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S;
  const B = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S;
  return { l, c: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

const inGamut = (rgb: Rgb) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/** The most chroma (l, h) can carry and stay on screen. */
export function maxChroma(l: number, h: number) {
  let lo = 0, hi = C_MAX;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToLinear({ l, c: mid, h }))) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** How vivid a color is, from 0 (grey) to 1 (the most its lightness and hue can be on screen). */
export function vividness({ l, c, h }: Oklch) {
  const max = maxChroma(l, h);
  return max < 1e-4 ? 0 : clamp(c / max);
}

/** Hex for a color, with chroma pulled back into sRGB first. */
export function oklchToHex(color: Oklch) {
  const c = Math.min(color.c, maxChroma(color.l, color.h));
  return "#" + oklchToLinear({ ...color, c }).map((v) => Math.round(clamp(toGamma(clamp(v))) * 255).toString(16).padStart(2, "0")).join("");
}

/** Reads #rgb, #rrggbb (alpha ignored) and oklch(L c h) with L as a percentage or a number. */
export function parseColor(input: string): Oklch | null {
  const s = input.trim().toLowerCase();
  const hex = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/)?.[1];
  if (hex) {
    const full = hex.length === 3 ? hex.split("").map((x) => x + x).join("") : hex;
    const rgb = [0, 2, 4].map((i) => toLinear(parseInt(full.slice(i, i + 2), 16) / 255)) as Rgb;
    return linearToOklch(rgb);
  }
  const ok = s.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/[^)]*)?\)$/);
  if (ok) return { l: Number(ok[1]) / (ok[2] ? 100 : 1), c: Number(ok[3]), h: Number(ok[4]) };
  return null;
}

/** Dark ink on light colors, white on the rest: for the check mark sitting on a swatch. */
const inkFor = (color: Oklch | null) => (color && color.l > 0.72 ? "dark" : "light");

/* ---------------------------------------------------------------- the picker */
const { spring, duration } = motionTokens;
const FALLBACK: Oklch = { l: 0.62, c: 0.19, h: 255 };
const AREA_W = 240, AREA_H = 144;

export function AccentPicker({
  value: valueProp, defaultValue = "neutral", onValueChange, options = defaultAccents, custom = true, label = "Accent", size = "md", className, style, ...rest
}: AccentPickerProps) {
  const reduce = useReducedMotion() ?? false;
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const preset = options.find((o) => o.value === value);
  const customOn = custom && !preset;

  // The working color. It keeps its hue when chroma reaches zero, so the hue slider never jumps.
  const [work, setWork] = useState<Oklch>(() => (preset ? null : parseColor(value)) ?? FALLBACK);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    const next = preset ? null : parseColor(value);
    if (next && oklchToHex(work) !== oklchToHex(next)) setWork(next.c < 0.005 ? { ...next, h: work.h } : next);
  }
  const hex = oklchToHex(work);
  const [hexText, setHexText] = useState<string | null>(null);

  const emit = (next: string) => {
    if (valueProp === undefined) setInner(next);
    setSeen(next);
    onValueChange?.(next);
  };
  const pickWork = (next: Oklch) => {
    const fitted = { ...next, l: clamp(next.l), c: clamp(next.c, 0, maxChroma(clamp(next.l), next.h)) };
    setWork(fitted);
    setHexText(null);
    emit(oklchToHex(fitted));
  };

  // Swatches are one radio group: one tab stop, arrows move and select.
  const items = [...options.map((o) => ({ key: o.value, label: o.label, color: parseColor(o.color), css: o.color })), ...(custom ? [{ key: "__custom", label: "Custom color", color: work, css: hex }] : [])];
  const selected = customOn ? items.length - 1 : items.findIndex((i) => i.key === value);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const choose = (index: number) => {
    const item = items[index]!;
    if (item.key === "__custom") emit(hex);
    else emit(item.key);
  };
  const onSwatchKey = (e: ReactKeyboardEvent, index: number) => {
    const last = items.length - 1;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (index === last ? 0 : index + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (index === 0 ? last : index - 1)
      : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    refs.current[to]?.focus();
    choose(to);
  };

  // The tone area: chroma across, lightness down, drawn for the current hue. Colors off screen stay transparent.
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(AREA_W, AREA_H);
    for (let y = 0; y < AREA_H; y++) {
      const l = 1 - y / (AREA_H - 1);
      const max = maxChroma(l, work.h);
      for (let x = 0; x < AREA_W; x++) {
        const rgb = oklchToLinear({ l, c: (x / (AREA_W - 1)) * max, h: work.h });
        const i = (y * AREA_W + x) * 4;
        img.data[i] = Math.round(clamp(toGamma(clamp(rgb[0]))) * 255);
        img.data[i + 1] = Math.round(clamp(toGamma(clamp(rgb[1]))) * 255);
        img.data[i + 2] = Math.round(clamp(toGamma(clamp(rgb[2]))) * 255);
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [work.h, customOn]);

  const area = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const fromPointer = (e: ReactPointerEvent) => {
    const r = area.current!.getBoundingClientRect();
    const l = 1 - clamp((e.clientY - r.top) / r.height);
    pickWork({ ...work, l, c: clamp((e.clientX - r.left) / r.width) * maxChroma(l, work.h) });
  };
  const vivid = vividness(work);
  const onAreaKey = (e: ReactKeyboardEvent) => {
    const big = e.shiftKey;
    const dc = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const dl = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
    if (!dc && !dl) return;
    e.preventDefault();
    // Lightness moves on its own; vividness keeps its share, so the color stays as vivid as it can at the new lightness
    const l = clamp(work.l + dl * (big ? 0.05 : 0.01));
    const v = clamp(vivid + dc * (big ? 0.1 : 0.02));
    pickWork({ ...work, l, c: v * maxChroma(l, work.h) });
  };

  const commitHex = () => {
    if (hexText === null) return;
    const parsed = parseColor(hexText);
    if (parsed) pickWork(parsed.c < 0.005 ? { ...parsed, h: work.h } : parsed);
    else setHexText(null);
  };

  const id = useId();
  const panelId = `${id}-custom`;
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const panel = reduce ? { duration: 0 } : spring.smooth;

  return (
    <div
      {...rest}
      className={[styles.root, className].filter(Boolean).join(" ")}
      data-size={size}
      style={{ ...style, "--work": hex, "--hue-color": `oklch(70% 0.15 ${work.h.toFixed(1)})` } as CSSProperties}
    >
      <div className={styles.swatches} role="radiogroup" aria-label={label} style={{ "--count": items.length } as CSSProperties}>
        {items.map((item, i) => {
          const on = i === selected;
          const isCustom = item.key === "__custom";
          return (
            <motion.button
              key={item.key}
              ref={(el) => { refs.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={isCustom ? `Custom color${customOn ? `, ${hex}` : ""}` : item.label}
              aria-controls={isCustom ? panelId : undefined}
              title={isCustom ? "Custom color" : item.label}
              tabIndex={on || (selected < 0 && i === 0) ? 0 : -1}
              className={styles.swatch}
              data-custom={isCustom || undefined}
              data-ink={inkFor(item.color)}
              style={{ "--swatch-color": item.css } as CSSProperties}
              whileTap={reduce ? undefined : { scale: 0.9 }}
              transition={spring.snappy}
              onClick={() => choose(i)}
              onKeyDown={(e) => onSwatchKey(e, i)}
            >
              <AnimatePresence initial={false}>
                {on && (
                  <motion.span
                    key="check"
                    className={styles.check}
                    aria-hidden="true"
                    initial={reduce ? false : { opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.5, transition: { duration: duration.exit } }}
                    transition={spring.snappy}
                  >
                    <Check strokeWidth={2.5} />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence initial={false}>
        {customOn && (
          <motion.div
            key="custom"
            id={panelId}
            className={styles.panelClip}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={panel}
          >
            <div className={styles.panel}>
              <div
                ref={area}
                className={styles.area}
                role="slider"
                tabIndex={0}
                aria-label="Tone"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(work.l * 100)}
                aria-valuetext={`Lightness ${pct(work.l)}, vividness ${pct(vivid)}`}
                data-dragging={dragging || undefined}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragging(true);
                  fromPointer(e);
                }}
                onPointerMove={(e) => dragging && fromPointer(e)}
                onPointerUp={() => setDragging(false)}
                onPointerCancel={() => setDragging(false)}
                onKeyDown={onAreaKey}
              >
                <canvas ref={canvas} width={AREA_W} height={AREA_H} className={styles.canvas} aria-hidden="true" />
                <span className={styles.thumb} aria-hidden="true" style={{ left: `${vivid * 100}%`, top: `${(1 - work.l) * 100}%` }} />
              </div>

              <input
                className={styles.hue}
                type="range"
                min={0}
                max={359}
                step={1}
                value={Math.round(work.h)}
                aria-label="Hue"
                aria-valuetext={`Hue ${Math.round(work.h)} degrees`}
                onChange={(e) => {
                  // keep how vivid the color is: the same share of what the new hue allows
                  const h = Number(e.target.value);
                  pickWork({ ...work, h, c: vivid * maxChroma(work.l, h) });
                }}
              />

              <label className={styles.hexRow}>
                <span className={styles.hexLabel}>Hex</span>
                <input
                  className={styles.hexInput}
                  value={hexText ?? hex.toUpperCase()}
                  spellCheck={false}
                  autoComplete="off"
                  maxLength={7}
                  aria-invalid={hexText !== null && !parseColor(hexText) ? true : undefined}
                  onChange={(e) => setHexText(e.target.value)}
                  onBlur={commitHex}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitHex();
                    if (e.key === "Escape") setHexText(null);
                  }}
                />
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default AccentPicker;
