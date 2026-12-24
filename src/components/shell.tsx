import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/actions/auth";
import { personName, type Profile } from "@/lib/crm";
import { NavLinks } from "./nav-links";

/** The admin panel is navy and the user panel is white, so it's clear which one you're in. */
export function Shell({
  panel,
  viewer,
  children,
}: {
  panel: "user" | "admin";
  viewer: Profile;
  children: ReactNode;
}) {
  const dark = panel === "admin";
  const quiet = dark ? "text-blue-200 hover:text-white" : "text-muted hover:text-ink";

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside
        className={`flex flex-col gap-4 p-4 md:sticky md:top-0 md:h-dvh md:gap-8 md:p-5 ${
          dark ? "bg-navy text-white" : "border-b border-line bg-white md:border-r md:border-b-0"
        }`}
      >
        <div className="flex items-center justify-between md:block">
          <Image
            src={dark ? "/logo-horizontal-white-text.png" : "/logo-horizontal-dark-text.png"}
            alt="Meska AI"
            width={137}
            height={24}
            priority
          />
          <p className={`text-sm md:mt-3 ${dark ? "text-blue-200" : "text-muted"}`}>
            {dark ? "Admin panel" : "My CRM"}
          </p>
        </div>
        <NavLinks panel={panel} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm md:mt-auto md:block md:space-y-3">
          <p className="truncate font-medium" dir="auto">
            {personName(viewer)}
          </p>
          {viewer.role === "admin" && (
            <Link href={dark ? "/dashboard" : "/admin"} className={`block ${quiet}`}>
              {dark ? "Go to my CRM" : "Go to admin panel"}
            </Link>
          )}
          <Link href="/account" className={`block ${quiet}`}>
            Change password
          </Link>
          <form action={signOut}>
            <button className={quiet}>Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold text-navy">{title}</h1>
      {children}
    </header>
  );
}
