// src/components/tos-privacy-modal.tsx
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface TOSPrivacyModalProps {
  primaryColor?: string;
  trigger?: React.ReactNode;
}

export function TOSPrivacyModal({ primaryColor = "#3b82f6", trigger }: TOSPrivacyModalProps) {
  const [open, setOpen] = useState(false);

  const defaultTrigger = (
    <button
      type="button"
      className="text-sm font-medium hover:underline"
      style={{ color: primaryColor }}
    >
      Terms of Service and Privacy Policy
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] p-0">
        <DialogHeader className="p-6 pb-4">
          <DialogTitle className="text-2xl font-bold">Legal Information</DialogTitle>
          <DialogDescription>
            Please read our Terms of Service and Privacy Policy
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="tos" className="w-full">
          <TabsList className="w-full justify-start rounded-none border-b px-6">
            <TabsTrigger value="tos" className="text-base">
              Terms of Service
            </TabsTrigger>
            <TabsTrigger value="privacy" className="text-base">
              Privacy Policy
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[500px] px-6 py-4">
            {/* Terms of Service */}
            <TabsContent value="tos" className="mt-0 space-y-4">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2">1. Acceptance of Terms</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    By registering for and using OptiQueue, you agree to be bound by these Terms of Service. 
                    If you do not agree to these terms, please do not use our service.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">2. Service Description</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    OptiQueue provides a virtual queuing system for educational institutions. The service allows 
                    students to join queues remotely, track their position, and receive notifications when it's 
                    their turn to be served at various service counters.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">3. User Accounts</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                    To use OptiQueue, you must:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Provide accurate and complete registration information</li>
                    <li>Maintain the security of your account credentials</li>
                    <li>Be a currently enrolled student at the institution</li>
                    <li>Notify us immediately of any unauthorized access to your account</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">4. Acceptable Use</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                    You agree not to:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Create multiple accounts or share your account with others</li>
                    <li>Join queues without the intention of using the service</li>
                    <li>Abuse the system by repeatedly missing your turn or canceling</li>
                    <li>Interfere with or disrupt the service</li>
                    <li>Use the service for any unlawful purpose</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">5. Queue Management</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Users are responsible for monitoring their queue position and responding promptly when called. 
                    Repeated no-shows may result in temporary suspension of your account. The institution reserves 
                    the right to set queue limits and priorities.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">6. Service Availability</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    While we strive to maintain continuous service, OptiQueue may be temporarily unavailable due to 
                    maintenance, updates, or circumstances beyond our control. We do not guarantee uninterrupted access 
                    to the service.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">7. Account Suspension</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We reserve the right to suspend or terminate your account if you violate these terms, engage in 
                    abusive behavior, or if your student status becomes inactive.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">8. Limitation of Liability</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    OptiQueue and the institution are not liable for any delays, errors, or issues arising from the 
                    use of this service. The service is provided "as is" without warranties of any kind.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">9. Changes to Terms</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We reserve the right to modify these terms at any time. Continued use of the service after changes 
                    constitutes acceptance of the modified terms.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">10. Contact Information</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    For questions about these terms, please contact your institution's administration office.
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* Privacy Policy */}
            <TabsContent value="privacy" className="mt-0 space-y-4">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2">1. Information We Collect</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                    We collect the following information when you register:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Full name as registered with the institution</li>
                    <li>Student ID number</li>
                    <li>Email address</li>
                    <li>Date of birth</li>
                    <li>Username and encrypted password</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">2. How We Use Your Information</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                    Your information is used to:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Verify your identity and student status</li>
                    <li>Manage your queue positions and notifications</li>
                    <li>Send you updates about your queue status via email</li>
                    <li>Track usage patterns to improve service efficiency</li>
                    <li>Prevent abuse and maintain system security</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">3. Data Storage and Security</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Your data is stored securely on encrypted servers. We implement industry-standard security measures 
                    to protect your personal information. Passwords are encrypted and cannot be retrieved by staff members.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">4. Information Sharing</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                    We do not sell or rent your personal information. We may share your information with:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Institution staff who manage the queuing system</li>
                    <li>Service counter personnel to identify you when you're called</li>
                    <li>Law enforcement if required by legal obligations</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">5. Cookies and Tracking</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We use essential cookies to maintain your login session and improve your experience. These cookies 
                    do not track you across other websites.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">6. Email Communications</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We will send you emails related to your queue status, account verification, and important service 
                    updates. You cannot opt out of essential service emails, but you may adjust notification preferences 
                    in your account settings.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">7. Data Retention</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We retain your account information for the duration of your enrollment and up to one year after 
                    graduation or withdrawal. Queue history is retained for analytics and may be anonymized for research.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">8. Your Rights</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                    You have the right to:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-4">
                    <li>Access your personal information</li>
                    <li>Request corrections to your data</li>
                    <li>Request account deletion (subject to institutional policies)</li>
                    <li>Export your queue history</li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">9. Third-Party Services</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We may use third-party services for email delivery and analytics. These services are bound by their 
                    own privacy policies and process data according to our instructions.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">10. Children's Privacy</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    This service is intended for students who are enrolled at the institution. If you are under 18, 
                    you should review this policy with a parent or guardian.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">11. Changes to Privacy Policy</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    We may update this privacy policy from time to time. We will notify you of significant changes 
                    via email or through the service.
                  </p>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">12. Contact Us</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    If you have questions about this privacy policy or how your data is handled, please contact your 
                    institution's data protection officer or registrar's office.
                  </p>
                </div>
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>

        <div className="p-6 pt-4 border-t">
          <p className="text-xs text-muted-foreground text-center">
            Last updated: January 2026 • OptiQueue System
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}