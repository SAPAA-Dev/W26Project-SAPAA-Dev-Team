'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, IdCard } from 'lucide-react';
import { api } from '@/lib/api/v1/client';
import { useApi } from '@/app/v2/_lib/useApi';
import { btn, EmptyState, PageHeader, tabBarPadding } from '@/app/v2/_components/flows/ui';
import { GROUPS_ENABLED } from '@/lib/membershipFeatures';
import { TabBar } from '../people/TabBar';
import { FieldsTab } from './membership/FieldsTab';
import { GroupsTab } from './membership/GroupsTab';
import { LevelsTab } from './membership/LevelsTab';

/* Membership administration: the admin shapes what membership means in SAPAA. Server actions (utils/membership-actions.ts)
   check the admin role again; this page only decides what is drawn. */

const ALL_TABS = [
  ['levels', 'Levels'],
  ['fields', 'Custom fields'],
  ['groups', 'Groups'],
] as const;
type TabKey = (typeof ALL_TABS)[number][0];
// 1.0.7 FA-9: the Groups tab stays hidden until SAPAA wants committees.
const visibleTabs = () => ALL_TABS.filter(([k]) => GROUPS_ENABLED || k !== 'groups');

/** /v2/admin/membership: levels, custom fields and groups. */
export default function MembershipSettings() {
  const me = useApi('me', api.me);
  const isAdmin = me.data?.role === 'admin';
  const [tab, setTab] = useState<TabKey>('levels');
  const TABS = visibleTabs();

  if (me.data && !isAdmin)
    return (
      <main className="mx-auto max-w-md px-5 pt-24 text-center" style={tabBarPadding}>
        <EmptyState title="Only admins change membership settings" body="Ask a SAPAA admin if a level or a group needs to change.">
          <Link href="/v2/me/settings" className={btn.secondary}>
            Back to settings
          </Link>
        </EmptyState>
      </main>
    );

  return (
    <>
      <PageHeader
        eyebrow={me.data ? 'Admin' : me.error ? null : undefined}
        title="Membership settings"
        sub={GROUPS_ENABLED ? 'Levels, custom fields and groups for every member' : 'Levels and custom fields for every member'}
        back={
          <Link href="/v2/me/settings" aria-label="Back to settings" className={`${btn.onPhoto} -ml-1`}>
            <ArrowLeft size={22} aria-hidden />
          </Link>
        }
        action={
          isAdmin && (
            <Link href="/v2/admin/people" className={`${btn.onPhoto} px-4`}>
              <IdCard size={18} aria-hidden />
              People
            </Link>
          )
        }
      >
        <TabBar tabs={TABS} value={tab} onChange={setTab} label="Membership settings" idPrefix="ms" sticky={false} />
      </PageHeader>

      <main className="mx-auto max-w-3xl px-4 pt-4 md:px-8" style={tabBarPadding}>
        {isAdmin && (
          <div role="tabpanel" id={`ms-panel-${tab}`} aria-labelledby={`ms-tab-${tab}`} tabIndex={0} className="outline-offset-4">
            {tab === 'levels' && <LevelsTab />}
            {tab === 'fields' && <FieldsTab />}
            {GROUPS_ENABLED && tab === 'groups' && <GroupsTab />}
          </div>
        )}
      </main>
    </>
  );
}
