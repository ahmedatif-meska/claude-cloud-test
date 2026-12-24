import Image from "next/image";
import type { ReactNode } from "react";

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[linear-gradient(150deg,#0B1E3A_0%,#14315E_45%,#1D4ED8_130%)] p-4">
      <div className="w-full max-w-sm">
        <Image
          src="/logo-horizontal-white-text.png"
          alt="Meska AI"
          width={205}
          height={36}
          priority
          className="mx-auto mb-8"
        />
        <div className="rounded-2xl bg-white p-7">
          <h1 className="mb-5 text-xl font-semibold text-navy">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
