import { rememberNavigationPath, takeBackDestination } from '@/lib/navigationStack';

beforeEach(() => sessionStorage.clear());

it('goes back twice without duplicating either destination (#378)', () => {
  rememberNavigationPath('/sites', true);
  rememberNavigationPath('/admin/sites');
  rememberNavigationPath('/admin/sites');
  rememberNavigationPath('/admin/sites/42');

  expect(takeBackDestination('/admin/sites')).toBe('/admin/sites');
  rememberNavigationPath('/admin/sites');
  expect(takeBackDestination()).toBe('/sites');
  expect(sessionStorage.getItem('navStack')).toBe('[]');
});

it('uses the page fallback after a fresh load (#378)', () => {
  rememberNavigationPath('/gallery', true);
  rememberNavigationPath('/admin/sites/42', true);

  expect(takeBackDestination('/admin/sites')).toBe('/admin/sites');
  expect(takeBackDestination()).toBe('/sites');
});

it.each(['invalid JSON', '["//example.com","/gallery"]'])(
  'uses the site fallback for invalid saved history (%s, #378)',
  (storedHistory) => {
    sessionStorage.setItem('navStack', storedHistory);
    expect(takeBackDestination()).toBe('/sites');
  },
);
