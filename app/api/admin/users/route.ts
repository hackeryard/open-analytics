import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import User from "@/models/User";
import Project from "@/models/Project";
import { getUserEffectivePlan, getEffectiveMonthlyEventsLimit } from "@/lib/planLimits";

export const dynamic = "force-dynamic";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * GET /api/admin/users
 * Super Administrator endpoint to list, search, filter, and inspect all user accounts.
 */
export async function GET(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (currentUser.role !== "super_admin") {
      return NextResponse.json({ error: "Super Administrator authorization required" }, { status: 403 });
    }
    await connectDB();

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim();
    const role = (searchParams.get("role") || "all").trim();
    const plan = (searchParams.get("plan") || "all").trim();
    const verified = (searchParams.get("verified") || "all").trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(5, parseInt(searchParams.get("limit") || "25", 10)));

    const query: Record<string, any> = {};
    if (role !== "all" && ["super_admin", "admin", "editor", "member"].includes(role)) {
      query.role = role;
    }
    if (plan !== "all" && ["free", "pro", "enterprise"].includes(plan)) {
      query.plan = plan;
    }
    if (verified === "verified") {
      query.emailVerified = true;
    } else if (verified === "unverified") {
      query.emailVerified = false;
    }
    if (search) {
      const pattern = new RegExp(escapeRegExp(search), "i");
      query.$or = [{ name: pattern }, { email: pattern }];
    }

    const [total, usersRaw, totalUsers, verifiedUsers, paidUsers, superAdmins] = await Promise.all([
      (User as any).countDocuments(query),
      (User as any)
        .find(query)
        .select("-passwordHash")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      (User as any).countDocuments({}),
      (User as any).countDocuments({ emailVerified: true }),
      (User as any).countDocuments({ plan: { $in: ["pro", "enterprise"] } }),
      (User as any).countDocuments({ role: "super_admin" }),
    ]);

    const userIds = usersRaw.map((u: any) => u._id);
    const ownedCountsAgg = userIds.length
      ? await (Project as any).aggregate([
          { $match: { ownerId: { $in: userIds } } },
          { $group: { _id: "$ownerId", count: { $sum: 1 } } },
        ])
      : [];

    const ownedCountMap = new Map<string, number>();
    for (const row of ownedCountsAgg) {
      if (row._id) ownedCountMap.set(row._id.toString(), row.count);
    }

    const users = usersRaw.map((u: any) => {
      const id = u._id.toString();
      return {
        _id: id,
        name: u.name,
        email: u.email,
        role: u.role || "admin",
        avatar: u.avatar || "",
        authProvider: u.authProvider || "credentials",
        emailVerified: Boolean(u.emailVerified),
        plan: u.plan || "free",
        effectivePlan: getUserEffectivePlan(u),
        billingCycle: u.billingCycle || "monthly",
        proVolumeTier: u.proVolumeTier || "250k",
        monthlyEventsLimit: getEffectiveMonthlyEventsLimit(u),
        extraProjectsAllowed: u.extraProjectsAllowed || 0,
        subscriptionStatus: u.subscriptionStatus || "active",
        planExpiresAt: u.planExpiresAt || null,
        lockedActiveProjectId: u.lockedActiveProjectId || "",
        ownedProjectsCount: ownedCountMap.get(id) || 0,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      };
    });

    return NextResponse.json({
      success: true,
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      stats: {
        totalUsers,
        verifiedUsers,
        paidUsers,
        superAdmins,
      },
    });
  } catch (err: any) {
    console.error("Admin users GET error:", err);
    return NextResponse.json({ error: err.message || "Failed to load users" }, { status: 500 });
  }
}
