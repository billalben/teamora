import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-muted/30 p-6">
      <Link href="/" className="flex items-center gap-2 text-lg font-bold">
        <Image src="/logo.svg" alt="" width={32} height={32} />
        <span>
          Team<span className="text-primary">ora</span>
        </span>
      </Link>

      <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">{children}</div>
    </main>
  );
}
