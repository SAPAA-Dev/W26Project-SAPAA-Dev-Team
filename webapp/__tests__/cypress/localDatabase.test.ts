/** @jest-environment node */

import configuration from '../../cypress.config';
import { createLocalTaskClient } from '../../cypress/tasks/localDatabase';
import { createServerSupabase } from '../../utils/supabase/server';

jest.mock('cypress', () => ({ defineConfig: (config: unknown) => config }));
jest.mock('dotenv', () => ({ config: jest.fn() }));
jest.mock('../../utils/supabase/server', () => ({ createServerSupabase: jest.fn() }));

describe('Local Cypress database tasks (US 2.0.3)', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each(['http://127.0.0.1:54321', 'http://localhost:54321'])(
    '(2.0.3 AT1 success) creates a client only for matching local targets: %s', (url) => {
      const client = {};
      const createClient = jest.fn(() => client);
      expect(createLocalTaskClient(url, `${url}/`, createClient)).toBe(client);
      expect(createClient).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ['remote Node target', 'https://example.supabase.co', 'http://127.0.0.1:54321'],
    ['remote browser target', 'http://127.0.0.1:54321', 'https://example.supabase.co'],
    ['different local ports', 'http://127.0.0.1:54321', 'http://127.0.0.1:54322'],
    ['missing Node target', undefined, 'http://127.0.0.1:54321'],
    ['missing browser target', 'http://127.0.0.1:54321', undefined],
    ['malformed target', 'not a URL', 'http://127.0.0.1:54321'],
    ['misleading host', 'http://localhost.example.com:54321', 'http://127.0.0.1:54321'],
    ['non-local loopback prefix', 'http://127.0.0.1.example.com:54321', 'http://127.0.0.1:54321'],
    ['unexpected protocol', 'https://localhost:54321', 'https://localhost:54321'],
    ['embedded user', 'http://test@localhost:54321', 'http://test@localhost:54321'],
    ['unexpected path', 'http://localhost:54321/rest/v1', 'http://localhost:54321/rest/v1'],
    ['unexpected query', 'http://localhost:54321?target=remote', 'http://localhost:54321?target=remote'],
    ['unexpected fragment', 'http://localhost:54321#remote', 'http://localhost:54321#remote'],
  ])('(2.0.3 AT1 failure) refuses %s before creating a database client', (_name, actualUrl, cypressUrl) => {
    const createClient = jest.fn();
    expect(() => createLocalTaskClient(actualUrl, cypressUrl, createClient)).toThrow('matching local');
    expect(createClient).not.toHaveBeenCalled();
  });

  it.each([
    ['cleanupTestQuestion', 'E2E question'],
    ['restoreSite', { namesite: 'E2E site', originalName: 'E2E site', originalCountyId: null }],
    ['getSiteInfo', 'E2E site'],
    ['setSiteActive', { namesite: 'E2E site', is_active: false }],
    ['deleteAddedSites', undefined],
    ['getReport', 'E2E-ARCHIVE-1'],
    ['restoreReport', 'E2E-ARCHIVE-1'],
  ])('(2.0.3 AT1 failure, AT5 failure) protects the actual Node target in %s', async (name, input) => {
    jest.replaceProperty(process, 'env', { ...process.env, NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co' });
    const on = jest.fn();
    const config: Partial<Cypress.PluginConfigOptions> = { env: { SUPABASE_URL: 'http://127.0.0.1:54321' } };
    configuration.e2e!.setupNodeEvents!(on, config as Cypress.PluginConfigOptions);
    const tasks = on.mock.calls.find(([event]) => event === 'task')![1] as Record<string, (input: unknown) => Promise<unknown>>;
    await expect(tasks[String(name)](input)).rejects.toThrow('matching local');
    expect(createServerSupabase).not.toHaveBeenCalled();
  });
});
