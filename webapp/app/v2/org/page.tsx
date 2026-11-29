'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { PageHeader, btn, card, tabBarPadding } from '@/app/v2/_components/flows/ui';

const LINKS = [
  ['/v2/org/organizations', 'Organizations', 'Find organizations and see their linked sites.'],
  ['/v2/org/work-orders', 'Manage work orders', 'Create orders, schedule work parties and assign people.'],
  ['/v2/org/conditions', 'Site conditions', 'Review the problems volunteers reported.'],
  ['/v2/org/volunteer-hours', 'Volunteer hours', 'See completed and running volunteer time by work order.'],
  ['/v2/org/sites', 'Organization sites', 'Add an organization site. Open the site page to add its boundary and assets.'],
  ['/v2/org/certification-types', 'Certification types', 'Set up the certificates needed for work party roles.'],
] as const;

/** Organization admin hub. The server refuses every call from a non-admin, so each page shows that message. */
export default function OrgPage() {
  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title="Organization"
        back={<Link href="/v2/manage" className={btn.onPhoto}>Manage</Link>}
      />
      <main className="mx-auto max-w-3xl px-4 pt-4 md:px-8" style={tabBarPadding}>
        <ul className="space-y-2">
          {LINKS.map(([href, title, body]) => (
            <li key={href}>
              <Link href={href} className={`${card} lift flex min-h-16 items-center gap-3 py-3 pr-3 pl-4`}>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-[var(--ink-2)]">{body}</span>
                </span>
                <ChevronRight size={18} aria-hidden className="shrink-0 text-[var(--ink-2)]" />
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
