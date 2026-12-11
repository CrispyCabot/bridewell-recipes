import type { Email } from './Email.js';
import type { EmailParts } from './EmailParts.js';
import { env } from '../env.js';

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderEmail(parts: EmailParts): Email {
  const paragraphs = parts.paragraphs.map((p) => `<p style="font-size:18px;line-height:1.5;margin:0 0 16px">${escape(p)}</p>`).join('');
  const button = parts.button === null
    ? ''
    : `<p style="margin:24px 0"><a href="${escape(parts.button.url)}" style="background:#9a3412;color:#ffffff;font-size:20px;padding:14px 24px;border-radius:10px;text-decoration:none;display:inline-block">${escape(parts.button.label)}</a></p>`;
  const footer = parts.footer === null
    ? ''
    : `<p style="font-size:15px;color:#6b5e55;margin-top:32px"><a href="${escape(parts.footer.url)}" style="color:#6b5e55">${escape(parts.footer.label)}</a></p>`;
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#fbf7f2;font-family:Georgia,serif;color:#2b211c">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;padding:28px">
<p style="font-size:15px;color:#9a3412;margin:0 0 8px">${escape(env.siteName())}</p>
<h1 style="font-size:26px;margin:0 0 20px">${escape(parts.heading)}</h1>${paragraphs}${button}${footer}
</div></body></html>`;
  const text = [
    parts.heading,
    '',
    ...parts.paragraphs,
    ...(parts.button === null ? [] : ['', `${parts.button.label}: ${parts.button.url}`]),
    ...(parts.footer === null ? [] : ['', `${parts.footer.label}: ${parts.footer.url}`]),
  ].join('\n');
  return { subject: parts.subject, html, text };
}
