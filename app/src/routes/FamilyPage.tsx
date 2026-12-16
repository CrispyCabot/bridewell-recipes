import type { AdminMember, Invite, JoinLink, Member } from '@br/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api/client.js';
import { keys, useAdminMembers, useMemberNames } from '../api/queries.js';
import { useMe } from '../auth/AuthContext.js';
import { ErrorNote } from '../components/ErrorNote.js';
import { Loading } from '../components/Loading.js';
import { shortDate } from '../components/names.js';
import { QrCode } from '../components/QrCode.js';
import { EMAIL_ENABLED, FAMILY_NAME } from '../site.js';
import { useAsk } from '../dialog/DialogContext.js';

export function InviteCard({ name, invite, onClose }: { name: string; invite: Invite; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="card stack invite-card">
      <h2 style={{ marginTop: 0 }}>Invite for {name}</h2>
      {invite.emailed && <p className="notice no-print">We emailed this link to them.</p>}
      <p className="no-print">Send them this link, or let them scan the code with their phone camera. It works once, until {shortDate(invite.expiresAt)}.</p>
      <p className="print-only">Scan this with your phone camera to open the {FAMILY_NAME} family recipes. It works once.</p>
      <QrCode text={invite.url} />
      <p style={{ wordBreak: 'break-all' }}>{invite.url}</p>
      <div className="row no-print">
        <button type="button" className="button" onClick={() => void navigator.clipboard.writeText(invite.url).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy link'}</button>
        <button type="button" className="button secondary" onClick={() => window.print()}>Print</button>
        <button type="button" className="button quiet" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

function AddPerson({ isAdmin, onInvited }: { isAdmin: boolean; onInvited: (name: string, invite: Invite) => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: '', email: '', admin: false, sendEmail: EMAIL_ENABLED });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    setError(null);
    try {
      const res = isAdmin
        ? await api<{ member: Member; invite: Invite }>('/admin/members', {
            method: 'POST',
            body: { name: form.name, email: form.email, role: form.admin ? 'admin' : 'member', sendEmail: form.sendEmail },
          })
        : await api<{ member: Member; invite: Invite }>('/members', {
            method: 'POST',
            body: { name: form.name, email: form.email, sendEmail: form.sendEmail },
          });
      await queryClient.invalidateQueries({ queryKey: isAdmin ? keys.adminMembers : keys.members });
      onInvited(res.member.name, res.invite);
      setForm({ name: '', email: '', admin: false, sendEmail: EMAIL_ENABLED });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card stack no-print" onSubmit={(e) => { e.preventDefault(); void add(); }}>
      <h2 style={{ marginTop: 0 }}>Add someone</h2>
      <label className="field">Name<input required value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
      <label className="field">Email<span className="hint">They use it to get a sign-in code on a new device.</span><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
      {EMAIL_ENABLED && <label className="check"><input type="checkbox" checked={form.sendEmail} onChange={(e) => setForm({ ...form, sendEmail: e.target.checked })} /><span>Email them their invite link</span></label>}
      {isAdmin && <label className="check"><input type="checkbox" checked={form.admin} onChange={(e) => setForm({ ...form, admin: e.target.checked })} /><span>Make them an admin (can add people and fix any recipe)</span></label>}
      <ErrorNote error={error} />
      <button className="button" disabled={busy}>{busy ? 'Adding...' : 'Add and make invite'}</button>
    </form>
  );
}

function ShareLink() {
  const [days, setDays] = useState(7);
  const [link, setLink] = useState<JoinLink | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function make() {
    setBusy(true);
    setError(null);
    try {
      setLink(await api<JoinLink>('/members/join-link', { method: 'POST', body: { days } }));
      setCopied(false);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card stack no-print">
      <h2 style={{ marginTop: 0 }}>Share a join link</h2>
      <p>Anyone who opens it types their name and email and joins as a regular member. Share it only with family.</p>
      {link === null ? (
        <>
          <label className="field">Works for
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={1}>1 day</option>
              <option value={7}>1 week</option>
              <option value={30}>30 days</option>
            </select>
          </label>
          <ErrorNote error={error} />
          <button type="button" className="button" disabled={busy} onClick={() => void make()}>{busy ? 'Making...' : 'Make link'}</button>
        </>
      ) : (
        <>
          <p>It works for anyone until {shortDate(link.expiresAt)}.</p>
          <QrCode text={link.url} />
          <p style={{ wordBreak: 'break-all' }}>{link.url}</p>
          <div className="row">
            <button type="button" className="button" onClick={() => void navigator.clipboard.writeText(link.url).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy link'}</button>
            <button type="button" className="button quiet" onClick={() => setLink(null)}>Done</button>
          </div>
        </>
      )}
    </div>
  );
}

function PersonRow({ member, isMe, onInvite }: { member: AdminMember; isMe: boolean; onInvite: (invite: Invite) => void }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const ask = useAsk();
  const [form, setForm] = useState({ name: member.name, email: member.email });
  const [error, setError] = useState<unknown>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.adminMembers });

  async function act(work: () => Promise<void>) {
    setError(null);
    try {
      await work();
      await refresh();
    } catch (err) {
      setError(err);
    }
  }

  const status = member.joinedAt !== null ? `Joined ${shortDate(member.joinedAt)}` : member.invitePending ? 'Invite not used yet' : 'Not joined yet';

  return (
    <li className="card stack">
      <div className="spread">
        <div>
          <strong>{member.name}</strong>{member.role === 'admin' && <span className="muted"> · admin</span>}
          <div className="small muted">{member.email} · {status}</div>
        </div>
      </div>
      {editing ? (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void act(async () => { await api(`/admin/members/${member.id}`, { method: 'PATCH', body: form }); setEditing(false); }); }}>
          <label className="field">Name<input value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field">Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
          <div className="row"><button className="button small">Save</button><button type="button" className="button quiet small" onClick={() => setEditing(false)}>Cancel</button></div>
        </form>
      ) : (
        <div className="row">
          <button type="button" className="button secondary small" onClick={() => void act(async () => onInvite((await api<{ invite: Invite }>(`/admin/members/${member.id}/invite`, { method: 'POST', body: { sendEmail: false } })).invite))}>New invite link</button>
          <button type="button" className="button quiet small" onClick={() => setEditing(true)}>Edit</button>
          <button type="button" className="button quiet small" onClick={() => void act(async () => { await api(`/admin/members/${member.id}`, { method: 'PATCH', body: { role: member.role === 'admin' ? 'member' : 'admin' } }); })}>
            {member.role === 'admin' ? 'Remove admin' : 'Make admin'}
          </button>
          {!isMe && (
            <button
              type="button"
              className="button danger small"
              onClick={() => void (async () => {
                const content = await ask({
                  title: `Remove ${member.name} from the site?`,
                  message: `The recipes and comments ${member.name} added can stay for the family, or be deleted too.`,
                  choices: [
                    { label: 'Remove, keep their recipes', value: false, style: 'danger' },
                    { label: 'Remove them and their recipes', value: true, style: 'danger' },
                  ],
                });
                if (content === null) return;
                await act(async () => { await api(`/admin/members/${member.id}${content ? '?content=delete' : ''}`, { method: 'DELETE' }); });
              })()}
            >
              Remove
            </button>
          )}
        </div>
      )}
      <ErrorNote error={error} />
    </li>
  );
}

