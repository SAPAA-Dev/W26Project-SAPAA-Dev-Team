/** @jest-environment node */
// Uses the real SDK, not the Jest mocks, to check the URL that S3 receives.
jest.mock('@aws-sdk/client-s3', () => jest.requireActual('../../node_modules/@aws-sdk/client-s3'));

const { PutObjectCommand } = jest.requireActual('../../node_modules/@aws-sdk/client-s3');
const { getSignedUrl } = jest.requireActual('../../node_modules/@aws-sdk/s3-request-presigner');

describe('shared S3 client (upload-audit AT1)', () => {
  it.each([
    { name: 'with no supplied checksum', checksum: undefined },
    { name: 'with a supplied CRC32', checksum: '/sUwqQ==' },
  ])('(F7 AT4) signs an upload URL with the file length $name', async ({ checksum }) => {
    Object.assign(process.env, {
      AWS_REGION: 'ca-central-1', AWS_ACCESS_KEY_ID: 'test-key', AWS_SECRET_ACCESS_KEY: 'test-secret',
    });
    const { s3Client } = await import('@/lib/s3/client');

    const url = new URL(await getSignedUrl(s3Client, new PutObjectCommand({
      Bucket: 'bucket', Key: 'homepage-image-uploads/1/u1/photo.jpg', ContentType: 'image/jpeg', ContentLength: 7,
      ChecksumCRC32: checksum,
    }), { expiresIn: 180 }));

    expect(url.searchParams.get('X-Amz-SignedHeaders')?.split(';')).toContain('content-length');
    expect(url.searchParams.get('x-amz-checksum-crc32')).toBe(checksum ?? null);
    if (checksum === undefined) {
      expect([...url.searchParams.keys()].filter((key) => key.toLowerCase().includes('checksum'))).toEqual([]);
    }
  });
});
