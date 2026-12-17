import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
      <p className="text-[40px] font-semibold text-fg-subtle">404</p>
      <p className="text-fg-muted">This page doesn&apos;t exist.</p>
      <Link href="/team/ENG" className="rounded-md bg-accent px-3 py-1.5 text-[13px] font-medium text-white hover:bg-accent-hover">
        Back to issues
      </Link>
    </div>
  );
}
