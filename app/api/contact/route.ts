import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import ContactSubmission, { ContactTopic } from "@/models/ContactSubmission";

export const dynamic = "force-dynamic";

const ALLOWED_TOPICS: ContactTopic[] = [
  "general",
  "enterprise",
  "support",
  "billing",
  "security",
  "partnership",
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * POST /api/contact
 * Public endpoint to validate and store Contact Us form inquiries in MongoDB.
 */
export async function POST(req: NextRequest) {
  try {
    let body: Record<string, any>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    // Silent drop for automated bots filling the hidden honeypot field
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json(
        {
          success: true,
          message: "Thank you. Your inquiry has been submitted.",
        },
        { status: 201 }
      );
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const company = typeof body.company === "string" ? body.company.trim() : "";
    const rawTopic = typeof body.topic === "string" ? body.topic.trim() : "general";
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!name || name.length < 2 || name.length > 120) {
      return NextResponse.json(
        { error: "Please provide your full name (2-120 characters)." },
        { status: 400 }
      );
    }
    if (!email || !EMAIL_REGEX.test(email) || email.length > 180) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }
    if (company.length > 140) {
      return NextResponse.json(
        { error: "Company name must be 140 characters or fewer." },
        { status: 400 }
      );
    }
    if (!subject || subject.length < 3 || subject.length > 200) {
      return NextResponse.json(
        { error: "Please enter a subject (3-200 characters)." },
        { status: 400 }
      );
    }
    if (!message || message.length < 10 || message.length > 4000) {
      return NextResponse.json(
        { error: "Please describe your inquiry (10-4000 characters)." },
        { status: 400 }
      );
    }

    const topic: ContactTopic = ALLOWED_TOPICS.includes(rawTopic as ContactTopic)
      ? (rawTopic as ContactTopic)
      : "general";

    await connectDB();

    const userAgent = (req.headers.get("user-agent") || "").slice(0, 300);

    const created = await ContactSubmission.create({
      name,
      email,
      company,
      topic,
      subject,
      message,
      status: "new",
      source: "public_contact_form",
      userAgent,
    });

    return NextResponse.json(
      {
        success: true,
        id: created._id.toString(),
        message: "Thank you. Your inquiry has been recorded and routed to our team.",
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("Contact POST error:", err);
    return NextResponse.json(
      { error: "Unable to submit your inquiry right now. Please try again shortly." },
      { status: 500 }
    );
  }
}
