// src/lib/email.ts - COMPLETE FIXED VERSION
import { Resend } from "resend";

let resend: Resend | null = null;

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.warn("⚠️ RESEND_API_KEY is not set, skipping email send.");
    return null;
  }

  if (!resend) {
    console.log("✅ Initializing Resend client");
    resend = new Resend(apiKey);
  }

  return resend;
}

function getEmailFrom() {
  const emailFrom = process.env.EMAIL_FROM;
  
  if (emailFrom) {
    console.log("📧 Using EMAIL_FROM:", emailFrom);
    return emailFrom;
  }
  
  // Fallback - but this should never happen with verified domain
  console.warn("⚠️ EMAIL_FROM not set, using fallback");
  return "onboarding@optiqueue.online";
}

interface SendPasswordResetEmailParams {
  email: string;
  resetUrl: string;
  userName?: string;
}

export async function sendPasswordResetEmail({
  email,
  resetUrl,
  userName,
}: SendPasswordResetEmailParams) {
  try {
    console.log("📧 Attempting to send password reset email to:", email);
    
    const client = getResendClient();

    if (!client) {
      console.error("❌ Email client not configured");
      return { success: false, error: "Email service not configured" };
    }

    const emailFrom = getEmailFrom();

    const { data, error } = await client.emails.send({
      from: emailFrom,
      to: email,
      subject: "Reset Your Password - OptiQueue",
      html: `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Your Password</title>
  </head>
  <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <tr>
              <td style="background: linear-gradient(135deg, #3b82f6 0%, #1e40af 100%); padding: 40px 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">OptiQueue</h1>
                <p style="color: #e0e7ff; margin: 10px 0 0 0; font-size: 14px;">OptiQueue - Manage Your Flow</p>
              </td>
            </tr>
            <tr>
              <td style="padding: 40px 30px;">
                <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">Reset Your Password</h2>
                ${userName ? `<p style="color: #4b5563; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">Hi ${userName},</p>` : ""}
                <p style="color: #4b5563; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">
                  We received a request to reset your password for your OptiQueue account. Click the button below to create a new password:
                </p>
                <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                  <tr>
                    <td align="center">
                      <a href="${resetUrl}" style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 14px 40px; border-radius: 6px; font-size: 16px; font-weight: 600;">Reset Password</a>
                    </td>
                  </tr>
                </table>
                <p style="color: #6b7280; margin: 20px 0 0 0; font-size: 14px; line-height: 1.5;">
                  Or copy and paste this link into your browser:
                </p>
                <p style="color: #3b82f6; margin: 10px 0 20px 0; font-size: 14px; word-break: break-all;">
                  ${resetUrl}
                </p>
                <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
                  <p style="color: #92400e; margin: 0; font-size: 14px; line-height: 1.5;">
                    <strong>Security Note:</strong> This link will expire in 1 hour. If you didn't request a password reset, please ignore this email or contact support if you have concerns.
                  </p>
                </div>
                <p style="color: #6b7280; margin: 30px 0 0 0; font-size: 14px; line-height: 1.5;">
                  Best regards,<br>
                  The OptiQueue Team
                </p>
              </td>
            </tr>
            <tr>
              <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                <p style="color: #9ca3af; margin: 0 0 10px 0; font-size: 12px;">
                  © 2026 OptiQueue. All rights reserved.
                </p>
                <p style="color: #9ca3af; margin: 0; font-size: 12px;">
                  This is an automated email. Please do not reply to this message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
      text: `Reset Your Password - OptiQueue

${userName ? `Hi ${userName},` : ""}

We received a request to reset your password for your OptiQueue account.

Click the link below to create a new password:
${resetUrl}

This link will expire in 1 hour.

If you didn't request a password reset, please ignore this email or contact support if you have concerns.

Best regards,
The OptiQueue Team

© 2026 OptiQueue. All rights reserved.`,
    });

    if (error) {
      console.error("❌ Failed to send password reset email:", error);
      return { success: false, error: error.message };
    }

    console.log("✅ Password reset email sent successfully!");
    console.log("Email ID:", data?.id);
    return { success: true, id: data?.id };
  } catch (error: any) {
    console.error("❌ Failed to send password reset email:", error);
    return { success: false, error: error.message || "Failed to send email" };
  }
}

export async function sendRegistrationPendingEmail(email: string, name: string) {
  try {
    console.log("📧 Attempting to send pending email to:", email);
    
    const client = getResendClient();

    if (!client) {
      console.error("❌ Email client not configured");
      return { success: false, error: "Email service not configured" };
    }

    const emailFrom = getEmailFrom();

    const { data, error } = await client.emails.send({
      from: emailFrom,
      to: email,
      subject: "Registration Pending - OptiQueue",
      html: `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Registration Pending</title>
  </head>
  <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <tr>
              <td style="background: linear-gradient(135deg, #3b82f6 0%, #1e40af 100%); padding: 40px 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">OptiQueue</h1>
                <p style="color: #e0e7ff; margin: 10px 0 0 0; font-size: 14px;">OptiQueue - Manage Your Flow</p>
              </td>
            </tr>
            <tr>
              <td style="padding: 40px 30px;">
                <div style="text-align: center; margin-bottom: 30px;">
                  <div style="display: inline-block; background-color: #dbeafe; border-radius: 50%; padding: 20px;">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2">
                      <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                  </div>
                </div>
                <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px; text-align: center;">Registration Received</h2>
                <p style="color: #4b5563; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">Hi ${name},</p>
                <p style="color: #4b5563; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">
                  Thank you for registering with OptiQueue! Your registration is currently <strong>pending approval</strong> from our administrators.
                </p>
                <div style="background-color: #eff6ff; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 4px;">
                  <p style="color: #1e40af; margin: 0; font-size: 14px; line-height: 1.5;">
                    <strong>What's Next?</strong><br>
                    • Our team will review your registration<br>
                    • You'll receive an email once approved<br>
                    • This typically takes 1-2 business days
                  </p>
                </div>
                <p style="color: #6b7280; margin: 30px 0 0 0; font-size: 14px; line-height: 1.5;">
                  Best regards,<br>
                  The OptiQueue Team
                </p>
              </td>
            </tr>
            <tr>
              <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                <p style="color: #9ca3af; margin: 0 0 10px 0; font-size: 12px;">
                  © 2026 OptiQueue. All rights reserved.
                </p>
                <p style="color: #9ca3af; margin: 0; font-size: 12px;">
                  This is an automated email. Please do not reply to this message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
      text: `Registration Received - OptiQueue

Hi ${name},

Thank you for registering with OptiQueue! Your registration is currently pending approval from our administrators.

What's Next?
- Our team will review your registration
- You'll receive an email once approved
- This typically takes 1-2 business days

Best regards,
The OptiQueue Team

© 2026 OptiQueue. All rights reserved.`,
    });

    if (error) {
      console.error("❌ Failed to send pending email:", error);
      return { success: false, error: error.message };
    }

    console.log("✅ Pending email sent successfully!");
    console.log("Email ID:", data?.id);
    return { success: true, id: data?.id };
  } catch (error: any) {
    console.error("❌ Failed to send pending email:", error);
    return { success: false, error: error.message || "Failed to send email" };
  }
}

