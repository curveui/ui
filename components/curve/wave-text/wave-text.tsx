"use client";
import { useCallback, useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from "react";
import { animate, useReducedMotion } from "motion/react";
import styles from "./wave-text.module.css";

export type WaveTextHandle = { play: (from?: number) => void };
export interface WaveTextProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  /** wave rises and settles, bounce hops and lands with a squash, scatter knocks letters loose and pulls them home. */
  variant?: "wave" | "bounce" | "scatter";
  /** What starts the motion. manual only runs play() from the ref. */
  trigger?: "hover" | "in-view" | "both" | "manual";
  /** Peak lift as a fraction of the font size. */
  amplitude?: number;
  /** Seconds between neighbouring letters. */
  stagger?: number;
  /** Color a letter takes at the top of its travel. "currentColor" keeps one color. */
  color?: string;
  ref?: Ref<WaveTextHandle>;
  className?: string;
  style?: CSSProperties;
}

/** Text whose letters ride a travelling wave: a ripple from the letter under the pointer, a sweep on scroll into view. */
export function WaveText({ text, as: Tag = "span", variant = "wave", trigger = "both", amplitude = 0.4, stagger = 0.032, color, ref, className, style }: WaveTextProps) {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const lastPlay = useRef(0);

  const play = useCallback(
    (from = 0) => {
      const letters = [...(root.current?.querySelectorAll<HTMLElement>("[data-wave-index]") ?? [])];
      lastPlay.current = performance.now();
      letters.forEach((el, i) => {
        const delay = Math.abs(i - from) * stagger;
        if (reduced) {
          animate(el, { "--wave-lift": [0, 1, 0] } as never, { duration: 0.6, delay });
          return;
        }
        const lift = `-${amplitude}em`;
        if (variant === "bounce")
          animate(el, { y: ["0em", lift, "0em", "0em"], scaleX: [1, 0.94, 1.14, 1], scaleY: [1, 1.08, 0.84, 1], "--wave-lift": [0, 1, 0.3, 0] } as never, { duration: 0.78, delay, times: [0, 0.42, 0.68, 1], ease: ["easeOut", "easeIn", "easeOut"] });
        else if (variant === "scatter") {
          const a = Math.random() * Math.PI * 2;
          const d = amplitude * (0.6 + Math.random() * 0.8);
          animate(el, { x: ["0em", `${Math.cos(a) * d}em`, "0em"], y: ["0em", `${Math.sin(a) * d - amplitude * 0.4}em`, "0em"], rotate: [0, (Math.random() - 0.5) * 40, 0], "--wave-lift": [0, 1, 0] } as never, { duration: 0.95, delay: delay * 0.6, times: [0, 0.3, 1], ease: ["easeOut", [0.2, 1.4, 0.4, 1]] });
        } else animate(el, { y: ["0em", lift, "0em"], "--wave-lift": [0, 1, 0] } as never, { duration: 0.72, delay, times: [0, 0.38, 1], ease: [[0.3, 0.7, 0.4, 1], [0.34, 1.3, 0.5, 1]] });
      });
    },
    [amplitude, reduced, stagger, variant],
  );
  useImperativeHandle(ref, () => ({ play }), [play]);

  useEffect(() => {
    if (trigger !== "in-view" && trigger !== "both") return;
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) { io.disconnect(); play(0); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, [play, trigger]);

  const hover = trigger === "hover" || trigger === "both";
  let index = 0;
  const words = text.split(" ");
  return (
    <Tag
      ref={root as never}
      className={[styles.root, className].filter(Boolean).join(" ")}
      data-variant={variant}
      style={{ ...(color ? ({ "--wave-text-color": color } as CSSProperties) : null), ...style }}
    >
      <span className={styles.srOnly}>{text}</span>
      <span className={styles.letters} aria-hidden="true">
        {words.map((word, w) => (
          <span key={w}>
            {w > 0 && <span> </span>}
            <span className={styles.word}>
              {[...word].map((ch) => {
                const i = index++;
                return (
                  <span
                    key={i}
                    className={styles.letter}
                    data-wave-index={i}
                    onPointerEnter={hover ? () => { if (performance.now() - lastPlay.current > 260) play(i); } : undefined}
                  >
                    {ch}
                  </span>
                );
              })}
            </span>
          </span>
        ))}
      </span>
    </Tag>
  );
}

export default WaveText;
