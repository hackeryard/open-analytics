import React from "react";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { constructPageMetadata, generateBreadcrumbSchema } from "@/lib/seo/metadata";
import { BASE_URL } from "@/lib/seo/routes";
import LegalDocumentLayout, { LegalSection } from "@/components/public/LegalDocumentLayout";

export const metadata: Metadata = constructPageMetadata("/refund-policy");

const breadcrumbSchema = generateBreadcrumbSchema("/refund-policy");

const refundPolicySchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${BASE_URL}/refund-policy/#webpage`,
  url: `${BASE_URL}/refund-policy`,
  name: "Cancellation and Refund Policy | Open Analytics",
  description:
    "Details on canceling Open Analytics subscriptions, billing cycle behavior, downgrade options, and Razorpay refund eligibility and timelines.",
  isPartOf: {
    "@type": "WebSite",
    name: "Open Analytics",
    url: BASE_URL,
  },
};

const SECTIONS: LegalSection[] = [
  {
    id: "overview",
    title: "Policy Overview",
    paragraphs: [
      "Open Analytics strives to make Cloud subscriptions transparent and predictable. Because you can evaluate the platform indefinitely on the Free Starter plan (1 website, up to 10,000 events/month) or self-host the open-source edition before upgrading, paid subscriptions carry clear cancellation and refund rules described below.",
    ],
  },
  {
    id: "cancellation",
    title: "How to Cancel Your Subscription",
    paragraphs: [
      "You may cancel your Pro or Enterprise Cloud subscription at any time prior to your next renewal date through your workspace Billing & Plans dashboard or by emailing contact@openanalytics.org.in from your registered account email.",
    ],
    bullets: [
      "End-of-Period Access: When you cancel a paid subscription, no further renewal charges will be initiated, and you retain full paid-tier access until the end of your already-paid monthly or annual billing cycle.",
      "Automatic Transition to Free: Once the paid period expires, your account transitions to the Free Starter tier (1 active website, 10,000 monthly events, 30-day query window).",
      "Multi-Project Downgrades: If your workspace owns more than 1 website at the time of expiration, you will be prompted to select 1 active website to remain unlocked on the Free tier while remaining websites pause new ingestion safely without immediate deletion.",
    ],
  },
  {
    id: "refund-eligibility",
    title: "7-Day Initial Upgrade Refund Guarantee & Exceptions",
    paragraphs: [
      "We offer refunds under the following transparent conditions:",
    ],
    bullets: [
      "First-Time Cloud Upgrade (7 Days): If you upgrade from the Free Starter plan to a paid Pro subscription for the first time and decide Open Analytics Cloud is not the right fit, you may request a full refund within 7 calendar days of the initial transaction date.",
      "Duplicate or Erroneous Charges: Any duplicate payment, verified gateway error, or accidental double billing caused by a technical issue will be refunded 100% upon verification.",
      "Material Service Outage: Verified prolonged unavailability directly attributable to Open Analytics Cloud infrastructure may qualify for prorated service credits or a partial refund at our discretion.",
    ],
  },
  {
    id: "non-refundable",
    title: "Non-Refundable Scenarios",
    paragraphs: [
      "Except where required by applicable consumer protection law, refunds are generally not issued in the following circumstances:",
    ],
    bullets: [
      "Partial, unused portions of a monthly or annual cycle after the initial 7-day window has elapsed.",
      "Renewal charges where cancellation was not requested prior to the renewal timestamp.",
      "Accounts terminated due to verified violations of our Acceptable Use terms, abusive API traffic, or fraudulent payment activity.",
      "Custom Enterprise onboarding, bespoke implementation services, or third-party fees outside Open Analytics.",
    ],
  },
  {
    id: "refund-timeline",
    title: "Refund Request Process & Razorpay Settlement Timelines",
    paragraphs: [
      "To request a cancellation assistance review or an eligible refund, email our billing team at contact@openanalytics.org.in with your account email, workspace or project name, and your Razorpay payment/order ID.",
    ],
    bullets: [
      "Review SLA: Eligible refund requests are acknowledged within 1–2 business days.",
      "Processing Time: Approved refunds are initiated immediately via Razorpay back to the original payment method (credit/debit card, UPI, or net banking).",
      "Bank Settlement Window: Depending on your issuing bank or card network, settled funds typically appear on your statement within 5 to 7 business days after initiation.",
    ],
    note: "Please do not file an unnotified bank chargeback before contacting contact@openanalytics.org.in—our team resolves valid duplicate charges and 7-day upgrade refunds directly and much faster through Razorpay.",
  },
  {
    id: "plan-upgrades-downgrades",
    title: "Mid-Cycle Upgrades, Volume Changes & Plan Credits",
    paragraphs: [
      "When you upgrade your Pro monthly event volume tier or move from Pro to Enterprise mid-cycle, your new higher limits take effect immediately upon payment confirmation. If you downgrade a volume tier or switch billing cadence, the updated tier applies starting from your next billing cycle unless arranged otherwise with billing support.",
    ],
  },
];

export default function RefundPolicyPage() {
  return (
    <>
      <JsonLd schema={[breadcrumbSchema, refundPolicySchema].filter(Boolean) as Record<string, any>[]} />
      <LegalDocumentLayout
        activePath="/refund-policy"
        badgeLabel="Cancellation & Refund Policy"
        title="Cancellation & Refund Policy"
        subtitle="Transparent cancellation behavior, Free tier fallback rules, 7-day initial upgrade refunds, and Razorpay settlement timelines."
        effectiveDate="December 27, 2026"
        lastUpdated="December 27, 2026"
        summaryPoints={[
          { label: "Initial Upgrade Refund", value: "7-Day Guarantee" },
          { label: "Cancellation Effect", value: "End of Billing Cycle" },
          { label: "Razorpay Settlement", value: "5–7 Business Days" },
          { label: "Billing Support", value: "contact@openanalytics.org.in" },
        ]}
        sections={SECTIONS}
      />
    </>
  );
}
