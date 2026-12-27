// Sends an email through Brevo. Without BREVO_API_KEY on your laptop the message is printed in the terminal instead.
async function sendMail(to, subject, text) {
  const { BREVO_API_KEY, MAIL_FROM, NODE_ENV } = process.env;
  if (!BREVO_API_KEY || !MAIL_FROM) {
    if (NODE_ENV === 'production') throw new Error('BREVO_API_KEY or MAIL_FROM is not set, cannot send emails');
    console.log(`\n--- Email to ${to} ---\nSubject: ${subject}\n\n${text}\n--- end ---\n`);
    return;
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ sender: { name: 'FlatMatch', email: MAIL_FROM }, to: [{ email: to }], subject, textContent: text }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
}

const baseUrl = () => (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/+$/, '');

module.exports = sendMail;
module.exports.baseUrl = baseUrl;
module.exports.sendResetEmail = (to, token) => sendMail(to, 'Reset your FlatMatch password',
  `Open this link to set a new password:\n\n${baseUrl()}/reset-password#token=${token}\n\nThe link works once and expires in 30 minutes. If you didn't ask for this, ignore this email.`);
module.exports.sendVerifyEmail = (to, name, token) => sendMail(to, 'Confirm your email for FlatMatch',
  `Hi ${name},\n\nWelcome to FlatMatch. Open this link to confirm your email address:\n\n${baseUrl()}/verify-email#token=${token}\n\nThe link works for 24 hours. If you didn't create this account, ignore this email.`);
