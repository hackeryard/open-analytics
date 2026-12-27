import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import SubscriptionPlan from "@/models/SubscriptionPlan";
import SubscriptionRequest, { ISubscriptionRequest } from "@/models/SubscriptionRequest";
import Subscription, { ISubscription } from "@/models/Subscription";
import Payment, { IPayment } from "@/models/Payment";
import SubscriptionAuditLog from "@/models/SubscriptionAuditLog";
import User from "@/models/User";
import Project from "@/models/Project";
import {
  getUserEffectivePlan,
  getMaxAllowedProjects,
  PLAN_LIMITS,
  PRO_VOLUME_TIERS,
  ENTERPRISE_PRICING,
  getProVolumeTier,
  ProVolumeTier,
} from "@/lib/planLimits";

function buildProPlanDocs(tier: ProVolumeTier) {
  const baseFeatures = [
    "10 Tracked Websites Included",
    `${tier.events} events / month / project`,
    "Up to 10 team members per project",
    "Full 365-day (1-year) data retention",
    "AI Search Crawler Radar (GEO & LLMs)",
    "Real User Core Web Vitals (LCP, INP, CLS)",
    "Rage Click & Behavioral UX Telemetry",
    "Runtime Crash & Exception Triage",
    "Custom Events & Telemetry Rules",
  ];
  return [
    {
      planId: `pro-${tier.key}-monthly`,
      name: `Cloud Pro ${tier.shortLabel} (Monthly)`,
      slug: `pro-${tier.key}-monthly`,
      tier: "pro" as const,
      volumeTier: tier.key,
      description: `Advanced observability, real-time Core Web Vitals, AI crawler radar, and 10 tracked websites (${tier.events} events/mo/project).`,
      price: tier.monthlyPrice,
      currency: "USD",
      billingInterval: "monthly" as const,
      features: baseFeatures,
      maxProjects: 10,
      monthlyEventsPerProject: tier.eventsCount,
      maxMembersPerProject: 10,
      retentionDays: 365,
      isActive: true,
    },
    {
      planId: `pro-${tier.key}-annual`,
      name: `Cloud Pro ${tier.shortLabel} (Annual)`,
      slug: `pro-${tier.key}-annual`,
      tier: "pro" as const,
      volumeTier: tier.key,
      description: `Everything in Cloud Pro (${tier.events} events/mo/project) with ~20% annual savings.`,
      price: tier.annualPrice * 12,
      currency: "USD",
      billingInterval: "annual" as const,
      features: [...baseFeatures, "Save ~20% (Billed Annually)"],
      maxProjects: 10,
      monthlyEventsPerProject: tier.eventsCount,
      maxMembersPerProject: 10,
      retentionDays: 365,
      isActive: true,
    },
  ];
}

export const DEFAULT_SUBSCRIPTION_PLANS = [
  ...PRO_VOLUME_TIERS.flatMap(buildProPlanDocs),
  {
    planId: "enterprise-monthly",
    name: "Enterprise Cloud (Monthly)",
    slug: "enterprise-monthly",
    tier: "enterprise" as const,
    volumeTier: null,
    description: "High-throughput telemetry for organizations with multiple brands and dedicated SLA.",
    price: ENTERPRISE_PRICING.monthlyPrice,
    currency: "USD",
    billingInterval: "monthly" as const,
    features: [
      "10 Websites Base + Additional Capacity",
      "1,000,000 events / month / project",
      "Unlimited collaborators per project",
      "Full 365-day data retention",
      "All 5 Power Modules Included",
      "Priority ingestion pipeline & SLA",
      "Dedicated account review",
    ],
    maxProjects: 10,
    monthlyEventsPerProject: ENTERPRISE_PRICING.eventsCount,
    maxMembersPerProject: 999,
    retentionDays: 365,
    isActive: true,
  },
  {
    planId: "enterprise-annual",
    name: "Enterprise Cloud (Annual)",
    slug: "enterprise-annual",
    tier: "enterprise" as const,
    volumeTier: null,
    description: "Enterprise tier with annual commitment discount (2 months free) and priority support.",
    price: ENTERPRISE_PRICING.annualTotalPrice,
    currency: "USD",
    billingInterval: "annual" as const,
    features: [
      "10 Websites Base + Additional Capacity",
      "1,000,000 events / month / project",
      "Unlimited collaborators per project",
      "Full 365-day data retention",
      "All 5 Power Modules Included",
      "Priority ingestion pipeline & SLA",
      "Dedicated account review",
      "2 Months Free Included",
    ],
    maxProjects: 10,
    monthlyEventsPerProject: ENTERPRISE_PRICING.eventsCount,
    maxMembersPerProject: 999,
    retentionDays: 365,
    isActive: true,
  },
];

