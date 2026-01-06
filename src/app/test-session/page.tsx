// src/app/test-session/page.tsx
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function TestSessionPage() {
  const session = await auth();

  if (!session) {
    redirect("/");
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Session Debug</h1>
      <pre className="bg-slate-900 text-white p-4 rounded">
        {JSON.stringify(session, null, 2)}
      </pre>
    </div>
  );
}
