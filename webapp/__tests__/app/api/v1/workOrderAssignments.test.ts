/** @jest-environment node */
import { calls, fakeDb, opsOf, queue, queueRpc, removed, resetFake, rpcCalls, signed } from '@/__mocks__/fakeDb';

jest.mock('@/lib/api/v1/server/db', () => ({
  ...jest.requireActual('@/lib/api/v1/server/db'),
  db: () => jest.requireActual('@/__mocks__/fakeDb').fakeDb(),
}));
jest.mock('@/lib/personLabels', () => ({ getPersonLabels: jest.fn() }));
jest.mock('@/lib/api/v1/server/sites', () => ({ findSite: jest.fn() }));

import { getPersonLabels } from '@/lib/personLabels';
import { HttpError, type Caller } from '@/lib/api/v1/server/auth';
import { clockIn, listOpenWorkOrders } from '@/lib/api/v1/server/workClock';
import {
  assignPerson,
  closeWorkOrder,
  deleteWorkOrder,
  listAssignments,
  pickWorkOrder,
  removeAssignment,
  reopenWorkOrder,
  reportWorkOrderDone,
  setWorkOrderAudience,
  updateWorkOrder,
} from '@/lib/api/v1/server/workOrders';

void fakeDb;
const admin: Caller = { userId: 'a1', email: 'a@x.ca', isAdmin: true };
const steward: Caller = { userId: 'u1', email: 's@x.ca', isAdmin: false };

const assignmentRow = (over: Record<string, unknown> = {}) => ({
  id: 41,
  work_order_id: 5,
  person_id: 9,
  assigned_by: 'a1',
  status: 'assigned',
  completed_condition_ids: [],
  report_note: null,
  photo_path: null,
  reported_at: null,
  confirmed_at: null,
  people: { member_no: 'M-1', display_name: 'Pat Steward' },
  ...over,
});
const orderRow = (over: Record<string, unknown> = {}) => ({
  id: 5,
  kind: 'repair',
  title: 'Replace the gate sign',
  location_note: 'North gate',
  target_date: '2026-11-20',
  status: 'open',
  audience: 'everyone',
  sites_pa: { namesite: 'Riverlot 56' },
  ...over,
});
const order = (over: Record<string, unknown> = {}) => ({ id: 5, status: 'open', audience: 'everyone', ...over });
const PHOTO = 'u1/0b9b3e0e-5a3c-4c53-9c1f-3f6b2a1d7e10.jpg';
const reportRow = (over: Record<string, unknown> = {}) => ({
  id: 41,
  status: 'reported_done',
  completed_condition_ids: [11],
  photo_path: PHOTO,
  reported_at: '2026-11-14T10:00:00Z',
  ...over,
});
const photoStored = (path = PHOTO) => {
  signed.fn.mockResolvedValue({ data: [{ path, signedUrl: 'https://signed/after' }], error: null });
};

const status = async (p: Promise<unknown>) => {
  try {
    await p;
    return 200;
  } catch (e) {
    return e instanceof HttpError ? e.status : 500;
  }
};
const message = async (p: Promise<unknown>) => p.then(() => '', (e: Error) => e.message);

beforeEach(() => {
  resetFake();
  signed.fn.mockResolvedValue({ data: [], error: null });
  (getPersonLabels as jest.Mock).mockResolvedValue(new Map([['u1', { label: 'Pat Steward' }]]));
});

