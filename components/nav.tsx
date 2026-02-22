import Link from "next/link";

const items = [
  { href: "/", label: "Workspace" },
  { href: "/execute", label: "Execute" },
  { href: "/chat", label: "Chat" },
  { href: "/ingest", label: "Ingest" },
  { href: "/ingest/wizard", label: "Ingest Wizard" },
  { href: "/ingestion", label: "Ingestion Runs" },
  { href: "/evidence", label: "Evidence" },
  { href: "/ops", label: "Ops" },
];

export function Nav() {
  return (
    <nav className="flex flex-wrap gap-2">
      {items.map(i => (
        <Link key={i.href} href={i.href} className="rounded-xl px-3 py-2 text-sm hover:bg-gray-100">
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
