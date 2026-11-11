'use client';

import { useId, useState } from 'react';
import { Archive, ArchiveRestore, EyeOff, Loader2, Pencil, Plus, UserMinus, UserPlus, UsersRound } from 'lucide-react';
import type { PersonGroup } from '@/lib/personTypes';
import { archiveGroup, listGroupMembers, listGroups, saveGroup, setGroupMembership } from '@/utils/membership-actions';
import { listPeople } from '@/utils/person-actions';
import { useApi } from '@/app/v2/_lib/useApi';
import { btn, card, EmptyState, ErrorState, Field, fieldAria, inputCls, ListSkeleton, SearchField, Sheet } from '@/app/v2/_components/flows/ui';
import { formatDate } from '@/app/v2/_components/flows/format';
import { plural, toast, Toggle } from '../shared';
import { Alert, Avatar, run } from '../../people/bits';
import { GROUP_KIND_ICON, GROUP_KIND_LABEL, GROUP_KINDS, refreshMembership, smallBtn, Tag } from './common';

/* Feature 5 (groups and committees): who sits on which committee, team or interest group, and in what role. */

export function GroupsTab() {
  const groups = useApi('membership:groups', () => listGroups(true));
  const [editing, setEditing] = useState<PersonGroup | 'new' | null>(null);
  const [managing, setManaging] = useState<PersonGroup | null>(null);

  const row = (g: PersonGroup) => {
    const Icon = GROUP_KIND_ICON[g.kind];
    return (
      <li key={g.id} className={`flex items-start gap-3 py-3 pr-2 pl-4 ${g.archived ? 'bg-[var(--bg-sunken)]' : ''}`}>
        <span aria-hidden className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[var(--radius-s)] bg-[var(--bg-sunken)] text-[var(--forest)]">
          <Icon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{g.name}</p>
          {g.description && <p className="text-sm text-[var(--ink-2)]">{g.description}</p>}
          <p className="mt-1.5 flex flex-wrap gap-1.5">
            <Tag>{GROUP_KIND_LABEL[g.kind]}</Tag>
            <Tag>{plural(g.memberCount, 'member')}</Tag>
            {!g.visibleToMembers && (
              <Tag>
                <EyeOff size={12} aria-hidden />
                Hidden from members
              </Tag>
            )}
            {g.archived && <Tag tone="warn">Archived</Tag>}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
          <button type="button" onClick={() => setManaging(g)} aria-label={`Members of ${g.name}`} className={smallBtn}>
            <UsersRound size={16} aria-hidden />
            Members
          </button>
          <button type="button" onClick={() => setEditing(g)} aria-label={`Edit ${g.name}`} className="press grid size-11 place-items-center rounded-full text-[var(--ink-2)] hover:bg-[var(--bg-sunken)] hover:text-[var(--ink)]">
            <Pencil size={18} aria-hidden />
          </button>
        </div>
      </li>
    );
  };
  const live = (groups.data ?? []).filter((g) => !g.archived);
  const archived = (groups.data ?? []).filter((g) => g.archived);

  return (
    <section aria-labelledby="groups-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="groups-title" className="text-lg font-bold">
            Groups and committees
          </h2>
          <p className="text-sm text-[var(--ink-2)]">Committees, teams and interest groups. A member can be in many, each with a role such as Chair.</p>
        </div>
        <button type="button" onClick={() => setEditing('new')} className={`${btn.primary} min-h-11 px-4 text-[15px]`}>
          <Plus size={18} aria-hidden />
          New group
        </button>
      </div>
      {groups.error ? (
        <ErrorState title="Groups didn’t load" error={groups.error} onRetry={groups.refetch} />
      ) : !groups.data ? (
        <ListSkeleton label="Loading groups" rows={3} />
      ) : groups.data.length === 0 ? (
        <EmptyState title="No groups yet" body="Add a committee or a team, then add its members.">
          <button type="button" onClick={() => setEditing('new')} className={btn.primary}>
            <Plus size={18} aria-hidden />
            New group
          </button>
        </EmptyState>
      ) : (
        <>
          {live.length > 0 && <ul className={`${card} divide-y divide-[var(--line)] overflow-hidden`}>{live.map(row)}</ul>}
          {archived.length > 0 && (
            <div role="group" aria-label="Archived groups">
              <h3 className="mb-1.5 text-[15px] font-bold">Archived</h3>
              <ul className={`${card} divide-y divide-[var(--line)] overflow-hidden`}>{archived.map(row)}</ul>
            </div>
          )}
        </>
      )}
      {editing && <GroupSheet group={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {managing && <MembersSheet group={managing} onClose={() => setManaging(null)} />}
    </section>
  );
}

function GroupSheet({ group, onClose }: { group: PersonGroup | null; onClose: () => void }) {
  const uid = useId();
  const [name, setName] = useState(group?.name ?? '');
  const [description, setDescription] = useState(group?.description ?? '');
  const [kind, setKind] = useState(group?.kind ?? 'committee');
  const [visible, setVisible] = useState(group?.visibleToMembers ?? true);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameError = tried ? (!name.trim() ? 'Enter a name.' : name.trim().length > 80 ? 'The name must be 80 characters or fewer.' : null) : null;

  const submit = async () => {
    setTried(true);
    setError(null);
    if (!name.trim() || name.trim().length > 80) return;
    setBusy(true);
    const r = await run(() => saveGroup({ ...(group && { id: group.id }), name: name.trim(), description: description.trim() || null, kind, visibleToMembers: visible }), 'The group was not saved. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast(group ? `${name.trim()} saved.` : `${name.trim()} added.`);
    refreshMembership();
    onClose();
  };
  const toggleArchive = async () => {
    if (!group) return;
    setBusy(true);
    setError(null);
    const r = await run(() => archiveGroup(group.id, !group.archived), 'The group was not changed. Try again.');
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast(group.archived ? `${group.name} restored.` : `${group.name} archived.`);
    refreshMembership();
    onClose();
  };

  return (
    <Sheet
      open
      onClose={() => !busy && onClose()}
      title={group ? `Edit ${group.name}` : 'New group'}
      footer={
        <div className="flex gap-3">
          {group && (
            <button type="button" onClick={toggleArchive} disabled={busy} className={`${btn.secondary} px-4`}>
              {group.archived ? <ArchiveRestore size={18} aria-hidden /> : <Archive size={18} aria-hidden />}
              {group.archived ? 'Restore' : 'Archive'}
            </button>
          )}
          <button type="button" onClick={onClose} disabled={busy} className={`${btn.secondary} flex-1`}>
            Cancel
          </button>
          <button type="button" onClick={submit} disabled={busy} className={`${btn.primary} flex-1`}>
            {busy && <Loader2 size={18} aria-hidden className="animate-spin" />}
            Save group
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-5 pt-1">
        <Field id={`${uid}-name`} label="Name" required error={nameError} counter={`${name.length}/80`}>
          <input {...fieldAria(`${uid}-name`, nameError)} value={name} maxLength={80} autoComplete="off" onChange={(e) => setName(e.target.value)} className={`${inputCls} h-12`} />
        </Field>
        <Field id={`${uid}-kind`} label="Kind of group">
          <select {...fieldAria(`${uid}-kind`)} value={kind} onChange={(e) => setKind(e.target.value as PersonGroup['kind'])} className={`${inputCls} h-12`}>
            {GROUP_KINDS.map((k) => (
              <option key={k} value={k}>
                {GROUP_KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${uid}-desc`} label="Description" counter={`${description.length}/500`}>
          <textarea {...fieldAria(`${uid}-desc`)} value={description} maxLength={500} rows={3} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} py-2.5`} />
        </Field>
        <Toggle label="Visible to members" hint="Members see this group on their card and in the roster. Turn off for a private group." checked={visible} onChange={setVisible} />
        {error && <Alert>{error}</Alert>}
      </div>
    </Sheet>
  );
}

function MembersSheet({ group, onClose }: { group: PersonGroup; onClose: () => void }) {
  const uid = useId();
  const members = useApi(`membership:group:${group.id}`, () => listGroupMembers(group.id));
  const people = useApi('admin:people:active', () => listPeople(undefined, false));
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const term = q.trim().toLowerCase();
  const inGroup = new Set((members.data ?? []).map((m) => m.personId));
  const found = term
    ? (people.data ?? []).filter((p) => !p.mergedInto && !inGroup.has(p.id) && (p.displayName.toLowerCase().includes(term) || p.memberNo.toLowerCase().includes(term))).slice(0, 8)
    : [];

  const change = async (personId: number, member: boolean, newRole: string | null, message: string) => {
    setBusy(personId);
    setError(null);
    const r = await run(() => setGroupMembership(group.id, personId, member, newRole), 'The change was not saved. Try again.');
    setBusy(null);
    if (!r.ok) return setError(r.error);
    toast(message);
    refreshMembership();
  };

  return (
    <Sheet open onClose={onClose} title={group.name} description={`${GROUP_KIND_LABEL[group.kind]}. Add or remove members and set their roles.`}>
      <div className="flex flex-col gap-5 pt-1">
        <section aria-labelledby={`${uid}-add`} className="flex flex-col gap-3 rounded-[var(--radius-m)] bg-[var(--bg-sunken)] p-3.5">
          <h3 id={`${uid}-add`} className="text-[15px] font-bold">
            Add a member
          </h3>
          <SearchField label="Find a person to add" placeholder="Name or member number" value={q} onChange={setQ} />
          <Field id={`${uid}-role`} label="Role" hint="Optional, for example Chair or Treasurer.">
            <input {...fieldAria(`${uid}-role`, null, true)} value={role} maxLength={60} autoComplete="off" onChange={(e) => setRole(e.target.value)} className={`${inputCls} h-12`} />
          </Field>
          {term && found.length === 0 && <p className="text-[15px] text-[var(--ink-2)]">{people.data ? 'No one else matches.' : 'Loading people'}</p>}
          {found.length > 0 && (
            <ul aria-label="People to add" className="divide-y divide-[var(--line)] overflow-hidden rounded-[var(--radius-m)] border border-[var(--line)] bg-[var(--surface)]">
              {found.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2 pr-2 pl-3">
                  <Avatar name={p.displayName} size={32} />
                  <span className="min-w-0 flex-1 text-[15px]">
                    <span className="font-semibold">{p.displayName}</span> <span className="num text-[var(--ink-2)]">{p.memberNo}</span>
                  </span>
                  <button
                    type="button"
                    disabled={busy === p.id}
                    onClick={() => change(p.id, true, role.trim() || null, `${p.displayName} added to ${group.name}.`).then(() => setQ(''))}
                    aria-label={`Add ${p.displayName} to ${group.name}`}
                    className={smallBtn}
                  >
                    <UserPlus size={16} aria-hidden />
                    Add
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        {error && <Alert>{error}</Alert>}
        <section aria-labelledby={`${uid}-list`}>
          <h3 id={`${uid}-list`} className="text-[17px] font-bold">
            Members{members.data ? ` (${members.data.length})` : ''}
          </h3>
          {members.error ? (
            <ErrorState title="Members didn’t load" error={members.error} onRetry={members.refetch} />
          ) : !members.data ? (
            <ListSkeleton label="Loading members" rows={3} />
          ) : members.data.length === 0 ? (
            <p className="mt-1 text-[15px] text-[var(--ink-2)]">No one is in this group yet.</p>
          ) : (
            <ul className="mt-1 divide-y divide-[var(--line)]">
              {members.data.map((m) => (
                <MemberRow key={m.personId} m={m} busy={busy === m.personId} onRole={(r) => change(m.personId, true, r, `Role saved for ${m.displayName}.`)} onRemove={() => change(m.personId, false, null, `${m.displayName} removed from ${group.name}.`)} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </Sheet>
  );
}

function MemberRow({
  m,
  busy,
  onRole,
  onRemove,
}: {
  m: { personId: number; memberNo: string; displayName: string; role: string | null; joinedAt: string };
  busy: boolean;
  onRole: (role: string | null) => void;
  onRemove: () => void;
}) {
  const [role, setRole] = useState(m.role ?? '');
  const changed = role.trim() !== (m.role ?? '');
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
      <span className="min-w-40 flex-1">
        <span className="block font-semibold">{m.displayName}</span>
        <span className="num block text-sm text-[var(--ink-2)]">
          {m.memberNo}, joined {formatDate(m.joinedAt)}
        </span>
      </span>
      <input
        aria-label={`Role for ${m.displayName}`}
        placeholder="Role"
        value={role}
        maxLength={60}
        autoComplete="off"
        onChange={(e) => setRole(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && changed && onRole(role.trim() || null)}
        className={`${inputCls} h-11 w-36`}
      />
      {changed && (
        <button type="button" disabled={busy} onClick={() => onRole(role.trim() || null)} aria-label={`Save role for ${m.displayName}`} className={smallBtn}>
          Save
        </button>
      )}
      <button type="button" disabled={busy} onClick={onRemove} aria-label={`Remove ${m.displayName} from the group`} className="press grid size-11 place-items-center rounded-full text-[var(--clay-ink)] hover:bg-[var(--bg-sunken)] disabled:opacity-45">
        <UserMinus size={18} aria-hidden />
      </button>
    </li>
  );
}
