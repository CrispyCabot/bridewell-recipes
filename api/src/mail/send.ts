import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { env } from '../env.js';
import type { Email } from './Email.js';

const ses = new SESv2Client({});

export const SITE_NAME = 'Bridewell Family Recipes';

export async function sendEmail(to: string, email: Email): Promise<boolean> {
  const domain = env.mailDomain();
  if (domain === '') {
    console.log(`[email to ${to}] ${email.subject}\n${email.text}`);
    return true;
  }
  try {
    await ses.send(new SendEmailCommand({
      FromEmailAddress: `${SITE_NAME} <family@${domain}>`,
      Destination: { ToAddresses: [to] },
      Content: { Simple: { Subject: { Data: email.subject }, Body: { Html: { Data: email.html }, Text: { Data: email.text } } } },
    }));
    return true;
  } catch (err) {
    console.error('email failed', err);
    return false;
  }
}
