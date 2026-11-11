// US 1.0.7 (MA-connect): turns login ids (who uploaded, who reported, who scored) into the person.
// Ownership stays on the login id (principle 7); the person is found through person_logins, and a person
// that was merged into another one resolves to the one it was merged into.
import 'server-only';
import { createServerSupabase } from '@/utils/supabase/server';

export interface PersonLabel {
  personId: number;
  memberNo: string;
  displayName: string;
  /** What the screens show: "Display Name · SAPAA-000123". */
  label: string;
}

interface PersonRow {
  id: number;
  member_no: string;
  display_name: string;
  merged_into: number | null;
}

const PERSON = 'id, member_no, display_name, merged_into';
// A merge chain is normally one step long. The limit only stops a bad loop in the data.
const MAX_HOPS = 5;

export const formatPersonLabel = (displayName: string, memberNo: string) => `${displayName} · ${memberNo}`;

const toLabel = (p: PersonRow): PersonLabel => ({
  personId: p.id,
  memberNo: p.member_no,
  displayName: p.display_name,
  label: formatPersonLabel(p.display_name, p.member_no),
});

/**
 * Login id -> person, for every login that has one. A login with no person, a null id, or a failed read
 * is left out, so the caller shows nothing instead of an email or an id. A failed read never breaks
 * the page that asked: it is logged and the map is empty.
 */
export async function getPersonLabels(loginIds: ReadonlyArray<string | null | undefined>): Promise<Map<string, PersonLabel>> {
  const ids = [...new Set(loginIds.filter((id): id is string => Boolean(id)))];
  const labels = new Map<string, PersonLabel>();
  if (ids.length === 0) return labels;

  try {
    const db = createServerSupabase();
    const { data, error } = await db
      .from('person_logins')
      .select(`auth_user_id, people(${PERSON})`)
      .in('auth_user_id', ids)
      .overrideTypes<Array<{ auth_user_id: string; people: PersonRow | null }>, { merge: false }>();
    if (error) throw new Error(error.message);

    const byLogin = new Map<string, PersonRow>();
    for (const row of data ?? []) if (row.people) byLogin.set(row.auth_user_id, row.people);

    for (let hop = 0; hop < MAX_HOPS; hop++) {
      const next = [...new Set([...byLogin.values()].flatMap((p) => (p.merged_into === null ? [] : [p.merged_into])))];
      if (next.length === 0) break;
      const { data: kept, error: keptError } = await db
        .from('people')
        .select(PERSON)
        .in('id', next)
        .overrideTypes<PersonRow[], { merge: false }>();
      if (keptError) throw new Error(keptError.message);
      const byId = new Map((kept ?? []).map((p) => [p.id, p]));
      for (const [login, p] of byLogin) {
        const target = p.merged_into === null ? undefined : byId.get(p.merged_into);
        if (target) byLogin.set(login, target);
      }
    }

    for (const [login, p] of byLogin) labels.set(login, toLabel(p));
  } catch (error) {
    console.error('[personLabels] could not read the people of these logins', error);
    labels.clear();
  }
  return labels;
}
