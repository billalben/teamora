import Image from "next/image";
import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex w-fit items-center gap-2 font-bold">
      <Image src="/logo.svg" alt="" width={32} height={32} unoptimized loading="eager" />
      <span>
        Team<span className="text-primary">ora</span>
      </span>
    </Link>
  );
}
