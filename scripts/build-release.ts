import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const SOURCE_STANDALONE = path.join(process.cwd(), ".next/standalone");
const SOURCE_PUBLIC = path.join(process.cwd(), "public");
const SOURCE_STATIC = path.join(process.cwd(), ".next/static");
const DIST_DIR = path.join(process.cwd(), "OptiQueue-Release");

function copyRecursiveSync(src: string, dest: string) {
  if (!fs.existsSync(src)) return;
  const stats = fs.statSync(src);
  const isDirectory = stats.isDirectory();

  if (isDirectory) {
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    fs.readdirSync(src).forEach((childItemName) => {
      copyRecursiveSync(
        path.join(src, childItemName),
        path.join(dest, childItemName)
      );
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

async function main() {
  console.log("📦 Packaging OptiQueue Release...");

  // 1. Clean previous release
  if (fs.existsSync(DIST_DIR)) {
    fs.rmSync(DIST_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(DIST_DIR);

  // 2. Copy Standalone Content
  console.log("   - Copying Application Code...");
  copyRecursiveSync(SOURCE_STANDALONE, DIST_DIR);

  // 3. Copy Public Assets (Required for images/icons)
  console.log("   - Copying Public Assets...");
  copyRecursiveSync(SOURCE_PUBLIC, path.join(DIST_DIR, "public"));

  // 4. Copy Static Assets (Required for CSS/JS chunks)
  console.log("   - Copying Static Assets...");
  copyRecursiveSync(SOURCE_STATIC, path.join(DIST_DIR, ".next/static"));

  // 5. Copy Prisma Schema (Required for DB Setup)
  console.log("   - Copying Database Schema...");
  const prismaDir = path.join(DIST_DIR, "prisma");
  if (!fs.existsSync(prismaDir)) fs.mkdirSync(prismaDir);
  fs.copyFileSync(
    path.join(process.cwd(), "prisma/schema.prisma"),
    path.join(prismaDir, "schema.prisma")
  );

  // 6. Copy Config Files
  console.log("   - Copying Config Files...");
  if (fs.existsSync(path.join(process.cwd(), ".env.example"))) {
    fs.copyFileSync(
      path.join(process.cwd(), ".env.example"),
      path.join(DIST_DIR, ".env")
    );
  }
  if (fs.existsSync(path.join(process.cwd(), "README_BUYER.md"))) {
    fs.copyFileSync(
      path.join(process.cwd(), "README_BUYER.md"),
      path.join(DIST_DIR, "README.md")
    );
  }

  // 7. Create Buyer Package.json
  console.log("   - Creating Setup Config...");
  const packageJson = {
    name: "optiqueue-enterprise",
    version: "1.0.0",
    scripts: {
      "start": "node server.js",
      "db:setup": "npx prisma db push",
      "db:studio": "npx prisma studio",
      "setup:admin": "node setup-admin.js"
    },
    dependencies: {
      // We need these for the setup scripts to run
      "@prisma/client": "5.22.0",
      "bcryptjs": "^3.0.2",
      "prisma": "5.22.0",
      "next": "16.1.6" 
    }
  };
  fs.writeFileSync(
    path.join(DIST_DIR, "package.json"),
    JSON.stringify(packageJson, null, 2)
  );

  // 8. Create Setup Admin Script (Pure JS for Buyer)
  console.log("   - Creating Admin Setup Script...");
  const setupScript = `
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const readline = require('readline');

const prisma = new PrismaClient();
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log("--- OptiQueue Admin Setup ---");

rl.question('Enter Admin Email: ', (email) => {
  rl.question('Enter Admin Password: ', async (password) => {
    try {
      console.log('Creating admin...');
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Check if user exists
      const existing = await prisma.user.findFirst({ where: { Email: email } });
      
      if (existing) {
        await prisma.user.update({
          where: { UserID: existing.UserID },
          data: { 
            Password: hashedPassword,
            Role: 'ADMINISTRATOR',
            status: 'Active'
          }
        });
        console.log('✅ Admin updated successfully!');
      } else {
        await prisma.user.create({
          data: {
            Name: 'Admin User',
            Username: email.split('@')[0],
            Email: email,
            Password: hashedPassword,
            Role: 'ADMINISTRATOR',
            AssignedCounterID: 0,
            status: 'Active',
            LoggedIn: 'No'
          }
        });
        console.log('✅ Admin created successfully!');
      }
    } catch (e) {
      console.error('❌ Error:', e.message);
    } finally {
      await prisma.$disconnect();
      rl.close();
    }
  });
});
`;
  fs.writeFileSync(path.join(DIST_DIR, "setup-admin.js"), setupScript);

  console.log("\n✅ RELEASE BUILD COMPLETE!");
  console.log(`📂 Location: ${DIST_DIR}`);
  console.log("👉 You can now zip this folder and send it to the buyer.");
}

main().catch(console.error);
