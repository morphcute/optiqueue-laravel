// src/components/registration-form.tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle } from "lucide-react";
import Link from "next/link";

interface RegistrationFormProps {
  registerAction: (formData: FormData) => Promise<{ success?: boolean; pending?: boolean; error?: string; message?: string } | void>;
}

export function RegistrationForm({ registerAction }: RegistrationFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showNotInListModal, setShowNotInListModal] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        const result = await registerAction(formData);
        
        if (result && 'success' in result && result.success) {
          setShowSuccessModal(true);
        } else if (result && 'error' in result) {
          if (result.error === 'not_in_list') {
            setShowNotInListModal(true);
          } else {
            setError(result.error || 'An error occurred during registration');
          }
        }
      } catch (err) {
        console.error('Registration error:', err);
        setError('An unexpected error occurred. Please try again.');
      }
    });
  };

  const handleSuccessClose = () => {
    setShowSuccessModal(false);
    router.push('/');
  };

  return (
    <>
      <Card className="bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-xl">
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">
              Create Student Account
            </CardTitle>
          </div>
          <CardDescription className="text-base">
            Register to access OptiQueue's virtual queuing system
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Important Notice */}
          <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-900 dark:text-amber-200">
                <p className="font-semibold mb-1">Important:</p>
                <p>Make sure that your <strong>Full Name</strong>, <strong>Birthday</strong>, and <strong>Academic ID (AID)</strong> are correct and match the school records.</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Error Message */}
            {error && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              </div>
            )}

            {/* Full Name */}
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                placeholder="Juan Dela Cruz"
                className="h-11"
                required
                disabled={isPending}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Enter your full name exactly as it appears in school records
              </p>
            </div>

            {/* Birthday */}
            <div className="space-y-2">
              <Label htmlFor="birthday" className="text-sm font-medium">
                Birthday <span className="text-red-500">*</span>
              </Label>
              <Input
                id="birthday"
                name="birthday"
                type="date"
                className="h-11"
                required
                disabled={isPending}
                max={new Date().toISOString().split('T')[0]}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Must match your birthday in school records
              </p>
            </div>

            {/* Academic ID */}
            <div className="space-y-2">
              <Label htmlFor="aid" className="text-sm font-medium">
                Academic ID (AID) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="aid"
                name="aid"
                placeholder="2024-001234"
                className="h-11"
                required
                disabled={isPending}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Enter your student ID number
              </p>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                Email Address <span className="text-red-500">*</span>
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="student@school.edu"
                className="h-11"
                autoComplete="email"
                required
                disabled={isPending}
              />
            </div>

            {/* Username */}
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-medium">
                Username <span className="text-red-500">*</span>
              </Label>
              <Input
                id="username"
                name="username"
                placeholder="juandc2024"
                className="h-11"
                required
                disabled={isPending}
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                Password <span className="text-red-500">*</span>
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                className="h-11"
                autoComplete="new-password"
                minLength={8}
                required
                disabled={isPending}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Must be at least 8 characters long
              </p>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full h-11 text-base font-semibold bg-blue-600 hover:bg-blue-700"
              disabled={isPending}
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Validating...
                </span>
              ) : (
                'Submit Registration'
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 border-t pt-6">
          <p className="text-center text-sm text-gray-600 dark:text-gray-400">
            Already have an account?{" "}
            <Link
              href="/"
              className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline"
            >
              Sign in here
            </Link>
          </p>
          
          <p className="text-center text-xs text-gray-500 dark:text-gray-400">
            By creating an account, you agree to our Terms of Service and Privacy Policy
          </p>
        </CardFooter>
      </Card>

      {/* Success Modal */}
      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-center w-12 h-12 mx-auto bg-blue-100 dark:bg-blue-900/20 rounded-full mb-4">
              <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <DialogTitle className="text-center text-2xl">Registration Submitted!</DialogTitle>
            <DialogDescription className="text-center text-base pt-2">
              Your registration has been submitted successfully. You will receive an email notification once an administrator reviews and approves your account.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-900 dark:text-blue-200 text-center">
              <strong>Next Steps:</strong> Check your email for confirmation. Approval typically takes 1-2 business days.
            </p>
          </div>
          <DialogFooter className="sm:justify-center">
            <Button
              onClick={handleSuccessClose}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
            >
              Back to Sign In
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Not In List Modal */}
      <Dialog open={showNotInListModal} onOpenChange={setShowNotInListModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 dark:bg-red-900/20 rounded-full mb-4">
              <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <DialogTitle className="text-center text-2xl text-red-600 dark:text-red-400">
              Student Not Found
            </DialogTitle>
            <DialogDescription className="text-center text-base pt-2">
              This student is not in the Student List.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800 space-y-3">
            <p className="text-sm text-red-900 dark:text-red-200">
              <strong>Please verify:</strong>
            </p>
            <ul className="text-sm text-red-900 dark:text-red-200 list-disc list-inside space-y-1">
              <li>Your <strong>Full Name</strong> matches school records exactly</li>
              <li>Your <strong>Birthday</strong> is correct</li>
              <li>Your <strong>Student ID Number (AID)</strong> is correct</li>
            </ul>
            <p className="text-sm text-red-900 dark:text-red-200 mt-3">
              If you believe this is an error, please contact the registrar's office.
            </p>
          </div>
          <DialogFooter className="sm:justify-center">
            <Button
              onClick={() => setShowNotInListModal(false)}
              className="w-full sm:w-auto"
              variant="outline"
            >
              Try Again
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