function EveryoneNames() {
  const members = useMemberNames();
  return (
    <>
      <h2 className="no-print">Everyone</h2>
      {members.isPending && <Loading />}
      <ErrorNote error={members.error} />
      <ul className="no-print">
        {(members.data ?? []).map((m) => <li key={m.id}>{m.name}</li>)}
      </ul>
      <p className="small muted no-print">An admin can make a new invite link or remove someone.</p>
    </>
  );
}

function EveryoneAdmin({ onInvite }: { onInvite: (name: string, invite: Invite) => void }) {
  const me = useMe();
  const members = useAdminMembers();
  return (
    <>
      <h2 className="no-print">Everyone</h2>
      {members.isPending && <Loading />}
      <ErrorNote error={members.error} />
      <ul className="recipe-list no-print">
        {(members.data ?? []).map((m) => (
          <PersonRow key={m.id} member={m} isMe={m.id === me.id} onInvite={(invite) => { onInvite(m.name, invite); window.scrollTo(0, 0); }} />
        ))}
      </ul>
    </>
  );
}

export function FamilyPage() {
  const me = useMe();
  const isAdmin = me.role === 'admin';
  const [shown, setShown] = useState<{ name: string; invite: Invite } | null>(null);

  return (
    <main className="page stack">
      <h1 className="no-print">Family</h1>
      {shown !== null && <InviteCard name={shown.name} invite={shown.invite} onClose={() => setShown(null)} />}
      <AddPerson isAdmin={isAdmin} onInvited={(name, invite) => setShown({ name, invite })} />
      <ShareLink />
      {isAdmin ? <EveryoneAdmin onInvite={(name, invite) => setShown({ name, invite })} /> : <EveryoneNames />}
    </main>
  );
}
