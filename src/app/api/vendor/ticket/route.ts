import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { vendor_id, subject, description } = await req.json();

    const vendor = await prisma.vendor.findUnique({
      where: { user_id: auth.payload.user_id },
    });

    if (!vendor || vendor.vendor_id !== vendor_id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        vendor_id,
        subject,
        description,
        status: "OPEN",
      },
    });

    return NextResponse.json(ticket, { status: 201 });
  } catch (error) {
    console.error("Error creating ticket:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
