"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePlatform } from "@/components/PlatformContext";
import PlatformHeader from "@/components/PlatformHeader";
import {
  Mail,
  ShieldAlert,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Inbox,
  Archive,
  Eye,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
  ArrowUpRight,
  Building2,
} from "lucide-react";

type ContactStatus = "new" | "in_review" | "resolved" | "archived";
type ContactTopic =
  | "general"
  | "enterprise"
  | "support"
  | "billing"
  | "security"
  | "partnership";

interface ContactItem {
  _id: string;
  name: string;
  email: string;
  company: string;
  topic: ContactTopic;
  subject: string;
  message: string;
  status: ContactStatus;
  adminNotes: string;
  source: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ContactStats {
  total: number;
  newCount: number;
  inReviewCount: number;
  resolvedCount: number;
}

function formatDateTime(value?: string | null): string {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusBadgeClasses(status: ContactStatus): string {
  switch (status) {
    case "new":
      return "bg-sky-500/15 border-sky-500/30 text-sky-300";
    case "in_review":
      return "bg-amber-500/15 border-amber-500/30 text-amber-300";
    case "resolved":
      return "bg-emerald-500/15 border-emerald-500/30 text-emerald-300";
    case "archived":
    default:
      return "bg-[#181922] border-white/[0.08] text-zinc-400";
  }
}

export default function AdminContactsPage() {
  const { currentUser, dashboardHref } = usePlatform();
  const isSuperAdmin = currentUser?.role === "super_admin";

  const [submissions, setSubmissions] = useState<ContactItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 25,
    totalPages: 1,
  });
  const [stats, setStats] = useState<ContactStats>({
    total: 0,
    newCount: 0,
    inReviewCount: 0,
    resolvedCount: 0,
  });

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [topicFilter, setTopicFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Inspect / Edit Modal
  const [selectedItem, setSelectedItem] = useState<ContactItem | null>(null);
  const [modalStatus, setModalStatus] = useState<ContactStatus>("new");
  const [modalNotes, setModalNotes] = useState("");
  const [savingUpdate, setSavingUpdate] = useState(false);

  // Delete Modal
  const [deletingItem, setDeletingItem] = useState<ContactItem | null>(null);
  const [deletingSubmitting, setDeletingSubmitting] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setErrorBanner(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
      });
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (topicFilter !== "all") params.set("topic", topicFilter);

      const res = await fetch(`/api/admin/contacts?${params.toString()}`, {
        cache: "no-store",
      });

      if (res.status === 401 || res.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load contact inquiries.");
      }

