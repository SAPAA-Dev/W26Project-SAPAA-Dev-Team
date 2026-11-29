jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: unknown, init?: { status?: number }) => ({
      status: init?.status ?? 200,
      json: async () => body,
    })),
  },
}));

import { readdirSync } from 'node:fs';
import { basename, join, sep } from 'node:path';
import { GET } from '@/app/api/openapi/route';
import { openApiSpec } from '@/lib/swagger';

// Paths documented in docs/api-documentation.md outside the interactive OpenAPI document.
const referenceOnlyPaths = [
  '/admin/inbox',
  '/form',
  '/map/boundaries',
  '/map/boundaries/color',
  '/map/tracks',
  '/me',
  '/me/certificates',
  '/me/certificates/types',
  '/me/certificates/upload-url',
  '/me/certificates/{id}',
  '/me/certificates/{id}/file',
  '/me/history',
  '/org/certificates',
  '/org/certificates/{id}/review',
  '/org/certification-types',
  '/org/certification-types/{id}',
  '/org/conditions',
  '/org/conditions/{id}',
  '/org/organizations',
  '/org/organizations/{id}',
  '/org/sites',
  '/org/volunteer-hours',
  '/org/work-orders',
  '/org/work-orders/{id}',
  '/org/work-orders/{id}/assignments',
  '/org/work-orders/{id}/close',
  '/org/work-orders/{id}/reopen',
  '/org/work-orders/{id}/work-parties',
  '/org/work-parties',
  '/photos',
  '/reports',
  '/reports/{id}',
  '/reports/{id}/answers',
  '/sites',
  '/sites/{slug}',
  '/sites/{slug}/assets',
  '/sites/{slug}/assets/{id}',
  '/sites/{slug}/boundary',
  '/sites/{slug}/conditions',
  '/sites/{slug}/conditions/photo-url',
  '/sites/{slug}/photos',
  '/sites/{slug}/reports',
  '/sites/{slug}/tracks',
  '/sites/{slug}/tracks/upload-url',
  '/sites/{slug}/tracks/visits',
  '/sites/{slug}/tracks/{trackId}',
  '/work-orders',
  '/work-orders/{id}/clock-in',
  '/work-orders/{id}/clock-out',
  '/work-orders/{id}/pick',
  '/work-orders/{id}/report-done',
  '/work-parties',
  '/work-parties/{id}/sign-up',
];

describe('GET /api/openapi', () => {
  it('serves the OpenAPI document that the /api-docs page renders', async () => {
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toBe(openApiSpec);
    expect(body.openapi).toMatch(/^3\./);
    expect(Object.keys(body.paths).length).toBeGreaterThan(0);
  });
});

it('(#693 AT1) lists every API v1 route in the spec or the full API reference allow list', () => {
  const routeRoot = join(__dirname, '../../../app/api/v1');
  const actualRoutes = readdirSync(routeRoot, { recursive: true, encoding: 'utf8' })
    .filter((file) => basename(file) === 'route.ts')
    .map((file) => ['/api/v1', ...file.split(sep).slice(0, -1)].join('/').replace(/\[([^\]]+)\]/g, '{$1}'));
  const documented = Object.keys(openApiSpec.paths).filter((path) => path.startsWith('/api/v1/'));
  const referenceOnly = referenceOnlyPaths.map((path) => `/api/v1${path}`);

  expect([...documented, ...referenceOnly].sort()).toEqual(actualRoutes.sort());
  expect(openApiSpec.info.description).toContain(
    'https://ualberta-cmput401.github.io/F26project-SAPAA/api-documentation/',
  );
});

it('(#693 AT2) documents route-specific validation and token rate limits', () => {
  const tokenErrors = openApiSpec.paths['/api/v1/admin/tokens'].post.responses;
  const indexErrors = openApiSpec.paths['/api/v1/data'].get.responses;
  const datasetErrors = openApiSpec.paths['/api/v1/data/{dataset}'].get.responses;

  for (const error of [
    'The body must be JSON.',
    'Give the token a name.',
    'Pick an expiry date within the next year.',
  ]) {
    expect(tokenErrors['400'].description).toContain(error);
  }
  expect(datasetErrors['400'].description).toBe('Check the after, limit and format values.');
  for (const responses of [indexErrors, datasetErrors]) {
    expect(responses).toMatchObject({
      429: { description: 'Too many requests. Wait a minute and try again.' },
    });
  }
});
