import { redirect } from "next/navigation";
import { getCurrentQueueUser } from "@/lib/auth";
import { StaffChatPage } from "@/components/chat/staff-chat-page";

export const dynamic = 'force-dynamic';

export const metadata = {
  title: "Support Chat | OptiQueue",
  description: "Help students with their inquiries",
};

export default async function ChatPage() {
  const user = await getCurrentQueueUser();

  if (!user) {
    redirect("/");
  }

  const role = user.Role.toUpperCase();
  
  // Only Staff and Administrators can access this page
  if (role !== "STAFF" && role !== "ADMINISTRATOR") {
    redirect("/dashboard");
  }

  return <StaffChatPage />;
}