
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  try {
    console.log("Fetching conversations...");
    const conversations = await prisma.chatConversation.findMany({
      include: {
        service: true,
        student: true,
        messages: {
          take: 1,
          orderBy: { createdAt: "desc" }
        }
      },
      orderBy: { lastMessageAt: "desc" }
    });

    console.log(`Found ${conversations.length} conversations.`);

    for (const conv of conversations) {
      if (!conv.subject || conv.subject === "No subject" || !conv.service) {
        console.log("------------------------------------------------");
        console.log(`ID: ${conv.id}`);
        console.log(`Status: ${conv.status}`);
        console.log(`Subject: ${conv.subject}`);
        console.log(`Service: ${conv.service?.Name || "MISSING"}`);
        console.log(`Student: ${conv.student?.Name || "MISSING"} (${conv.studentId})`);
        console.log(`Last Message: ${conv.lastMessageAt}`);
        console.log(`Messages Count: ${conv.messages.length}`);
      }
    }
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
