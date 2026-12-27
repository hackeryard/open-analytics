import React from "react";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { constructPageMetadata, generateBreadcrumbSchema } from "@/lib/seo/metadata";
import { BASE_URL } from "@/lib/seo/routes";
import LegalDocumentLayout, { LegalSection } from "@/components/public/LegalDocumentLayout";

export const metadata: Metadata = constructPageMetadata("/terms");

const breadcrumbSchema = generateBreadcrumbSchema("/terms");

const termsWebPageSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${BASE_URL}/terms/#webpage`,
  url: `${BASE_URL}/terms`,
  name: "Terms and Conditions of Service | Open Analytics",
  description:
    "Contractual terms governing access to and use of the Open Analytics Cloud platform, ingestion APIs, and subscription plans.",
  isPartOf: {
    "@type": "WebSite",
    name: "Open Analytics",
    url: BASE_URL,
  },
};

const SECTIONS: LegalSection[] = [
  {
    id: "acceptance",
    title: "Acceptance of Terms",
    paragraphs: [
      "These Terms and Conditions (\"Terms\") constitute a legally binding agreement between you or the organization you represent (\"Customer\", \"you\") and Open Analytics (\"Open Analytics\", \"we\", \"us\"), governing your access to https://openanalytics.org.in, the management console at https://dashboard.openanalytics.org.in, and the telemetry ingestion APIs at https://api.openanalytics.org.in (collectively, the \"Service\").",
      "By creating an account, embedding our tracking script, invoking our REST APIs, or purchasing a paid subscription, you confirm that you have read, understood, and agreed to be bound by these Terms and our Privacy Policy.",
    ],
  },
  {
    id: "service-scope",
    title: "Scope of Service & Accounts",
    paragraphs: [
      "Open Analytics provides privacy-first web analytics, Core Web Vitals Real User Monitoring (RUM), behavioral UX insights, frontend error triage, AI search bot detection, and optional Google Search Console strategy synthesis.",
      "You are responsible for maintaining the confidentiality of your account credentials, API publishable keys, and secret keys. You must provide accurate registration details, keep your account email verified, and promptly notify us at contact@openanalytics.org.in if you suspect unauthorized access.",
    ],
    bullets: [
      "You must be at least 18 years old or have legal authority to bind your company or employer.",
      "Project access is governed by strict role-based access control (owner, admin, editor, member). Account owners are responsible for actions taken by invited team members.",
      "Open-source self-hosted deployments remain subject to the applicable repository open-source license and are operated independently of Open Analytics Cloud SLAs.",
    ],
  },
  {
    id: "plans-and-quotas",
    title: "Subscription Tiers, Event Quotas & Fair Use",
    paragraphs: [
      "Cloud plans are billed per user account with per-project monthly event allowances. Quotas are non-pooled across separate projects unless explicitly specified under a custom Enterprise agreement.",
    ],
    bullets: [
      "Free Starter Plan: Includes 1 website, up to 10,000 monthly events per project, a 30-day historical query window, and up to 2 team members.",
      "Pro Plan: Includes up to 10 websites, selectable monthly event volume tiers (100K, 250K, 500K, 1M, or 2.5M events/month per project), 365-day data retention, and up to 10 team members.",
      "Enterprise Plan: Includes 10 base websites (with optional additional website slots billed per unit), 1,000,000+ monthly events per project, 365-day retention, and priority support.",
    ],
    note: "If a project exceeds its monthly event ceiling or a workspace expires back to Free after a paid cycle lapses, non-compliant projects or overage ingestion may be paused or rate-limited until the plan is upgraded or a single active website is selected.",
  },
  {
    id: "billing-and-payments",
    title: "Billing, Renewals & Taxes",
    paragraphs: [
      "Paid subscriptions are billed in advance on a monthly or annual cycle via our authorized payment partner, Razorpay. By submitting payment details, you authorize us and Razorpay to process charges for the selected tier, billing cadence, and applicable taxes.",
      "All fees are stated exclusive of any applicable GST, VAT, or withholding taxes unless displayed otherwise at checkout. Plan renewals, upgrades, cancellations, and refund eligibility are governed by our Cancellation & Refund Policy at /refund-policy.",
    ],
  },
  {
    id: "acceptable-use",
    title: "Acceptable Use & Prohibited Data",
    paragraphs: [
      "You agree to use Open Analytics solely for lawful web telemetry, performance observability, and first-party product improvement. You must not misuse or intentionally degrade the ingestion infrastructure.",
    ],
    bullets: [
      "Do not transmit sensitive regulated payloads into custom event properties or page metadata, including payment card numbers (PAN/CVV), government IDs, passwords, authentication tokens, or protected health information (PHI).",
      "Do not launch synthetic denial-of-service floods, credential-stuffing traffic, or automated scraping against Open Analytics endpoints.",
      "Do not track domains you do not own or lack authorization to monitor.",
      "Do not attempt to re-identify anonymized visitor hashes, bypass multi-tenant project isolation, or reverse-engineer non-public SaaS infrastructure.",
    ],
  },
  {
    id: "data-ownership",
    title: "Customer Data Ownership & License",
    paragraphs: [
      "You retain 100% ownership and all intellectual property rights in the telemetry data, custom event payloads, error logs, and Search Console metrics stored inside your workspaces.",
      "You grant Open Analytics a limited, worldwide, non-exclusive license solely to host, index, aggregate, display, and retain your workspace telemetry for up to 365 days in order to deliver the Service to you. We never sell, broker, or use your customer telemetry to train third-party advertising models.",
    ],
  },
  {
    id: "third-party-integrations",
    title: "Third-Party Integrations (Google Search Console & Razorpay)",
    paragraphs: [
      "If you connect external services such as Google Search Console (via read-only OAuth 2.0) or process payments via Razorpay, your use of those integrations is also subject to those providers' respective terms and privacy policies. You may revoke Search Console OAuth access at any time from your dashboard or Google Account security settings.",
    ],
  },
  {
    id: "termination",
    title: "Suspension & Termination",
    paragraphs: [
      "You may cancel your subscription or request account deletion at any time. Upon account termination or deletion, active sessions are revoked and associated project data is removed according to our Privacy Policy.",
      "We reserve the right to suspend or terminate accounts that materially breach these Terms, engage in fraudulent payment activity, or threaten platform availability and security.",
    ],
  },
  {
    id: "warranty-and-liability",
    title: "Disclaimers & Limitation of Liability",
    paragraphs: [
      "THE SERVICE IS PROVIDED ON AN \"AS IS\" AND \"AS AVAILABLE\" BASIS WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT.",
      "TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, OPEN ANALYTICS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR LOSS OF PROFITS, REVENUE, OR DATA. OUR AGGREGATE LIABILITY FOR ANY CLAIM ARISING OUT OF THESE TERMS SHALL NOT EXCEED THE TOTAL SUBSCRIPTION FEES PAID BY YOU TO OPEN ANALYTICS IN THE TWELVE (12) MONTHS PRECEDING THE EVENT GIVING RISE TO LIABILITY.",
    ],
  },
  {
    id: "governing-law-and-changes",
    title: "Modifications & Governing Law",
    paragraphs: [
      "We may update these Terms periodically to reflect new platform capabilities, pricing structures, or regulatory obligations. Material updates will be indicated by updating the Last Updated date at the top of this page.",
      "These Terms are governed by the laws of India, without regard to conflict-of-law principles. Any disputes that cannot be resolved amicably through support@openanalytics / contact@openanalytics.org.in shall be subject to the exclusive jurisdiction of competent courts in India.",
    ],
  },
];

export default function TermsPage() {
  return (
    <>
      <JsonLd schema={[breadcrumbSchema, termsWebPageSchema].filter(Boolean) as Record<string, any>[]} />
      <LegalDocumentLayout
        activePath="/terms"
        badgeLabel="Terms & Conditions"
        title="Terms and Conditions"
        subtitle="Clear, fair contractual rules governing your use of Open Analytics Cloud, our edge ingestion APIs, paid subscriptions, and customer data ownership."
        effectiveDate="December 27, 2026"
        lastUpdated="December 27, 2026"
        summaryPoints={[
          { label: "Data Ownership", value: "100% Customer Owned" },
          { label: "Telemetry Retention", value: "30d Free / 365d Paid" },
          { label: "Payment Partner", value: "Razorpay Checkout" },
          { label: "Legal Contact", value: "contact@openanalytics.org.in" },
        ]}
        sections={SECTIONS}
      />
    </>
  );
}
