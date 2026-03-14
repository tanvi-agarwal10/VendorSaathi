import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import logger from "@/lib/logger";

export async function POST(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success) {
      logger.warn("Unauthorized license update attempt");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { vendor_id, changes } = await req.json();

    logger.info(`Processing license update for vendor ${vendor_id} by user ${auth.payload.user_id}`);

    // Ensure the user owns this vendor profile
    const vendor = await prisma.vendor.findUnique({
      where: { user_id: auth.payload.user_id },
    });

    if (!vendor || vendor.vendor_id !== vendor_id) {
      logger.warn(`Forbidden update attempt: User ${auth.payload.user_id} tried to update vendor ${vendor_id}`);
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Create a license request for update
    const licenseRequest = await prisma.licenseRequest.create({
      data: {
        vendor_id: vendor_id,
        request_type: "UPDATE",
        request_data: changes, // JSON data
        status: "PENDING",
      },
    });

    logger.info(`License update request created: ${licenseRequest.request_id}`);
    return NextResponse.json(licenseRequest, { status: 201 });
  } catch (error) {
    logger.error("Error creating license update request:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
