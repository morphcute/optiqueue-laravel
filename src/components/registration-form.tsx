// ===========================================
// FILE 4: src/components/registration-form.tsx
// ===========================================
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { TOSPrivacyModal } from "@/components/tos-privacy-modal";

interface RegistrationFormProps {
  registerAction: (formData: FormData) => Promise<{ success?: boolean; pending?: boolean; error?: string; message?: string } | void>;
  primaryColor?: string;
  accentColor?: string;
}

export function RegistrationForm({ 
  registerAction,
  primaryColor = "#3b82f6",
  accentColor = "#10b981"
}: RegistrationFormProps) {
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
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Important Notice */}
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-200 dark:border-amber-800">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: accentColor }} />
            <div className="text-sm text-amber-900 dark:text-amber-200">
              <p className="font-semibold mb-1">Verification Required</p>
              <p>Your <strong>Full Name</strong>, <strong>Birthday</strong>, and <strong>Student ID</strong> must match school records exactly.</p>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600 dark:text-red-400 font-medium">{error}</p>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-5">
          {/* Full Name */}
          <div className="space-y-2 md:col-span-2 group">
            <Label htmlFor="name" className="text-xs font-semibold text-gray-500 uppercase tracking-wider group-focus-within:text-primary transition-colors flex items-center gap-1">
              Full Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              name="name"
              placeholder="Juan Dela Cruz"
              className="h-12 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-offset-0 focus:border-transparent transition-all pl-4"
              required
              disabled={isPending}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <span className="text-blue-500">•</span>
              Must match school records exactly
            </p>
          </div>

          {/* Birthday */}
          <div className="space-y-2 group">
            <Label htmlFor="birthday" className="text-xs font-semibold text-gray-500 uppercase tracking-wider group-focus-within:text-primary transition-colors flex items-center gap-1">
              Birthday <span className="text-red-500">*</span>
            </Label>
            <Input
              id="birthday"
              name="birthday"
              type="date"
              className="h-12 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-offset-0 focus:border-transparent transition-all pl-4"
              required
              disabled={isPending}
              max={new Date().toISOString().split('T')[0]}
            />
          </div>

          {/* Student ID */}
          <div className="space-y-2 group">
            <Label htmlFor="aid" className="text-xs font-semibold text-gray-500 uppercase tracking-wider group-focus-within:text-primary transition-colors flex items-center gap-1">
              Student ID # <span className="text-red-500">*</span>
            </Label>
            <Input
              id="aid"
              name="aid"
              placeholder="A20-0399"
              className="h-12 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-offset-0 focus:border-transparent transition-all pl-4"
              required
              disabled={isPending}
            />
          </div>

          {/* Email */}
          <div className="space-y-2 group">
            <Label htmlFor="email" className="text-xs font-semibold text-gray-500 uppercase tracking-wider group-focus-within:text-primary transition-colors flex items-center gap-1">
              Email Address <span className="text-red-500">*</span>
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="student@school.edu"
              className="h-12 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-offset-0 focus:border-transparent transition-all pl-4"
              autoComplete="email"
              required
              disabled={isPending}
            />
          </div>

          {/* Username */}
          <div className="space-y-2 group">
            <Label htmlFor="username" className="text-xs font-semibold text-gray-500 uppercase tracking-wider group-focus-within:text-primary transition-colors flex items-center gap-1">
              Username <span className="text-red-500">*</span>
            </Label>
            <Input
              id="username"
              name="username"
              placeholder="juandc2024"
              className="h-12 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-offset-0 focus:border-transparent transition-all pl-4"
              required
              disabled={isPending}
            />
          </div>

          {/* Password */}
          <div className="space-y-2 md:col-span-2 group">
            <Label htmlFor="password" className="text-xs font-semibold text-gray-500 uppercase tracking-wider group-focus-within:text-primary transition-colors flex items-center gap-1">
              Password <span className="text-red-500">*</span>
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••••••"
              className="h-12 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-offset-0 focus:border-transparent transition-all pl-4"
              autoComplete="new-password"
              minLength={8}
              required
              disabled={isPending}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <span className="text-blue-500">•</span>
              Minimum 8 characters required
            </p>
          </div>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full h-12 text-base font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 rounded-xl"
          disabled={isPending}
          style={{ backgroundColor: primaryColor }}
        >
          {isPending ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Verifying information...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              Submit Registration
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </span>
          )}
        </Button>

        <div className="text-xs text-center text-gray-500 dark:text-gray-400 pt-2">
          By registering, you agree to our{" "}
          <TOSPrivacyModal primaryColor={primaryColor} />
        </div>
      </form>

      {/* Success Modal */}
      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center justify-center w-16 h-16 mx-auto bg-gradient-to-br rounded-full mb-4 shadow-lg" 
                 style={{ 
                   background: `linear-gradient(135deg, ${primaryColor}, ${accentColor})`
                 }}>
              <CheckCircle2 className="w-8 h-8 text-white" />
            </div>
            <DialogTitle className="text-center text-2xl font-bold">
              Registration Submitted! 🎉
            </DialogTitle>
            <DialogDescription className="text-center text-base pt-2 leading-relaxed">
              Your registration has been submitted successfully. You'll receive an email notification once an administrator reviews and approves your account.
            </DialogDescription>
          </DialogHeader>
          <div className="p-5 rounded-xl border-2" 
               style={{ 
                 backgroundColor: `${primaryColor}10`,
                 borderColor: `${primaryColor}40`
               }}>
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: primaryColor }} />
              <div className="text-sm">
                <p className="font-semibold mb-2" style={{ color: primaryColor }}>What's Next?</p>
                <ul className="space-y-1 text-gray-700 dark:text-gray-300">
                  <li className="flex items-center gap-2">
                    <span style={{ color: accentColor }}>✓</span>
                    Check your email for confirmation
                  </li>
                  <li className="flex items-center gap-2">
                    <span style={{ color: accentColor }}>✓</span>
                    Approval typically takes 1-2 business days
                  </li>
                  <li className="flex items-center gap-2">
                    <span style={{ color: accentColor }}>✓</span>
                    You'll be notified when approved
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <DialogFooter className="sm:justify-center">
            <Button
              onClick={handleSuccessClose}
              className="w-full sm:w-auto px-8 shadow-lg"
              style={{ backgroundColor: primaryColor }}
            >
              Back to Sign In
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Not In List Modal */}
      <Dialog open={showNotInListModal} onOpenChange={setShowNotInListModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center justify-center w-16 h-16 mx-auto bg-red-100 dark:bg-red-900/20 rounded-full mb-4">
              <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <DialogTitle className="text-center text-2xl font-bold text-red-600 dark:text-red-400">
              Student Not Found
            </DialogTitle>
            <DialogDescription className="text-center text-base pt-2">
              The information you provided doesn't match our student records.
            </DialogDescription>
          </DialogHeader>
          <div className="p-5 rounded-xl bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800 space-y-4">
            <p className="text-sm font-semibold text-red-900 dark:text-red-200">
              Please verify the following:
            </p>
            <div className="space-y-2">
              <div className="flex items-start gap-2 text-sm text-red-900 dark:text-red-200">
                <span className="text-red-500 font-bold">•</span>
                <span><strong>Full Name</strong> matches school records exactly (including spelling and order)</span>
              </div>
              <div className="flex items-start gap-2 text-sm text-red-900 dark:text-red-200">
                <span className="text-red-500 font-bold">•</span>
                <span><strong>Birthday</strong> is entered correctly (MM/DD/YYYY)</span>
              </div>
              <div className="flex items-start gap-2 text-sm text-red-900 dark:text-red-200">
                <span className="text-red-500 font-bold">•</span>
                <span><strong>Student ID Number</strong> is accurate and active</span>
              </div>
            </div>
            <div className="pt-3 border-t border-red-300 dark:border-red-700">
              <p className="text-sm text-red-900 dark:text-red-200">
                <strong>Still having issues?</strong> Please contact the registrar's office for assistance with your student records.
              </p>
            </div>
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