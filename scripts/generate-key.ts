import { createLicense } from "../src/lib/license";
import { prisma } from "../src/lib/prisma";

async function main() {
  const clientName = process.argv[2] || "OptiQueue Developer";
  const days = parseInt(process.argv[3] || "365", 10);

  console.log(`\n🔑 Generating License for: ${clientName}`);
  console.log(`📅 Validity: ${days} days`);

  try {
    const license = await createLicense(clientName, days);
    
    console.log("\n✅ License Generated & Saved to DB!");
    console.log("------------------------------------------------");
    console.log(`KEY:   \x1b[32m${license.key}\x1b[0m`);
    console.log("------------------------------------------------");
    console.log("Copy this key and enter it in the activation screen.\n");
  } catch (error) {
    console.error("Error generating license:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
