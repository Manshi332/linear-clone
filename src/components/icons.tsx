import { STATUS_BY_ID } from "@/lib/constants";
import type { Priority, StatusId, User } from "@/lib/types";

type P = { className?: string; size?: number };

/** Workflow status icon: a ring that fills up as work progresses. */
export function StatusIcon({ status, size = 14 }: { status: StatusId; size?: number }) {
  const color = STATUS_BY_ID[status].color;
  const r = 6;
  const c = 2 * Math.PI * 3;
  const fill = status === "in_progress" ? 0.5 : status === "in_review" ? 0.75 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-label={STATUS_BY_ID[status].name} role="img" className="shrink-0">
      {status === "backlog" ? (
        <circle cx="7" cy="7" r={r} stroke={color} strokeWidth="1.5" strokeDasharray="1.6 1.6" />
      ) : status === "done" ? (
        <>
          <circle cx="7" cy="7" r="6.5" fill={color} />
          <path d="M4.3 7.2l1.8 1.8 3.6-3.8" stroke="var(--bg)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : status === "canceled" ? (
        <>
          <circle cx="7" cy="7" r="6.5" fill={color} />
          <path d="M4.8 4.8l4.4 4.4M9.2 4.8l-4.4 4.4" stroke="var(--bg)" strokeWidth="1.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="7" cy="7" r={r} stroke={color} strokeWidth="1.5" />
          {fill > 0 && (
            <circle
              cx="7"
              cy="7"
              r="3"
              fill="none"
              stroke={color}
              strokeWidth="6"
              strokeDasharray={`${c * fill} ${c}`}
              transform="rotate(-90 7 7)"
            />
          )}
        </>
      )}
    </svg>
  );
}

/** Priority icon: signal bars, an alert square for urgent, dashes for none. */
export function PriorityIcon({ priority, size = 14 }: { priority: Priority; size?: number }) {
  const label = ["No priority", "Urgent", "High", "Medium", "Low"][priority];
  if (priority === 1) {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" role="img" aria-label={label} className="shrink-0">
        <rect x="1" y="1" width="12" height="12" rx="3" fill="var(--warning)" />
        <rect x="6.25" y="3.5" width="1.5" height="4.5" rx="0.75" fill="var(--bg)" />
        <circle cx="7" cy="10" r="0.9" fill="var(--bg)" />
      </svg>
    );
  }
  if (priority === 0) {
    return (
      <svg width={size} height={size} viewBox="0 0 14 14" role="img" aria-label={label} className="shrink-0">
        {[2, 6, 10].map((x) => (
          <rect key={x} x={x} y="6.25" width="2" height="1.5" rx="0.5" fill="var(--fg-subtle)" />
        ))}
      </svg>
    );
  }
  const active = priority === 2 ? 3 : priority === 3 ? 2 : 1;
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" role="img" aria-label={label} className="shrink-0">
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={1.5 + i * 4}
          y={9 - i * 3}
          width="3"
          height={3 + i * 3}
          rx="1"
          fill={i < active ? "var(--fg-muted)" : "var(--line-strong)"}
        />
      ))}
    </svg>
  );
}

export function Avatar({ user, size = 18 }: { user: User | null | undefined; size?: number }) {
  if (!user) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-fg-subtle text-fg-subtle"
        style={{ width: size, height: size }}
        aria-label="Unassigned"
        role="img"
      >
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 12 12" fill="currentColor">
          <circle cx="6" cy="4" r="2.2" />
          <path d="M1.8 11c.4-2.3 2.2-3.6 4.2-3.6s3.8 1.3 4.2 3.6" />
        </svg>
      </span>
    );
  }
  return (
    <span
      className="inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: user.color, fontSize: size * 0.42 }}
      title={user.name}
      aria-label={user.name}
      role="img"
    >
      {user.initials}
    </span>
  );
}

const base = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: `shrink-0 ${className ?? ""}`,
  "aria-hidden": true,
});

