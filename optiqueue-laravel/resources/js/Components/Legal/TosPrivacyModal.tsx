import Modal from '@/Components/Modal';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

export function TermsOfServiceContent() {
    return (
        <div className="space-y-6 text-sm text-foreground">
            <section className="space-y-2">
                <h3 className="text-base font-semibold">1. Acceptance of Terms</h3>
                <p className="text-muted-foreground">
                    By registering for and using OptiQueue, you agree to be bound by these Terms of Service. If you do not agree, please do not use the service.
                </p>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">2. Service Description</h3>
                <p className="text-muted-foreground">
                    OptiQueue provides a virtual queuing system that allows users to join queues, track their position, and receive announcements when it is their turn.
                </p>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">3. User Accounts</h3>
                <p className="text-muted-foreground">
                    You agree to provide accurate registration details, keep your credentials secure, and notify your institution immediately of any unauthorized access.
                </p>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">4. Acceptable Use</h3>
                <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    <li>Do not create multiple accounts to abuse queue limits.</li>
                    <li>Do not join queues without intention to be served.</li>
                    <li>Do not attempt to disrupt the service or other users.</li>
                    <li>Do not use the service for unlawful activities.</li>
                </ul>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">5. Queue Management</h3>
                <p className="text-muted-foreground">
                    Users are responsible for monitoring their queue status and responding promptly when called. Repeated no-shows may result in temporary suspension.
                </p>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">6. Availability</h3>
                <p className="text-muted-foreground">
                    The service may be temporarily unavailable due to maintenance or circumstances beyond control. The service is provided “as is”.
                </p>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">7. Changes</h3>
                <p className="text-muted-foreground">
                    Terms may be updated from time to time. Continued use after changes constitutes acceptance of the updated terms.
                </p>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">8. Contact</h3>
                <p className="text-muted-foreground">
                    For questions about these terms, please contact your institution’s administration office.
                </p>
            </section>
        </div>
    );
}

export function PrivacyPolicyContent() {
    return (
        <div className="space-y-6 text-sm text-foreground">
            <section className="space-y-2">
                <h3 className="text-base font-semibold">1. Information We Collect</h3>
                <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    <li>Full name and student identifiers provided during registration</li>
                    <li>Account credentials (passwords are stored securely and not readable)</li>
                    <li>Queue activity records needed to operate the service</li>
                </ul>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">2. How We Use Information</h3>
                <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    <li>Operate queues, counters, and announcements</li>
                    <li>Prevent abuse and maintain security</li>
                    <li>Provide service analytics to administrators</li>
                </ul>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">3. Sharing</h3>
                <p className="text-muted-foreground">
                    We do not sell personal information. Information may be accessible to authorized staff for queue operations and support.
                </p>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">4. Security</h3>
                <p className="text-muted-foreground">
                    We apply reasonable safeguards to protect data. No system is perfectly secure; please keep your account credentials confidential.
                </p>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">5. Retention</h3>
                <p className="text-muted-foreground">
                    Data is retained as needed to operate the service and meet institutional requirements.
                </p>
            </section>
            <section className="space-y-2">
                <h3 className="text-base font-semibold">6. Updates</h3>
                <p className="text-muted-foreground">
                    This policy may be updated. Continued use after changes constitutes acceptance of the updated policy.
                </p>
            </section>
        </div>
    );
}

export default function TosPrivacyModal({
    open,
    tab,
    onTabChange,
    onClose,
}: {
    open: boolean;
    tab: 'tos' | 'privacy';
    onTabChange: (tab: 'tos' | 'privacy') => void;
    onClose: () => void;
}) {
    return (
        <Modal show={open} maxWidth="2xl" closeable={true} closeOnOverlayClick={true} onClose={onClose}>
            <div className="relative">
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted"
                    aria-label="Close"
                >
                    <X className="h-4 w-4" />
                </button>

                <div className="border-b border-border px-6 py-5">
                    <div className="text-lg font-bold text-foreground">
                        Legal Information
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                        Please read our Terms of Service and Privacy Policy
                    </div>
                </div>

                <div className="border-b border-border px-6 py-3">
                    <div className="inline-flex overflow-hidden rounded-lg border border-border bg-muted/20">
                        <button
                            type="button"
                            onClick={() => onTabChange('tos')}
                            className={cn(
                                'px-4 py-2 text-sm font-semibold',
                                tab === 'tos'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
                            )}
                        >
                            Terms of Service
                        </button>
                        <button
                            type="button"
                            onClick={() => onTabChange('privacy')}
                            className={cn(
                                'px-4 py-2 text-sm font-semibold',
                                tab === 'privacy'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
                            )}
                        >
                            Privacy Policy
                        </button>
                    </div>
                </div>

                <div className="max-h-[70vh] overflow-y-auto px-6 py-5">
                    {tab === 'tos' ? <TermsOfServiceContent /> : <PrivacyPolicyContent />}
                </div>
            </div>
        </Modal>
    );
}

