"use client";
import { useEffect, useRef } from "react";

export type HotkeyMap = Record<string, (e: KeyboardEvent) => void>;

export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

/**
 * Turns a keyboard event into a string like "c", "?", "mod+k", "mod+shift+z", "ArrowDown".
 * "mod" means ⌘ on Mac and Ctrl elsewhere.
 */
export function eventToCombo(e: KeyboardEvent): string {
  const parts: string[] = [];
  const mod = e.metaKey || e.ctrlKey;
  if (mod) parts.push("mod");
  if (e.altKey) parts.push("alt");
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.shiftKey && (mod || e.key.length > 1)) parts.push("shift");
  parts.push(key);
  return parts.join("+");
}

/**
 * Registers global shortcuts while `enabled` is true.
 * Shortcuts are ignored while the user is typing in a field, except ⌘K and keys listed in `allowInInputs`.
 */
export function useHotkeys(map: HotkeyMap, enabled = true, allowInInputs: string[] = []) {
  const ref = useRef(map);
  ref.current = map;

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const combo = eventToCombo(e);
      const handler = ref.current[combo];
      if (!handler) return;
      // While typing, leave keys to the field (so ⌘Z undoes text, ⌘⌫ deletes words).
      // Only ⌘K and keys the caller lists are allowed through.
      if (isTypingTarget(e.target) && combo !== "mod+k" && !allowInInputs.includes(combo)) return;
      e.preventDefault();
      handler(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, allowInInputs.join("|")]);
}

export const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