describe('(US 10.0.4) work order assignments', () => {
  it('refuses a non-admin before reading anything', async () => {
    expect(await status(assignPerson(steward, '5', { personId: 9 }))).toBe(403);
    expect(await status(closeWorkOrder(steward, '5'))).toBe(403);
    expect(await status(setWorkOrderAudience(steward, '5', { audience: 'assigned' }))).toBe(403);
    expect(await status(listAssignments(steward, '5'))).toBe(403);
    expect(await status(removeAssignment(steward, '5', '9'))).toBe(403);
    expect(await status(reopenWorkOrder(steward, '5'))).toBe(403);
    expect(await status(deleteWorkOrder(steward, '5'))).toBe(403);
    expect(calls).toHaveLength(0);
  });

  it('adds one person and returns the assignment list', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('people', 'select', { data: { id: 9, merged_into: null } });
    queue('work_order_assignments', 'insert', { data: null });
    queue('work_order_assignments', 'select', { data: [assignmentRow()] });

    const people = await assignPerson(admin, '5', { personId: 9 });

    expect(people).toEqual([{
      id: 41,
      personId: 9,
      memberNo: 'M-1',
      displayName: 'Pat Steward',
      assignedBy: 'a1',
      status: 'assigned',
      completedConditionIds: [],
      reportNote: null,
      photoUrl: null,
      reportedAt: null,
      confirmedAt: null,
    }]);
    expect(opsOf('work_order_assignments', 'insert')[0].steps).toEqual(
      expect.arrayContaining([['insert', [{ work_order_id: 5, person_id: 9, assigned_by: 'a1' }]]]),
    );
  });

  it('keeps the list when the person is already assigned', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('people', 'select', { data: { id: 9, merged_into: null } });
    queue('work_order_assignments', 'insert', { data: null, error: { message: 'duplicate', code: '23505' } });
    queue('work_order_assignments', 'select', { data: [assignmentRow()] });

    expect(await status(assignPerson(admin, '5', { personId: 9 }))).toBe(200);
  });

  it('refuses a person that was merged into another', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('people', 'select', { data: { id: 9, merged_into: 3 } });

    expect(await status(assignPerson(admin, '5', { personId: 9 }))).toBe(404);
    expect(opsOf('work_order_assignments', 'insert')).toHaveLength(0);
  });

  it('refuses to assign on a closed order', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    expect(await status(assignPerson(admin, '5', { personId: 9 }))).toBe(409);
    expect(opsOf('work_order_assignments', 'insert')).toHaveLength(0);
  });

  it('changes the audience and refuses an unknown one', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_orders', 'update', { data: { audience: 'assigned' } });
    expect(await setWorkOrderAudience(admin, '5', { audience: 'assigned' })).toEqual({ audience: 'assigned' });
    expect(opsOf('work_orders', 'update')[0].steps).toEqual(
      expect.arrayContaining([['update', [{ audience: 'assigned' }]]]),
    );

    expect(await status(setWorkOrderAudience(admin, '5', { audience: 'team' }))).toBe(400);
  });
});

describe('(US 10.0.4) read and remove assignments', () => {
  it('lists the assignments with the signed after photo', async () => {
    queue('work_order_assignments', 'select', {
      data: [assignmentRow({ photo_path: 'u1/after.jpg', report_note: 'Gate fixed.' })],
    });
    signed.fn.mockResolvedValue({
      data: [{ path: 'u1/after.jpg', signedUrl: 'https://signed/after' }],
      error: null,
    });

    expect(await listAssignments(admin, '5')).toEqual([{
      id: 41,
      personId: 9,
      memberNo: 'M-1',
      displayName: 'Pat Steward',
      assignedBy: 'a1',
      status: 'assigned',
      completedConditionIds: [],
      reportNote: 'Gate fixed.',
      photoUrl: 'https://signed/after',
      reportedAt: null,
      confirmedAt: null,
    }]);
    expect(signed.fn).toHaveBeenCalledWith(['u1/after.jpg'], 3600);
  });

  it('removes the person and returns the remaining list', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_order_assignments', 'delete', { data: null });
    queue('work_order_assignments', 'select', { data: [] });

    expect(await removeAssignment(admin, '5', '9')).toEqual([]);
    expect(opsOf('work_order_assignments', 'delete')[0].steps).toEqual(
      expect.arrayContaining([
        ['eq', ['work_order_id', 5]],
        ['eq', ['person_id', 9]],
      ]),
    );
  });

  it('refuses to remove a person from a closed order', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    expect(await status(removeAssignment(admin, '5', '9'))).toBe(409);
    expect(opsOf('work_order_assignments', 'delete')).toHaveLength(0);
  });
});

