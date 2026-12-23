"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import * as Menu from "@radix-ui/react-dropdown-menu";
import * as Tip from "@radix-ui/react-tooltip";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronRight, ChevronsUpDown, Search } from "lucide-react";
import { CurveLink } from "../lib/curve-provider";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./workspace-sidebar.module.css";

export interface SidebarItem {
  id: string;
  label: string;
  icon?: ReactNode;
  /** With an href the row is a link; without one, a button. */
  href?: string;
  /** Things waiting there. Shown as a number, and as a dot when the sidebar is folded. */
  count?: number;
  /** Pages inside this one. The row then opens and closes them. */
  items?: Omit<SidebarItem, "items" | "icon">[];
}
export interface SidebarSection { id: string; label?: string; items: SidebarItem[] }
export interface SidebarWorkspace { id: string; name: string; detail?: string; /** Fills a square. Without it, the first letter is shown. */ logo?: ReactNode }
export interface SidebarAction { label: string; icon?: ReactNode; onSelect?: () => void; destructive?: boolean }

export interface WorkspaceSidebarProps extends Omit<HTMLAttributes<HTMLElement>, "onChange" | "defaultValue"> {
  sections: SidebarSection[];
  /** The id of the current page. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  workspaces: SidebarWorkspace[];
  workspace?: string;
  defaultWorkspace?: string;
  onWorkspaceChange?: (id: string) => void;
  user?: { name: string; detail?: string; avatar?: ReactNode };
  userActions?: SidebarAction[];
  onSearch?: () => void;
  /** Folded down to its icons. */
  folded?: boolean;
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean) => void;
  defaultWidth?: number;
  onWidthChange?: (width: number) => void;
  /** Fills its parent and cannot be folded or resized. For a drawer on phones. */
  fill?: boolean;
  /** Ctrl or Command with B folds and unfolds it. */
  shortcut?: boolean;
  /** Between the pages and the account. Hidden when folded. */
  children?: ReactNode;
}

const RAIL = 64, MIN = 208, MAX = 360;
/** How far past its narrowest width the edge is pulled before it folds. Short, so it feels eager. */
const PAST = 20;
const clamp = (n: number) => Math.min(MAX, Math.max(MIN, n));

/** Controlled when a value is passed, its own state otherwise. */
function useControlled<T>(value: T | undefined, initial: T, onChange?: (next: T) => void) {
  const [own, setOwn] = useState(initial);
  const set = (next: T) => { setOwn(next); onChange?.(next); };
  return [value === undefined ? own : value, set] as const;
}

const Tile = ({ workspace }: { workspace?: SidebarWorkspace }) => <span className={styles.tile} aria-hidden="true">{workspace?.logo ?? workspace?.name.trim()[0]?.toUpperCase()}</span>;

