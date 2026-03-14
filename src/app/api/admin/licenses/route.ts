import { NextResponse } from "next/server";
import { getAuthWithRole, authResponse } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";

export async function GET(req: Request) {
  const auth = getAuthWithRole(req, "ADMIN");
  if (!auth.success) return authResponse(auth);

  const cacheKey = "admin:licenses:all";
  // Attempt to delete the cache key first to force a refresh for debugging purposes
  // In a real scenario, we might want a better invalidation strategy
  // await redis.del(cacheKey); 
  
  const cachedData = await redis.get(cacheKey);

  if (cachedData) {
    // Check if cached data is actually an empty array when it shouldn't be
    const parsedCache = JSON.parse(cachedData);
    if (Array.isArray(parsedCache) && parsedCache.length > 0) {
        return NextResponse.json({ success: true, licenses: parsedCache });
    }
  }

  // If cache is empty or invalid, fetch from DB
  const licenses = await prisma.license.findMany({
    include: { 
      vendor: { 
        include: { 
          user: { select: { email: true } } 
        } 
      } 
    },
    orderBy: { issue_date: 'desc' }
  });

  // Only cache if we actually got some data, or set a shorter TTL for empty results
  if (licenses.length > 0) {
      await redis.set(cacheKey, JSON.stringify(licenses), "EX", 300);
  }

  return NextResponse.json({ success: true, licenses });
}
