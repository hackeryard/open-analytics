"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePlatform } from "@/components/PlatformContext";
import PlatformHeader from "@/components/PlatformHeader";
import { PRO_VOLUME_TIERS, ProVolumeTierKey } from "@/lib/planLimits";
import {
  Users,
  Shield,
  ShieldAlert,
  Search,
  RefreshCw,
  BadgeCheck,
  AlertCircle,
  CheckCircle2,
  Crown,
  Edit3,
  Trash2,
  X,
  KeyRound,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Globe,
  MailCheck,
  MailWarning,
  ArrowUpRight,
} from "lucide-react";

interface AdminUserItem {
  _id: string;
  name: string;
  email: string;
  role: "super_admin" | "admin" | "editor" | "member";
  avatar?: string;
  authProvider: "credentials" | "google" | "github";
  emailVerified: boolean;
  plan: "free" | "pro" | "enterprise";
  effectivePlan: "free" | "pro" | "enterprise";
  billingCycle: "monthly" | "annual";
  proVolumeTier: ProVolumeTierKey;
  monthlyEventsLimit: number;
  extraProjectsAllowed: number;
  subscriptionStatus: "active" | "trialing" | "past_due" | "canceled" | "expired";
  planExpiresAt: string | null;
  lockedActiveProjectId?: string | null;
  ownedProjectsCount: number;
  createdAt: string;
  updatedAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface UserStats {
  totalUsers: number;
  verifiedUsers: number;
  paidUsers: number;
  superAdmins: number;
}

interface EditUserForm {
  name: string;
  role: "super_admin" | "admin" | "editor" | "member";
  emailVerified: boolean;
  plan: "free" | "pro" | "enterprise";
  billingCycle: "monthly" | "annual";
  proVolumeTier: ProVolumeTierKey;
  extraProjectsAllowed: number;
  subscriptionStatus: "active" | "trialing" | "past_due" | "canceled" | "expired";
  planExpiresAt: string;
  newPassword: string;
}

function formatDateShort(value?: string | null): string {
  if (!value) return "None";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Invalid";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function toDateInputValue(value?: string | null): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function formatCompactLimit(limit: number): string {
  if (!limit || limit <= 0) return "10K/mo";
  if (limit >= 1_000_000) {
    const m = limit / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M/mo`;
  }
  if (limit >= 1_000) {
    return `${Math.round(limit / 1_000)}K/mo`;
  }
  return `${limit}/mo`;
}

export default function AdminUsersPage() {
  const { currentUser, dashboardHref } = usePlatform();
  const isSuperAdmin = currentUser?.role === "super_admin";

  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 25,
    totalPages: 1,
  });
  const [stats, setStats] = useState<UserStats>({
    totalUsers: 0,
    verifiedUsers: 0,
    paidUsers: 0,
    superAdmins: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [verifiedFilter, setVerifiedFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [togglingVerifyId, setTogglingVerifyId] = useState<string | null>(null);

  // Edit modal state
  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [editForm, setEditForm] = useState<EditUserForm | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete modal state
  const [deletingUser, setDeletingUser] = useState<AdminUserItem | null>(null);
  const [deleteOwnedProjects, setDeleteOwnedProjects] = useState(false);
  const [deletingSubmitting, setDeletingSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
      });
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (planFilter !== "all") params.set("plan", planFilter);
      if (verifiedFilter !== "all") params.set("verified", verifiedFilter);

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.status === 401 || res.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load users.");
      }

      setAccessDenied(false);
      setUsers(data.users || []);
      if (data.pagination) setPagination(data.pagination);
      if (data.stats) setStats(data.stats);
    } catch (err: any) {
      setErrorBanner(err.message || "Unable to fetch user directory.");
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, roleFilter, planFilter, verifiedFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (currentUser && currentUser.role !== "super_admin") {
      setAccessDenied(true);
      setLoading(false);
      return;
    }
    fetchUsers();
  }, [currentUser, fetchUsers]);

  const handleQuickToggleVerified = async (user: AdminUserItem) => {
    setTogglingVerifyId(user._id);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/admin/users/${user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailVerified: !user.emailVerified }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update verification status.");
      }
      showToast(
        `${user.email} marked as ${!user.emailVerified ? "verified" : "unverified"}.`
      );
      await fetchUsers();
    } catch (err: any) {
      setErrorBanner(err.message || "Verification update failed.");
    } finally {
      setTogglingVerifyId(null);
    }
  };

  const openEditModal = (user: AdminUserItem) => {
    setEditingUser(user);
    setEditError(null);
    setEditForm({
      name: user.name,
      role: user.role,
      emailVerified: user.emailVerified,
      plan: user.plan,
      billingCycle: user.billingCycle || "monthly",
      proVolumeTier: user.proVolumeTier || "100k",
      extraProjectsAllowed: user.extraProjectsAllowed || 0,
      subscriptionStatus: user.subscriptionStatus || "active",
      planExpiresAt: toDateInputValue(user.planExpiresAt),
      newPassword: "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editForm) return;

    if (!editForm.name.trim()) {
      setEditError("Name cannot be empty.");
      return;
    }
    if (editForm.newPassword && editForm.newPassword.length < 6) {
      setEditError("New password must be at least 6 characters.");
      return;
    }

    setSavingEdit(true);
    setEditError(null);

    try {
      const payload: Record<string, any> = {
        name: editForm.name.trim(),
        role: editForm.role,
        emailVerified: editForm.emailVerified,
        plan: editForm.plan,
        billingCycle: editForm.billingCycle,
        proVolumeTier: editForm.proVolumeTier,
        extraProjectsAllowed: Number(editForm.extraProjectsAllowed) || 0,
        subscriptionStatus: editForm.subscriptionStatus,
        planExpiresAt: editForm.planExpiresAt ? editForm.planExpiresAt : null,
      };
      if (editForm.newPassword.trim()) {
        payload.newPassword = editForm.newPassword;
      }

      const res = await fetch(`/api/admin/users/${editingUser._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update user.");
      }

      showToast(`Updated account ${editingUser.email}.`);
      setEditingUser(null);
      setEditForm(null);
      await fetchUsers();
    } catch (err: any) {
      setEditError(err.message || "Unable to save user changes.");
    } finally {
      setSavingEdit(false);
    }
  };

