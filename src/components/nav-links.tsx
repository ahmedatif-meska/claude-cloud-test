"use client";

import { Handshake, LayoutDashboard, UserRoundPlus, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLinks({ panel }: { panel: "user" | "admin" }) {
  const pathname = usePathname();
  const base = panel === "admin" ? "/admin" : "";
  const links = [
    { href: panel === "admin" ? "/admin" : "/dashboard", label: "Overview", Icon: LayoutDashboard },
    { href: `${base}/leads`, label: "Leads", Icon: UserRoundPlus },
    { href: `${base}/deals`, label: "Deals", Icon: Handshake },
    ...(panel === "admin" ? [{ href: "/admin/users", label: "Users", Icon: Users }] : []),
  ];
  const dark = panel === "admin";

  return (
    <nav aria-label="Main" className="flex gap-1 overflow-x-auto md:flex-col">
      {links.map(({ href, label, Icon }) => {
        const active = pathname === href;
        const tone = dark
          ? active
            ? "bg-white/12 text-white"
            : "text-blue-100 hover:bg-white/8"
          : active
            ? "bg-ice-strong text-brand-dark"
            : "text-ink hover:bg-ice";
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${tone}`}
          >
            <Icon size={18} aria-hidden className="hidden sm:block" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
