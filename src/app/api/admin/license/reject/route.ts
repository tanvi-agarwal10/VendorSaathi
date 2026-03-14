import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { redis } from "@/lib/redis";
import logger from "@/lib/logger";

export async function POST(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success || auth.payload.role !== "ADMIN") {
      logger.warn("Unauthorized license rejection attempt");
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { request_id } = await req.json();

    const licenseRequest = await prisma.licenseRequest.findUnique({
      where: { request_id },
    });

    if (!licenseRequest || licenseRequest.status !== "PENDING") {
      logger.warn(`Invalid or non-pending request rejection attempt: ${request_id}`);
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    logger.info(`Rejecting license request ${request_id} by admin ${auth.payload.user_id}`);

    await prisma.licenseRequest.update({
      where: { request_id },
      data: {
        status: "REJECTED",
        reviewed_by: auth.payload.user_id,
        reviewed_at: new Date(),
      },
    });

    await redis.del("admin:license-requests:pending");
    logger.info(`License request ${request_id} rejected successfully`);

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error("Error rejecting request:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
