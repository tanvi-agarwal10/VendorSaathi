import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { redis } from "@/lib/redis";
import logger from "@/lib/logger";

export async function GET(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success) {
      logger.warn("Unauthorized dashboard access attempt");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = auth.payload.user_id;
    const cacheKey = `vendor:dashboard:${userId}`;
    const cachedData = await redis.get(cacheKey);

    if (cachedData) {
      logger.info(`Serving dashboard data from cache for user ${userId}`);
      return NextResponse.json(JSON.parse(cachedData));
    }

    logger.info(`Fetching dashboard data from DB for user ${userId}`);

    const vendor = await prisma.vendor.findUnique({
      where: { user_id: userId },
      include: {
        licenses: {
          orderBy: { issue_date: 'desc' },
          take: 1
        },
        licenseRequests: {
          orderBy: { created_at: 'desc' },
          take: 5
        },
        _count: {
          select: { licenseRequests: true }
        }
      }
    });

    if (!vendor) {
      logger.info(`Vendor profile not found for user ${userId}`);
      return NextResponse.json({
        hasProfile: false,
        stats: {
          licenseId: 'N/A',
          status: 'No Profile',
          issueDate: 'N/A',
          expiryDate: 'N/A',
          daysRemaining: 0,
          pendingRequests: 0,
          totalApplications: 0
        },
        recentApplications: []
      });
    }

    const activeLicense = vendor.licenses[0];
    const pendingRequestsCount = await prisma.licenseRequest.count({
      where: {
        vendor_id: vendor.vendor_id,
        status: "PENDING"
      }
    });

    let daysRemaining = 0;
    if (activeLicense && activeLicense.status === 'ACTIVE') {
      const now = new Date();
      const expiry = new Date(activeLicense.expiry_date);
      const diffTime = expiry.getTime() - now.getTime();
      daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    const dashboardData = {
      hasProfile: true,
      stats: {
        licenseId: activeLicense?.license_uid || 'N/A',
        status: activeLicense?.status || 'No License',
        issueDate: activeLicense ? new Date(activeLicense.issue_date).toLocaleDateString() : 'N/A',
        expiryDate: activeLicense ? new Date(activeLicense.expiry_date).toLocaleDateString() : 'N/A',
        daysRemaining: daysRemaining > 0 ? daysRemaining : 0,
        pendingRequests: pendingRequestsCount,
        totalApplications: vendor._count.licenseRequests
      },
      recentApplications: vendor.licenseRequests.map(req => ({
        id: req.request_id,
        type: req.request_type,
        status: req.status,
        date: new Date(req.created_at).toLocaleDateString()
      }))
    };

    await redis.set(cacheKey, JSON.stringify(dashboardData), "EX", 60); // Cache for 60s
    return NextResponse.json(dashboardData);

  } catch (error) {
    logger.error("Error fetching vendor dashboard data:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
