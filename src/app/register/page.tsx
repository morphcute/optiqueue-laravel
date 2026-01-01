// src/app/register/page.tsx
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma"; // your Prisma client
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import Link from "next/link";
import bcrypt from "bcryptjs";

export const metadata: Metadata = {
  title: "Register | OptiQueue",
};

export const dynamic = "force-dynamic";

async function registerAction(formData: FormData) {
  "use server";

  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  const role = formData.get("role") as string;

  if (!name || !email || !username || !password || !role) return;

  const hashed = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      Name: name,
      Email: email,
      Username: username,
      Password: hashed,
      Role: role, // "ADMIN" | "STAFF" | "STUDENT"
      AssignedCounterID: 0,
    },
  });

  redirect("/");
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold">
              Create an account
            </CardTitle>
            <CardDescription>
              Register as Administrator, Staff, or Student.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form action={registerAction} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" name="name" required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input id="username" name="username" required />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="new-password"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Register as</Label>
                <select
                  id="role"
                  name="role"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  defaultValue="STUDENT"
                >
                  <option value="ADMIN">Administrator</option>
                  <option value="STAFF">Staff</option>
                  <option value="STUDENT">Student</option>
                </select>
              </div>

              <Button type="submit" className="w-full">
                Create account
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex justify-between text-xs text-muted-foreground">
            <span>Already have an account?</span>
            <Link href="/" className="text-primary hover:underline">
              Back to login
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
