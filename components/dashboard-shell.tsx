import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

export function DashboardShell({
  title,
  nav,
  children,
}: {
  title: string;
  nav?: { href: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      {nav && (
        <nav className="flex flex-wrap gap-2">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="btn-ghost">
              {item.label}
            </Link>
          ))}
        </nav>
      )}
      {children}
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="card">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}
