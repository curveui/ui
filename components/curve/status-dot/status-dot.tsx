"use client";
import { useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/components/curve/motion-tokens";
import styles from "./status-dot.module.css";

export type StatusPreset = "online" | "busy" | "away" | "degraded" | "offline";
export type StatusTone = "success" | "info" | "warning" | "danger" | "neutral";
export type StatusShape = "dot" | "ring" | "bar" | "moon" | "diamond";

export interface StatusDotProps extends Omit<HTMLAttributes<HTMLSpanElement>, "color"> {
  /** A preset, or any string for a custom status (set label, tone and shape for it). */
  status: StatusPreset | (string & {});
  label?: string;
  /** Show the label beside the dot. When false it stays available to assistive technology. */
  showLabel?: boolean;
  tone?: StatusTone;
  shape?: StatusShape;
  /** A slow halo that says the status is live. On by default for online only. */
  pulse?: boolean;
  size?: "sm" | "md" | "lg";
  /** Any CSS color instead of the tone color. */
  color?: string;
  /** Adds role="status" so changes are announced politely. */
  announce?: boolean;
}

const PRESETS: Record<StatusPreset, { label: string; tone: StatusTone; shape: StatusShape }> = {
  online: { label: "Online", tone: "success", shape: "dot" },
  busy: { label: "Busy", tone: "danger", shape: "bar" },
  away: { label: "Away", tone: "warning", shape: "moon" },
  degraded: { label: "Degraded", tone: "warning", shape: "diamond" },
  offline: { label: "Offline", tone: "neutral", shape: "ring" },
};

/** A small status mark with an optional label. Every status has its own shape as well as its color. */
export function StatusDot({ status, label, showLabel = true, tone, shape, pulse, size = "md", color, announce = false, className, style, ...rest }: StatusDotProps) {
  const preset = PRESETS[status as StatusPreset];
  const text = label ?? preset?.label ?? status.charAt(0).toUpperCase() + status.slice(1);
  const live = pulse ?? status === "online";
  const reduced = useReducedMotion();
  const measure = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    if (measure.current) setWidth(Math.ceil(measure.current.getBoundingClientRect().width));
  }, [text, size]);

  return (
    <span
      className={[styles.root, styles[size], className].filter(Boolean).join(" ")}
      data-status={status}
      data-tone={tone ?? preset?.tone ?? "neutral"}
      data-shape={shape ?? preset?.shape ?? "dot"}
      data-live={live || undefined}
      role={announce ? "status" : undefined}
      aria-live={announce ? "polite" : undefined}
      style={{ ...(color ? ({ "--sd-color": color } as CSSProperties) : null), ...style }}
      {...rest}
    >
      <span className={styles.mark} aria-hidden="true">
        <span className={styles.halo} />
        <span className={styles.dot}>
          <span className={styles.bar} />
          <span className={styles.moon} />
        </span>
      </span>
      {showLabel ? (
        <span className={styles.label} style={{ width }}>
          <span ref={measure} className={styles.measure} aria-hidden="true">{text}</span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={text}
              className={styles.text}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: "0.6em", filter: `blur(${motionTokens.blur.subtle}px)` }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-0.6em", filter: `blur(${motionTokens.blur.subtle}px)` }}
              transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
            >
              {text}
            </motion.span>
          </AnimatePresence>
        </span>
      ) : (
        <span className={styles.hidden}>{text}</span>
      )}
    </span>
  );
}

export default StatusDot;
