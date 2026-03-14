import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import logger from "@/lib/logger";

export async function POST(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success) {
      logger.warn("Unauthorized license application attempt");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { full_name, dob, phone_number, aadhaar_number, pan_number, address, photo_url } = await req.json();

    logger.info(`Processing license application for user ${auth.payload.user_id}`);

    // Check if vendor profile already exists for this user
    let vendor = await prisma.vendor.findUnique({
      where: { user_id: auth.payload.user_id },
    });

    if (!vendor) {
      logger.info(`Creating new vendor profile for user ${auth.payload.user_id}`);
      // Create vendor profile
      vendor = await prisma.vendor.create({
        data: {
          user_id: auth.payload.user_id,
          full_name,
          dob: new Date(dob),
          phone_number,
          aadhaar_number,
          pan_number,
          address,
          photo_url,
        },
      });
    }

    // Check for existing pending requests
    const existingRequest = await prisma.licenseRequest.findFirst({
      where: {
        vendor_id: vendor.vendor_id,
        status: "PENDING",
      },
    });

    if (existingRequest) {
      logger.warn(`Duplicate license request attempt by vendor ${vendor.vendor_id}`);
      return NextResponse.json(
        { error: "A pending license request already exists." },
        { status: 400 }
      );
    }

    // Create license request
    const licenseRequest = await prisma.licenseRequest.create({
      data: {
        vendor_id: vendor.vendor_id,
        request_type: "ISSUE",
        request_data: {}, // Initial application data is in vendor profile
        status: "PENDING",
      },
    });

    logger.info(`License request created successfully: ${licenseRequest.request_id}`);
    return NextResponse.json(licenseRequest, { status: 201 });
  } catch (error) {
    logger.error("Error applying for license:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
