'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowUpRight, Building2, ChevronRight, ClipboardList, IdCard, KeyRound, LayoutDashboard, ShieldCheck, SlidersHorizontal, UsersRound } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import { GROUPS_ENABLED } from '@/lib/membershipFeatures';
import { useApi } from '@/app/v2/_lib/useApi';
import { EmptyState, PageHeader, SectionTitle, btn, card, tabBarPadding } from '@/app/v2/_components/flows/ui';
import { plural } from './shared';
import ExportAllFilesButton from '@/components/ExportAllFilesButton';

const ROW =
  'press flex min-h-14 items-center gap-3 px-4 py-2 text-[15px] font-semibold [--press-scale:0.99] hover:bg-[var(--bg)] active:bg-[var(--bg-sunken)]';
const ICON = 'shrink-0 text-[var(--ink-2)]';

/** Where an admin manages people and the organization. It sits in the main navigation, not in personal Settings. */
export default function ManageView() {
  const me = useApi('me', api.me);
  const isAdmin = me.data?.role === 'admin';
  const inbox = useApi(isAdmin ? 'admin-inbox' : null, api.pendingAdminInbox);
  const pending = inbox.data?.pendingUsers.length;

  if (me.data && !isAdmin) {
    return (
      <main className="mx-auto max-w-md px-5 pt-24 text-center" style={tabBarPadding}>
        <EmptyState title="Only admins manage the organization" body="Ask a SAPAA admin if you need access.">
          <Link href="/v2/me" className={btn.secondary}>
            Back to your profile
          </Link>
        </EmptyState>
      </main>
    );
  }

  return (
    <>
      <PageHeader eyebrow={me.data ? 'Admin' : undefined} title="Manage" />
      <main className="mx-auto max-w-3xl space-y-8 px-4 pt-4 md:px-8" style={tabBarPadding}>
        <Group title="People and accounts">
          <li>
            <Link href="/v2/admin/accounts" className={ROW}>
              <UsersRound size={20} aria-hidden className={ICON} />
              <span className="min-w-0 flex-1">
                Accounts
                <span className="block text-sm font-normal text-[var(--ink-2)]">Roles, passwords and rejected requests</span>
              </span>
              <ChevronRight size={18} aria-hidden className="text-[var(--ink-2)]" />
            </Link>
          </li>
          <li>
            <Link href="/v2/admin/people" className={ROW}>
              <IdCard size={20} aria-hidden className={ICON} />
              <span className="min-w-0 flex-1">
                People
                <span className="block text-sm font-normal text-[var(--ink-2)]">Member numbers, merge duplicates</span>
                {/* T01: new logins are approved in People. */}
                {!!pending && (
                  <span className="block text-sm font-normal text-[var(--st-due-ink)]">
                    {plural(pending, 'login', 'logins')} waiting for approval
                  </span>
                )}
              </span>
              <ChevronRight size={18} aria-hidden className="text-[var(--ink-2)]" />
            </Link>
          </li>
          <li>
            <Link href="/v2/admin/membership" className={ROW}>
              <SlidersHorizontal size={20} aria-hidden className={ICON} />
              <span className="min-w-0 flex-1">
                Membership settings
                <span className="block text-sm font-normal text-[var(--ink-2)]">
                  {GROUPS_ENABLED ? 'Levels, custom fields and groups' : 'Levels and custom fields'}
                </span>
              </span>
              <ChevronRight size={18} aria-hidden className="text-[var(--ink-2)]" />
            </Link>
          </li>
          <li>
            <Link href="/v2/admin/certificates" className={ROW}>
              <ShieldCheck size={20} aria-hidden className={ICON} />
              <span className="min-w-0 flex-1">
                Certificate reviews
                <span className="block text-sm font-normal text-[var(--ink-2)]">Approve or reject uploaded certificates</span>
              </span>
              <ChevronRight size={18} aria-hidden className="text-[var(--ink-2)]" />
            </Link>
          </li>
        </Group>

        <Group title="Organization">
          <li>
            <Link href="/v2/org" className={ROW}>
              <Building2 size={20} aria-hidden className={ICON} />
              <span className="min-w-0 flex-1">
                Organization tools
                <span className="block text-sm font-normal text-[var(--ink-2)]">
                  Find organizations and manage their sites, work orders and certification types
                </span>
              </span>
              <ChevronRight size={18} aria-hidden className="text-[var(--ink-2)]" />
            </Link>
          </li>
        </Group>

        <Group title="Data">
          <li>
            <Link href="/v2/admin/api-tokens" className={ROW}>
              <KeyRound size={20} aria-hidden className={ICON} />
              <span className="min-w-0 flex-1">
                API tokens
                <span className="block text-sm font-normal text-[var(--ink-2)]">Read-only data access for outside groups</span>
              </span>
              <ChevronRight size={18} aria-hidden className="text-[var(--ink-2)]" />
            </Link>
          </li>
        </Group>

        {/* #531: the US 3.0.3 export moved here from the classic Dashboard. Only shown once the role is known. */}
        {isAdmin && (
          <section aria-labelledby="system-settings">
            <SectionTitle id="system-settings">System settings</SectionTitle>
            <div className="mt-2">
              <ExportAllFilesButton />
            </div>
          </section>
        )}

        <Group title="Classic tools">
          {[
            { href: '/admin/access-terms', label: 'Access terms', Icon: ShieldCheck },
            { href: '/admin/form-editor', label: 'Inspection form editor', Icon: ClipboardList },
            { href: '/admin/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
          ].map(({ Icon, ...link }) => (
            <li key={link.href}>
              <Link href={link.href} className={ROW}>
                <Icon size={20} aria-hidden className={ICON} />
                <span className="min-w-0 flex-1">
                  {link.label}
                  <span className="block text-sm font-normal text-[var(--ink-2)]">Opens classic view</span>
                </span>
                <ArrowUpRight size={18} aria-hidden className="text-[var(--ink-2)]" />
              </Link>
            </li>
          ))}
        </Group>
      </main>
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="first:mt-0">
      <SectionTitle>{title}</SectionTitle>
      <ul className={`${card} mt-2 divide-y divide-[var(--line)] overflow-hidden`}>{children}</ul>
    </section>
  );
}