  const openDeleteModal = (user: AdminUserItem) => {
    setDeletingUser(user);
    setDeleteOwnedProjects(false);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    setDeletingSubmitting(true);
    setDeleteError(null);

    try {
      const qs = deleteOwnedProjects ? "?deleteProjects=true" : "";
      const res = await fetch(`/api/admin/users/${deletingUser._id}${qs}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete user.");
      }

      showToast(`Deleted user ${deletingUser.email}.`);
      setDeletingUser(null);
      await fetchUsers();
    } catch (err: any) {
      setDeleteError(err.message || "Deletion failed.");
    } finally {
      setDeletingSubmitting(false);
    }
  };

  if (accessDenied || (currentUser && !isSuperAdmin)) {
    return (
      <div className="min-h-screen bg-[#090a0f] text-zinc-100 p-6 sm:p-8 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#111218] border border-white/[0.08] rounded-xl p-6 text-center space-y-4">
          <div className="w-11 h-11 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto text-red-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-semibold text-white">
              Super Administrator Access Required
            </h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              User directory and account modification privileges are restricted to Super Admin accounts.
            </p>
          </div>
          <Link
            href={dashboardHref("/")}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white text-zinc-950 text-xs font-semibold hover:bg-zinc-200 transition-colors"
          >
            Return to Overview
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090a0f] text-zinc-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <PlatformHeader
          title="User Management"
          subtitle="Inspect platform accounts, verify emails, adjust plans and volume quotas, reset credentials, or remove inactive accounts."
        >
          <Link
            href={dashboardHref("/admin/subscriptions")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#111218] border border-white/[0.08] text-xs font-medium text-zinc-300 hover:text-white hover:border-white/[0.16] transition-colors"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-zinc-400" />
            Subscription Requests
            <ArrowUpRight className="w-3 h-3 text-zinc-500" />
          </Link>
          <button
            type="button"
            onClick={() => fetchUsers()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white text-zinc-950 text-xs font-semibold hover:bg-zinc-200 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </PlatformHeader>

        {toastMessage && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toastMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-emerald-400 hover:text-emerald-200"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {errorBanner && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-red-400 hover:text-red-200"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Total Users</span>
              <Users className="w-4 h-4 text-zinc-500" />
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-white">
              {stats.totalUsers.toLocaleString()}
            </div>
            <p className="text-[11px] text-zinc-500">Registered platform accounts</p>
          </div>

          <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Verified Accounts</span>
              <BadgeCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-white">
              {stats.verifiedUsers.toLocaleString()}
            </div>
            <p className="text-[11px] text-zinc-500">
              {stats.totalUsers > 0
                ? `${Math.round((stats.verifiedUsers / stats.totalUsers) * 100)}% verification rate`
                : "No registered users"}
            </p>
          </div>

          <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Paid Subscribers</span>
              <Crown className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-white">
              {stats.paidUsers.toLocaleString()}
            </div>
            <p className="text-[11px] text-zinc-500">Pro & Enterprise accounts</p>
          </div>

          <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Super Admins</span>
              <Shield className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-white">
              {stats.superAdmins.toLocaleString()}
            </div>
            <p className="text-[11px] text-zinc-500">Privileged platform operators</p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by full name or email address..."
              className="w-full pl-9 pr-8 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => {
                setPage(1);
                setRoleFilter(e.target.value);
              }}
              aria-label="Filter by role"
              className="px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-white/25"
            >
              <option value="all">All Roles</option>
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="editor">Editor</option>
              <option value="member">Member</option>
            </select>

            <select
              value={planFilter}
              onChange={(e) => {
                setPage(1);
                setPlanFilter(e.target.value);
              }}
              aria-label="Filter by plan"
              className="px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-white/25"
            >
              <option value="all">All Plans</option>
              <option value="free">Free</option>
              <option value="pro">Pro</option>
              <option value="enterprise">Enterprise</option>
            </select>

            <select
              value={verifiedFilter}
              onChange={(e) => {
                setPage(1);
                setVerifiedFilter(e.target.value);
              }}
              aria-label="Filter by verification status"
              className="px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-white/25"
            >
              <option value="all">All Verification</option>
              <option value="verified">Verified Only</option>
              <option value="unverified">Unverified Only</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-[#111218] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#0e0f15] text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Plan & Quota</th>
                  <th className="py-3 px-4 text-right">Websites</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {loading && users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-zinc-500">
                      Loading user directory...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-zinc-500">
                      No users match your current search or filter criteria.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = currentUser?._id === u._id;
                    const initials = (u.name || u.email || "U")
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0]?.toUpperCase() || "")
                      .join("");

                    return (
                      <tr
                        key={u._id}
                        className="hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-[220px]">
                            <div className="w-8 h-8 rounded-lg bg-[#181922] border border-white/[0.08] flex items-center justify-center text-[11px] font-semibold text-zinc-200 shrink-0">
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-white truncate">
                                  {u.name}
                                </span>
                                {isSelf && (
                                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-medium text-zinc-200">
                                    You
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-zinc-400 font-mono truncate">
                                <span className="truncate">{u.email}</span>
                                <span className="text-[10px] uppercase px-1.5 py-0.2 rounded bg-[#181922] border border-white/[0.06] text-zinc-400">
                                  {u.authProvider}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            {u.emailVerified ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] font-medium">
                                <MailCheck className="w-3 h-3" />
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] font-medium">
                                <MailWarning className="w-3 h-3" />
                                Unverified
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleQuickToggleVerified(u)}
                              disabled={togglingVerifyId === u._id}
                              className="text-[11px] text-zinc-400 hover:text-white underline underline-offset-2 disabled:opacity-50"
                            >
                              {togglingVerifyId === u._id
                                ? "Saving..."
                                : u.emailVerified
                                  ? "Revoke"
                                  : "Verify"}
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                              u.role === "super_admin"
                                ? "bg-indigo-500/15 border-indigo-500/30 text-indigo-300"
                                : u.role === "admin"
                                  ? "bg-sky-500/10 border-sky-500/20 text-sky-300"
                                  : "bg-[#181922] border-white/[0.08] text-zinc-300"
                            }`}
                          >
                            {u.role === "super_admin" && (
                              <Shield className="w-3 h-3" />
                            )}
                            {u.role}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide border ${
                                  u.effectivePlan === "enterprise"
                                    ? "bg-purple-500/15 border-purple-500/30 text-purple-300"
                                    : u.effectivePlan === "pro"
                                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                                      : "bg-[#181922] border-white/[0.08] text-zinc-400"
                                }`}
                              >
                                {u.plan}
                              </span>
                              <span className="font-mono tabular-nums text-[11px] text-zinc-300">
                                {formatCompactLimit(u.monthlyEventsLimit)}
                              </span>
                              {u.plan === "pro" && (
                                <span className="text-[10px] font-mono text-zinc-500">
                                  ({u.proVolumeTier})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-500 flex items-center gap-1.5">
                              <span>{u.subscriptionStatus}</span>
                              {u.planExpiresAt && (
                                <>
                                  <span>-</span>
                                  <span className="font-mono">
                                    Exp {formatDateShort(u.planExpiresAt)}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <Globe className="w-3 h-3 text-zinc-500" />
                            {u.ownedProjectsCount}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                          {formatDateShort(u.createdAt)}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#181922] border border-white/[0.08] text-zinc-200 hover:bg-white/[0.08] hover:text-white transition-colors text-[11px] font-medium"
                            >
                              <Edit3 className="w-3 h-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => openDeleteModal(u)}
                              disabled={isSelf}
                              title={
                                isSelf
                                  ? "You cannot delete your own account"
                                  : "Delete user"
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 hover:bg-red-500/20 transition-colors text-[11px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-white/[0.08] bg-[#0e0f15] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400">
            <div className="font-mono tabular-nums">
              Showing {users.length} of {pagination.total.toLocaleString()} users
              (Page {pagination.page} of {pagination.totalPages})
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1 || loading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111218] border border-white/[0.08] text-zinc-200 hover:bg-white/[0.06] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                disabled={pagination.page >= pagination.totalPages || loading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111218] border border-white/[0.08] text-zinc-200 hover:bg-white/[0.06] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Edit User Modal */}
      {editingUser && editForm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-[#111218] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden my-8">
            <div className="px-5 py-4 border-b border-white/[0.08] bg-[#0e0f15] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Edit User Account
                </h2>
                <p className="text-[11px] text-zinc-400 font-mono">
                  {editingUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingUser(null);
                  setEditForm(null);
                }}
                className="text-zinc-400 hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4 text-xs">
              {editError && (
                <div className="px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-zinc-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm({ ...editForm, name: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white focus:outline-none focus:border-white/25"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-zinc-300">
                    Platform Role
                  </label>
                  <select
                    value={editForm.role}
                    disabled={currentUser?._id === editingUser._id}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        role: e.target.value as EditUserForm["role"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white focus:outline-none focus:border-white/25 disabled:opacity-50"
                  >
                    <option value="member">member</option>
                    <option value="editor">editor</option>
                    <option value="admin">admin</option>
                    <option value="super_admin">super_admin</option>
                  </select>
                  {currentUser?._id === editingUser._id && (
                    <p className="text-[10px] text-zinc-500">
                      Self-demotion is blocked for your active session.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-[#090a0f] border border-white/[0.08]">
                <div>
                  <div className="font-medium text-white">
                    Email Verified Status
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Allow credential sign-in without OTP verification
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.emailVerified}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        emailVerified: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-white rounded"
                  />
                  <span className="text-zinc-200 font-medium">
                    {editForm.emailVerified ? "Verified" : "Unverified"}
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-zinc-300">
                    Subscription Plan
                  </label>
                  <select
                    value={editForm.plan}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        plan: e.target.value as EditUserForm["plan"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white focus:outline-none focus:border-white/25"
                  >
                    <option value="free">Free (10K events/mo)</option>
                    <option value="pro">Pro</option>
                    <option value="enterprise">Enterprise (1M/mo)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-zinc-300">
                    Billing Cycle
                  </label>
                  <select
                    value={editForm.billingCycle}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        billingCycle: e.target.value as EditUserForm["billingCycle"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white focus:outline-none focus:border-white/25"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>

                {editForm.plan === "pro" && (
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-zinc-300">
                      Pro Volume Tier
                    </label>
                    <select
                      value={editForm.proVolumeTier}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          proVolumeTier: e.target.value as ProVolumeTierKey,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white focus:outline-none focus:border-white/25"
                    >
                      {PRO_VOLUME_TIERS.map((tier) => (
                        <option key={tier.key} value={tier.key}>
                          {tier.shortLabel} ({tier.events.toLocaleString()} events/mo)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-zinc-300">
                    Subscription Status
                  </label>
                  <select
                    value={editForm.subscriptionStatus}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        subscriptionStatus: e.target
                          .value as EditUserForm["subscriptionStatus"],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white focus:outline-none focus:border-white/25"
                  >
                    <option value="active">active</option>
                    <option value="trialing">trialing</option>
                    <option value="past_due">past_due</option>
                    <option value="canceled">canceled</option>
                    <option value="expired">expired</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-zinc-300">
                    Extra Websites Allowed
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={editForm.extraProjectsAllowed}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        extraProjectsAllowed: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white font-mono tabular-nums focus:outline-none focus:border-white/25"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-zinc-300">
                    Plan Expiration Date
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Calendar className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        value={editForm.planExpiresAt}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            planExpiresAt: e.target.value,
                          })
                        }
                        className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white font-mono focus:outline-none focus:border-white/25"
                      />
                    </div>
                    {editForm.planExpiresAt && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditForm({ ...editForm, planExpiresAt: "" })
                        }
                        className="px-2.5 py-2 rounded-lg bg-[#181922] border border-white/[0.08] text-zinc-300 hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
                  <KeyRound className="w-3.5 h-3.5 text-zinc-400" />
                  Reset Password (Optional)
                </label>
                <input
                  type="password"
                  value={editForm.newPassword}
                  onChange={(e) =>
                    setEditForm({ ...editForm, newPassword: e.target.value })
                  }
                  placeholder="Leave blank to keep current password (min 6 chars)"
                  autoComplete="new-password"
                  className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
                />
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser(null);
                    setEditForm(null);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#181922] border border-white/[0.08] text-zinc-300 hover:text-white font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-lg bg-white text-zinc-950 font-semibold hover:bg-zinc-200 transition-colors disabled:opacity-50"
                >
                  {savingEdit ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111218] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] bg-[#0e0f15] flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-400">
                <Trash2 className="w-4 h-4" />
                <h2 className="text-sm font-semibold text-white">
                  Delete User Account
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="text-zinc-400 hover:text-white"
                aria-label="Close delete modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {deleteError && (
                <div className="px-3 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <p className="text-zinc-300 leading-relaxed">
                Are you sure you want to permanently delete{" "}
                <span className="font-semibold text-white">
                  {deletingUser.name}
                </span>{" "}
                (<span className="font-mono text-zinc-200">{deletingUser.email}</span>
                )? This action removes their account, team memberships, and OTP records.
              </p>

              {deletingUser.ownedProjectsCount > 0 && (
                <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/20 space-y-2.5">
                  <div className="text-amber-300 font-medium">
                    This user owns {deletingUser.ownedProjectsCount} tracked{" "}
                    {deletingUser.ownedProjectsCount === 1 ? "website" : "websites"}.
                  </div>
                  <label className="flex items-start gap-2.5 text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={deleteOwnedProjects}
                      onChange={(e) => setDeleteOwnedProjects(e.target.checked)}
                      className="mt-0.5 w-4 h-4 accent-red-500 rounded"
                    />
                    <span className="text-[11px] leading-relaxed">
                      Confirm permanent deletion of all{" "}
                      {deletingUser.ownedProjectsCount} owned websites along with this user.
                    </span>
                  </label>
                </div>
              )}

              <div className="pt-2 border-t border-white/[0.08] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingUser(null)}
                  className="px-3.5 py-2 rounded-lg bg-[#181922] border border-white/[0.08] text-zinc-300 hover:text-white font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={
                    deletingSubmitting ||
                    (deletingUser.ownedProjectsCount > 0 && !deleteOwnedProjects)
                  }
                  className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-500 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {deletingSubmitting ? "Deleting..." : "Delete Account"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
