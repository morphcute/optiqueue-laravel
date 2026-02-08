import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function main() {
  const email = process.argv[2] || "admin@example.com";
  const password = process.argv[3] || "admin123";
  const name = process.argv[4] || "Administrator";

  console.log(`Creating admin user: ${email}`);

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    // Prisma schema does not have Email as @unique, only student_id is unique.
    // So we can't use upsert with Email. We have to check first.
    
    const existingUser = await prisma.user.findFirst({
      where: { Email: email },
    });

    if (existingUser) {
      const user = await prisma.user.update({
        where: { UserID: existingUser.UserID },
        data: {
          Password: hashedPassword,
          Role: "ADMINISTRATOR",
          status: "Active",
        },
      });
      console.log(`\n✅ Admin user updated (ID: ${user.UserID})`);
    } else {
      const user = await prisma.user.create({
        data: {
          Name: name,
          Username: email.split("@")[0],
          Email: email,
          Password: hashedPassword,
          Role: "ADMINISTRATOR",
          AssignedCounterID: 0,
          status: "Active",
          LoggedIn: "No",
        },
      });
      console.log(`\n✅ Admin user created (ID: ${user.UserID})`);
    }

    console.log(`--------------------------------`);
    console.log(`Email:    ${email}`);
    console.log(`Password: ${password}`);
    console.log(`Role:     ADMINISTRATOR`);
    console.log(`--------------------------------\n`);
  } catch (error) {
    console.error("Error creating admin:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
