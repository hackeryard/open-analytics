import Razorpay from "razorpay";
import crypto from "crypto";
import { ENTERPRISE_PRICING, getProVolumeTier, ProVolumeTierKey } from "@/lib/planLimits";

/**
 * Razorpay client instance initialized with environment variables.
 * Safe fallback in case credentials have not been configured yet in dev.
 */
export function getRazorpayKeys() {
  const key_id = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
  const key_secret = process.env.RAZORPAY_KEY_SECRET || "";
  return { key_id, key_secret, isConfigured: Boolean(key_id && key_secret) };
}

export function getRazorpayInstance(): Razorpay | null {
  const { key_id, key_secret, isConfigured } = getRazorpayKeys();
  if (!isConfigured) return null;
  return new Razorpay({ key_id, key_secret });
}

// Backward-compatible exports
export const isRazorpayConfigured = Boolean(
  (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) &&
    process.env.RAZORPAY_KEY_SECRET
);
export const razorpayInstance = getRazorpayInstance();

export interface RazorpayPlanPriceConfig {
  amount: number; // in smallest currency unit (US cents: 1 USD = 100 cents)
  currency: string;
  label: string;
  volumeTier: ProVolumeTierKey | null;
  monthlyEventsLimit: number;
}

/**
 * Resolves Razorpay order pricing in USD cents for Pro volume tiers and Enterprise.
 * Razorpay handles international currency conversion when international payments are active.
 */
export function getRazorpayPlanConfig(
  plan: string,
  billingCycle: "monthly" | "annual",
  volumeTier?: string | null
): RazorpayPlanPriceConfig | null {
  if (plan === "pro") {
    const tier = getProVolumeTier(volumeTier);
    const usdAmount = billingCycle === "annual" ? tier.annualPrice * 12 : tier.monthlyPrice;
    return {
      amount: usdAmount * 100,
      currency: "USD",
      label: `Open Analytics Cloud Pro (${tier.shortLabel}) - ${
        billingCycle === "annual" ? `Annual ($${usdAmount})` : `Monthly ($${usdAmount})`
      }`,
      volumeTier: tier.key,
      monthlyEventsLimit: tier.eventsCount,
    };
  }

  if (plan === "enterprise") {
    const usdAmount =
      billingCycle === "annual" ? ENTERPRISE_PRICING.annualTotalPrice : ENTERPRISE_PRICING.monthlyPrice;
    return {
      amount: usdAmount * 100,
      currency: "USD",
      label: `Open Analytics Enterprise - ${
        billingCycle === "annual" ? `Annual ($${usdAmount})` : `Monthly ($${usdAmount})`
      }`,
      volumeTier: null,
      monthlyEventsLimit: ENTERPRISE_PRICING.eventsCount,
    };
  }

  return null;
}

/**
 * Default Razorpay Plan Pricing map in USD cents (1 USD = 100 cents).
 */
export const RAZORPAY_PLAN_PRICES: Record<
  string,
  Record<"monthly" | "annual", { amount: number; currency: string; label: string }>
> = {
  pro: {
    monthly: getRazorpayPlanConfig("pro", "monthly", "250k")!,
    annual: getRazorpayPlanConfig("pro", "annual", "250k")!,
  },
  enterprise: {
    monthly: getRazorpayPlanConfig("enterprise", "monthly")!,
    annual: getRazorpayPlanConfig("enterprise", "annual")!,
  },
};

/**
 * Validates Razorpay Payment Signature for client-side checkout verification.
 * Expected signature is HMAC SHA256 of `order_id + "|" + payment_id` using Key Secret.
 */
export function verifyRazorpayPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  const { key_secret } = getRazorpayKeys();
  if (!key_secret) return false;
  try {
    const generated = crypto
      .createHmac("sha256", key_secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");
    return crypto.timingSafeEqual(
      Buffer.from(generated, "utf-8"),
      Buffer.from(signature, "utf-8")
    );
  } catch (err) {
    console.error("Razorpay signature verification error:", err);
    return false;
  }
}

/**
 * Validates Razorpay Webhook Signature using Webhook Secret.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const { key_secret } = getRazorpayKeys();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || key_secret;
  if (!webhookSecret) return false;
  try {
    const generated = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");
    return crypto.timingSafeEqual(
      Buffer.from(generated, "utf-8"),
      Buffer.from(signature, "utf-8")
    );
  } catch (err) {
    console.error("Razorpay webhook signature verification error:", err);
    return false;
  }
}

