import { createPublicKey, publicEncrypt } from 'node:crypto';
import { parseArgs } from 'node:util';
import { currentSite, useLiveStack } from './stackOutputs.js';

const { values } = parseArgs({
  options: {
    site: { type: 'string' },
    email: { type: 'string' },
    name: { type: 'string' },
    admin: { type: 'boolean', default: false },
    'email-invite': { type: 'boolean', default: false },
    'hide-link': { type: 'boolean', default: false },
    'encrypt-link-for': { type: 'string' },
  },
});
if (values.email === undefined || values.name === undefined || values.name.trim() === '') {
  console.error('Usage: npm run add-member -- [--site ramsey] --email person@example.com --name "Their Name" [--admin]');
  process.exit(1);
}

if (values.site !== undefined) process.env.SITE = values.site;
const site = currentSite();
useLiveStack();
if (values['email-invite'] && site.useCustomDomain && site.domain !== null) process.env.MAIL_DOMAIN = site.domain;
const { MemberInputSchema } = await import('@br/shared');
const { createMember, findMemberByEmail, listMembers, updateMember } = await import('../api/src/db/members.js');
const { inviteMember } = await import('../api/src/routes/admin.js');

const email = values.email.trim().toLowerCase();
const name = values.name.trim();
const input = MemberInputSchema.parse({ name, email, role: values.admin ? 'admin' : 'member' });

const existing = await findMemberByEmail(input.email);
const member = existing === null
  ? await createMember(input)
  : values.admin && existing.role !== 'admin'
    ? await updateMember(existing, { role: 'admin' })
    : existing;

const inviter = (await listMembers()).find((m) => m.role === 'admin' && m.id !== member.id)?.name ?? 'Chris';
const invite = await inviteMember(member, inviter, { sendEmail: values['email-invite'], recipeId: null });
console.log(`${existing === null ? 'Added' : 'Already a member:'} ${member.name}${member.role === 'admin' ? ' (admin)' : ''}.`);
if (values['email-invite']) console.log(invite.emailed ? 'Invite emailed.' : 'The invite email could not be sent.');
if (values['encrypt-link-for'] !== undefined) {
  const key = createPublicKey({ key: Buffer.from(values['encrypt-link-for'], 'base64'), format: 'der', type: 'spki' });
  const sealed = publicEncrypt({ key, oaepHash: 'sha256' }, Buffer.from(invite.url)).toString('base64');
  console.log(`Sign-in link, encrypted for whoever started this run:\n${sealed}`);
} else if (!values['hide-link']) {
  console.log(`Sign-in link (works once):\n${invite.url}`);
}
