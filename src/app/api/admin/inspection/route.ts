import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success || auth.payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const inspections = await prisma.inspection.findMany({
      include: {
        vendor: { select: { full_name: true } },
        license: { select: { license_uid: true } }
      },
      orderBy: { inspection_date: 'desc' }
    });

    return NextResponse.json({ inspections });
  } catch (error) {
    console.error("Error fetching inspections:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const auth = getAuth(req);
    if (!auth.success || auth.payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { vendor_id, license_id, inspection_date, remarks, status } = await req.json();

    const inspection = await prisma.inspection.create({
      data: {
        vendor_id,
        license_id,
        inspection_date: new Date(inspection_date),
        remarks,
        status, // PASSED, FAILED, PENDING
        inspected_by: auth.payload.user_id,
      },
    });

    return NextResponse.json(inspection, { status: 201 });
  } catch (error) {
    console.error("Error creating inspection:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
