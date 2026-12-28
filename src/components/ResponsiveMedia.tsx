import type { ReactNode } from "react";
import { MediaGroup, useMediaEntry } from "../lib/mediaRegistry";

interface ResponsiveMediaProps {
  group: MediaGroup;
  itemKey: string;
  alt: string;
  /** CSS classes applied to the rendered <img> element when a custom photo exists. */
  imgClassName?: string;
  /** Optional wrapper className for <picture>. */
  pictureClassName?: string;
  /** Default fallback ReactNode (typically existing SVG diagram) when no custom photo is set. */
  fallback?: ReactNode;
  /** Default static image path fallback (used when group === "banner"). */
  fallbackSrc?: string;
  /** Set true only for primary above-the-fold hero images; defaults to lazy loading. */
  eager?: boolean;
}

/**
 * Renders responsive <picture> with mobile (<=639px), tablet (<=1023px), and desktop WebP
 * variants uploaded from the Admin Media Manager, with native lazy loading.
 * Falls back cleanly to existing SVG diagrams or static assets when no custom photo exists.
 */
export function ResponsiveMedia({
  group,
  itemKey,
  alt,
  imgClassName = "w-full h-full object-contain",
  pictureClassName = "block w-full h-full",
  fallback,
  fallbackSrc,
  eager = false,
}: ResponsiveMediaProps) {
  const entry = useMediaEntry(group, itemKey);

  if (!entry) {
    if (fallbackSrc) {
      return (
        <img
          src={fallbackSrc}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className={imgClassName}
        />
      );
    }
    return <>{fallback ?? null}</>;
  }

  return (
    <picture className={pictureClassName}>
      <source media="(max-width: 639px)" srcSet={entry.mobile} type={entry.mimeType} />
      <source media="(max-width: 1023px)" srcSet={entry.tablet} type={entry.mimeType} />
      <img
        src={entry.desktop}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className={imgClassName}
      />
    </picture>
  );
}
