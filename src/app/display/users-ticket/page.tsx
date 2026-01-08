//src/app/display/users-ticket/page.tsx

import { auth } from "@/auth";
import GenerateTicketClient from "./GenerateTicketClient";

export default async function GenerateTicketPage() {
  console.log("🟢 DISPLAY/USERS-TICKET PAGE EXECUTING");
  
  const session = await auth();
  
  console.log("🟢 Session:", {
    hasSession: !!session,
    email: session?.user?.email,
    role: (session?.user as any)?.role,
  });

  // Middleware already validated auth & role
  // Just render the component
  console.log("✅ ACCESS GRANTED - rendering GenerateTicketClient");
  return <GenerateTicketClient />;
}