describe('(US 10.0.4) edit a work order', () => {
  const current = { id: 5, site_id: 7, kind: 'repair', target_date: '2026-11-20' };

  it('refuses a non-admin and a completed order', async () => {
    expect(await status(updateWorkOrder(steward, '5', { title: 'New sign' }))).toBe(403);
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    expect(await status(updateWorkOrder(admin, '5', { title: 'New sign' }))).toBe(409);
  });

  it('saves the title, where, date, hours, skills and asset', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_orders', 'select', { data: current });
    queue('site_assets', 'select', { data: { id: 3 } });
    queue('work_orders', 'update', { data: { id: 5 } });

    expect(await updateWorkOrder(admin, '5', {
      title: 'New sign',
      locationNote: 'South gate',
      targetDate: '2026-11-20',
      estimatedHours: 2,
      skillsNeeded: ['sign'],
      assetId: 3,
    })).toEqual({ id: 5, updated: true });
    expect(opsOf('work_orders', 'update')[0].steps).toEqual(
      expect.arrayContaining([['update', [{
        title: 'New sign',
        location_note: 'South gate',
        target_date: '2026-11-20',
        estimated_hours: 2,
        skills_needed: ['sign'],
        asset_id: 3,
      }]]]),
    );
  });

  it('refuses a past date, an asset from another site and repair fields on a standing order', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_orders', 'select', { data: current });
    expect(await message(updateWorkOrder(admin, '5', { title: 'New sign', targetDate: '2020-01-01' }))).toBe('The target date is in the past.');

    queue('work_orders', 'select', { data: order() });
    queue('work_orders', 'select', { data: current });
    queue('site_assets', 'select', { data: null });
    expect(await message(updateWorkOrder(admin, '5', { title: 'New sign', targetDate: '2026-11-20', assetId: 9 })))
      .toBe('That asset does not belong to the site.');

    queue('work_orders', 'select', { data: order() });
    queue('work_orders', 'select', { data: { ...current, kind: 'standing' } });
    expect(await message(updateWorkOrder(admin, '5', { title: 'Walk', targetDate: '2026-11-20' })))
      .toBe('A standing inspection order has no target date, asset, hours or skills.');
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
  });

  it('keeps an unchanged past target date while another field changes', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_orders', 'select', { data: { ...current, target_date: '2020-01-01' } });
    queue('work_orders', 'update', { data: { id: 5 } });

    expect(await updateWorkOrder(admin, '5', { title: 'New sign', targetDate: '2020-01-01', skillsNeeded: [] }))
      .toEqual({ id: 5, updated: true });
  });

  it.each([
    ['an undated order stays undated', null, {}, undefined],
    ['omission preserves a saved date', '2020-01-01', {}, undefined],
    ['a null value clears the date', '2020-01-01', { targetDate: null }, null],
    ['an empty value clears the date', '2020-01-01', { targetDate: '' }, null],
  ] as const)('(#686, US 10.0.4 AT1) edits an education order: %s', async (_label, savedDate, input, targetDate) => {
    queue('work_orders', 'select', { data: order() });
    queue('work_orders', 'select', { data: { ...current, kind: 'education', target_date: savedDate } });
    queue('work_orders', 'update', { data: { id: 5 } });

    expect(await updateWorkOrder(admin, '5', { title: 'New class title', ...input })).toEqual({ id: 5, updated: true });
    const update = opsOf('work_orders', 'update')[0].steps.find(([operation]) => operation === 'update')?.[1][0];
    expect(update).toHaveProperty('title', 'New class title');
    if (targetDate === undefined) expect(update).not.toHaveProperty('target_date');
    else expect(update).toHaveProperty('target_date', targetDate);
  });

  it('(#686, US 10.0.4 AT1) still refuses an invalid education date or a missing repair date', async () => {
    queue('work_orders', 'select', { data: order() }, { data: { ...current, kind: 'education' } });
    await expect(updateWorkOrder(admin, '5', { title: 'Class', targetDate: '2026-02-30' }))
      .rejects.toMatchObject({ status: 400 });
    queue('work_orders', 'select', { data: order() }, { data: current });
    await expect(updateWorkOrder(admin, '5', { title: 'Repair' })).rejects.toMatchObject({ status: 400 });
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
  });

  it('answers 409 when the order closes between the read and the update', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_orders', 'select', { data: current });
    queue('work_orders', 'update', { data: null });

    expect(await status(updateWorkOrder(admin, '5', { title: 'New sign', targetDate: '2026-11-20' }))).toBe(409);
  });
});

