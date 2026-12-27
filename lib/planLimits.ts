/**
 * Centralized Plan Limits & Subscription Configuration
 * 
 * Rules:
 * - Free: 1 website, 10,000 events/mo per project, up to 2 team members, 30 days retention.
 * - Pro: 10 websites included, 250,000 events/mo per project, up to 10 team members, 365 days retention.
 * - Enterprise: 10 base websites + $10/mo per extra website, 1,000,000 events/mo per project, unlimited members, 365 days retention.
 * - Quotas are strictly per-project (unpooled).
 */

export type SubscriptionPlan = "free" | "pro" | "enterprise";
export type ProVolumeTierKey = "100k" | "250k" | "500k" | "1m" | "2.5m";

export interface ProVolumeTier {
  key: ProVolumeTierKey;
  eventsCount: number;
  events: string;
  shortLabel: string;
  monthlyPrice: number; // USD / month
  annualPrice: number;  // USD / month when billed annually (annual total = annualPrice * 12)
  label?: string;
}

export const PRO_VOLUME_TIERS: ProVolumeTier[] = [
  { key: "100k", eventsCount: 100_000, events: "100,000", shortLabel: "100k", monthlyPrice: 14, annualPrice: 11 },
  { key: "250k", eventsCount: 250_000, events: "250,000", shortLabel: "250k", monthlyPrice: 19, annualPrice: 15, label: "Recommended" },
  { key: "500k", eventsCount: 500_000, events: "500,000", shortLabel: "500k", monthlyPrice: 34, annualPrice: 27 },
  { key: "1m", eventsCount: 1_000_000, events: "1,000,000", shortLabel: "1M", monthlyPrice: 59, annualPrice: 47 },
  { key: "2.5m", eventsCount: 2_500_000, events: "2,500,000", shortLabel: "2.5M", monthlyPrice: 99, annualPrice: 79 },
];

export const ENTERPRISE_PRICING = {
  monthlyPrice: 79,
  annualTotalPrice: 790, // 2 months free ($79 * 10)
  annualMonthlyEquivalent: 66,
  extraProjectCostMonthly: 10,
  currency: "USD",
  eventsCount: 1_000_000,
} as const;

export function getProVolumeTier(tierKey?: string | null): ProVolumeTier {
  const normalized = (tierKey || "250k").toLowerCase();
  return PRO_VOLUME_TIERS.find((t) => t.key === normalized) || PRO_VOLUME_TIERS[1];
}

export function getEffectiveMonthlyEventsLimit(user: {
  plan?: string;
  planExpiresAt?: string | Date | null;
  subscriptionStatus?: string;
  role?: string;
  proVolumeTier?: string | null;
  monthlyEventsLimit?: number | null;
}): number {
  const effectivePlan = getUserEffectivePlan(user);
  if (effectivePlan === "pro") {
    if (typeof user?.monthlyEventsLimit === "number" && user.monthlyEventsLimit > 0) {
      return user.monthlyEventsLimit;
    }
    if (user?.proVolumeTier) {
      return getProVolumeTier(user.proVolumeTier).eventsCount;
    }
  }
  return PLAN_LIMITS[effectivePlan].monthlyEventsPerProject;
}

export function formatCurrencyAmount(amount: number, currency: string = "USD"): string {
  const code = (currency || "USD").toUpperCase();
  const formatted = Number(amount || 0).toLocaleString("en-US");
  if (code === "INR") return `₹${formatted}`;
  return `$${formatted}`;
}

export interface PlanConfig {
  name: string;
  maxProjects: number;
  monthlyEventsPerProject: number;
  maxMembersPerProject: number;
  retentionDays: number;
  extraProjectCostMonthly: number;
  includedModules: string[];
}

export const PLAN_LIMITS: Record<SubscriptionPlan, PlanConfig> = {
  free: {
    name: "Free Starter",
    maxProjects: 1,
    monthlyEventsPerProject: 10_000,
    maxMembersPerProject: 2,
    retentionDays: 30,
    extraProjectCostMonthly: 0,
    includedModules: ["core"],
  },
  pro: {
    name: "Cloud Pro",
    maxProjects: 10,
    monthlyEventsPerProject: 250_000,
    maxMembersPerProject: 10,
    retentionDays: 365,
    extraProjectCostMonthly: 0,
    includedModules: [
      "core",
      "rum",
      "behavioral",
      "errors",
      "virtual_labs",
      "seo",
      "ai_aeo",
      "gsc",
      "growth_strategies",
    ],
  },
  enterprise: {
    name: "Enterprise Cloud",
    maxProjects: 10, // Base included projects before extra add-ons
    monthlyEventsPerProject: 1_000_000,
    maxMembersPerProject: 999,
    retentionDays: 365,
    extraProjectCostMonthly: 10,
    includedModules: [
      "core",
      "rum",
      "behavioral",
      "errors",
      "virtual_labs",
      "seo",
      "ai_aeo",
      "gsc",
      "growth_strategies",
    ],
  },
};

