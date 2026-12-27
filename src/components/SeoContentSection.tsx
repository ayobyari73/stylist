import { ChevronDown } from "lucide-react";
import { useState } from "react";
import {
  SEO_FOOTER_GUIDE_LINKS,
  SEO_FOOTER_SHAPE_LINKS,
  SeoRouteConfig,
} from "../data/seoRoutes";

interface SeoContentSectionProps {
  route: SeoRouteConfig;
  onNavigate: (path: string) => void;
}

export function SeoContentSection({ route, onNavigate }: SeoContentSectionProps) {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  if (route.noindex) {
    return null;
  }

  return (
    <section
      aria-label="راهنمای تکمیلی و سوالات متداول"
      className="mt-12 pt-8 border-t border-[#E4E0D8] space-y-10"
    >
      {/* Quiet Editorial Intro matching the active SEO route */}
      <div className="max-w-3xl space-y-2.5">
        <h2 className="text-lg sm:text-xl font-bold text-[#161715] tracking-tight text-balance">
          {route.h1}
        </h2>
        <p className="text-sm text-[#4A4C47] leading-7">
          {route.intro}
        </p>
      </div>

      {/* Interactive FAQ Accordion synchronized verbatim with FAQPage JSON-LD */}
      {route.faq.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#161715]">
            سوالات متداول
          </h3>
          <div className="divide-y divide-[#E4E0D8] border-t border-b border-[#E4E0D8]">
            {route.faq.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full min-h-[48px] py-3.5 flex items-center justify-between gap-4 text-right text-sm font-medium text-[#161715] hover:text-[#0F5C4D] transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#75766F] shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#0F5C4D]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-4 pl-6 text-sm text-[#4A4C47] leading-7 max-w-3xl">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Crawlable Internal Link Directory (Zero-Pill clean footer typography) */}
      <footer className="pt-2 space-y-5 text-xs sm:text-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <nav aria-label="راهنماهای تخصصی رخ‌سنج" className="space-y-2.5">
            <div className="text-xs font-semibold text-[#75766F]">آرشیو راهنماها</div>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1">
              {SEO_FOOTER_GUIDE_LINKS.map((link) => {
                const isActive = route.path === link.href;
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(link.href);
                      }}
                      className={`inline-flex items-center min-h-[34px] transition-colors whitespace-nowrap ${
                        isActive
                          ? "text-[#0F5C4D] font-semibold"
                          : "text-[#4A4C47] hover:text-[#161715] hover:underline"
                      }`}
                    >
                      {link.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          <nav aria-label="راهنمای فرم‌های صورت" className="space-y-2.5">
            <div className="text-xs font-semibold text-[#75766F]">راهنما بر اساس فرم صورت</div>
            <ul className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1">
              {SEO_FOOTER_SHAPE_LINKS.map((link) => {
                const isActive = route.path === link.href;
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(link.href);
                      }}
                      className={`inline-flex items-center min-h-[34px] transition-colors whitespace-nowrap ${
                        isActive
                          ? "text-[#0F5C4D] font-semibold"
                          : "text-[#4A4C47] hover:text-[#161715] hover:underline"
                      }`}
                    >
                      {link.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="pt-4 border-t border-[#E4E0D8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#75766F]">
          <span>رخ‌سنج — آنالیز آنلاین فرم صورت و راهنمای انتخاب عینک، ریش و مو</span>
          <span>اجرا مستقیم در مرورگر بدون نیاز به نصب</span>
        </div>
      </footer>
    </section>
  );
}
