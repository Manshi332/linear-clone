"use client";
import { actions, dismissToast, useUI } from "@/lib/store";
import { Icon } from "./icons";
import { cx } from "./ui";

export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-16 right-4 z-[60] md:bottom-4 flex w-[calc(100%-2rem)] max-w-[360px] flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : "status"}
          className={cx(
            "anim-toast pointer-events-auto flex items-center gap-3 rounded-lg border border-line-strong bg-surface-2 px-3.5 py-2.5 text-[13px] shadow-pop",
          )}
        >
          <span
            className={cx(
              "h-1.5 w-1.5 shrink-0 rounded-full",
              t.tone === "error" ? "bg-danger" : t.tone === "success" ? "bg-success" : "bg-accent",
            )}
          />
          <span className="flex-1 text-fg">{t.text}</span>
          {t.undo && (
            <button
              onClick={() => {
                dismissToast(t.id);
                actions.undo();
              }}
              className="rounded px-1.5 py-0.5 text-[12px] font-medium text-accent hover:bg-accent-soft"
            >
              Undo
            </button>
          )}
          <button aria-label="Dismiss" onClick={() => dismissToast(t.id)} className="text-fg-subtle hover:text-fg">
            <Icon.Close size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