let lastPlanSyncAt = 0;
const PLAN_SYNC_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Ensures canonical USD plans exist and legacy INR plans in MongoDB are migrated to USD.
 */
export async function seedSubscriptionPlansIfEmpty() {
  await connectDB();
  const now = Date.now();
  if (now - lastPlanSyncAt < PLAN_SYNC_INTERVAL_MS) {
    return;
  }

  const ops: any[] = DEFAULT_SUBSCRIPTION_PLANS.map((plan) => ({
    updateOne: {
      filter: { planId: plan.planId },
      update: { $set: plan },
      upsert: true,
    },
  }));

  // Deactivate legacy non-volume pro-monthly / pro-annual documents and align their currency if present
  ops.push(
    {
      updateOne: {
        filter: { planId: "pro-monthly" },
        update: {
          $set: {
            price: getProVolumeTier("250k").monthlyPrice,
            currency: "USD",
            volumeTier: "250k",
            isActive: false,
          },
        },
      },
    },
    {
      updateOne: {
        filter: { planId: "pro-annual" },
        update: {
          $set: {
            price: getProVolumeTier("250k").annualPrice * 12,
            currency: "USD",
            volumeTier: "250k",
            isActive: false,
          },
        },
      },
    }
  );

  await (SubscriptionPlan as any).bulkWrite(ops, { ordered: false });
  lastPlanSyncAt = now;
}

/**
 * Retrieves all active subscription plans.
 */
export async function getActiveSubscriptionPlans() {
  await connectDB();
  await seedSubscriptionPlansIfEmpty();
  return (SubscriptionPlan as any).find({ isActive: true }).lean();
}

/**
 * Centralized server-side entitlement check.
 * Checks if a user has an active, unexpired subscription.
 * Handles lazy expiration automatically.
 */
export async function getUserActiveSubscription(userId: string | mongoose.Types.ObjectId): Promise<ISubscription | null> {
  await connectDB();
  const now = new Date();

  // Find latest subscription marked active or pending
  const subscription = await (Subscription as any).findOne({
    userId,
    status: "active",
  }).sort({ endDate: -1 });

  if (!subscription) {
    return null;
  }

  // Lazy expiration check
  if (new Date(subscription.endDate) < now) {
    subscription.status = "expired";
    await subscription.save();

    // Also downgrade user profile if no other active subscription exists
    const nextActive = await (Subscription as any).findOne({
      userId,
      status: "active",
      endDate: { $gt: now },
    });

    if (!nextActive) {
      await (User as any).findByIdAndUpdate(userId, {
        plan: "free",
        subscriptionStatus: "expired",
      });
      // Log audit
      await (SubscriptionAuditLog as any).create({
        action: "subscription_expired",
        affectedUserId: userId,
        affectedUserEmail: (await (User as any).findById(userId))?.email || "",
        subscriptionId: subscription._id,
        metadata: { reason: "lazy_expiration_check" },
      });
    }
    return null;
  }

  return subscription;
}

/**
 * Authorization helper: Checks if user has required plan tier access.
 */
export async function hasActiveSubscription(
  userId: string | mongoose.Types.ObjectId,
  requiredTier: "pro" | "enterprise" = "pro"
): Promise<boolean> {
  const sub = await getUserActiveSubscription(userId);
  if (!sub) return false;
  if (requiredTier === "enterprise") {
    return sub.planTier === "enterprise";
  }
  return sub.planTier === "pro" || sub.planTier === "enterprise";
}

/**
 * Calculates end date based on start date and interval.
 */
export function calculateSubscriptionEndDate(startDate: Date, interval: "monthly" | "annual"): Date {
  const end = new Date(startDate);
  if (interval === "annual") {
    end.setFullYear(end.getFullYear() + 1);
  } else {
    end.setMonth(end.getMonth() + 1);
  }
  return end;
}

