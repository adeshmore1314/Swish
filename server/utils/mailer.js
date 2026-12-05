// Email sending via SMTP (nodemailer) + the three email templates used by password recovery.
// Configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM in server/.env.
// In development, if SMTP is not configured, the email is printed to the server console instead.

let transporter;

export const smtpConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

async function getTransporter() {
  if (!transporter) {
    const { default: nodemailer } = await import('nodemailer');
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = implicit TLS, 587 = STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

// First entry of CLIENT_URL is used to build links in emails.
export const appUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');

export async function sendMail({ to, subject, text, html }) {
  if (!smtpConfigured()) {
    if (process.env.NODE_ENV === 'production') throw new Error('Email is not configured (set the SMTP_* variables)');
    console.log(`\n[mail:dev] SMTP not configured, printing instead of sending.\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return { dev: true };
  }
  const transport = await getTransporter();
  await transport.sendMail({ from: process.env.MAIL_FROM || `Swish <${process.env.SMTP_USER}>`, to, subject, text, html });
  return { dev: false };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function build({ subject, heading, intro, url, label, outro }) {
  const text = `${heading}\n\n${intro}\n\n${url ? `${label}: ${url}\n\n` : ''}${outro}\n\n- Swish`;
  const html = `<div style="font-family:Roboto,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#22333B;background:#ffffff">
<h1 style="font-size:20px;margin:0 0 12px">${esc(heading)}</h1>
<p style="line-height:1.5">${esc(intro)}</p>
${url ? `<p style="margin:24px 0"><a href="${esc(url)}" style="background:#4A7366;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:500;display:inline-block">${esc(label)}</a></p>
<p style="font-size:13px;color:#5A6B72;word-break:break-all">${esc(url)}</p>` : ''}
<p style="font-size:13px;color:#5A6B72;line-height:1.5">${esc(outro)}</p></div>`;
  return { subject, text, html };
}

export const verifyRecoveryEmailMail = (name, url) =>
  build({
    subject: 'Verify your Swish recovery email',
    heading: `Hi ${name}, confirm your recovery email`,
    intro: 'This address is used only to reset your Swish password. Confirm it to turn that on.',
    url,
    label: 'Verify recovery email',
    outro: 'This link expires in 24 hours. If you did not create a Swish account, you can ignore this email.',
  });

export const resetPasswordMail = (name, url) =>
  build({
    subject: 'Reset your Swish password',
    heading: `Hi ${name}, reset your password`,
    intro: 'We received a request to reset your Swish password. Use the button below to choose a new one.',
    url,
    label: 'Reset password',
    outro: 'This link works once and expires in 15 minutes. If you did not ask for this, ignore this email and your password stays the same.',
  });

export const passwordChangedMail = (name) =>
  build({
    subject: 'Your Swish password was changed',
    heading: `Hi ${name}, your password was changed`,
    intro: 'Your Swish password was just changed using a reset link.',
    outro: 'If this was not you, contact a Swish administrator immediately.',
  });
