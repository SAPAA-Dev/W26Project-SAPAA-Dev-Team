'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { PageHeader, card, tabBarPadding } from '@/app/v2/_components/flows/ui';

const LINKS = [
  ['/v2/org/sites', 'Sites', 'Add a site, its boundary and its assets.'],
  ['/v2/org/conditions', 'Conditions', 'Review the problems volunteers reported.'],
  ['/v2/org/work-orders', 'Work orders', 'Plan the repairs: date, hours and skills.'],
  ['/v2/org/certification-types', 'Certification types', 'Set up the certificates needed for work party roles.'],
  ['/v2/org/volunteer-hours', 'Volunteer hours', 'See completed and running volunteer time by work order.'],
] as const;

/** Organization admin hub. The server refuses every call from a non-admin, so each page shows that message. */
export default function OrgPage() {
  return (
    <>
      <PageHeader eyebrow="Organization" title="Admin" />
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
