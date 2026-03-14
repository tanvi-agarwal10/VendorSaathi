import { NextResponse } from "next/server";
import { getAuthWithRole, authResponse } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";

/**
 * GET /api/admin/vendors – list vendors (ADMIN only).
 */
export async function GET(req: Request) {
  const auth = getAuthWithRole(req, "ADMIN");
  if (!auth.success) return authResponse(auth);

  const cacheKey = "admin:vendors:all";
  const cachedData = await redis.get(cacheKey);

  if (cachedData) {
    return NextResponse.json({ success: true, vendors: JSON.parse(cachedData) });
  }

  const vendors = await prisma.vendor.findMany({
    include: { user: { select: { email: true, role: true, is_active: true } } },
  });

  await redis.set(cacheKey, JSON.stringify(vendors), "EX", 300); // 5 mins cache

  return NextResponse.json({ success: true, vendors });
}
