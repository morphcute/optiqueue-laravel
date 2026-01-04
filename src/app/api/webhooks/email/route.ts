import { Resend } from 'resend';
import { NextRequest, NextResponse } from 'next/server';

const resend = new Resend(process.env.RESEND_API_KEY);

// Map domain emails to your Gmail
const EMAIL_FORWARDING_MAP: Record<string, string> = {
  'admin@optiqueue.online': process.env.ADMIN_EMAIL!,
  'support@optiqueue.online': process.env.ADMIN_EMAIL!,
  'info@optiqueue.online': process.env.ADMIN_EMAIL!,
};

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const { type, data } = payload;
    
    if (type === 'email.received') {
      const { from, to, subject, html, text } = data;
      
      // Determine where to forward based on recipient
      const forwardTo = EMAIL_FORWARDING_MAP[to] || process.env.ADMIN_EMAIL;
      
      if (!forwardTo) {
        console.error('No forwarding address configured for:', to);
        return NextResponse.json({ error: 'No forwarding address' }, { status: 400 });
      }
      
      await resend.emails.send({
        from: process.env.EMAIL_FROM!,
        to: forwardTo,
        subject: `[Forwarded] ${subject}`,
        html: `
          <p><strong>From:</strong> ${from}</p>
          <p><strong>To:</strong> ${to}</p>
          <p><strong>Received:</strong> ${new Date().toLocaleString()}</p>
          <hr />
          ${html || `<pre>${text}</pre>`}
        `,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Email forwarding error:', error);
    return NextResponse.json(
      { error: 'Failed to forward email' },
      { status: 500 }
    );
  }
}
