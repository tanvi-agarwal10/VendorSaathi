import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

console.log("🌱 Seed started");

async function main() {
  const hashedPassword = await bcrypt.hash("admin123", 10);

  // Seed Admin
  await prisma.user.upsert({
    where: { email: "admin@vendorsaathi.com" },
    update: {
      password_hash: hashedPassword,
    },
    create: {
      email: "admin@vendorsaathi.com",
      password_hash: hashedPassword,
      full_name: "System Admin",
      role: "ADMIN",
      is_active: true,
    },
  });

  // Seed Vendor
  const vendorUser = await prisma.user.upsert({
    where: { email: "vendor@vendorsaathi.com" },
    update: {
      password_hash: hashedPassword,
    },
    create: {
      email: "vendor@vendorsaathi.com",
      password_hash: hashedPassword,
      full_name: "Demo Vendor",
      role: "VENDOR",
      is_active: true,
    },
  });

  // Ensure Vendor profile exists for the seeded vendor user
  const existingVendorProfile = await prisma.vendor.findUnique({
    where: { user_id: vendorUser.user_id },
  });

  if (!existingVendorProfile) {
    await prisma.vendor.create({
      data: {
        user_id: vendorUser.user_id,
        full_name: "Demo Vendor",
        dob: new Date("1990-01-01"),
        phone_number: "9876543210",
        aadhaar_number: "123456789012",
        pan_number: "ABCDE1234F",
        address: "123 Railway Station Road, New Delhi",
      },
    });
  }

  console.log("✅ Seed completed");
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
