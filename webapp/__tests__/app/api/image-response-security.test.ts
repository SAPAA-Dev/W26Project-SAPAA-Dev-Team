import { GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createClient, createServerSupabase } from '@/utils/supabase/server';
import { fetchAll } from '@/lib/api/v1/server/db';
import { GET as adminHomepage } from '@/app/api/homepage-images/route';
import { GET as siteHomepage } from '@/app/api/homepage-images/[siteId]/route';
import { GET as userHomepage } from '@/app/api/user-gallery/homepage-upload/route';
import { GET as adminGallery } from '@/app/api/gallery/route';
import { GET as siteGallery } from '@/app/api/sites/[siteId]/gallery/route';
import { GET as userGallery } from '@/app/api/user-gallery/sir-upload/route';
import { GET as siteImages } from '@/app/api/site-images/route';
import { listPhotos } from '@/lib/api/v1/server/photos';

jest.mock('@/utils/supabase/server', () => ({ createClient: jest.fn(), createServerSupabase: jest.fn() }));
jest.mock('@/utils/supabase/reports', () => ({ requireReportWriter: jest.fn() }));
jest.mock('@/lib/api/v1/server/db', () => ({
  ...jest.requireActual('@/lib/api/v1/server/db'),
  db: jest.fn(),
  fetchAll: jest.fn(),
}));
jest.mock('@/lib/api/v1/server/sites', () => ({ visibleSites: jest.fn() }));
jest.mock('next/server', () => ({
  NextResponse: { json: jest.fn((body, init) => ({ status: init?.status ?? 200, json: async () => body })) },
}));

const userId = '11111111-1111-4111-8111-111111111111';
const request = new Request('http://localhost/api/site-images?siteid=1');
const context = () => ({ params: Promise.resolve({ siteId: '1' }) });

describe('(upload-audit AT2) browser image response types', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getSignedUrl as jest.Mock).mockResolvedValue('https://signed.example/image');
  });

  it.each([
    ['admin homepage', () => adminHomepage(request)],
    ['site homepage', () => siteHomepage(request, context())],
    ['user homepage', () => userHomepage()],
    ['admin gallery', () => adminGallery(request)],
    ['site gallery', () => siteGallery(request, context())],
    ['user gallery', () => userGallery(request)],
    ['site images', () => siteImages(request)],
    ['v1 photos', () => listPhotos({ userId, email: null, isAdmin: true })],
  ])('%s overrides the object type for safe images and hostile metadata', async (_name, load) => {
    for (const contentType of ['image/jpeg', 'image/png', 'image/webp', 'text/html', 'image/svg+xml', null]) {
      jest.clearAllMocks();
      const row = {
        id: 1, site_id: 1, user_id: userId, question_id: 1,
        storage_key: `homepage-image-uploads/1/${userId}/image.jpg`,
        content_type: contentType, date: '2026-11-06',
        form_responses: { user_id: userId, is_active: true, archived_at: null, answers: [] },
      };
      const client = {
        auth: { getUser: jest.fn().mockResolvedValue({ data: { user: { id: userId, app_metadata: { authenticated: true, role: 'admin' } } }, error: null }) },
        from: (table: string) => {
          const result = { data: table === 'sites_pa' ? [{ id: 1, namesite: 'Site' }] : [row], error: null };
          const query = {
            select: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(),
            is: jest.fn().mockReturnThis(), in: jest.fn().mockReturnThis(),
            order: jest.fn().mockReturnThis(),
            range: jest.fn().mockResolvedValue(result),
            single: jest.fn().mockResolvedValue({ data: { namesite: 'Site' }, error: null }),
            then: (resolve: (value: typeof result) => unknown) => Promise.resolve(result).then(resolve),
          };
          return query;
        },
      };
      (createClient as jest.Mock).mockResolvedValue(client);
      (createServerSupabase as jest.Mock).mockReturnValue(client);
      (fetchAll as jest.Mock).mockReset()
        .mockResolvedValueOnce([{ id: 1, namesite: 'Site' }])
        .mockResolvedValueOnce([row]).mockResolvedValueOnce([row]);

      await load();

      expect(getSignedUrl).toHaveBeenCalled();
      const safeType = ['image/jpeg', 'image/png', 'image/webp'].includes(contentType ?? '');
      for (const [input] of (GetObjectCommand as unknown as jest.Mock).mock.calls) {
        expect(input).toEqual(expect.objectContaining({
          ResponseContentType: safeType ? contentType : 'application/octet-stream',
          ResponseContentDisposition: safeType ? 'inline' : 'attachment',
        }));
      }
    }
  });
});
