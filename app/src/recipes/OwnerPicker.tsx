import { useMemberNames } from '../api/queries.js';
import { useMe } from '../auth/AuthContext.js';
import type { OwnerChoice } from './OwnerChoice.js';

export const NEW_OWNER = 'new';

export function OwnerPicker({ value, onChange }: { value: OwnerChoice; onChange: (v: OwnerChoice) => void }) {
  const me = useMe();
  const members = useMemberNames();
  const others = (members.data ?? []).filter((m) => m.id !== me.id).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="field stack">
      <label className="field">
        Who else can edit it?
        <span className="hint">Adding it for someone? Pick them so they can change it too. If they aren't on the site yet, add them here.</span>
        <select value={value.id ?? ''} onChange={(e) => onChange({ ...value, id: e.target.value === '' ? null : e.target.value })}>
          <option value="">Just me</option>
          {others.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          <option value={NEW_OWNER}>Someone new...</option>
        </select>
      </label>
      {value.id === NEW_OWNER && (
        <div className="card stack">
          <label className="field">Their name<input required maxLength={80} value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} /></label>
          <label className="field">Their email<span className="hint">They can edit it once they join with the invite link you'll get after saving.</span><input type="email" required value={value.email} onChange={(e) => onChange({ ...value, email: e.target.value })} /></label>
        </div>
      )}
    </div>
  );
}
