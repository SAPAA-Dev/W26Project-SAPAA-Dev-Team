import { act, renderHook } from '@testing-library/react';
import { readDraft, writeDraft, clearDraft, useDrafts, type Draft } from '@/app/v2/_components/flows/drafts';

it('keeps drafts private to their owner and leaves ownerless drafts unassigned', () => {
  localStorage.clear();
  const draft: Draft = { siteName: 'Park', sectionIndex: 0, sectionCount: 2, answers: { '1': 'Private' }, accepted: true, updatedAt: 100 };
  localStorage.setItem('boreal-draft:Park', JSON.stringify(draft));
  writeDraft('Park', draft, 'first');
  expect(readDraft('Park', 'first')).toEqual(draft);
  expect(readDraft('Park', 'second')).toBeNull();
  expect(renderHook(() => useDrafts('second')).result.current).toEqual([]);
  expect(renderHook(() => useDrafts()).result.current).toEqual([]);
  const view = renderHook(() => useDrafts('first'));
  expect(view.result.current).toEqual([{ ...draft, slug: 'Park' }]);
  view.unmount();
  clearDraft('Park', 'second');
  expect(readDraft('Park', 'first')).toEqual(draft);
  clearDraft('Park', 'first');
  expect(readDraft('Park', 'first')).toBeNull();
  expect(localStorage.getItem('boreal-draft:Park')).not.toBeNull();
});

it('(#680) reads only intact classic drafts for the active account and visible sites', () => {
  localStorage.clear();
  const sites = [
    { id: 1, name: 'Pond', slug: 'Pond' },
    { id: 2, name: 'Creek', slug: 'Creek' },
    { id: 3, name: 'Grove', slug: 'Grove' },
  ];
  localStorage.setItem('inspection-draft-first-1', JSON.stringify({ version: 1, responses: { 12: 'Seen' } }));
  localStorage.setItem('inspection-draft-first-2', 'unreadable');
  localStorage.setItem('inspection-draft-first-3', JSON.stringify({ version: 1, responses: {}, hasAccepted: false }));
  localStorage.setItem('inspection-draft-first-99', JSON.stringify({ 12: 'Unavailable site' }));
  localStorage.setItem('inspection-draft-1', JSON.stringify({ 12: 'Ownerless' }));
  localStorage.setItem('inspection-draft-first-1-2', JSON.stringify({ 12: 'Legacy draft' }));

  const initialProps: { userId?: string } = { userId: 'first' };
  const view = renderHook(({ userId }) => useDrafts(userId, sites), { initialProps });
  expect(view.result.current).toEqual([{ slug: 'Pond', siteName: 'Pond' }]);
  view.rerender({ userId: 'first-1' });
  expect(view.result.current).toEqual([{ slug: 'Creek', siteName: 'Creek' }]);
  view.rerender({ userId: undefined });
  expect(view.result.current).toEqual([]);

  localStorage.removeItem('inspection-draft-first-1');
  view.rerender({ userId: 'first' });
  expect(view.result.current).toEqual([]);
  localStorage.setItem('inspection-draft-first-3', JSON.stringify({ version: 1, responses: {}, hasAccepted: true }));
  act(() => window.dispatchEvent(new Event('pageshow')));
  expect(view.result.current).toEqual([{ slug: 'Grove', siteName: 'Grove' }]);
});

it('(#680) enumerates storage once per snapshot and reads only the active account’s visible classic drafts', () => {
  localStorage.clear();
  const sites = Array.from({ length: 64 }, (_, index) => ({
    id: index + 1, name: `Site ${index + 1}`, slug: `site-${index + 1}`,
  }));
  const draft = JSON.stringify({ version: 1, responses: { 12: 'Fixture answer' } });
  const firstKey = 'inspection-draft-first-2';
  const laterKey = 'inspection-draft-first-7';
  for (const key of [laterKey, firstKey, 'inspection-draft-first-99', 'inspection-draft-first-1-2']) {
    localStorage.setItem(key, draft);
  }

  const enumerate = jest.spyOn(Object, 'keys');
  const read = jest.spyOn(Storage.prototype, 'getItem');
  try {
    const view = renderHook(() => useDrafts('first', sites));
    expect(view.result.current).toEqual([
      { slug: 'site-2', siteName: 'Site 2' },
      { slug: 'site-7', siteName: 'Site 7' },
    ]);

    const enumerations = enumerate.mock.calls.filter(([value]) => value === localStorage).length;
    expect(enumerations).toBeGreaterThan(0);
    expect(read).toHaveBeenCalledTimes(enumerations * 2);
    expect(new Set(read.mock.calls.map(([key]) => key))).toEqual(new Set([firstKey, laterKey]));
  } finally {
    enumerate.mockRestore();
    read.mockRestore();
  }
});
