import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import ContactSubmission from "@/models/ContactSubmission";

export const dynamic = "force-dynamic";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * GET /api/admin/contacts
 * Super Administrator endpoint to list, search, and filter contact form submissions.
 */
export async function GET(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser(req);
    if (!currentUser) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (currentUser.role !== "super_admin") {
      return NextResponse.json(
        { error: "Super Administrator authorization required" },
        { status: 403 }
      );
    }

    await connectDB();

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get("search") || "").trim();
    const status = (searchParams.get("status") || "all").trim();
    const topic = (searchParams.get("topic") || "all").trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(100, Math.max(5, parseInt(searchParams.get("limit") || "25", 10)));

    const query: Record<string, any> = {};

    if (["new", "in_review", "resolved", "archived"].includes(status)) {
      query.status = status;
    }

    if (
      ["general", "enterprise", "support", "billing", "security", "partnership"].includes(topic)
    ) {
      query.topic = topic;
    }

    if (search) {
      const regex = new RegExp(escapeRegExp(search), "i");
      query.$or = [
        { name: regex },
        { email: regex },
        { company: regex },
        { subject: regex },
        { message: regex },
      ];
    }

    const skip = (page - 1) * limit;

    const [submissions, total, totalAll, newCount, inReviewCount, resolvedCount] =
      await Promise.all([
        ContactSubmission.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        ContactSubmission.countDocuments(query),
        ContactSubmission.countDocuments({}),
        ContactSubmission.countDocuments({ status: "new" }),
        ContactSubmission.countDocuments({ status: "in_review" }),
        ContactSubmission.countDocuments({ status: "resolved" }),
      ]);

    return NextResponse.json({
      success: true,
      submissions: submissions.map((s: any) => ({
        _id: s._id.toString(),
        name: s.name,
        email: s.email,
        company: s.company || "",
        topic: s.topic || "general",
        subject: s.subject,
        message: s.message,
        status: s.status || "new",
        adminNotes: s.adminNotes || "",
        source: s.source || "public_contact_form",
        resolvedAt: s.resolvedAt || null,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      stats: {
        total: totalAll,
        newCount,
        inReviewCount,
        resolvedCount,
      },
    });
  } catch (err: any) {
    console.error("Admin contacts GET error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to load contact submissions" },
      { status: 500 }
    );
  }
}
