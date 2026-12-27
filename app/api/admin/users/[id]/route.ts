import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser, hashPassword } from "@/lib/auth";
import User from "@/models/User";
import Project from "@/models/Project";
import Otp from "@/models/Otp";
import SubscriptionAuditLog from "@/models/SubscriptionAuditLog";
import {
  PLAN_LIMITS,
  getProVolumeTier,
  getUserEffectivePlan,
  getEffectiveMonthlyEventsLimit,
} from "@/lib/planLimits";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/users/[id]
 * Super Administrator endpoint to update user profile, verification, role, plan entitlements, or reset password.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getCurrentUser(req);
    if (!admin) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (admin.role !== "super_admin") {
      return NextResponse.json({ error: "Super Administrator authorization required" }, { status: 403 });
    }
    await connectDB();

    const { id } = params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    const targetUser = await (User as any).findById(id);
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await req.json();
    const {
      name,
      role,
      emailVerified,
      plan,
      billingCycle,
      proVolumeTier,
      extraProjectsAllowed,
      subscriptionStatus,
      planExpiresAt,
      newPassword,
    } = body;

    const changedFields: Record<string, any> = {};

    if (typeof name === "string" && name.trim()) {
      targetUser.name = name.trim();
      changedFields.name = targetUser.name;
    }

    if (role !== undefined) {
      if (!["super_admin", "admin", "editor", "member"].includes(role)) {
        return NextResponse.json({ error: "Invalid role specified" }, { status: 400 });
      }
      if (targetUser._id.toString() === admin._id && role !== "super_admin") {
        return NextResponse.json(
          { error: "You cannot demote your own Super Administrator account." },
          { status: 400 }
        );
      }
      targetUser.role = role;
      changedFields.role = role;
    }

    if (typeof emailVerified === "boolean") {
      targetUser.emailVerified = emailVerified;
      changedFields.emailVerified = emailVerified;
    }

    if (typeof newPassword === "string" && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters long." },
          { status: 400 }
        );
      }
      targetUser.passwordHash = await hashPassword(newPassword.trim());
      changedFields.passwordReset = true;
    }

    if (billingCycle !== undefined) {
      if (!["monthly", "annual"].includes(billingCycle)) {
        return NextResponse.json({ error: "Invalid billing cycle" }, { status: 400 });
      }
      targetUser.billingCycle = billingCycle;
      changedFields.billingCycle = billingCycle;
    }

    if (subscriptionStatus !== undefined) {
      if (!["active", "trialing", "past_due", "canceled", "expired"].includes(subscriptionStatus)) {
        return NextResponse.json({ error: "Invalid subscription status" }, { status: 400 });
      }
      targetUser.subscriptionStatus = subscriptionStatus;
      changedFields.subscriptionStatus = subscriptionStatus;
    }

    if (typeof extraProjectsAllowed === "number" && extraProjectsAllowed >= 0) {
      targetUser.extraProjectsAllowed = Math.floor(extraProjectsAllowed);
      changedFields.extraProjectsAllowed = targetUser.extraProjectsAllowed;
    }

    if (plan !== undefined) {
      if (!["free", "pro", "enterprise"].includes(plan)) {
        return NextResponse.json({ error: "Invalid plan specified" }, { status: 400 });
      }
      targetUser.plan = plan;
      changedFields.plan = plan;

      if (plan === "free") {
        targetUser.planExpiresAt = null;
        targetUser.proVolumeTier = "250k";
        targetUser.monthlyEventsLimit = null;
        if (subscriptionStatus === undefined) {
          targetUser.subscriptionStatus = "active";
        }
      } else {
        if (plan === "pro") {
          const resolvedTier = getProVolumeTier(proVolumeTier || targetUser.proVolumeTier);
          targetUser.proVolumeTier = resolvedTier.key;
          targetUser.monthlyEventsLimit = resolvedTier.eventsCount;
          changedFields.proVolumeTier = resolvedTier.key;
        } else {
          targetUser.monthlyEventsLimit = PLAN_LIMITS.enterprise.monthlyEventsPerProject;
        }

        if (subscriptionStatus === undefined) {
          targetUser.subscriptionStatus = "active";
        }

        if (planExpiresAt === undefined && !targetUser.planExpiresAt) {
          const cycle = targetUser.billingCycle === "annual" ? 365 : 30;
          const nextExpiry = new Date();
          nextExpiry.setDate(nextExpiry.getDate() + cycle);
          targetUser.planExpiresAt = nextExpiry;
        }

        targetUser.lockedActiveProjectId = "";
        targetUser.activeProjectSelectedAt = null;

        await (Project as any).updateMany(
          { ownerId: targetUser._id, monitoringStatus: "paused" },
          { $set: { monitoringStatus: "active" } }
        );
      }
    } else if (proVolumeTier !== undefined && targetUser.plan === "pro") {
      const resolvedTier = getProVolumeTier(proVolumeTier);
      targetUser.proVolumeTier = resolvedTier.key;
      targetUser.monthlyEventsLimit = resolvedTier.eventsCount;
      changedFields.proVolumeTier = resolvedTier.key;
    }

    if (planExpiresAt !== undefined) {
      targetUser.planExpiresAt = planExpiresAt ? new Date(planExpiresAt) : null;
      changedFields.planExpiresAt = targetUser.planExpiresAt;
    }

    await targetUser.save();

    if (Object.keys(changedFields).length > 0) {
      await (SubscriptionAuditLog as any).create({
        adminId: admin._id,
        adminEmail: admin.email,
        action: "admin_user_updated",
        affectedUserId: targetUser._id,
        affectedUserEmail: targetUser.email,
        metadata: changedFields,
      });
    }

    const ownedProjectsCount = await (Project as any).countDocuments({ ownerId: targetUser._id });

    return NextResponse.json({
      success: true,
      message: `Updated account for ${targetUser.email}`,
      user: {
        _id: targetUser._id.toString(),
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        avatar: targetUser.avatar || "",
        authProvider: targetUser.authProvider || "credentials",
        emailVerified: Boolean(targetUser.emailVerified),
        plan: targetUser.plan || "free",
        effectivePlan: getUserEffectivePlan(targetUser),
        billingCycle: targetUser.billingCycle || "monthly",
        proVolumeTier: targetUser.proVolumeTier || "250k",
        monthlyEventsLimit: getEffectiveMonthlyEventsLimit(targetUser),
        extraProjectsAllowed: targetUser.extraProjectsAllowed || 0,
        subscriptionStatus: targetUser.subscriptionStatus || "active",
        planExpiresAt: targetUser.planExpiresAt || null,
        ownedProjectsCount,
        createdAt: targetUser.createdAt,
        updatedAt: targetUser.updatedAt,
      },
    });
  } catch (err: any) {
    console.error("Admin user PATCH error:", err);
    return NextResponse.json({ error: err.message || "Failed to update user" }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/users/[id]
 * Super Administrator endpoint to delete a user account (and optionally their owned projects).
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getCurrentUser(req);
    if (!admin) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (admin.role !== "super_admin") {
      return NextResponse.json({ error: "Super Administrator authorization required" }, { status: 403 });
    }
    await connectDB();

    const { id } = params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    if (id === admin._id) {
      return NextResponse.json({ error: "You cannot delete your own Super Administrator account." }, { status: 400 });
    }

    const targetUser = await (User as any).findById(id);
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const deleteProjects = searchParams.get("deleteProjects") === "true";

    const ownedProjectsCount = await (Project as any).countDocuments({ ownerId: targetUser._id });
    if (ownedProjectsCount > 0 && !deleteProjects) {
      return NextResponse.json(
        {
          error: `User owns ${ownedProjectsCount} project(s). Confirm deletion including owned projects to proceed.`,
          ownedProjectsCount,
        },
        { status: 409 }
      );
    }

    if (deleteProjects && ownedProjectsCount > 0) {
      await (Project as any).deleteMany({ ownerId: targetUser._id });
    }

    // Remove user from any collaborator lists on other projects and clean up pending OTPs
    await Promise.all([
      (Project as any).updateMany(
        { "members.userId": targetUser._id },
        { $pull: { members: { userId: targetUser._id } } }
      ),
      (Otp as any).deleteMany({ email: targetUser.email.toLowerCase().trim() }),
      (User as any).deleteOne({ _id: targetUser._id }),
    ]);

    await (SubscriptionAuditLog as any).create({
      adminId: admin._id,
      adminEmail: admin.email,
      action: "admin_user_deleted",
      affectedUserId: targetUser._id,
      affectedUserEmail: targetUser.email,
      metadata: {
        deletedOwnedProjects: deleteProjects ? ownedProjectsCount : 0,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Deleted user ${targetUser.email}.`,
    });
  } catch (err: any) {
    console.error("Admin user DELETE error:", err);
    return NextResponse.json({ error: err.message || "Failed to delete user" }, { status: 500 });
  }
}