/**
 * Checks if a user's plan is currently active and not expired.
 */
export function isPlanActive(user: {
  plan?: string;
  planExpiresAt?: string | Date | null;
  subscriptionStatus?: string;
}): boolean {
  if (!user) return false;
  const plan = (user.plan || "free").toLowerCase() as SubscriptionPlan;
  if (plan === "free") return true;

  // If plan is pro or enterprise, check status & expiration
  if (user.subscriptionStatus === "canceled" || user.subscriptionStatus === "expired") {
    return false;
  }

  if (user.planExpiresAt) {
    const expiryDate = new Date(user.planExpiresAt);
    if (expiryDate.getTime() < Date.now()) {
      return false;
    }
  }

  return true;
}

/**
 * Returns effective plan: falls back to "free" if user subscription has expired.
 */
export function getUserEffectivePlan(user: {
  plan?: string;
  planExpiresAt?: string | Date | null;
  subscriptionStatus?: string;
  role?: string;
}): SubscriptionPlan {
  if (!user) return "free";
  if (user.role === "super_admin") return "enterprise";

  const rawPlan = (user.plan || "free").toLowerCase() as SubscriptionPlan;
  if (rawPlan === "free") return "free";

  return isPlanActive(user) ? rawPlan : "free";
}

/**
 * Calculates max allowed websites/projects for a user.
 */
export function getMaxAllowedProjects(user: {
  plan?: string;
  planExpiresAt?: string | Date | null;
  extraProjectsAllowed?: number;
  role?: string;
}): number {
  if (!user) return 1;
  if (user.role === "super_admin") return 9999;

  const effectivePlan = getUserEffectivePlan(user);
  const baseProjects = PLAN_LIMITS[effectivePlan].maxProjects;
  const extra = Math.max(0, user.extraProjectsAllowed || 0);

  return baseProjects + extra;
}

/**
 * Resolves project's effective plan based on the Project Owner's plan.
 * If project owner is Pro/Enterprise and active, project inherits Pro features.
 * Invited collaborators enjoy Pro on this project, but NOT on their own projects.
 */
export function getProjectEffectivePlan(
  project: { plan?: string },
  ownerUser: {
    plan?: string;
    planExpiresAt?: string | Date | null;
    subscriptionStatus?: string;
    role?: string;
  } | null | undefined
): SubscriptionPlan {
  if (!ownerUser) {
    return (project?.plan as SubscriptionPlan) || "free";
  }
  return getUserEffectivePlan(ownerUser);
}

/**
 * Checks if a user's subscription has expired and downgraded to Free Starter.
 */
export function isUserPlanExpired(user: {
  plan?: string;
  planExpiresAt?: string | Date | null;
  subscriptionStatus?: string;
  role?: string;
}): boolean {
  if (!user) return false;
  if (user.role === "super_admin") return false;
  const rawPlan = (user.plan || "free").toLowerCase();
  if (rawPlan === "free") return false;
  return !isPlanActive(user);
}

/**
 * Checks if a project is allowed to ingest live hits when owner is on Free / Expired plan.
 */
export function isProjectIngestionAllowed(
  project: { projectId: string; monitoringStatus?: string },
  ownerUser: {
    plan?: string;
    planExpiresAt?: string | Date | null;
    subscriptionStatus?: string;
    role?: string;
    lockedActiveProjectId?: string;
  } | null | undefined,
  ownedProjectsCount: number = 1
): { allowed: boolean; reason?: string } {
  if (!ownerUser) return { allowed: true };
  if (ownerUser.role === "super_admin") return { allowed: true };

  const active = isPlanActive(ownerUser);
  if (active && (ownerUser.plan === "pro" || ownerUser.plan === "enterprise")) {
    // Pro/Enterprise active: all owned projects ingest as long as not manually paused
    if (project.monitoringStatus === "paused") {
      return { allowed: false, reason: "Project monitoring manually paused" };
    }
    return { allowed: true };
  }

  // Free or Expired: strictly 1 project allowed
  if (ownedProjectsCount <= 1) {
    if (project.monitoringStatus === "paused") {
      return { allowed: false, reason: "Project monitoring paused" };
    }
    return { allowed: true };
  }

  // Multi-project on Free/Expired: only the locked active project may ingest
  if (ownerUser.lockedActiveProjectId) {
    if (project.projectId === ownerUser.lockedActiveProjectId) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: "Project monitoring paused on Free plan. Upgrade subscription to track multiple websites.",
    };
  }

  // If no project has been locked yet, project must be active
  if (project.monitoringStatus === "paused") {
    return {
      allowed: false,
      reason: "Project tracking paused pending active project selection",
    };
  }

  return { allowed: true };
}