export function WorkspaceSidebar({
  sections, value: valueProp, defaultValue, onValueChange, workspaces, workspace: workspaceProp, defaultWorkspace, onWorkspaceChange, user, userActions = [],
  onSearch, folded: foldedProp, defaultFolded = false, onFoldedChange, defaultWidth = 256, onWidthChange, fill = false, shortcut = true, children, className, style, ...rest
}: WorkspaceSidebarProps) {
  const reduced = useReducedMotion();
  const id = useId();
  const [value, setValue] = useControlled(valueProp, defaultValue ?? sections[0]?.items[0]?.id ?? "", onValueChange);
  const [workspaceId, setWorkspace] = useControlled(workspaceProp, defaultWorkspace ?? workspaces[0]?.id ?? "", onWorkspaceChange);
  const [foldedState, setFolded] = useControlled(foldedProp, defaultFolded, onFoldedChange);
  const folded = foldedState && !fill;
  const [width, setWidth] = useState(clamp(defaultWidth));
  const [dragging, setDragging] = useState(false);
  const holdsCurrent = (item: SidebarItem) => item.items?.some((i) => i.id === value) ?? false;
  const [open, setOpen] = useState<string[]>(() => sections.flatMap((s) => s.items).filter(holdsCurrent).map((i) => i.id));
  const list = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const edge = useRef<{ x: number; width: number; moved: boolean; folded: boolean; line: number; at: number } | null>(null);
  const current = workspaces.find((w) => w.id === workspaceId) ?? workspaces[0];

  // One highlight for the whole list. It glides when the page changes, and simply stays with its row when rows around it open or close.
  useLayoutEffect(() => {
    const box = list.current, span = mark.current;
    if (!box || !span) return;
    const place = (glide: boolean) => {
      const row = box.querySelector<HTMLElement>("[data-current]");
      span.dataset.glide = String(glide && span.dataset.ready === "true");
      span.style.opacity = row ? "1" : "0";
      if (!row) return;
      span.style.height = `${row.offsetHeight}px`;
      span.style.transform = `translateY(${row.getBoundingClientRect().top - box.getBoundingClientRect().top}px)`;
      span.dataset.ready = "true";
    };
    place(true);
    let first = true;
    const observer = new ResizeObserver(() => { if (!first) place(false); first = false; });
    observer.observe(box);
    return () => observer.disconnect();
  }, [value, folded, open, sections]);

  const toggle = useRef(() => {});
  useEffect(() => { toggle.current = () => setFolded(!foldedState); });
  useEffect(() => {
    if (!shortcut || fill) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "b" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.defaultPrevented) return;
      // bold, in anything that can be written in
      if ((e.target as HTMLElement).closest?.("input, textarea, [contenteditable]:not([contenteditable=false])")) return;
      e.preventDefault();
      toggle.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shortcut, fill]);

  const resize = (next: number) => { setWidth(clamp(next)); onWidthChange?.(clamp(next)); };

  function edgeDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    edge.current = { x: e.clientX, width: folded ? RAIL : width, moved: false, folded, line: folded ? RAIL + PAST : MIN - PAST, at: width };
  }
  function edgeMove(e: ReactPointerEvent<HTMLDivElement>) {
    const from = edge.current;
    if (!from) return;
    const by = (e.clientX - from.x) * (getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1);
    if (!from.moved && Math.abs(by) < 4) return;
    from.moved = true;
    setDragging(true);
    const next = from.width + by;
    // One line decides, set by where the pull began: just past the narrowest, or just off the icons. It takes a few pixels more to
    // cross back, so a hand resting on the line does not make it flicker.
    const fold = next < from.line + (from.folded ? 4 : -4);
    if (fold !== from.folded) { from.folded = fold; setFolded(fold); }
    if (!fold) { from.at = clamp(next); setWidth(from.at); }
  }
  function edgeUp() {
    const from = edge.current;
    edge.current = null;
    setDragging(false);
    if (!from) return;
    if (!from.moved) setFolded(!folded);
    else if (!from.folded) onWidthChange?.(from.at);
  }
  function edgeKey(e: ReactKeyboardEvent) {
    const step = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
    if (e.key === "Enter" || e.key === " ") setFolded(!folded);
    else if (e.key === "Home") setFolded(true);
    else if (e.key === "End") { setFolded(false); resize(MAX); }
    else if (step && folded) { if (step > 0) setFolded(false); }
    else if (step && width + step < MIN) setFolded(true);
    else if (step) resize(width + step);
    else return;
    e.preventDefault();
  }

  // Up and Down walk the rows, as in a file list. Tab still works.
  function rowKeys(e: ReactKeyboardEvent<HTMLDivElement>) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    const rows = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-row]")];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    e.preventDefault();
    rows[Math.min(rows.length - 1, Math.max(0, at + step))]?.focus();
  }

  const press = (item: SidebarItem) => {
    if (!item.items?.length) return setValue(item.id);
    if (folded) { setFolded(false); setOpen((o) => [...new Set([...o, item.id])]); return; }
    setOpen((o) => (o.includes(item.id) ? o.filter((i) => i !== item.id) : [...o, item.id]));
  };

  const row = (item: SidebarItem, child = false) => {
    const group = Boolean(item.items?.length), isOpen = group && open.includes(item.id) && !folded;
    const isCurrent = item.id === value || (group && !isOpen && holdsCurrent(item));
    const count = item.count ?? (group && !isOpen ? item.items!.reduce((n, i) => n + (i.count ?? 0), 0) : 0);
    const inner = <>
      <span className={styles.icon} aria-hidden="true">{item.icon ?? (!child && item.label[0])}{count > 0 && <i className={styles.dot} />}</span>
      <span className={styles.label}>{item.label}</span>
      {count > 0 && <span className={styles.count}>{count > 99 ? "99+" : count}<span className={styles.srOnly}> new</span></span>}
      {group && <ChevronRight className={styles.chevron} size={14} strokeWidth={1.75} aria-hidden="true" />}
    </>;
    const props = {
      className: styles.row, "data-row": "", "data-child": child || undefined, "data-current": isCurrent || undefined,
      "aria-current": item.id === value ? ("page" as const) : undefined,
      ...(group && { "aria-expanded": isOpen, "aria-controls": `${id}-${item.id}` }),
    };
    return (
      <Tip.Root key={item.id} {...(folded ? {} : { open: false })}>
        <Tip.Trigger asChild>
          {item.href && !group
            ? <CurveLink {...props} href={item.href} onClick={(e: ReactMouseEvent) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey)) press(item); }}>{inner}</CurveLink>
            : <button {...props} type="button" onClick={() => press(item)}>{inner}</button>}
        </Tip.Trigger>
        <Tip.Portal><Tip.Content className={styles.tip} side="right" sideOffset={10}>{item.label}{count > 0 && <span>{count}</span>}</Tip.Content></Tip.Portal>
      </Tip.Root>
    );
  };

  return (
    <nav aria-label="Main" {...rest} className={[styles.root, className].filter(Boolean).join(" ")} data-folded={folded || undefined} data-dragging={dragging || undefined} data-fill={fill || undefined}
      style={{ ...style, ...(!fill && { width: folded ? RAIL : width }) }}>
      <Tip.Provider delayDuration={150} skipDelayDuration={300}>
        <div className={styles.top}>
          <Menu.Root>
            <Menu.Trigger className={styles.workspace} aria-label={`Workspace: ${current?.name}. Change workspace`}>
              <Tile workspace={current} />
              <span className={styles.who}><b>{current?.name}</b>{current?.detail && <small>{current.detail}</small>}</span>
              <ChevronsUpDown className={styles.updown} size={14} strokeWidth={1.75} aria-hidden="true" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content className={styles.menu} align="start" sideOffset={6} collisionPadding={12} loop>
                <Menu.RadioGroup value={current?.id} onValueChange={setWorkspace}>
                  {workspaces.map((w) => (
                    <Menu.RadioItem key={w.id} value={w.id} className={styles.option}>
                      <Tile workspace={w} />
                      <span className={styles.who}><b>{w.name}</b>{w.detail && <small>{w.detail}</small>}</span>
                      <Menu.ItemIndicator className={styles.check}><Check size={16} strokeWidth={2} aria-hidden="true" /></Menu.ItemIndicator>
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
          {onSearch && (
            <Tip.Root {...(folded ? {} : { open: false })}>
              <Tip.Trigger asChild>
                <button type="button" className={styles.search} onClick={onSearch}>
                  <span className={styles.icon} aria-hidden="true"><Search size={16} strokeWidth={1.75} /></span>
                  <span className={styles.label}>Search</span>
                </button>
              </Tip.Trigger>
              <Tip.Portal><Tip.Content className={styles.tip} side="right" sideOffset={10}>Search</Tip.Content></Tip.Portal>
            </Tip.Root>
          )}
        </div>

        <div className={styles.scroll}>
          <div ref={list} className={styles.list} onKeyDown={rowKeys}>
            <span ref={mark} className={styles.mark} aria-hidden="true" />
            {sections.map((section) => (
              <div key={section.id} className={styles.section} role="group" aria-label={section.label}>
                {section.label && <p className={styles.heading} aria-hidden="true"><span>{section.label}</span></p>}
                {section.items.map((item) => (
                  <div key={item.id}>
                    {row(item)}
                    {item.items && (
                      <div id={`${id}-${item.id}`}>
                        <AnimatePresence initial={false}>
                          {open.includes(item.id) && !folded && (
                            <motion.div className={styles.children} initial={reduced ? false : { height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                              exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }} transition={motionTokens.spring.snappy}>
                              {item.items.map((i) => row(i, true))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {children && <div className={styles.extra} inert={folded}>{children}</div>}

        {user && (
          <div className={styles.bottom}>
            <Menu.Root>
              <Menu.Trigger className={styles.workspace} aria-label={`Account: ${user.name}`}>
                <span className={styles.face} aria-hidden="true">{user.avatar ?? user.name.trim().split(/\s+/).slice(0, 2).map((n) => n[0]).join("")}</span>
                <span className={styles.who}><b>{user.name}</b>{user.detail && <small>{user.detail}</small>}</span>
                <ChevronsUpDown className={styles.updown} size={14} strokeWidth={1.75} aria-hidden="true" />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content className={styles.menu} side="top" align="start" sideOffset={6} collisionPadding={12} loop>
                  {userActions.map((a) => (
                    <Menu.Item key={a.label} className={styles.option} data-tone={a.destructive ? "danger" : undefined} onSelect={a.onSelect}>
                      {a.icon && <span className={styles.icon} aria-hidden="true">{a.icon}</span>}{a.label}
                    </Menu.Item>
                  ))}
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
          </div>
        )}
      </Tip.Provider>

      {!fill && (
        <div className={styles.edge} role="separator" tabIndex={0} aria-orientation="vertical" aria-label="Sidebar width" aria-valuemin={RAIL} aria-valuemax={MAX} aria-valuenow={folded ? RAIL : Math.round(width)}
          aria-valuetext={folded ? "Folded" : `${Math.round(width)} pixels`} onPointerDown={edgeDown} onPointerMove={edgeMove} onPointerUp={edgeUp} onPointerCancel={edgeUp} onKeyDown={edgeKey} />
      )}
    </nav>
  );
}

export default WorkspaceSidebar;
