import React from "react";
import Link from "next/link";
import {
  FileText,
  ShieldCheck,
  RefreshCw,
  Lock,
  Scale,
  Mail,
  ChevronRight,
  Calendar,
  ArrowUpRight,
} from "lucide-react";

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  note?: string;
}

export interface LegalDocumentProps {
  activePath: "/terms" | "/privacy-policy" | "/refund-policy";
  badgeLabel: string;
  title: string;
  subtitle: string;
  effectiveDate: string;
  lastUpdated: string;
  summaryPoints: Array<{ label: string; value: string }>;
  sections: LegalSection[];
}

const LEGAL_NAV_ITEMS = [
  {
    href: "/terms",
    label: "Terms & Conditions",
    icon: FileText,
  },
  {
    href: "/privacy-policy",
    label: "Privacy Policy",
    icon: ShieldCheck,
  },
  {
    href: "/refund-policy",
    label: "Cancellation & Refund Policy",
    icon: RefreshCw,
  },
  {
    href: "/privacy",
    label: "Privacy Architecture",
    icon: Lock,
  },
  {
    href: "/security",
    label: "Security Standards",
    icon: Scale,
  },
] as const;

export default function LegalDocumentLayout({
  activePath,
  badgeLabel,
  title,
  subtitle,
  effectiveDate,
  lastUpdated,
  summaryPoints,
  sections,
}: LegalDocumentProps) {
  return (
    <div className="min-h-screen bg-[#090a0f] text-zinc-100">
      {/* Hero Header */}
      <section className="border-b border-white/[0.08] bg-[#0e0f15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-6">
          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-zinc-400"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            <span className="text-zinc-500">Legal</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            <span className="text-zinc-200 font-medium">{title}</span>
          </nav>

          {/* Policy Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {LEGAL_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === activePath;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    isActive
                      ? "bg-white text-zinc-950 border-white"
                      : "bg-[#111218] text-zinc-300 border-white/[0.08] hover:text-white hover:border-white/[0.16]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111218] border border-white/[0.08] text-[11px] font-mono text-zinc-300 uppercase tracking-wider">
              <span>{badgeLabel}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              {subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 font-mono">
            <div className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
              <span>Effective: {effectiveDate}</span>
            </div>
            <span className="text-zinc-600">|</span>
            <div>Last Updated: {lastUpdated}</div>
            <span className="text-zinc-600">|</span>
            <div>Jurisdiction: India / Global SaaS</div>
          </div>

          {/* At-a-Glance Summary Strip */}
          {summaryPoints.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {summaryPoints.map((pt) => (
                <div
                  key={pt.label}
                  className="bg-[#111218] border border-white/[0.08] rounded-xl p-4 space-y-1"
                >
                  <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    {pt.label}
                  </div>
                  <div className="text-xs sm:text-sm font-medium text-white">
                    {pt.value}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Content + Sticky Table of Contents */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Sticky TOC */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-5 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Table of Contents
              </div>
              <nav aria-label="Document sections" className="space-y-1.5">
                {sections.map((section, idx) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="flex items-start gap-2.5 py-1.5 px-2.5 rounded-lg text-xs text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors"
                  >
                    <span className="font-mono text-zinc-500 shrink-0">
                      {String(idx + 1).padStart(2, "0")}.
                    </span>
                    <span className="leading-snug">{section.title}</span>
                  </a>
                ))}
              </nav>
            </div>

            <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Mail className="w-4 h-4 text-zinc-400" />
                <span>Legal &amp; Billing Inquiries</span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                For formal notices, billing disputes, DPA requests, or data access inquiries, reach our team directly.
              </p>
              <a
                href="mailto:contact@openanalytics.org.in"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-white hover:underline"
              >
                <span>contact@openanalytics.org.in</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
              </a>
            </div>
          </aside>

          {/* Sections */}
          <div className="lg:col-span-8 space-y-6">
            {sections.map((section, idx) => (
              <article
                key={section.id}
                id={section.id}
                className="scroll-mt-24 bg-[#111218] border border-white/[0.08] rounded-xl p-6 sm:p-8 space-y-4"
              >
                <div className="flex items-center gap-3 border-b border-white/[0.06] pb-3">
                  <span className="px-2 py-0.5 rounded bg-[#181922] border border-white/[0.08] font-mono text-xs text-zinc-300 tabular-nums">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight">
                    {section.title}
                  </h2>
                </div>

                <div className="space-y-3 text-sm text-zinc-300 leading-relaxed">
                  {section.paragraphs.map((paragraph, pIdx) => (
                    <p key={pIdx}>{paragraph}</p>
                  ))}
                </div>

                {section.bullets && section.bullets.length > 0 && (
                  <ul className="space-y-2 pt-1 text-sm text-zinc-300">
                    {section.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 mt-2 shrink-0" />
                        <span className="leading-relaxed">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {section.note && (
                  <div className="p-4 rounded-lg bg-[#0e0f15] border border-white/[0.08] text-xs text-zinc-300 leading-relaxed">
                    {section.note}
                  </div>
                )}
              </article>
            ))}

            {/* Bottom Contact & Navigation Card */}
            <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-white">
                  Need help with billing, compliance, or account requests?
                </h3>
                <p className="text-xs text-zinc-400">
                  Contact{" "}
                  <a
                    href="mailto:contact@openanalytics.org.in"
                    className="text-zinc-200 hover:text-white underline underline-offset-2 font-mono"
                  >
                    contact@openanalytics.org.in
                  </a>{" "}
                  or review our transparent pricing tiers.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  href="/pricing"
                  className="px-4 py-2 rounded-lg bg-[#181922] border border-white/[0.08] text-xs font-medium text-zinc-200 hover:text-white hover:border-white/[0.16] transition-colors"
                >
                  View Pricing
                </Link>
                <Link
                  href="/contact"
                  className="px-4 py-2 rounded-lg bg-white text-zinc-950 text-xs font-semibold hover:bg-zinc-200 transition-colors"
                >
                  Contact Support
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