/**
 * Manual Subscription Activation by an authorized Administrator.
 * Executed after authentic verified funds are received.
 */
export async function activateSubscriptionManually({
  requestId,
  adminUser,
  amount,
  currency,
  paymentNotes,
  providerPaymentId,
  overrideDurationDays,
}: {
  requestId: string;
  adminUser: { _id: string; email: string };
  amount?: number;
  currency?: string;
  paymentNotes?: string;
  providerPaymentId?: string;
  overrideDurationDays?: number;
}) {
  await connectDB();

  const request = await (SubscriptionRequest as any).findById(requestId);
  if (!request) {
    throw new Error("Subscription request not found");
  }

  if (request.status === "completed") {
    throw new Error("This subscription request has already been completed.");
  }

  const user = await (User as any).findById(request.userId);
  if (!user) {
    throw new Error("Associated user account not found");
  }

  const resolvedCurrency = (currency || request.currency || "USD").toUpperCase();
  const finalAmount = amount !== undefined ? amount : request.price;
  const startDate = new Date();
  let endDate: Date;

  if (overrideDurationDays) {
    endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + overrideDurationDays);
  } else {
    endDate = calculateSubscriptionEndDate(startDate, request.billingInterval);
  }

  const resolvedVolumeTier = request.tier === "pro" ? getProVolumeTier(request.volumeTier).key : null;
  const resolvedMonthlyEvents =
    request.monthlyEventsPerProject ||
    (request.tier === "pro" ? getProVolumeTier(resolvedVolumeTier).eventsCount : ENTERPRISE_PRICING.eventsCount);

  // 1. Create Verified Payment record
  const payment = await (Payment as any).create({
    userId: user._id,
    requestId: request._id,
    planId: request.planId,
    amount: finalAmount,
    currency: resolvedCurrency,
    status: "paid",
    provider: "manual",
    providerPaymentId: providerPaymentId || `man_pay_${Date.now().toString().slice(-8)}`,
    paidAt: new Date(),
    recordedByAdminId: adminUser._id,
    notes: paymentNotes || "Verified manual payment received and approved by administrator.",
  });

  // 2. Create or Update Subscription
  const subscription = await (Subscription as any).create({
    userId: user._id,
    planId: request.planId,
    planTier: request.tier,
    billingCycle: request.billingInterval,
    volumeTier: resolvedVolumeTier,
    monthlyEventsPerProject: resolvedMonthlyEvents,
    status: "active",
    startDate,
    endDate,
    paymentId: payment._id,
    paymentProvider: "manual",
  });

  // Link subscription back to payment
  payment.subscriptionId = subscription._id;
  await payment.save();

  // 3. Mark request completed
  request.status = "completed";
  request.subscriptionId = subscription._id;
  request.paymentId = payment._id;
  await request.save();

  // 4. Update User Profile Entitlements
  user.plan = request.tier;
  user.planExpiresAt = endDate;
  user.billingCycle = request.billingInterval;
  user.proVolumeTier = resolvedVolumeTier || "250k";
  user.monthlyEventsLimit = resolvedMonthlyEvents;
  user.subscriptionStatus = "active";
  user.lockedActiveProjectId = "";
  user.activeProjectSelectedAt = null;
  await user.save();

  // 5. Unpause any paused projects owned by this user
  await (Project as any).updateMany(
    { ownerId: user._id, monitoringStatus: "paused" },
    { $set: { monitoringStatus: "active" } }
  );

  // 6. Record Audit Log
  await (SubscriptionAuditLog as any).create({
    adminId: adminUser._id,
    adminEmail: adminUser.email,
    action: "subscription_activated",
    affectedUserId: user._id,
    affectedUserEmail: user.email,
    requestId: request._id,
    subscriptionId: subscription._id,
    paymentId: payment._id,
    metadata: {
      tier: request.tier,
      volumeTier: resolvedVolumeTier,
      monthlyEventsPerProject: resolvedMonthlyEvents,
      billingInterval: request.billingInterval,
      amount: finalAmount,
      currency: resolvedCurrency,
      endDate: endDate.toISOString(),
    },
  });

  return {
    success: true,
    subscription,
    payment,
    user: {
      id: user._id.toString(),
      email: user.email,
      plan: user.plan,
      planExpiresAt: user.planExpiresAt,
    },
  };
}