describe('(US 10.0.4) a person picks up a public order', () => {
  it('adds the caller to an order that is open to everyone', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: null });
    queue('work_order_assignments', 'insert', { data: { id: 41, status: 'assigned' } });

    expect(await pickWorkOrder(steward, '5')).toEqual({ id: 41, status: 'assigned', alreadyPicked: false });
    expect(opsOf('work_order_assignments', 'insert')[0].steps).toEqual(
      expect.arrayContaining([['insert', [{ work_order_id: 5, person_id: 9, assigned_by: null }]]]),
    );
  });

  it('returns the existing row when the same person picks twice', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: { id: 41, status: 'assigned' } });

    expect(await pickWorkOrder(steward, '5')).toEqual({ id: 41, status: 'assigned', alreadyPicked: true });
    expect(opsOf('work_order_assignments', 'insert')).toHaveLength(0);
  });

  it('refuses a pick on an order that only an admin assigns', async () => {
    queue('work_orders', 'select', { data: order({ audience: 'assigned' }) });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: null });

    expect(await status(pickWorkOrder(steward, '5'))).toBe(403);
    expect(opsOf('work_order_assignments', 'insert')).toHaveLength(0);
  });

  it('refuses a pick on a completed order', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    expect(await message(pickWorkOrder(steward, '5'))).toBe('The work order is not open.');
    expect(opsOf('work_order_assignments', 'insert')).toHaveLength(0);
  });

  it('answers 404 when the order site is archived or inactive', async () => {
    queue('work_orders', 'select', { data: null });
    expect(await status(pickWorkOrder(steward, '5'))).toBe(404);
    expect(opsOf('work_order_assignments', 'insert')).toHaveLength(0);
  });
});

describe('(US 11.0.4) delete a completed order', () => {
  it('refuses a delete before the order is completed', async () => {
    queue('work_orders', 'select', { data: order() });
    expect(await status(deleteWorkOrder(admin, '5'))).toBe(409);
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
  });

  it('hides the completed order and keeps its recorded time in one database call', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    queueRpc('delete_work_order', { data: null });

    expect(await deleteWorkOrder(admin, '5')).toEqual({ id: 5, deleted: true });
    expect(rpcCalls).toEqual([{
      name: 'delete_work_order',
      args: { delete_order_id: 5, actor_id: 'a1' },
    }]);
    expect(opsOf('work_orders', 'delete')).toHaveLength(0);
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
    expect(opsOf('site_conditions', 'update')).toHaveLength(0);
  });

  it('leaves the order visible when the database delete fails', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    queueRpc('delete_work_order', {
      data: null,
      error: { code: 'PT409', message: 'The work order changed. Reload and try again.' },
    });

    expect(await message(deleteWorkOrder(admin, '5'))).toBe('The work order changed. Reload and try again.');
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
    expect(opsOf('site_conditions', 'update')).toHaveLength(0);
  });

  it('refuses a deleted order before it reads an assignment', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed', deleted_at: '2026-11-13T00:00:00Z' }) });
    expect(await status(assignPerson(admin, '5', { personId: 9 }))).toBe(404);
    expect(opsOf('work_order_assignments', 'insert')).toHaveLength(0);
  });
});

