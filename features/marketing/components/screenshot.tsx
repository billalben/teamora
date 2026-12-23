import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/utils";

type ScreenshotProps = {
  light: StaticImageData;
  dark: StaticImageData;
  alt: string;
  sizes: string;
  /** For the image visitors see first. */
  isPriority?: boolean;
  className?: string;
};

/** Shows the app in the visitor's theme. Both images are lazy, so the hidden one is never downloaded. */
export function Screenshot({ light, dark, alt, sizes, isPriority, className }: ScreenshotProps) {
  const shared = { sizes, quality: 85, fetchPriority: isPriority ? ("high" as const) : undefined };

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-card shadow-xl", className)}>
      <Image {...shared} src={light} alt={alt} className="h-auto w-full dark:hidden" />
      <Image {...shared} src={dark} alt={alt} className="hidden h-auto w-full dark:block" />
    </div>
  );
}
