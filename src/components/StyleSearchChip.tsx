import React, { useState } from "react";
import { Check, Copy, Search } from "lucide-react";

export function buildGoogleImagesUrl(query: string): string {
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query.trim())}`;
}

interface StyleSearchChipProps {
  /** Exact concise model keyword to display and copy on single click. */
  term: string;
  /** Optional richer query sent to Google Images (e.g. "Ducktail beard"). */
  query?: string;
  /** Compact size for dense cards/modals. */
  size?: "sm" | "md";
  /** Optional additional className on the wrapper. */
  className?: string;
}

/**
 * Displays a concise model keyword that:
 * - Opens Google Images search when clicking the word itself.
 * - Copies only that concise keyword when clicking the adjacent copy button.
 */
export function StyleSearchChip({
  term,
  query,
  size = "sm",
  className = "",
}: StyleSearchChipProps) {
  const [copied, setCopied] = useState(false);
  const cleanTerm = term.trim();
  if (!cleanTerm) return null;

  const imagesHref = buildGoogleImagesUrl(query?.trim() || cleanTerm);

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(cleanTerm);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored safely
    }
  };

  const textClass =
    size === "md" ? "text-xs px-2.5 py-1 gap-1.5" : "text-[11px] px-2 py-0.5 gap-1";

  return (
    <span
      dir="ltr"
      className={`inline-flex items-center rounded-lg bg-[#F3F1EC] border border-[#E4E0D8] max-w-full overflow-hidden align-middle ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <a
        href={imagesHref}
        target="_blank"
        rel="noopener noreferrer"
        title={`مشاهده عکس «${cleanTerm}» در گوگل`}
        aria-label={`جستجوی عکس ${cleanTerm} در گوگل`}
        className={`inline-flex items-center font-mono font-semibold text-[#0F5C4D] hover:bg-[#E7ECE9] transition-colors truncate ${textClass}`}
      >
        <Search className={size === "md" ? "w-3.5 h-3.5 shrink-0" : "w-3 h-3 shrink-0"} />
        <span className="truncate">{cleanTerm}</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        title={copied ? "کپی شد!" : `کپی نام «${cleanTerm}»`}
        aria-label={`کپی ${cleanTerm}`}
        className={`inline-flex items-center justify-center border-l border-[#E4E0D8] text-[#555650] hover:text-[#161715] hover:bg-[#E8E4DC] transition-colors cursor-pointer shrink-0 ${
          size === "md" ? "w-7 h-7" : "w-6 h-6"
        }`}
      >
        {copied ? (
          <Check className="w-3 h-3 text-[#0F5C4D]" />
        ) : (
          <Copy className="w-3 h-3" />
        )}
      </button>
    </span>
  );
}
