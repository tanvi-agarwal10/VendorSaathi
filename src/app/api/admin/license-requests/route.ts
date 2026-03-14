import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { redis } from "@/lib/redis";

export async function GET(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success || auth.payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const cacheKey = "admin:license-requests:pending";
    const cachedData = await redis.get(cacheKey);

    if (cachedData) {
      return NextResponse.json({ requests: JSON.parse(cachedData) });
    }

    const requests = await prisma.licenseRequest.findMany({
      where: { status: "PENDING" },
      include: { 
        vendor: {
          include: {
            user: {
              select: { email: true }
            }
          }
        } 
      },
      orderBy: { created_at: "desc" },
    });

    await redis.set(cacheKey, JSON.stringify(requests), "EX", 60);

    return NextResponse.json({ requests });
  } catch (error) {
    console.error("Error fetching license requests:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
