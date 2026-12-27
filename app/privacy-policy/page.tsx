import React from "react";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { constructPageMetadata, generateBreadcrumbSchema } from "@/lib/seo/metadata";
import { BASE_URL } from "@/lib/seo/routes";
import LegalDocumentLayout, { LegalSection } from "@/components/public/LegalDocumentLayout";

export const metadata: Metadata = constructPageMetadata("/privacy-policy");

const breadcrumbSchema = generateBreadcrumbSchema("/privacy-policy");

const privacyPolicySchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${BASE_URL}/privacy-policy/#webpage`,
  url: `${BASE_URL}/privacy-policy`,
  name: "Privacy Policy | Open Analytics",
  description:
    "Official Privacy Policy describing what account, billing, integration, and telemetry data Open Analytics collects, how it is protected, and your legal rights.",
  isPartOf: {
    "@type": "WebSite",
    name: "Open Analytics",
    url: BASE_URL,
  },
};

const SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: "Policy Scope & Data Controller",
    paragraphs: [
      "This Privacy Policy explains how Open Analytics (\"Open Analytics\", \"we\", \"us\") collects, uses, stores, and protects information when you visit https://openanalytics.org.in, manage workspaces at https://dashboard.openanalytics.org.in, or send website telemetry to https://api.openanalytics.org.in.",
      "Two distinct data roles apply to our platform: (1) for our own customers' account, billing, and workspace administration details, Open Analytics acts as the Data Controller; (2) for anonymized website visitor telemetry collected on customer websites, the customer acts as the Data Controller and Open Analytics acts strictly as a privacy-preserving Data Processor.",
    ],
  },
  {
    id: "account-and-billing-data",
    title: "Information You Provide (Accounts & Billing)",
    paragraphs: [
      "When you sign up for an Open Analytics Cloud account, verify your email, or purchase a paid plan, we collect only the details necessary to provision and secure your workspace:",
    ],
    bullets: [
      "Identity & Authentication: Full name, verified email address, hashed password credentials (via bcrypt) or OAuth profile identifiers when signing in with Google or GitHub, and an HTTP-only session cookie strictly for dashboard authentication.",
      "Workspace Metadata: Project names, measurement/publishable keys, allowed domain lists, team member invitations, and configured alert preferences.",
      "Billing & Transaction Records: Selected subscription plan, volume tier, billing cadence, Razorpay order IDs, payment IDs, and invoice audit logs. Open Analytics never directly sees or stores full credit/debit card numbers or bank credentials—all sensitive payment instrumentation is handled securely by Razorpay.",
    ],
  },
  {
    id: "cookieless-telemetry",
    title: "End-User Website Telemetry (Cookieless by Design)",
    paragraphs: [
      "Unlike legacy advertising analytics tools, Open Analytics does not place third-party tracking cookies, localStorage tokens, or persistent cross-site identifiers on end users visiting our customers' websites.",
    ],
    bullets: [
      "Zero Cookie Banners Required: Our lightweight script (open.js) avoids storing persistent identifiers on visitor devices.",
      "In-Memory IP Masking & Daily Salt Hashing: Incoming visitor IP addresses are masked and combined with a rotating 256-bit cryptographic salt that resets daily, preventing cross-day visitor tracking and ensuring raw IPs are never written to disk.",
      "Operational Metrics Only: We record aggregated page paths, HTTP referrers, device/browser families, country-level geolocation, Core Web Vitals (LCP, INP, CLS, FCP, TTFB), rage clicks, AI crawler user-agents, and explicit JavaScript error stacks.",
    ],
    note: "For a deeper engineering breakdown of GDPR, ePrivacy/PECR, CCPA, and Schrems II compliance, see our dedicated Privacy Architecture guide at /privacy.",
  },
  {
    id: "google-search-console",
    title: "Google Search Console & Third-Party OAuth Data",
    paragraphs: [
      "If you voluntarily connect Google Search Console on a Pro or Enterprise workspace, we request the read-only scope (https://www.googleapis.com/auth/webmasters.readonly) to fetch your search query impressions, clicks, CTR, and ranking positions.",
      "OAuth tokens and synced Search Console metrics are used exclusively to display search analytics and generate growth recommendations inside your own workspace. They are never shared with outside parties or used for advertising, and you can disconnect or delete the integration at any time.",
    ],
  },
  {
    id: "retention-and-purging",
    title: "Data Retention & Automated TTL Purging",
    paragraphs: [
      "We enforce strict storage-limitation guardrails across all raw telemetry collections:",
    ],
    bullets: [
      "Raw Telemetry Lifecycle: Pageviews, custom events, runtime error logs, and alert notifications expire automatically after 365 days via MongoDB Time-To-Live (TTL) indexes and scheduled retention purges.",
      "Plan Query Windows: Free Starter accounts can query the trailing 30 days of data; Pro and Enterprise accounts have full access to the 365-day historical retention window.",
      "Account Data: Account profiles and audit records are retained while your account remains active or as required by applicable tax, billing, and anti-fraud statutes.",
    ],
  },
  {
    id: "security-measures",
    title: "Security Safeguards & Multi-Tenant Isolation",
    paragraphs: [
      "We protect all customer and telemetry data with layered technical and organizational controls:",
    ],
    bullets: [
      "Encryption in transit across all marketing, dashboard, and ingestion subdomains using HTTPS / TLS 1.3.",
      "Strict project-level isolation (projectId scoping) and role-based access enforcement on every API endpoint.",
      "HttpOnly signed session cookies, verification OTP challenges, and security audit logging for administrative and billing actions.",
    ],
  },
  {
    id: "subprocessors",
    title: "Authorized Subprocessors & Disclosures",
    paragraphs: [
      "We never sell personal data. We share necessary operational records strictly with vetted infrastructure providers bound by confidentiality and data protection obligations: cloud hosting and edge routing providers, managed MongoDB database infrastructure, transactional email delivery providers, and Razorpay for payment processing.",
      "We may also disclose account records where legally compelled by a valid court order, subpoena, or statutory obligation under applicable law.",
    ],
  },
  {
    id: "your-rights",
    title: "Your Privacy Rights (GDPR, CCPA & Indian DPDP Act)",
    paragraphs: [
      "Depending on your jurisdiction, including the EU GDPR, UK GDPR, California CCPA/CPRA, and India's Digital Personal Data Protection (DPDP) Act, you have the right to:",
    ],
    bullets: [
      "Access and export your account data or workspace telemetry.",
      "Request correction of inaccurate profile or billing information.",
      "Request deletion of your account and all owned workspace projects.",
      "Withdraw consent for optional integrations (such as Google Search Console OAuth).",
    ],
    note: "To exercise any privacy or data-deletion right, email contact@openanalytics.org.in from your registered account address. Security vulnerability reports can also be directed to security@openanalytics.org.in.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <>
      <JsonLd schema={[breadcrumbSchema, privacyPolicySchema].filter(Boolean) as Record<string, any>[]} />
      <LegalDocumentLayout
        activePath="/privacy-policy"
        badgeLabel="Privacy Policy"
        title="Privacy Policy"
        subtitle="How Open Analytics collects, minimizes, secures, and automatically expires account details and privacy-first website telemetry."
        effectiveDate="December 27, 2026"
        lastUpdated="December 27, 2026"
        summaryPoints={[
          { label: "Tracking Cookies", value: "Zero Advertising Cookies" },
          { label: "IP Storage", value: "Never Written to Disk" },
          { label: "Raw Data TTL", value: "Auto-Purged at 365 Days" },
          { label: "Privacy Requests", value: "contact@openanalytics.org.in" },
        ]}
        sections={SECTIONS}
      />
    </>
  );
}
