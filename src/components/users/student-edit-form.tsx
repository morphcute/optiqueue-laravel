// src/components/users/student-edit-form.tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface StudentUser {
  UserID: number;
  Name: string;
  Username: string;
  Email: string;
  Role: string;
  status: string;
  student_id: string | null;
}

interface StudentEditFormProps {
  user: StudentUser;
  updateAction: (formData: FormData) => Promise<{ error?: string } | void>;
}

export default function StudentEditForm({
  user,
  updateAction,
}: StudentEditFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState(user.status);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.set("status", status);

    startTransition(async () => {
      const result = await updateAction(formData);
      if (result && "error" in result) {
        setError(result.error || "Failed to update student");
      }
    });
  };

  return (
    <div className="w-full flex justify-center">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle>Student Information</CardTitle>
          <CardDescription>
            Update student account details (no assigned counter required)
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                <p className="text-sm text-red-600 dark:text-red-400">
                  {error}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                name="name"
                defaultValue={user.Name}
                required
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username *</Label>
              <Input
                id="username"
                name="username"
                defaultValue={user.Username}
                required
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                name="email"
                type="email"
                defaultValue={user.Email}
                required
                disabled={isPending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="student_id">Academic ID (AID) *</Label>
              <Input
                id="student_id"
                name="student_id"
                defaultValue={user.student_id || ""}
                placeholder="e.g., A20-0399"
                disabled={isPending}
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Student&apos;s Academic ID number
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="Leave blank to keep current password"
                disabled={isPending}
              />
              <p className="text-xs text-muted-foreground">
                Only fill this if you want to change the password
              </p>
            </div>

            <div className="space-y-2">
              <Label>Status *</Label>
              <Select
                value={status}
                onValueChange={setStatus}
                disabled={isPending}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-lg bg-muted p-3">
              <p className="text-sm text-muted-foreground">
                <span className="font-semibold">Role:</span> {user.Role}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Students don&apos;t have assigned counters
              </p>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/users/user")}
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              {isPending ? "Saving..." : "Save Changes"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
