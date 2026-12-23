"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";

import { getIdentityColor } from "@/lib/identity-color";
import { cn } from "@/lib/utils";
import type { PublicUser } from "@/schemas/user";

type UserAvatarProps = {
  user: PublicUser;
  className?: string;
  children?: ReactNode;
};

/** Decorative: the person's name is always shown or announced next to it. */
export function UserAvatar({ user, className, children }: UserAvatarProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  return (
    <span aria-hidden className={cn("relative flex size-8 shrink-0 select-none rounded-full", className)}>
      {user.image && user.image !== failedImage ? (
        <Image
          src={user.image}
          alt=""
          width={64}
          height={64}
          onError={() => setFailedImage(user.image)}
          className="size-full rounded-full object-cover"
        />
      ) : (
        <span
          className={cn(
            "flex size-full items-center justify-center rounded-full text-xs font-medium text-white",
            getIdentityColor(user.id)
          )}
        >
          {user.name.charAt(0).toUpperCase()}
        </span>
      )}

      {children}
    </span>
  );
}
