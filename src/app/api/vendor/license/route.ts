import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { redis } from "@/lib/redis";

export async function GET(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const cacheKey = `vendor:license:${auth.payload.user_id}`;
    const cachedData = await redis.get(cacheKey);

    if (cachedData) {
      return NextResponse.json(JSON.parse(cachedData));
    }

    // Get vendor_id first
    const vendor = await prisma.vendor.findUnique({
      where: { user_id: auth.payload.user_id },
    });

    if (!vendor) {
      return NextResponse.json({ error: "Vendor profile not found" }, { status: 404 });
    }

    const license = await prisma.license.findFirst({
      where: { vendor_id: vendor.vendor_id },
      orderBy: { issue_date: 'desc' } // Get latest
    });

    if (!license) {
        return NextResponse.json({ found: false });
    }

    await redis.set(cacheKey, JSON.stringify({ found: true, ...license }), "EX", 300);

    return NextResponse.json({ found: true, ...license });
  } catch (error) {
    console.error("Error fetching vendor license:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