describe('(US 11.0.4) completion and close', () => {
  it('refuses a close while a volunteer is still clocked in and names the person', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_order_time_entries', 'select', { data: [{ user_id: 'u1' }] });

    expect(await message(closeWorkOrder(admin, '5'))).toBe('Still clocked in: Pat Steward. Clock out first.');
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
  });

  it('(US 11.0.4 AT2) (#365 AT2) closes the order in one database call after a complete report with a stored photo', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_order_time_entries', 'select', { data: [] });
    queue('work_order_assignments', 'select', { data: [reportRow({ completed_condition_ids: [11, 12] })] });
    queue('site_conditions', 'select', { data: [{ id: 11 }, { id: 12 }] });
    photoStored();
    queueRpc('close_work_order', { data: null });

    expect(await closeWorkOrder(admin, '5')).toEqual({ id: 5, status: 'closed' });
    expect(rpcCalls).toEqual([{ name: 'close_work_order', args: { close_order_id: 5, actor_id: 'a1' } }]);
    // The order, condition and assignment writes stay in the database function, so a failure
    // cannot leave the order closed with open conditions.
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
    expect(opsOf('site_conditions', 'update')).toHaveLength(0);
    expect(opsOf('work_order_assignments', 'update')).toHaveLength(0);
  });

  it('(US 11.0.4 AT2) (#365 AT2) refuses a close with no completion report', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_order_time_entries', 'select', { data: [] });
    queue('work_order_assignments', 'select', { data: [] });

    expect(await message(closeWorkOrder(admin, '5')))
      .toBe('A person must report the work done with an after photo before you close the order.');
    expect(rpcCalls).toHaveLength(0);
  });

  it('(US 11.0.4 AT2) (#365 AT2) refuses a close while a linked task is unchecked', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_order_time_entries', 'select', { data: [] });
    queue('work_order_assignments', 'select', { data: [reportRow({ completed_condition_ids: [11] })] });
    queue('site_conditions', 'select', { data: [{ id: 11 }, { id: 12 }] });

    expect(await message(closeWorkOrder(admin, '5')))
      .toBe('Check every linked task before you close the order. Not done: #12.');
    expect(rpcCalls).toHaveLength(0);
  });

  it('(US 11.0.4 AT2) (#365 AT2) refuses a close when the after photo is not in the bucket', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_order_time_entries', 'select', { data: [] });
    queue('work_order_assignments', 'select', { data: [reportRow()] });
    queue('site_conditions', 'select', { data: [{ id: 11 }] });

    expect(await message(closeWorkOrder(admin, '5')))
      .toBe('The after photo is missing. Ask the person to report the work again.');
    expect(rpcCalls).toHaveLength(0);
  });

  it('(US 11.0.4 AT2) (#365 AT2) leaves the order open when the database close fails', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_order_time_entries', 'select', { data: [] });
    queue('work_order_assignments', 'select', { data: [reportRow()] });
    queue('site_conditions', 'select', { data: [{ id: 11 }] });
    photoStored();
    queueRpc('close_work_order', { data: null, error: { code: 'PT400', message: 'Every linked task must be checked before you close the order.' } });

    expect(await status(closeWorkOrder(admin, '5'))).toBe(400);
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
  });

  it('(US 11.0.4 AT3) refuses a close when a concurrent clock-in wins the database lock', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('work_order_time_entries', 'select', { data: [] });
    queue('work_order_assignments', 'select', { data: [reportRow()] });
    queue('site_conditions', 'select', { data: [{ id: 11 }] });
    photoStored();
    queueRpc('close_work_order', { data: null, error: { code: 'PT409', message: 'A volunteer is still clocked in. Clock out first.' } });

    expect(await message(closeWorkOrder(admin, '5'))).toBe('A volunteer is still clocked in. Clock out first.');
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
  });

  it('(#682) reopens a closed order through one database call that resets the confirmed people', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    queueRpc('reopen_work_order', { data: null });

    expect(await reopenWorkOrder(admin, '5')).toEqual({ id: 5, status: 'open' });
    expect(rpcCalls).toEqual([{ name: 'reopen_work_order', args: { reopen_order_id: 5 } }]);
    expect(opsOf('work_order_assignments', 'update')).toHaveLength(0);
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
  });

  it('(#682) fails and writes nothing itself when the database reopen fails', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    queueRpc('reopen_work_order', { data: null, error: { message: 'boom' } });

    expect(await status(reopenWorkOrder(admin, '5'))).toBe(500);
    expect(opsOf('work_order_assignments', 'update')).toHaveLength(0);
    expect(opsOf('work_orders', 'update')).toHaveLength(0);
  });

  it('(#682) answers 409 when the order changed before the database reopen', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    queueRpc('reopen_work_order', { data: null, error: { code: 'PT409', message: 'The work order is not closed.' } });

    expect(await message(reopenWorkOrder(admin, '5'))).toBe('The work order is not closed.');
  });

  it('(US 11.0.4 AT1) lets an assigned person report done with tasks, a note and a stored after photo', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: { id: 41, status: 'assigned' } });
    queue('site_conditions', 'select', { data: [{ id: 11 }] });
    photoStored();
    queue('work_order_assignments', 'update', { data: { id: 41 } });

    expect(await reportWorkOrderDone(steward, '5', {
      completedConditionIds: [11],
      note: ' Gate fixed. ',
      photoPath: PHOTO,
    })).toEqual({
      id: 41,
      status: 'reported_done',
    });
    expect(signed.fn).toHaveBeenCalledWith([PHOTO], 3600);
    expect(opsOf('work_order_assignments', 'update')[0].steps).toEqual(
      expect.arrayContaining([['update', [{
        status: 'reported_done',
        completed_condition_ids: [11],
        report_note: 'Gate fixed.',
        photo_path: PHOTO,
        reported_at: expect.any(String),
      }]]]),
    );
  });

  it('(US 11.0.4 AT1) does not overwrite a confirmed assignment when the close wins the race', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: { id: 41, status: 'assigned' } });
    photoStored();
    queue('work_order_assignments', 'update', { data: null });

    expect(await status(reportWorkOrderDone(steward, '5', { photoPath: PHOTO }))).toBe(409);
    expect(opsOf('work_order_assignments', 'update')[0].steps).toEqual(
      expect.arrayContaining([['in', ['status', ['assigned', 'reported_done']]]]),
    );
  });

  it('(US 11.0.4 AT1) refuses a report without an after photo', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: { id: 41, status: 'assigned' } });

    expect(await message(reportWorkOrderDone(steward, '5', { note: 'Gate fixed.' })))
      .toBe('Add an after photo before you report the work done.');
    expect(opsOf('work_order_assignments', 'update')).toHaveLength(0);
  });

  it('(US 11.0.4 AT1) refuses a correctly shaped photo key for a missing file', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: { id: 41, status: 'assigned' } });

    expect(await message(reportWorkOrderDone(steward, '5', { photoPath: PHOTO })))
      .toBe('The photo did not save. Try again.');
    expect(opsOf('work_order_assignments', 'update')).toHaveLength(0);
  });

  it('refuses a report on a completed order', async () => {
    queue('work_orders', 'select', { data: order({ status: 'closed' }) });
    expect(await message(reportWorkOrderDone(steward, '5', {}))).toBe('The work order is not open.');
    expect(opsOf('work_order_assignments', 'update')).toHaveLength(0);
  });

  it('answers 404 to a report when the order site is archived or inactive', async () => {
    queue('work_orders', 'select', { data: null });

    expect(await status(reportWorkOrderDone(steward, '5', { photoPath: PHOTO }))).toBe(404);
    expect(opsOf('work_orders', 'select')[0].steps).toEqual(expect.arrayContaining([
      ['is', ['sites_pa.archived_at', null]],
      ['or', ['is_active.eq.true,is_active.is.null', { referencedTable: 'sites_pa' }]],
    ]));
    expect(opsOf('work_order_assignments', 'update')).toHaveLength(0);
  });

  it('refuses a report from a person who is not assigned', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: null });

    expect(await status(reportWorkOrderDone(steward, '5', {}))).toBe(403);
    expect(opsOf('work_order_assignments', 'update')).toHaveLength(0);
  });

  it('refuses a task that is not part of the order', async () => {
    queue('work_orders', 'select', { data: order() });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: { id: 41, status: 'assigned' } });
    queue('site_conditions', 'select', { data: [] });

    expect(await message(reportWorkOrderDone(steward, '5', { completedConditionIds: [99] }))).toBe('A task is not part of this work order.');
    expect(opsOf('work_order_assignments', 'update')).toHaveLength(0);
  });

  const reachReport = () => {
    queue('work_orders', 'select', { data: order() });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: { id: 41, status: 'assigned' } });
  };

  it('(#681) removes the uploaded after photo when the report is refused', async () => {
    queueRpc('is_site_delete_photo_referenced', { data: false }, { data: false }, { data: false });
    reachReport();
    queue('site_conditions', 'select', { data: [] });
    expect(await message(reportWorkOrderDone(steward, '5', { completedConditionIds: [99], photoPath: PHOTO })))
      .toBe('A task is not part of this work order.');
    reachReport();
    expect(await status(reportWorkOrderDone(steward, '5', { note: 'x'.repeat(2001), photoPath: PHOTO }))).toBe(400);
    reachReport();
    photoStored();
    queue('work_order_assignments', 'update', { error: { message: 'boom' } });
    expect(await message(reportWorkOrderDone(steward, '5', { photoPath: PHOTO }))).toBe('boom');

    expect(rpcCalls).toEqual(Array(3).fill({ name: 'is_site_delete_photo_referenced', args: { p_photo_path: PHOTO } }));
    expect(removed.fn.mock.calls).toEqual([[[PHOTO]], [[PHOTO]], [[PHOTO]]]);
  });

  it('(#681) keeps a refused photo that a row uses or that is in another folder, and keeps the refusal', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    queueRpc('is_site_delete_photo_referenced', { data: true });
    reachReport();
    queue('site_conditions', 'select', { data: [] });
    expect(await status(reportWorkOrderDone(steward, '5', { completedConditionIds: [99], photoPath: PHOTO }))).toBe(400);
    reachReport();
    queue('site_conditions', 'select', { data: [] });
    expect(await status(reportWorkOrderDone(steward, '5', { completedConditionIds: [99], photoPath: PHOTO.replace('u1/', 'a1/') }))).toBe(400);
    expect(rpcCalls).toHaveLength(1);
    expect(removed.fn).not.toHaveBeenCalled();

    queueRpc('is_site_delete_photo_referenced', { data: false });
    removed.fn.mockResolvedValue({ data: null, error: { message: 'Storage down' } });
    reachReport();
    queue('site_conditions', 'select', { data: [] });
    expect(await message(reportWorkOrderDone(steward, '5', { completedConditionIds: [99], photoPath: PHOTO })))
      .toBe('A task is not part of this work order.');
    expect(removed.fn).toHaveBeenCalledWith([PHOTO]);
  });
});

