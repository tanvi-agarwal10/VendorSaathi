import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { redis } from "@/lib/redis";
import logger from "@/lib/logger";

export async function GET(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success || auth.payload.role !== "ADMIN") {
      logger.warn("Unauthorized admin dashboard access attempt");
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const cacheKey = "admin:dashboard:stats";
    // Invalidate cache for debugging purposes to ensure fresh data
    // await redis.del(cacheKey); 
    
    const cachedData = await redis.get(cacheKey);

    if (cachedData) {
      logger.info("Serving admin dashboard stats from cache");
      return NextResponse.json(JSON.parse(cachedData));
    }

    logger.info("Fetching admin dashboard stats from DB");

    const totalVendors = await prisma.vendor.count();
    
    // Fix: Count ALL licenses, not just active ones, for "Issued Licenses" card?
    // Or keep as "Active"? The image shows "Issued Licenses" with subtitle "Active licenses"
    // So status: "ACTIVE" is correct for the card subtitle.
    const issuedLicenses = await prisma.license.count({
      where: { status: "ACTIVE" }
    });
    
    const pendingLicenses = await prisma.licenseRequest.count({
      where: { status: "PENDING" }
    });
    
    const expiredLicenses = await prisma.license.count({
      where: { status: "EXPIRED" }
    });

    // Fix: Fetch recent vendors and their associated licenses correctly
    // The previous query was looking for `licenses` relation on `vendor`, but the relation name might be different or empty
    const recentVendors = await prisma.vendor.findMany({
      take: 5,
      orderBy: { created_at: "desc" },
      include: {
        licenses: {
          take: 1,
          orderBy: { issue_date: 'desc' }
        }
      }
    });

    const stats = {
      totalVendors,
      issuedLicenses,
      pendingLicenses,
      expiredLicenses,
      recentVendors: recentVendors.map(v => {
        const license = v.licenses && v.licenses.length > 0 ? v.licenses[0] : null;
        return {
          id: v.vendor_id,
          name: v.full_name,
          licenseId: license ? license.license_uid : 'N/A',
          issueDate: license ? new Date(license.issue_date).toLocaleDateString() : 'N/A',
          expiryDate: license ? new Date(license.expiry_date).toLocaleDateString() : 'N/A'
        };
      })
    };

    await redis.set(cacheKey, JSON.stringify(stats), "EX", 60); // Cache for 60s
    return NextResponse.json(stats);

  } catch (error) {
    logger.error("Error fetching admin dashboard stats:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
