'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Building2, Loader2, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { APP_USER_ROLES, type AppUserRole } from '@/lib/auth/types';

interface TeamMember {
  id: string;
  email: string;
  fullName: string;
  role: AppUserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

interface OrganizationInfo {
  id: string;
  slug: string;
  name: string;
  plan: string;
  createdAt: string;
}

export default function TeamSettingsPage() {
  const { user, can } = useAuth();
  const [org, setOrg] = useState<OrganizationInfo | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AppUserRole>('operator');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const loadTeam = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/team', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not load team.');
      setOrg(data.organization || null);
      setMembers(Array.isArray(data.members) ? data.members : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load team.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && can('admin')) {
      void loadTeam();
    } else {
      setLoading(false);
    }
  }, [user, can, loadTeam]);

  async function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, role, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not add team member.');
      setFullName('');
      setEmail('');
      setPassword('');
      setRole('operator');
      setNotice(`Added ${data.member?.fullName || 'team member'} to ${org?.name || 'your organisation'}.`);
      await loadTeam();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add team member.');
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateMember(memberId: string, patch: { role?: AppUserRole; isActive?: boolean }) {
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/team/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not update team member.');
      setNotice('Team permissions updated.');
      await loadTeam();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update team member.');
    }
  }

  if (!user || !can('admin')) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h1 className="font-serif text-2xl font-semibold text-slate-900">Organisation Admin Required</h1>
          <p className="mt-2 text-sm text-slate-600">Only workspace administrators can manage organisation users and roles.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-700">
            <Building2 className="h-3.5 w-3.5" />
            Isolated Tenant Workspace
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-slate-950">
            {org?.name || user.organizationName}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Tenant slug: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">{org?.slug || user.organizationSlug}</code>
            {' · '}Plan: <span className="font-semibold uppercase text-slate-700">{org?.plan || 'workspace'}</span>
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800">
          <ShieldCheck className="h-4 w-4" />
          Strict org-level data isolation active
        </div>
      </div>

      {error && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</p>}
      {notice && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        {/* Members Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 font-serif text-lg font-semibold text-slate-900">
              <Users className="h-4 w-4 text-[#102a4e]" />
              Team Members ({members.length})
            </h2>
          </div>

          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading team...</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {members.map((member) => (
                <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {member.fullName}
                      {member.id === user.id && (
                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">You</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Role for ${member.email}`}
                      value={member.role}
                      disabled={member.id === user.id}
                      onChange={(e) => void handleUpdateMember(member.id, { role: e.target.value as AppUserRole })}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 disabled:opacity-60"
                    >
                      {APP_USER_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={member.id === user.id}
                      onClick={() => void handleUpdateMember(member.id, { isActive: !member.isActive })}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                        member.isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {member.isActive ? 'Active' : 'Suspended'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add Member Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="inline-flex items-center gap-2 font-serif text-lg font-semibold text-slate-900">
            <UserPlus className="h-4 w-4 text-[#102a4e]" />
            Add Team Member
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Users added here only see complaints, letters, and Board Packs belonging to {org?.name || user.organizationName}.
          </p>
          <form className="mt-4 space-y-3" onSubmit={handleAddMember}>
            <label className="block text-xs font-medium text-slate-700">
              Full name
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Alex Mercer" />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Work email
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="alex@firm.co.uk" />
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Role
              <select value={role} onChange={(e) => setRole(e.target.value as AppUserRole)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <option value="viewer">Viewer (read-only)</option>
                <option value="operator">Operator (log cases &amp; draft letters)</option>
                <option value="reviewer">Reviewer (approve letters)</option>
                <option value="manager">Manager (Board Packs &amp; deletes)</option>
                <option value="admin">Admin (workspace &amp; team settings)</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-700">
              Initial password (min 10 chars)
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" minLength={10} required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Temporary password" />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#102a4e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173960] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Add to workspace
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
