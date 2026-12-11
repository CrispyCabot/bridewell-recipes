import { parseArgs } from 'node:util';
import { useLiveStack } from './stackOutputs.js';

const { values } = parseArgs({
  options: { name: { type: 'string' }, email: { type: 'string' }, admin: { type: 'boolean', default: false } },
});
if (values.name === undefined || values.email === undefined) {
  console.error('Usage: npm run add-member -- --name "Your Name" --email you@example.com [--admin]');
  process.exit(1);
}

useLiveStack();
const { MemberInputSchema } = await import('@br/shared');
const { createMember, findMemberByEmail } = await import('../api/src/db/members.js');
const { inviteMember } = await import('../api/src/routes/admin.js');

const input = MemberInputSchema.parse({ name: values.name, email: values.email, role: values.admin ? 'admin' : 'member' });
const member = (await findMemberByEmail(input.email)) ?? (await createMember(input));
const invite = await inviteMember(member, member.name, { sendEmail: false, recipeId: null });
console.log(`${member.name} (${member.role}): open this link to sign in. It works once.\n${invite.url}`);
