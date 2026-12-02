/**
 * Email abstraction. There is no email provider yet, so this only logs.
 * In development the full message (including the reset link) is printed to the server console.
 * In production nothing sensitive is logged; plug a real provider in HERE and nothing else changes.
 */
export type EmailMessage = { to: string; subject: string; text: string };

export async function sendEmail(msg: EmailMessage): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    console.warn(`[email] No email provider configured; message "${msg.subject}" was not sent.`);
    return;
  }
  console.log(`\n[email:dev] To: ${msg.to}\n[email:dev] Subject: ${msg.subject}\n${msg.text}\n`);
}