export const Icon = {
  Search: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </svg>
  ),
  Plus: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M8 3v10M3 8h10" />
    </svg>
  ),
  Compose: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M13.5 8.5V13a1 1 0 01-1 1H3a1 1 0 01-1-1V3.5a1 1 0 011-1h4.5" />
      <path d="M11.5 1.8l2.7 2.7L8 10.7l-3.2.5.5-3.2 6.2-6.2z" />
    </svg>
  ),
  Inbox: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M2 9l1.8-5.2A1 1 0 014.7 3h6.6a1 1 0 01.9.8L14 9v3a1 1 0 01-1 1H3a1 1 0 01-1-1V9z" />
      <path d="M2 9h3.5l1 1.5h3l1-1.5H14" />
    </svg>
  ),
  Target: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <circle cx="8" cy="8" r="5.5" />
      <circle cx="8" cy="8" r="2" />
    </svg>
  ),
  Layers: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M8 2L14 5.2 8 8.4 2 5.2 8 2z" />
      <path d="M2 8.2l6 3.2 6-3.2M2 11l6 3.2 6-3.2" />
    </svg>
  ),
  Box: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M2.5 5L8 2l5.5 3v6L8 14l-5.5-3V5z" />
      <path d="M2.5 5L8 8l5.5-3M8 8v6" />
    </svg>
  ),
  List: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M5.5 4h8M5.5 8h8M5.5 12h8" />
      <circle cx="2.5" cy="4" r=".6" fill="currentColor" />
      <circle cx="2.5" cy="8" r=".6" fill="currentColor" />
      <circle cx="2.5" cy="12" r=".6" fill="currentColor" />
    </svg>
  ),
  Board: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <rect x="2" y="2.5" width="3.5" height="11" rx="1" />
      <rect x="6.25" y="2.5" width="3.5" height="7" rx="1" />
      <rect x="10.5" y="2.5" width="3.5" height="9" rx="1" />
    </svg>
  ),
  Filter: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M2.5 4h11M4.5 8h7M6.5 12h3" />
    </svg>
  ),
  Sliders: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M2 4.5h7M12 4.5h2M2 11.5h2M7 11.5h7" />
      <circle cx="10.5" cy="4.5" r="1.5" />
      <circle cx="5.5" cy="11.5" r="1.5" />
    </svg>
  ),
  Chevron: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M6 4l4 4-4 4" />
    </svg>
  ),
  ChevronDown: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M4 6l4 4 4-4" />
    </svg>
  ),
  Close: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  ),
  Check: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M3 8.5l3 3 7-7" />
    </svg>
  ),
  Trash: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M2.5 4.5h11M6 4.5V3a1 1 0 011-1h2a1 1 0 011 1v1.5M4 4.5l.7 8.6a1 1 0 001 .9h4.6a1 1 0 001-.9l.7-8.6" />
    </svg>
  ),
  Calendar: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <rect x="2" y="3" width="12" height="11" rx="2" />
      <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
    </svg>
  ),
  Tag: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M2 2.5h5.5L14 9l-5 5-6.5-6.5V2.5z" />
      <circle cx="5.2" cy="5.7" r="1" fill="currentColor" />
    </svg>
  ),
  User: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <circle cx="8" cy="5.5" r="2.8" />
      <path d="M2.8 14c.6-2.8 2.7-4.3 5.2-4.3s4.6 1.5 5.2 4.3" />
    </svg>
  ),
  Keyboard: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <rect x="1.5" y="3.5" width="13" height="9" rx="1.5" />
      <path d="M4 6.5h.01M6.5 6.5h.01M9 6.5h.01M11.5 6.5h.01M5 9.5h6" />
    </svg>
  ),
  Sun: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" />
    </svg>
  ),
  Moon: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M13.5 9.5A5.5 5.5 0 016.5 2.5a5.5 5.5 0 107 7z" />
    </svg>
  ),
  Menu: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M2.5 4h11M2.5 8h11M2.5 12h11" />
    </svg>
  ),
  Link: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M6.5 9.5a3 3 0 004.2 0l2-2a3 3 0 00-4.2-4.2l-.8.8" />
      <path d="M9.5 6.5a3 3 0 00-4.2 0l-2 2a3 3 0 004.2 4.2l.8-.8" />
    </svg>
  ),
  Undo: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M4.5 6H10a3.5 3.5 0 010 7H6" />
      <path d="M7 3L4 6l3 3" />
    </svg>
  ),
  Reset: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M2.5 8a5.5 5.5 0 109.6-3.7" />
      <path d="M12.5 1.5v3h-3" />
    </svg>
  ),
  Sidebar: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <rect x="2" y="2.5" width="12" height="11" rx="2" />
      <path d="M6 2.5v11" />
    </svg>
  ),
  Arrow: ({ size = 16, className }: P) => (
    <svg {...base(size, className)}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  ),
};

/** Original app mark for this clone (deliberately NOT Linear's logo). */
export function AppMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className="shrink-0">
      <rect width="20" height="20" rx="5" fill="var(--accent)" />
      <path d="M5.5 6.5h9M5.5 10h6M5.5 13.5h3.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
