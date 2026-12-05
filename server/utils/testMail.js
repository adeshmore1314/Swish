// Checks your email settings and sends one test email.
// Run from the server folder:  npm run test-mail -- you@gmail.com
import 'dotenv/config';
import { sendMail, smtpConfigured } from './mailer.js';

const missing = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'].filter((k) => !process.env[k]);
if (!smtpConfigured()) {
  console.log(`NOT CONFIGURED. Missing in server/.env: ${missing.join(', ')}`);
  console.log('Make sure the file is server/.env (not .env.example), save it, then run this again.');
  process.exit(1);
}

const to = process.argv[2] || process.env.SMTP_USER;
try {
  await sendMail({ to, subject: 'Swish test email', text: 'Your Swish email settings work.', html: '<p>Your Swish email settings work.</p>' });
  console.log(`SENT OK to ${to}. Check the inbox (and the spam folder).`);
} catch (err) {
  console.log(`FAILED: ${err.message}`);
  console.log('Common causes: SMTP_PASS must be a Google App Password (16 letters, no spaces) and SMTP_USER the same Gmail account.');
  process.exit(1);
}
