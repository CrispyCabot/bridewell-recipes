import { AgentConnectPanel } from '@chrisbridewell/agent-connect';
import type { Me, NotificationSettings } from '@br/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { useAuth, useMe } from '../auth/AuthContext.js';
import { getConfig, PRIVACY_POLICY_URL } from '../config.js';
import { ErrorNote } from '../components/ErrorNote.js';
import { openExternal } from '../native.js';
import { forgetPhone, phoneNotificationsBuiltIn, registerPhone } from '../push.js';
import { SITE_NAME } from '../site.js';
import { useAsk } from '../dialog/DialogContext.js';

const EMAIL_CHOICES: [keyof NotificationSettings, string][] = [
  ['myRecipes', 'When someone comments on or makes one of my recipes'],
  ['replies', 'When someone replies to me'],
  ['monthlyDigest', 'A monthly email of what\'s new (only when something happened)'],
  ['everything', 'Every new recipe and comment'],
];

export function SettingsPage() {
  const me = useMe();
  const { setMe, signOut } = useAuth();
  const navigate = useNavigate();
  const ask = useAsk();
  const [name, setName] = useState(me.name);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function patch(body: Partial<Pick<Me, 'name' | 'notifications'>>, message: string) {
    setError(null);
    setSaved(null);
    try {
      setMe((await api<{ me: Me }>('/me', { method: 'PATCH', body })).me);
      setSaved(message);
    } catch (err) {
      setError(err);
    }
  }

  async function setPhone(on: boolean) {
    try {
      if (on && (await registerPhone()) === 'denied') {
        setError(new Error('Notifications are turned off for this app in your phone settings.'));
        return;
      }
      if (!on) await forgetPhone();
      await patch({ notifications: { ...me.notifications, phoneInsteadOfEmail: on } }, 'Saved');
    } catch (err) {
      setError(err);
    }
  }

  async function removeMe() {
    const deleteContent = await ask({
      title: 'Remove yourself from the site?',
      message: 'You can be invited back later. Your recipes and comments can stay for the family, or go with you.',
      choices: [
        { label: 'Remove me, keep my recipes', value: false, style: 'danger' },
        { label: 'Remove me and my recipes', value: true, style: 'danger' },
      ],
    });
    if (deleteContent === null) return;
    try {
      await api(`/me${deleteContent ? '?content=delete' : ''}`, { method: 'DELETE' });
      await signOut();
      void navigate('/sign-in', { replace: true });
    } catch (err) {
      setError(err);
    }
  }

  return (
    <main className="page stack">
      <h1>Settings</h1>
      <ErrorNote error={error} />
      {saved !== null && <p className="notice">{saved}</p>}

      <form className="card stack" onSubmit={(e) => { e.preventDefault(); void patch({ name: name.trim() }, 'Name saved'); }}>
        <label className="field">Your name<span className="hint">This is how the family sees you.</span><input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
        <p className="small muted">Signed in as {me.email}</p>
        <button className="button" disabled={name.trim() === '' || name.trim() === me.name}>Save name</button>
      </form>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Emails</h2>
        {EMAIL_CHOICES.map(([key, label]) => (
          <label key={key} className="check">
            <input
              type="checkbox"
              checked={me.notifications[key]}
              onChange={(e) => void patch({ notifications: { ...me.notifications, [key]: e.target.checked } }, 'Saved')}
            />
            <span>{label}</span>
          </label>
        ))}
        {phoneNotificationsBuiltIn && (
          <label className="check">
            <input type="checkbox" checked={me.notifications.phoneInsteadOfEmail} onChange={(e) => void setPhone(e.target.checked)} />
            <span>Send these to this phone instead of email</span>
          </label>
        )}
      </div>

      <div className="card">
        <AgentConnectPanel
          appName={SITE_NAME}
          serverUrl={`${getConfig().apiUrl}/mcp`}
          heading={<h2 style={{ marginTop: 0 }}>Use the recipes from an AI assistant</h2>}
          intro={<p>Optional. Lets Claude or another assistant look up and add family recipes for you.</p>}
          openLink={(url) => void openExternal(url)}
        />
      </div>

      <div className="row">
        <button type="button" className="button secondary" onClick={() => void signOut().then(() => navigate('/sign-in'))}>Sign out</button>
        <button type="button" className="button quiet" onClick={() => void openExternal(PRIVACY_POLICY_URL)}>Privacy policy</button>
      </div>
      <button type="button" className="button danger" onClick={() => void removeMe()}>Remove me from the site</button>
    </main>
  );
}
