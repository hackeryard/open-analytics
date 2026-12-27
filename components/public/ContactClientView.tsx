"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Mail,
  Send,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Clock,
  Building2,
  MessageSquare,
  ChevronRight,
  ArrowUpRight,
  FileText,
  RefreshCw,
} from "lucide-react";

type TopicOption =
  | "general"
  | "enterprise"
  | "support"
  | "billing"
  | "security"
  | "partnership";

const TOPIC_OPTIONS: Array<{ value: TopicOption; label: string }> = [
  { value: "general", label: "General Inquiry" },
  { value: "enterprise", label: "Enterprise & Custom Plans" },
  { value: "support", label: "Technical Support" },
  { value: "billing", label: "Billing & Refund Assistance" },
  { value: "security", label: "Privacy, Legal & Compliance" },
  { value: "partnership", label: "Partnerships" },
];

export default function ContactClientView() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [topic, setTopic] = useState<TopicOption>("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  // Honeypot anti-bot field (kept visually hidden from real users)
  const [website, setWebsite] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<{
    id: string;
    email: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (name.trim().length < 2) {
      setErrorMsg("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (subject.trim().length < 3) {
      setErrorMsg("Please provide a brief subject line (at least 3 characters).");
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg("Please provide at least 10 characters in your message.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          company: company.trim(),
          topic,
          subject: subject.trim(),
          message: message.trim(),
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Unable to submit your inquiry.");
      }

      setSubmittedRef({
        id: data.id || "recorded",
        email: email.trim(),
      });
      setName("");
      setEmail("");
      setCompany("");
      setTopic("general");
      setSubject("");
      setMessage("");
    } catch (err: any) {
      setErrorMsg(err.message || "Submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090a0f] text-zinc-100">
      {/* Header */}
      <section className="border-b border-white/[0.08] bg-[#0e0f15]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-5">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-zinc-400"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
            <span className="text-zinc-200 font-medium">Contact Us</span>
          </nav>

          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111218] border border-white/[0.08] text-[11px] font-mono text-zinc-300 uppercase tracking-wider">
              <MessageSquare className="w-3.5 h-3.5 text-zinc-400" />
              <span>Support, Sales &amp; Compliance</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-white">
              Contact Open Analytics
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Reach our engineering, Enterprise licensing, billing, and privacy compliance teams directly. Every inquiry submitted below is logged cleanly in our support queue.
            </p>
          </div>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Direct Channels & Policies */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                <Mail className="w-4 h-4 text-zinc-400" />
                <span>Direct Email Channels</span>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-lg bg-[#090a0f] border border-white/[0.08] space-y-1">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                    Support, Sales &amp; Billing
                  </div>
                  <a
                    href="mailto:contact@openanalytics.org.in"
                    className="inline-flex items-center gap-1.5 font-mono text-white hover:underline"
                  >
                    <span>contact@openanalytics.org.in</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
                  </a>
                  <p className="text-zinc-400">
                    Workspace onboarding, Razorpay invoices, refund requests, and Enterprise quotes.
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-[#090a0f] border border-white/[0.08] space-y-1">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
                    Security &amp; Vulnerability Disclosure
                  </div>
                  <a
                    href="mailto:security@openanalytics.org.in"
                    className="inline-flex items-center gap-1.5 font-mono text-white hover:underline"
                  >
                    <span>security@openanalytics.org.in</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
                  </a>
                  <p className="text-zinc-400">
                    Responsible vulnerability reports and coordinated disclosure advisories.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                <Clock className="w-4 h-4 text-zinc-400" />
                <span>Response Standards</span>
              </div>
              <div className="space-y-2.5 text-xs text-zinc-300">
                <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                  <span className="text-zinc-400">Billing &amp; Support Inquiries</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    Within 24h
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                  <span className="text-zinc-400">Enterprise Architecture</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    1 Business Day
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-zinc-400">Security Advisories</span>
                  <span className="font-mono tabular-nums text-white font-semibold">
                    48h Acknowledgment
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                <ShieldCheck className="w-4 h-4 text-zinc-400" />
                <span>Policies &amp; Documentation</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <Link
                  href="/terms"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-zinc-300 hover:text-white hover:border-white/[0.16] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Terms &amp; Conditions</span>
                </Link>
                <Link
                  href="/privacy-policy"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-zinc-300 hover:text-white hover:border-white/[0.16] transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Privacy Policy</span>
                </Link>
                <Link
                  href="/refund-policy"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-zinc-300 hover:text-white hover:border-white/[0.16] transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Refund Policy</span>
                </Link>
                <Link
                  href="/faq"
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-zinc-300 hover:text-white hover:border-white/[0.16] transition-colors"
                >
                  <Building2 className="w-3.5 h-3.5 text-zinc-400" />
                  <span>FAQ Center</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Contact Form */}
          <div className="lg:col-span-7">
            <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="space-y-1 border-b border-white/[0.06] pb-4">
                <h2 className="text-lg sm:text-xl font-semibold text-white">
                  Send a Direct Message
                </h2>
                <p className="text-xs text-zinc-400">
                  Fill out the form below and our team will follow up at the email address you provide.
                </p>
              </div>

              {submittedRef ? (
                <div className="py-8 text-center space-y-5">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center mx-auto text-emerald-400">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h3 className="text-base font-semibold text-white">
                      Inquiry Received
                    </h3>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      We have logged your message and routed it to our team. We will reply to{" "}
                      <span className="font-mono text-zinc-200">
                        {submittedRef.email}
                      </span>{" "}
                      shortly.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#090a0f] border border-white/[0.08] text-[11px] font-mono text-zinc-300">
                    <span>Reference ID:</span>
                    <span className="text-white">{submittedRef.id}</span>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => setSubmittedRef(null)}
                      className="px-4 py-2 rounded-lg bg-white text-zinc-950 text-xs font-semibold hover:bg-zinc-200 transition-colors cursor-pointer"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                  {errorMsg && (
                    <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {/* Hidden Honeypot */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-name"
                        className="block text-[11px] font-medium text-zinc-300"
                      >
                        Full Name <span className="text-red-400">*</span>
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        maxLength={120}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Jane Doe"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-email"
                        className="block text-[11px] font-medium text-zinc-300"
                      >
                        Work or Account Email <span className="text-red-400">*</span>
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        maxLength={180}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-company"
                        className="block text-[11px] font-medium text-zinc-300"
                      >
                        Company / Website (Optional)
                      </label>
                      <input
                        id="contact-company"
                        type="text"
                        maxLength={140}
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Acme Corp / acme.io"
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-topic"
                        className="block text-[11px] font-medium text-zinc-300"
                      >
                        Inquiry Topic
                      </label>
                      <select
                        id="contact-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value as TopicOption)}
                        className="w-full px-3.5 py-2.5 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white focus:outline-none focus:border-white/25"
                      >
                        {TOPIC_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-subject"
                      className="block text-[11px] font-medium text-zinc-300"
                    >
                      Subject <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      maxLength={200}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="How can we help?"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-message"
                      className="block text-[11px] font-medium text-zinc-300"
                    >
                      Message <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={6}
                      maxLength={4000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share your workspace ID, question, event volume requirements, or billing details..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25 resize-y"
                    />
                    <div className="text-right text-[11px] font-mono tabular-nums text-zinc-500">
                      {message.length} / 4000
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-[11px] text-zinc-500">
                      Protected under our{" "}
                      <Link
                        href="/privacy-policy"
                        className="text-zinc-300 hover:text-white underline underline-offset-2"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white text-zinc-950 font-semibold hover:bg-zinc-200 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{submitting ? "Submitting..." : "Submit Inquiry"}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