      setAccessDenied(false);
      setSubmissions(data.submissions || []);
      if (data.pagination) setPagination(data.pagination);
      if (data.stats) setStats(data.stats);
    } catch (err: any) {
      setErrorBanner(err.message || "Unable to fetch contact submissions.");
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, statusFilter, topicFilter]);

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
    fetchContacts();
  }, [currentUser, fetchContacts]);

  const openInspectModal = (item: ContactItem) => {
    setSelectedItem(item);
    setModalStatus(item.status);
    setModalNotes(item.adminNotes || "");
  };

  const handleSaveInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    setSavingUpdate(true);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/admin/contacts/${selectedItem._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: modalStatus,
          adminNotes: modalNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update submission.");
      }
      showToast(`Updated inquiry from ${selectedItem.email}.`);
      setSelectedItem(null);
      await fetchContacts();
    } catch (err: any) {
      setErrorBanner(err.message || "Failed to save triage changes.");
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleQuickStatus = async (item: ContactItem, nextStatus: ContactStatus) => {
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/admin/contacts/${item._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update status.");
      }
      showToast(`Marked inquiry as ${nextStatus.replace("_", " ")}.`);
      await fetchContacts();
    } catch (err: any) {
      setErrorBanner(err.message || "Status update failed.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeletingSubmitting(true);
    setErrorBanner(null);
    try {
      const res = await fetch(`/api/admin/contacts/${deletingItem._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete submission.");
      }
      showToast(`Deleted inquiry from ${deletingItem.email}.`);
      setDeletingItem(null);
      await fetchContacts();
    } catch (err: any) {
      setErrorBanner(err.message || "Deletion failed.");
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
              Contact inquiry inbox and customer triage tools are restricted to Super Admin accounts.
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
          title="Contact Inquiries"
          subtitle="Review, triage, and track messages submitted via the public /contact form."
        >
          <Link
            href={dashboardHref("/admin/users")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#111218] border border-white/[0.08] text-xs font-medium text-zinc-300 hover:text-white hover:border-white/[0.16] transition-colors"
          >
            <Users className="w-3.5 h-3.5 text-zinc-400" />
            User Management
            <ArrowUpRight className="w-3 h-3 text-zinc-500" />
          </Link>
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
            onClick={() => fetchContacts()}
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
              <span>Total Inquiries</span>
              <Inbox className="w-4 h-4 text-zinc-500" />
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-white">
              {stats.total.toLocaleString()}
            </div>
            <p className="text-[11px] text-zinc-500">All recorded contact submissions</p>
          </div>

          <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>New / Unread</span>
              <Mail className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-white">
              {stats.newCount.toLocaleString()}
            </div>
            <p className="text-[11px] text-zinc-500">Awaiting initial review</p>
          </div>

          <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>In Review</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-white">
              {stats.inReviewCount.toLocaleString()}
            </div>
            <p className="text-[11px] text-zinc-500">Assigned or pending reply</p>
          </div>

          <div className="bg-[#111218] border border-white/[0.08] rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Resolved</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-mono tabular-nums font-semibold text-white">
              {stats.resolvedCount.toLocaleString()}
            </div>
            <p className="text-[11px] text-zinc-500">Completed support threads</p>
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
              placeholder="Search sender name, email, company, subject, or message..."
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
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              aria-label="Filter by status"
              className="px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-white/25"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="in_review">In Review</option>
              <option value="resolved">Resolved</option>
              <option value="archived">Archived</option>
            </select>

            <select
              value={topicFilter}
              onChange={(e) => {
                setPage(1);
                setTopicFilter(e.target.value);
              }}
              aria-label="Filter by topic"
              className="px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-xs text-zinc-200 focus:outline-none focus:border-white/25"
            >
              <option value="all">All Topics</option>
              <option value="general">General</option>
              <option value="enterprise">Enterprise</option>
              <option value="support">Technical Support</option>
              <option value="billing">Billing &amp; Refunds</option>
              <option value="security">Privacy &amp; Security</option>
              <option value="partnership">Partnerships</option>
            </select>
          </div>
        </div>

        {/* Submissions Table */}
        <div className="bg-[#111218] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#0e0f15] text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  <th className="py-3 px-4">Sender</th>
                  <th className="py-3 px-4">Topic</th>
                  <th className="py-3 px-4">Subject &amp; Preview</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {loading && submissions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-zinc-500">
                      Loading contact submissions...
                    </td>
                  </tr>
                ) : submissions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-zinc-500">
                      No contact submissions match your current filters.
                    </td>
                  </tr>
                ) : (
                  submissions.map((item) => (
                    <tr
                      key={item._id}
                      className="hover:bg-white/[0.02] transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 min-w-[200px]">
                        <div className="font-medium text-white">{item.name}</div>
                        <div className="font-mono text-[11px] text-zinc-400">
                          {item.email}
                        </div>
                        {item.company && (
                          <div className="inline-flex items-center gap-1 text-[11px] text-zinc-500 mt-0.5">
                            <Building2 className="w-3 h-3" />
                            <span>{item.company}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#181922] border border-white/[0.08] text-[11px] font-mono text-zinc-300 uppercase">
                          {item.topic}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-medium text-zinc-100 line-clamp-1">
                          {item.subject}
                        </div>
                        <p className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5 leading-relaxed">
                          {item.message}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${getStatusBadgeClasses(
                            item.status
                          )}`}
                        >
                          {item.status.replace("_", " ")}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-400 whitespace-nowrap">
                        {formatDateTime(item.createdAt)}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openInspectModal(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#181922] border border-white/[0.08] text-zinc-200 hover:bg-white/[0.08] hover:text-white transition-colors text-[11px] font-medium"
                          >
                            <Eye className="w-3 h-3" />
                            Inspect
                          </button>
                          {item.status !== "resolved" && (
                            <button
                              type="button"
                              onClick={() => handleQuickStatus(item, "resolved")}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20 transition-colors text-[11px] font-medium"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Resolve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeletingItem(item)}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 hover:bg-red-500/20 transition-colors text-[11px] font-medium"
                            aria-label={`Delete inquiry from ${item.email}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-white/[0.08] bg-[#0e0f15] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-400">
            <div className="font-mono tabular-nums">
              Showing {submissions.length} of {pagination.total.toLocaleString()}{" "}
              inquiries (Page {pagination.page} of {pagination.totalPages})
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

      {/* Inspect & Triage Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-[#111218] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden my-8">
            <div className="px-5 py-4 border-b border-white/[0.08] bg-[#0e0f15] flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-white truncate">
                  {selectedItem.subject}
                </h2>
                <p className="text-[11px] text-zinc-400 font-mono">
                  {selectedItem.name} &lt;{selectedItem.email}&gt;
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="text-zinc-400 hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveInspection} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-[#090a0f] border border-white/[0.08]">
                  <div className="text-[10px] uppercase text-zinc-500">Topic</div>
                  <div className="font-mono text-white mt-0.5 uppercase">
                    {selectedItem.topic}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#090a0f] border border-white/[0.08]">
                  <div className="text-[10px] uppercase text-zinc-500">Company</div>
                  <div className="text-white mt-0.5">
                    {selectedItem.company || "Not provided"}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#090a0f] border border-white/[0.08]">
                  <div className="text-[10px] uppercase text-zinc-500">Submitted</div>
                  <div className="font-mono text-zinc-200 mt-0.5">
                    {formatDateTime(selectedItem.createdAt)}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-zinc-300">
                  Full Message
                </div>
                <div className="p-4 rounded-lg bg-[#090a0f] border border-white/[0.08] text-zinc-200 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                  {selectedItem.message}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-zinc-300">
                    Triage Status
                  </label>
                  <select
                    value={modalStatus}
                    onChange={(e) =>
                      setModalStatus(e.target.value as ContactStatus)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white focus:outline-none focus:border-white/25"
                  >
                    <option value="new">New</option>
                    <option value="in_review">In Review</option>
                    <option value="resolved">Resolved</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <a
                    href={`mailto:${encodeURIComponent(
                      selectedItem.email
                    )}?subject=${encodeURIComponent(`Re: ${selectedItem.subject}`)}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#181922] border border-white/[0.08] text-zinc-200 hover:text-white hover:border-white/[0.16] transition-colors font-medium"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Reply via Email Client
                    <ArrowUpRight className="w-3 h-3 text-zinc-400" />
                  </a>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-medium text-zinc-300">
                  Internal Admin Notes
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  placeholder="Record resolution steps, billing ID, or follow-up details..."
                  className="w-full px-3 py-2 rounded-lg bg-[#090a0f] border border-white/[0.08] text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
                />
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="px-3.5 py-2 rounded-lg bg-[#181922] border border-white/[0.08] text-zinc-300 hover:text-white font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingUpdate}
                  className="px-4 py-2 rounded-lg bg-white text-zinc-950 font-semibold hover:bg-zinc-200 transition-colors disabled:opacity-50"
                >
                  {savingUpdate ? "Saving..." : "Save Triage Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deletingItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111218] border border-white/[0.1] rounded-xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08] bg-[#0e0f15] flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-400">
                <Archive className="w-4 h-4" />
                <h2 className="text-sm font-semibold text-white">
                  Delete Contact Inquiry
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                className="text-zinc-400 hover:text-white"
                aria-label="Close delete modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <p className="text-zinc-300 leading-relaxed">
                Delete the inquiry{" "}
                <span className="font-semibold text-white">
                  &quot;{deletingItem.subject}&quot;
                </span>{" "}
                from{" "}
                <span className="font-mono text-zinc-200">
                  {deletingItem.email}
                </span>
                ? This permanently removes the record from MongoDB.
              </p>
              <div className="pt-2 border-t border-white/[0.08] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeletingItem(null)}
                  className="px-3.5 py-2 rounded-lg bg-[#181922] border border-white/[0.08] text-zinc-300 hover:text-white font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deletingSubmitting}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-500 transition-colors disabled:opacity-40"
                >
                  {deletingSubmitting ? "Deleting..." : "Delete Inquiry"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
