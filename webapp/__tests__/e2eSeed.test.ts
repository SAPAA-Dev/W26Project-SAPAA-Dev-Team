/** @jest-environment node */

import { ensureAccessStatusFixtures, ensureVisitReasonQuestion } from '../scripts/e2e_seed';

jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));

interface Fixture {
  id: number;
  [column: string]: unknown;
}

function fixtureDatabase(initial: Record<string, Fixture[]> = {}, failure?: { table: string; operation: 'read' | 'insert' }) {
  const rows: Record<string, Fixture[]> = {
    questions: [], form_sections: [], question_keys: [], ...initial,
  };
  const writes = jest.fn();
  let nextIdentifier = 100;
  const client = {
    from: (table: string) => ({
      select: () => ({
        eq: (column: string, value: unknown) => ({
          maybeSingle: async () => {
            if (failure?.table === table && failure.operation === 'read') {
              return { data: null, error: { message: 'Read failed' } };
            }
            const matches = rows[table].filter((row) => row[column] === value);
            return matches.length > 1
              ? { data: null, error: { message: 'Multiple rows' } }
              : { data: matches[0] ?? null, error: null };
          },
        }),
      }),
      insert: (values: Record<string, unknown>) => ({
        select: () => ({
          single: async () => {
            if (failure?.table === table && failure.operation === 'insert') {
              return { data: null, error: { message: 'Insert failed' } };
            }
            const created = { ...values, id: nextIdentifier++ };
            rows[table].push(created);
            writes(table, values);
            return { data: created, error: null };
          },
        }),
      }),
    }),
  };
  return { client, rows, writes };
}

describe('Local E2E visit-reason fixture (#366 test setup)', () => {
  it('creates a missing Q42 question and its dependencies, then reuses them on the next run', async () => {
    const database = fixtureDatabase();
    const question = await ensureVisitReasonQuestion(database.client);

    expect(database.rows.questions).toEqual([expect.objectContaining({
      id: question.id,
      'question key': 'Q42_ReasonForVisit',
      section_id: database.rows.form_sections[0].id,
      question_key_id: database.rows.question_keys[0].id,
    })]);
    expect(await ensureVisitReasonQuestion(database.client)).toEqual(question);
    expect(database.writes).toHaveBeenCalledTimes(3);
  });

  it('keeps an existing question and its local edits unchanged', async () => {
    const existing = { id: 42, 'question key': 'Q42_ReasonForVisit', form_question: 'Local edited title' };
    const database = fixtureDatabase({ questions: [existing] });

    expect(await ensureVisitReasonQuestion(database.client)).toEqual(existing);
    expect(database.writes).not.toHaveBeenCalled();
  });

  it('reuses existing dependencies without changing their local edits', async () => {
    const database = fixtureDatabase({
      form_sections: [{ id: 7, title: 'Visit details', description: 'Local description' }],
      question_keys: [{ id: 9, 'question key': 'Q42_ReasonForVisit', definition: 'Local definition' }],
    });

    await ensureVisitReasonQuestion(database.client);

    expect(database.writes).toHaveBeenCalledTimes(1);
    expect(database.writes).toHaveBeenCalledWith('questions', expect.objectContaining({ section_id: 7, question_key_id: 9 }));
    expect(database.rows.form_sections[0].description).toBe('Local description');
    expect(database.rows.question_keys[0].definition).toBe('Local definition');
  });

  it('reports a failed question read without writing a replacement', async () => {
    const database = fixtureDatabase({}, { table: 'questions', operation: 'read' });

    await expect(ensureVisitReasonQuestion(database.client)).rejects.toThrow('Q42_ReasonForVisit fixture: Read failed');
    expect(database.writes).not.toHaveBeenCalled();
  });

  it('reports a failed question insert instead of returning a missing id', async () => {
    const database = fixtureDatabase({}, { table: 'questions', operation: 'insert' });

    await expect(ensureVisitReasonQuestion(database.client)).rejects.toThrow('questions fixture: Insert failed');
    expect(database.rows.questions).toEqual([]);
  });
});

describe('Local access-status fixtures (US 5.0.9)', () => {
  const users = { ADMIN: { id: 'admin' }, STATUS_PENDING: { id: 'pending' }, STATUS_REJECTED: { id: 'rejected' } };

  function database(terms: { version: number } | null = { version: 3 }, failure?: 'read' | 'write') {
    const rows = new Map<string, Record<string, unknown>>();
    const upsert = jest.fn(async (requests: Record<string, unknown>[]) => {
      if (failure === 'write') return { error: { message: 'Request write failed' } };
      for (const request of requests) rows.set(String(request.user_id), request);
      return { error: null };
    });
    const client = {
      from: (table: string) => table === 'access_terms'
        ? { select: () => ({ eq: () => ({ single: async () => ({ data: terms, error: failure === 'read' ? { message: 'Terms read failed' } : null }) }) }) }
        : { upsert },
    };
    return { client, rows, upsert };
  }

  it('(5.0.9 AT4 success) gives two distinct applicants opposite saved statuses and preserves the empty onboarding account', async () => {
    const fixture = database();
    await ensureAccessStatusFixtures(fixture.client, users);
    expect([...fixture.rows.keys()]).toEqual(['pending', 'rejected']);
    expect(fixture.rows.get('pending')).toMatchObject({ status: 'pending', terms_version: 3, decided_by: null, decided_at: null });
    expect(fixture.rows.get('rejected')).toMatchObject({ status: 'rejected', terms_version: 3, decided_by: 'admin' });
    expect(fixture.rows.has('UNAPPROVED')).toBe(false);
    await ensureAccessStatusFixtures(fixture.client, users);
    expect(fixture.rows.size).toBe(2);
    expect(fixture.upsert).toHaveBeenLastCalledWith(expect.any(Array), { onConflict: 'user_id' });
  });

  it.each(['read', 'write'] as const)('(5.0.9 AT4 failure) fails the seed after a %s error', async (failure) => {
    const fixture = database({ version: 3 }, failure);
    await expect(ensureAccessStatusFixtures(fixture.client, users)).rejects.toThrow(failure === 'read' ? 'Terms read failed' : 'Request write failed');
    expect(fixture.rows.size).toBe(0);
    if (failure === 'read') expect(fixture.upsert).not.toHaveBeenCalled();
  });

  it('(5.0.9 AT4 failure) refuses missing terms or a missing second applicant before writing a request', async () => {
    const fixture = database(null);
    await expect(ensureAccessStatusFixtures(fixture.client, users)).rejects.toThrow('no active version');
    await expect(ensureAccessStatusFixtures(fixture.client, { ADMIN: users.ADMIN, STATUS_PENDING: users.STATUS_PENDING })).rejects.toThrow('STATUS_REJECTED');
    expect(fixture.upsert).not.toHaveBeenCalled();
  });
});
