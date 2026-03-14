
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function checkData() {
  console.log("Checking database...");
  const licenseCount = await prisma.license.count();
  console.log(`Total Licenses: ${licenseCount}`);

  if (licenseCount > 0) {
    const licenses = await prisma.license.findMany({
        take: 5,
        include: { vendor: true }
    });
    console.log("Sample Licenses:", JSON.stringify(licenses, null, 2));
  } else {
    console.log("No licenses found in DB.");
  }
}

checkData()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
