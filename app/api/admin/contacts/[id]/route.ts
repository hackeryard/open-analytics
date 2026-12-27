import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getCurrentUser } from "@/lib/auth";
import ContactSubmission, { ContactStatus } from "@/models/ContactSubmission";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES: ContactStatus[] = ["new", "in_review", "resolved", "archived"];

/**
 * PATCH /api/admin/contacts/[id]
 * Super Administrator endpoint to update inquiry status and internal triage notes.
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
      return NextResponse.json(
        { error: "Super Administrator authorization required" },
        { status: 403 }
      );
    }

    const { id } = params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 });
    }

    await connectDB();

    const submission = await ContactSubmission.findById(id);
    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    const body = await req.json();

    if (body.status !== undefined) {
      if (!ALLOWED_STATUSES.includes(body.status)) {
        return NextResponse.json({ error: "Invalid submission status" }, { status: 400 });
      }
      submission.status = body.status;
      if (body.status === "resolved") {
        submission.resolvedBy = admin._id;
        submission.resolvedAt = new Date();
      } else if (body.status === "new" || body.status === "in_review") {
        submission.resolvedBy = null;
        submission.resolvedAt = null;
      }
    }

    if (typeof body.adminNotes === "string") {
      submission.adminNotes = body.adminNotes.trim().slice(0, 2000);
    }

    await submission.save();

    return NextResponse.json({
      success: true,
      message: "Updated contact submission.",
      submission: {
        _id: submission._id.toString(),
        name: submission.name,
        email: submission.email,
        company: submission.company || "",
        topic: submission.topic,
        subject: submission.subject,
        message: submission.message,
        status: submission.status,
        adminNotes: submission.adminNotes || "",
        resolvedAt: submission.resolvedAt || null,
        createdAt: submission.createdAt,
        updatedAt: submission.updatedAt,
      },
    });
  } catch (err: any) {
    console.error("Admin contact PATCH error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to update submission" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/contacts/[id]
 * Super Administrator endpoint to delete a contact submission record.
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
      return NextResponse.json(
        { error: "Super Administrator authorization required" },
        { status: 403 }
      );
    }

    const { id } = params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 });
    }

    await connectDB();

    const deleted = await ContactSubmission.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Deleted contact submission from ${deleted.email}.`,
    });
  } catch (err: any) {
    console.error("Admin contact DELETE error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to delete submission" },
      { status: 500 }
    );
  }
}
