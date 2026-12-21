"use client";
import { useEffect, useMemo, useState, useSyncExternalStore, type HTMLAttributes, type ReactNode } from "react";
import styles from "./kbd.module.css";

export type KbdPlatform = "auto" | "mac" | "pc";
export interface KbdProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The shortcut, as "mod+shift+p" or ["mod", "enter"]. */
  keys?: string | readonly string[];
  /** One custom cap when keys is not set, such as <Kbd>Esc</Kbd>. */
  children?: ReactNode;
  size?: "sm" | "md" | "lg";
  platform?: KbdPlatform;
  /** Press each cap while its key is held anywhere on the page. */
  listen?: boolean;
  /** Press every cap. */
  pressed?: boolean;
  /** Called on keydown when the whole shortcut matches with exactly its modifiers (needs listen). */
  onTrigger?: (event: KeyboardEvent) => void;
}

const isMacNow = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
/** Resolves "auto" to "mac" or "pc". Renders Apple symbols on the server, then corrects after hydration. */
export function useKbdPlatform(platform: KbdPlatform = "auto"): "mac" | "pc" {
  const mac = useSyncExternalStore(() => () => {}, isMacNow, () => true);
  return platform === "auto" ? (mac ? "mac" : "pc") : platform;
}

type Cap = { id: string; glyph: string; name: string; symbol: boolean };
const MODS = new Set(["mod", "cmd", "ctrl", "alt", "shift"]);
const ALIAS: Record<string, string> = { command: "cmd", meta: "cmd", control: "ctrl", option: "alt", opt: "alt", escape: "esc", return: "enter", del: "delete", arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", " ": "space" };

function cap(raw: string, mac: boolean): Cap {
  const k = ALIAS[raw.toLowerCase()] ?? raw.toLowerCase();
  const id = k === "mod" ? (mac ? "cmd" : "ctrl") : k;
  const table: Record<string, [string, string, string?]> = {
    cmd: ["⌘", "Command"],
    ctrl: mac ? ["⌃", "Control"] : ["Ctrl", "Control"],
    alt: mac ? ["⌥", "Option"] : ["Alt", "Alt"],
    shift: mac ? ["⇧", "Shift"] : ["Shift", "Shift"],
    enter: mac ? ["↵", "Return"] : ["Enter", "Enter"],
    esc: ["Esc", "Escape"],
    tab: mac ? ["⇥", "Tab"] : ["Tab", "Tab"],
    backspace: mac ? ["⌫", "Backspace"] : ["Backspace", "Backspace"],
    delete: mac ? ["⌦", "Delete"] : ["Del", "Delete"],
    space: ["Space", "Space"],
    up: ["↑", "Up"], down: ["↓", "Down"], left: ["←", "Left"], right: ["→", "Right"],
    pageup: ["PgUp", "Page up"], pagedown: ["PgDn", "Page down"], home: ["Home", "Home"], end: ["End", "End"],
    plus: ["+", "Plus"], capslock: mac ? ["⇪", "Caps Lock"] : ["Caps", "Caps Lock"],
  };
  const hit = table[id];
  if (hit) return { id, glyph: hit[0], name: hit[1], symbol: hit[0].length === 1 && !/[A-Za-z0-9+]/.test(hit[0]) };
  if (/^f\d{1,2}$/.test(id)) return { id, glyph: id.toUpperCase(), name: id.toUpperCase(), symbol: false };
  return { id, glyph: raw.length === 1 ? raw.toUpperCase() : raw, name: raw, symbol: false };
}

// The key name of a KeyboardEvent, in the same vocabulary as caps.
function eventKey(e: KeyboardEvent) {
  const k = e.key.toLowerCase();
  const map: Record<string, string> = { meta: "cmd", control: "ctrl", alt: "alt", shift: "shift", escape: "esc", " ": "space", arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", "+": "plus" };
  return map[k] ?? (e.code.startsWith("Key") ? e.code.slice(3).toLowerCase() : e.code.startsWith("Digit") ? e.code.slice(5) : k);
}

export function Kbd({ keys, children, size = "md", platform = "auto", listen = false, pressed = false, onTrigger, className, ...rest }: KbdProps) {
  const mac = useKbdPlatform(platform) === "mac";
  const caps = useMemo(() => {
    if (keys == null) return null;
    const list = typeof keys === "string" ? keys.split(/\+(?!$)/) : [...keys];
    return list.map((k) => cap(k.trim(), mac));
  }, [keys, mac]);
  const [held, setHeld] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!listen) return;
    const ids = caps?.map((c) => c.id) ?? (typeof children === "string" ? [cap(children, mac).id] : []);
    const down = (e: KeyboardEvent) => {
      const k = eventKey(e);
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable=true]");
      if (typing && !(e.metaKey || e.ctrlKey)) return;
      if (ids.includes(k)) setHeld((s) => new Set(s).add(k));
      if (!onTrigger || e.repeat) return;
      const mods = { cmd: e.metaKey, ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey };
      const wantMods = ids.filter((i) => MODS.has(i));
      const main = ids.filter((i) => !MODS.has(i));
      const modsMatch = (Object.keys(mods) as (keyof typeof mods)[]).every((m) => mods[m] === wantMods.includes(m));
      if (modsMatch && main.length === 1 && main[0] === k) {
        e.preventDefault();
        onTrigger(e);
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = eventKey(e);
      setHeld((s) => {
        if (!s.has(k) && !(k === "cmd" && s.size)) return s;
        const n = new Set(s);
        n.delete(k);
        if (k === "cmd") n.clear(); // macOS drops keyup for other keys while Command is down
        return n;
      });
    };
    const clear = () => setHeld(new Set());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, [listen, caps, children, mac, onTrigger]);

  const cls = [styles.kbd, styles[size], className].filter(Boolean).join(" ");
  if (!caps)
    return (
      <kbd className={cls} {...rest}>
        <kbd className={styles.key} data-pressed={pressed || (typeof children === "string" && held.has(cap(children, mac).id)) || undefined}>{children}</kbd>
      </kbd>
    );
  return (
    <kbd className={cls} {...rest}>
      {caps.map((c, i) => (
        <span key={`${c.id}-${i}`} className={styles.slot}>
          {i > 0 && <span className={styles.hidden}> </span>}
          <kbd className={styles.key} data-pressed={pressed || held.has(c.id) || undefined}>
            {c.symbol ? (
              <>
                <span className={styles.glyph} aria-hidden="true">{c.glyph}</span>
                <span className={styles.hidden}>{c.name}</span>
              </>
            ) : (
              c.glyph
            )}
          </kbd>
        </span>
      ))}
    </kbd>
  );
}

export default Kbd;
