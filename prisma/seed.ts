import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting seed...");

  // 1. Create Default Department
  const department = await prisma.department.create({
    data: {
      name: "General Services",
      status: "Active",
    },
  });
  console.log("✅ Department created: General Services");

  // 2. Create Default Service
  const service = await prisma.service.create({
    data: {
      departmentId: department.departmentId,
      Name: "Inquiry",
      Prefix: "A",
      status: "Active",
      Instructions: "Please wait for your number.",
    },
  });
  console.log("✅ Service created: Inquiry");

  // 3. Create Default Counter
  const counter = await prisma.counter.create({
    data: {
      Name: "Counter 1",
      AssignedService: service.ServiceID,
      AssignedService1: service.ServiceID,
      AssignedService2: 0,
      AssignedService3: 0,
      AssignedService4: 0,
      status: "Active",
    },
  });
  console.log("✅ Counter created: Counter 1");

  // 4. Create Master Admin
  const email = "evangelistakimlester@gmail.com";
  const password = await bcrypt.hash("master123", 10);

  const existingUser = await prisma.user.findFirst({
    where: { Email: email },
  });

  if (!existingUser) {
    await prisma.user.create({
      data: {
        Name: "Master Admin",
        Username: "master",
        Email: email,
        Password: password,
        Role: "ADMINISTRATOR",
        AssignedCounterID: 0,
        status: "Active",
      },
    });
    console.log("✅ Master Admin created");
  } else {
    console.log("ℹ️ Master Admin already exists");
  }

  // 5. Create Default Login Settings
  await prisma.loginSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      title: "Welcome to OptiQueue",
      description: "Smart Queue Management System",
    },
  });
  console.log("✅ Login settings initialized");

  console.log("🌱 Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
