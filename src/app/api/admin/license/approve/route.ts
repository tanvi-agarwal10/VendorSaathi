import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { redis } from "@/lib/redis";
import { randomUUID } from "crypto";
import logger from "@/lib/logger";

export async function POST(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success || auth.payload.role !== "ADMIN") {
      logger.warn("Unauthorized license approval attempt");
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { request_id } = await req.json();

    const licenseRequest = await prisma.licenseRequest.findUnique({
      where: { request_id },
      include: { vendor: true },
    });

    if (!licenseRequest || licenseRequest.status !== "PENDING") {
      logger.warn(`Invalid or non-pending request approval attempt: ${request_id}`);
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    logger.info(`Approving license request ${request_id} (Type: ${licenseRequest.request_type}) by admin ${auth.payload.user_id}`);

    // Process based on request type
    await prisma.$transaction(async (tx) => {
      if (licenseRequest.request_type === "UPDATE") {
        const changes = licenseRequest.request_data as Record<string, unknown>;
        await tx.vendor.update({
          where: { vendor_id: licenseRequest.vendor_id },
          data: changes,
        });
      } else if (licenseRequest.request_type === "ISSUE") {
        const issueDate = new Date();
        const expiryDate = new Date();
        expiryDate.setFullYear(issueDate.getFullYear() + 1); // 1 year validity

        await tx.license.create({
          data: {
            license_uid: `LIC-${randomUUID().slice(0, 8).toUpperCase()}`,
            vendor_id: licenseRequest.vendor_id,
            issue_date: issueDate,
            expiry_date: expiryDate,
            status: "ACTIVE",
            created_by: auth.payload.user_id,
          },
        });
      } else if (licenseRequest.request_type === "RENEW") {
        // Find existing license (most recent)
        const license = await tx.license.findFirst({
            where: { vendor_id: licenseRequest.vendor_id },
            orderBy: { expiry_date: 'desc' }
        });
        
        if (license) {
             const newExpiry = new Date(license.expiry_date < new Date() ? new Date() : license.expiry_date);
             newExpiry.setFullYear(newExpiry.getFullYear() + 1);
             
             await tx.license.update({
                 where: { license_id: license.license_id },
                 data: { expiry_date: newExpiry, status: 'ACTIVE' }
             });
        }
      }

      await tx.licenseRequest.update({
        where: { request_id },
        data: {
          status: "APPROVED",
          reviewed_by: auth.payload.user_id,
          reviewed_at: new Date(),
        },
      });
    });

    await redis.del("admin:license-requests:pending");
    logger.info(`License request ${request_id} approved successfully`);

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error("Error approving request:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
