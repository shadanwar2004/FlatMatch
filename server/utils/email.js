// Sends the reset link. With BREVO_API_KEY set it emails it; on your laptop it prints it in the terminal.
module.exports = async function sendResetEmail(to, link) {
  const { BREVO_API_KEY, MAIL_FROM, NODE_ENV } = process.env;
  if (!BREVO_API_KEY || !MAIL_FROM) {
    if (NODE_ENV === 'production') throw new Error('BREVO_API_KEY or MAIL_FROM is not set, cannot send reset emails');
    console.log(`\nPassword reset link for ${to}:\n${link}\n`);
    return;
  }
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      sender: { name: 'FlatMatch', email: MAIL_FROM },
      to: [{ email: to }],
      subject: 'Reset your FlatMatch password',
      textContent: `Open this link to set a new password:\n\n${link}\n\nThe link works once and expires in 30 minutes. If you didn't ask for this, ignore this email.`,
    }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
};
