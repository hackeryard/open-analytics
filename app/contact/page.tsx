import React from "react";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { constructPageMetadata, generateBreadcrumbSchema } from "@/lib/seo/metadata";
import { BASE_URL } from "@/lib/seo/routes";
import ContactClientView from "@/components/public/ContactClientView";

export const metadata: Metadata = constructPageMetadata("/contact");

const breadcrumbSchema = generateBreadcrumbSchema("/contact");

const contactPageSchema = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  "@id": `${BASE_URL}/contact/#webpage`,
  url: `${BASE_URL}/contact`,
  name: "Contact Support, Sales & Legal Team | Open Analytics",
  description:
    "Contact the Open Analytics team for technical support, Enterprise plans, privacy compliance, or billing inquiries via our direct form or email channels.",
  isPartOf: {
    "@type": "WebSite",
    name: "Open Analytics",
    url: BASE_URL,
  },
  mainEntity: {
    "@type": "Organization",
    name: "Open Analytics",
    url: BASE_URL,
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "contact@openanalytics.org.in",
        availableLanguage: ["English"],
      },
      {
        "@type": "ContactPoint",
        contactType: "security",
        email: "security@openanalytics.org.in",
        availableLanguage: ["English"],
      },
    ],
  },
};

export default function ContactPage() {
  return (
    <>
      <JsonLd
        schema={[breadcrumbSchema, contactPageSchema].filter(Boolean) as Record<string, any>[]}
      />
      <ContactClientView />
    </>
  );
}
