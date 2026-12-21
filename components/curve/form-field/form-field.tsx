"use client";
import { Children, cloneElement, isValidElement, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { motionTokens } from "@/components/curve/motion-tokens";
import styles from "./form-field.module.css";

/** Props FormField hands to its control. Spread them on the element that should carry them. */
export interface FormFieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
}

export interface FormFieldProps {
  label: ReactNode;
  /** One control, wired and styled automatically, or a function that places the control props itself. */
  children: ReactElement | ((control: FormFieldControlProps) => ReactNode);
  hint?: ReactNode;
  /** Validation message. Any truthy value marks the control invalid. */
  error?: ReactNode;
  /** Positive confirmation, shown with a check; ignored while there is an error. */
  success?: ReactNode;
  /** aria-required and a quiet Required marker (not the native attribute). */
  required?: boolean;
  /** A quiet Optional marker instead. */
  optional?: boolean;
  /** Shows a soft count such as 42/160; past it the field turns invalid. */
  maxLength?: number;
  /** Current length, when the field cannot read it from input events. */
  count?: number;
  id?: string;
  className?: string;
}

type Readable = { value?: unknown; defaultValue?: unknown; id?: string };

/** Wraps one control with a label, a marker, a hint, a count and a validation message that swap in place. */
export function FormField({ label, children, hint, error, success, required, optional, maxLength, count, id, className }: FormFieldProps) {
  const auto = useId();
  const child = typeof children === "function" ? null : (Children.only(children) as ReactElement<Readable>);
  const controlId = id ?? child?.props.id ?? `field-${auto.replace(/:/g, "")}`;
  const messageId = `${controlId}-message`;
  const initial = String(child?.props.value ?? child?.props.defaultValue ?? "").length;
  const [typed, setTyped] = useState(initial);
  const length = count ?? (child && typeof child.props.value === "string" ? child.props.value.length : typed);
  const over = maxLength != null && length > maxLength;
  const tone = error ? "error" : over ? "error" : success ? "success" : hint ? "hint" : null;
  const message = error || (over ? `${length - maxLength!} over the ${maxLength} character limit` : null) || success || hint;
  const invalid = !!error || over;
  const control: FormFieldControlProps = {
    id: controlId,
    "aria-describedby": message ? messageId : undefined,
    "aria-invalid": invalid || undefined,
    "aria-required": required || undefined,
  };
  const reduced = useReducedMotion();

  // The message line keeps its height for one line; a wrapping message opens its extra line on a spring.
  const stack = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = stack.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const near = maxLength != null && !over && length >= maxLength * 0.9;
  return (
    <div className={[styles.field, className].filter(Boolean).join(" ")}>
      <label className={styles.label} htmlFor={controlId}>
        {label}
        {required ? <span className={styles.marker} aria-hidden="true">Required</span> : optional ? <span className={styles.marker}>Optional</span> : null}
      </label>
      <div className={styles.control} onInput={count == null ? (e) => setTyped(((e.target as HTMLInputElement).value ?? "").length) : undefined}>
        {typeof children === "function" ? children(control) : isValidElement(child) ? cloneElement(child, control as Readable) : null}
      </div>
      <div className={styles.footer}>
        <motion.div className={styles.messageSlot} animate={{ height }} transition={reduced ? { duration: 0 } : motionTokens.spring.smooth} initial={false}>
          <div ref={stack} className={styles.messageStack} aria-live="polite">
            <AnimatePresence initial={false} mode="popLayout">
              {message && tone ? (
                <motion.p
                  key={`${tone}:${typeof message === "string" ? message : ""}`}
                  id={messageId}
                  className={styles.message}
                  data-tone={tone}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 4, filter: `blur(${motionTokens.blur.subtle}px)` }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, filter: `blur(${motionTokens.blur.subtle}px)` }}
                  transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
                >
                  {tone === "error" ? <CircleAlert size={14} aria-hidden="true" /> : tone === "success" ? <CircleCheck size={14} aria-hidden="true" /> : null}
                  <span>{message}</span>
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>
        </motion.div>
        {maxLength != null && (
          <span className={styles.count} data-state={over ? "over" : near ? "near" : undefined} aria-live="polite">
            <span className={styles.countValue}>{length}</span>
            <span className={styles.countMax}>/{maxLength}</span>
          </span>
        )}
      </div>
    </div>
  );
}

export default FormField;