export async function sendRegistrationApprovedEmail(email: string, name: string) {
  try {
    console.log("📧 Attempting to send approval email to:", email);
    
    const client = getResendClient();

    if (!client) {
      console.error("❌ Email client not configured");
      return { success: false, error: "Email service not configured" };
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://optiqueue.online";
    const emailFrom = getEmailFrom();

    const { data, error } = await client.emails.send({
      from: emailFrom,
      to: email,
      subject: "Account Approved - OptiQueue",
      html: `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Account Approved</title>
  </head>
  <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <tr>
              <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">OptiQueue</h1>
                <p style="color: #d1fae5; margin: 10px 0 0 0; font-size: 14px;">OptiQueue - Manage Your Flow</p>
              </td>
            </tr>
            <tr>
              <td style="padding: 40px 30px;">
                <div style="text-align: center; margin-bottom: 30px;">
                  <div style="display: inline-block; background-color: #d1fae5; border-radius: 50%; padding: 20px;">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2">
                      <path d="M5 13l4 4L19 7"/>
                    </svg>
                  </div>
                </div>
                <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px; text-align: center;">Account Approved!</h2>
                <p style="color: #4b5563; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">Hi ${name},</p>
                <p style="color: #4b5563; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">
                  Great news! Your OptiQueue account has been approved by our administrators.
                </p>
                <p style="color: #4b5563; margin: 0 0 30px 0; font-size: 16px; line-height: 1.5;">
                  You can now sign in and start using our virtual queuing system to save time and skip physical lines at school service counters.
                </p>
                <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                  <tr>
                    <td align="center">
                      <a href="${appUrl}" style="display: inline-block; background-color: #10b981; color: #ffffff; text-decoration: none; padding: 14px 40px; border-radius: 6px; font-size: 16px; font-weight: 600;">Sign In Now</a>
                    </td>
                  </tr>
                </table>
                <div style="background-color: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0; border-radius: 4px;">
                  <p style="color: #065f46; margin: 0; font-size: 14px; line-height: 1.5;">
                    <strong>Getting Started:</strong><br>
                    • Join queues remotely from your device<br>
                    • Receive real-time notifications<br>
                    • Track your queue position and wait times<br>
                    • View your transaction history
                  </p>
                </div>
                <p style="color: #6b7280; margin: 30px 0 0 0; font-size: 14px; line-height: 1.5;">
                  Best regards,<br>
                  The OptiQueue Team
                </p>
              </td>
            </tr>
            <tr>
              <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                <p style="color: #9ca3af; margin: 0 0 10px 0; font-size: 12px;">
                  © 2026 OptiQueue. All rights reserved.
                </p>
                <p style="color: #9ca3af; margin: 0; font-size: 12px;">
                  This is an automated email. Please do not reply to this message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
      text: `Account Approved - OptiQueue

Hi ${name},

Great news! Your OptiQueue account has been approved by our administrators.

You can now sign in and start using our virtual queuing system to save time and skip physical lines at school service counters.

Sign in here: ${appUrl}

Getting Started:
- Join queues remotely from your device
- Receive real-time notifications
- Track your queue position and wait times
- View your transaction history

Best regards,
The OptiQueue Team

© 2026 OptiQueue. All rights reserved.`,
    });

    if (error) {
      console.error("❌ Failed to send approval email:", error);
      return { success: false, error: error.message };
    }

    console.log("✅ Approval email sent successfully!");
    console.log("Email ID:", data?.id);
    return { success: true, id: data?.id };
  } catch (error: any) {
    console.error("❌ Failed to send approval email:", error);
    return { success: false, error: error.message || "Failed to send email" };
  }
}

export async function sendRegistrationRejectedEmail(
  email: string,
  name: string,
  reason?: string
) {
  try {
    console.log("📧 Attempting to send rejection email to:", email);
    
    const client = getResendClient();

    if (!client) {
      console.error("❌ Email client not configured");
      return { success: false, error: "Email service not configured" };
    }

    const emailFrom = getEmailFrom();

    const { data, error } = await client.emails.send({
      from: emailFrom,
      to: email,
      subject: "Registration Update - OptiQueue",
      html: `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Registration Update</title>
  </head>
  <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <tr>
              <td style="background: linear-gradient(135deg, #3b82f6 0%, #1e40af 100%); padding: 40px 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">OptiQueue</h1>
                <p style="color: #e0e7ff; margin: 10px 0 0 0; font-size: 14px;">OptiQueue - Manage Your Flow</p>
              </td>
            </tr>
            <tr>
              <td style="padding: 40px 30px;">
                <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">Registration Update</h2>
                <p style="color: #4b5563; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">Hi ${name},</p>
                <p style="color: #4b5563; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">
                  We regret to inform you that your OptiQueue registration could not be approved at this time.
                </p>
                ${reason ? `<div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 4px;">
                  <p style="color: #991b1b; margin: 0; font-size: 14px; line-height: 1.5;">
                    <strong>Reason:</strong> ${reason}
                  </p>
                </div>` : ""}
                <p style="color: #4b5563; margin: 20px 0; font-size: 16px; line-height: 1.5;">
                  If you believe this is an error or have questions about this decision, please contact our support team.
                </p>
                <p style="color: #6b7280; margin: 30px 0 0 0; font-size: 14px; line-height: 1.5;">
                  Best regards,<br>
                  The OptiQueue Team
                </p>
              </td>
            </tr>
            <tr>
              <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                <p style="color: #9ca3af; margin: 0 0 10px 0; font-size: 12px;">
                  © 2026 OptiQueue. All rights reserved.
                </p>
                <p style="color: #9ca3af; margin: 0; font-size: 12px;">
                  This is an automated email. Please do not reply to this message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
      text: `Registration Update - OptiQueue

Hi ${name},

We regret to inform you that your OptiQueue registration could not be approved at this time.

${reason ? `Reason: ${reason}` : ""}

If you believe this is an error or have questions about this decision, please contact our support team.

Best regards,
The OptiQueue Team

© 2026 OptiQueue. All rights reserved.`,
    });

    if (error) {
      console.error("❌ Failed to send rejection email:", error);
      return { success: false, error: error.message };
    }

    console.log("✅ Rejection email sent successfully!");
    console.log("Email ID:", data?.id);
    return { success: true, id: data?.id };
  } catch (error: any) {
    console.error("❌ Failed to send rejection email:", error);
    return { success: false, error: error.message || "Failed to send email" };
  }
}

export async function notifyAdminNewRegistration(name: string, email: string) {
  try {
    console.log("📧 Attempting to send admin notification");
    
    const client = getResendClient();

    if (!client) {
      console.error("❌ Email client not configured");
      return { success: false, error: "Email service not configured" };
    }

    const adminEmail = process.env.ADMIN_EMAIL;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://optiqueue.online";
    const emailFrom = getEmailFrom();

    if (!adminEmail) {
      console.error("❌ ADMIN_EMAIL not configured");
      return { success: false, error: "Admin email not configured" };
    }

    const { data, error } = await client.emails.send({
      from: emailFrom,
      to: adminEmail,
      subject: "New Registration Pending Approval - OptiQueue",
      html: `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>New Registration</title>
  </head>
  <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f4f4f4;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f4; padding: 20px;">
      <tr>
        <td align="center">
          <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <tr>
              <td style="background: linear-gradient(135deg, #3b82f6 0%, #1e40af 100%); padding: 40px 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">OptiQueue Admin</h1>
                <p style="color: #e0e7ff; margin: 10px 0 0 0; font-size: 14px;">New Registration Alert</p>
              </td>
            </tr>
            <tr>
              <td style="padding: 40px 30px;">
                <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px;">New Registration Pending</h2>
                <p style="color: #4b5563; margin: 0 0 20px 0; font-size: 16px; line-height: 1.5;">
                  A new user has registered and is awaiting approval:
                </p>
                <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p style="color: #1f2937; margin: 0 0 10px 0; font-size: 14px;">
                    <strong>Name:</strong> ${name}
                  </p>
                  <p style="color: #1f2937; margin: 0; font-size: 14px;">
                    <strong>Email:</strong> ${email}
                  </p>
                </div>
                <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                  <tr>
                    <td align="center">
                      <a href="${appUrl}/users/user" style="display: inline-block; background-color: #3b82f6; color: #ffffff; text-decoration: none; padding: 14px 40px; border-radius: 6px; font-size: 16px; font-weight: 600;">Review Registration</a>
                    </td>
                  </tr>
                </table>
                <p style="color: #6b7280; margin: 20px 0 0 0; font-size: 14px; line-height: 1.5;">
                  Please review and approve or reject this registration from the admin panel.
                </p>
              </td>
            </tr>
            <tr>
              <td style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                <p style="color: #9ca3af; margin: 0; font-size: 12px;">
                  This is an automated notification from OptiQueue.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
      text: `New Registration Pending Approval - OptiQueue

A new user has registered and is awaiting approval:

Name: ${name}
Email: ${email}

Review the registration here: ${appUrl}/users/user

Please review and approve or reject this registration from the admin panel.

This is an automated notification from OptiQueue.`,
    });

    if (error) {
      console.error("❌ Failed to send admin notification:", error);
      return { success: false, error: error.message };
    }

    console.log("✅ Admin notification sent successfully!");
    console.log("Email ID:", data?.id);
    return { success: true, id: data?.id };
  } catch (error: any) {
    console.error("❌ Failed to send admin notification:", error);
    return { success: false, error: error.message || "Failed to send email" };
  }
}
