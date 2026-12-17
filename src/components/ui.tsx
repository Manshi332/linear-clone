"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cx(
        "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-line-strong bg-surface-2 px-1 text-[11px] font-medium leading-none text-fg-muted",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal: portal, dimmed backdrop, Escape to close, focus trap,
 * and focus returns to whatever was focused before it opened.
 */
export function Modal({
  onClose,
  children,
  className,
  labelledBy,
  align = "top",
}: {
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
  labelledBy?: string;
  align?: "top" | "center";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    // focus first field (or the panel) on open
    const first = el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? el)?.focus();
    return () => {
      if (prev && document.contains(prev)) prev.focus();
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onCloseRef.current();
      return;
    }
    if (e.key === "Tab" && ref.current) {
      const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    // Keep page shortcuts (and parent modals, since portals bubble in React) from reacting
    e.stopPropagation();
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className={cx("anim-fade fixed inset-0 z-50 flex justify-center bg-black/50 px-3", align === "top" ? "items-start pt-[12vh]" : "items-center")}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={cx("anim-pop w-full rounded-xl border border-line-strong bg-surface shadow-pop outline-none", className)}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Button({
  variant = "ghost",
  size = "sm",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" | "danger"; size?: "xs" | "sm" | "md" }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex select-none items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "xs" && "h-6 px-2 text-xs",
        size === "sm" && "h-7 px-2.5 text-[13px]",
        size === "md" && "h-8 px-3 text-[13px]",
        variant === "primary" && "bg-accent text-white hover:bg-accent-hover",
        variant === "ghost" && "text-fg-muted hover:bg-hover hover:text-fg",
        variant === "outline" && "border border-line-strong text-fg-muted hover:bg-hover hover:text-fg",
        variant === "danger" && "text-danger hover:bg-danger/10",
        className,
      )}
    />
  );
}

export function Chip({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex h-7 max-w-full items-center gap-1.5 rounded-md border border-line-strong px-2 text-[12px] text-fg-muted transition-colors hover:bg-hover hover:text-fg",
        className,
      )}
    />
  );
}

export function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-[320px] flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface-2 text-fg-subtle">{icon}</div>
      <h3 className="text-[14px] font-medium text-fg">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-fg-subtle">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Shows ⌘ on Mac and Ctrl elsewhere (decided after mount to avoid hydration mismatch). */
export function ModKey({ className }: { className?: string }) {
  const [mac, setMac] = useState(true);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)), []);
  return <Kbd className={className}>{mac ? "⌘" : "Ctrl"}</Kbd>;
}