describe('(US 10.0.4) assigned-only visibility', () => {
  it('lists an assigned-only order for the assigned person and hides it from everyone else', async () => {
    queue('work_orders', 'select', {
      data: [orderRow({ id: 5 }), orderRow({ id: 6, audience: 'assigned', sites_pa: { namesite: 'Other site' } })],
    });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: [{ work_order_id: 6 }] });
    queue('work_order_assignments', 'select', { data: [assignmentRow({ id: 42, work_order_id: 6 })] });
    queue('work_order_time_entries', 'select', { data: [] });

    const list = await listOpenWorkOrders(steward);

    expect(list.map((row) => row.id)).toEqual([5, 6]);
    expect(list[1].myAssignment?.status).toBe('assigned');
  });

  it('hides an assigned-only order when the caller has no assignment', async () => {
    queue('work_orders', 'select', { data: [orderRow({ id: 6, audience: 'assigned' })] });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: [] });

    expect(await listOpenWorkOrders(steward)).toEqual([]);
  });

  it('refuses clock-in on an assigned-only order for a person who is not assigned', async () => {
    queue('work_orders', 'select', { data: orderRow({ id: 5, audience: 'assigned' }) });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: null });

    expect(await status(clockIn(steward, '5'))).toBe(404);
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(0);
  });

  it('refuses clock-in after the person reports the work done', async () => {
    queue('work_orders', 'select', { data: orderRow({ id: 5 }) });
    queue('person_logins', 'select', { data: { person_id: 9 } });
    queue('work_order_assignments', 'select', { data: { status: 'reported_done' } });

    expect(await message(clockIn(steward, '5')))
      .toBe('You reported this work done. An admin must reopen it before you can clock in again.');
    expect(opsOf('work_order_time_entries', 'insert')).toHaveLength(0);
  });

  it('only lists open orders, so a completed order is hidden from everyone', async () => {
    queue('work_orders', 'select', { data: [] });
    expect(await listOpenWorkOrders(steward)).toEqual([]);
    expect(opsOf('work_orders', 'select')[0].steps).toEqual(
      expect.arrayContaining([['eq', ['status', 'open']]]),
    );
  });
});
