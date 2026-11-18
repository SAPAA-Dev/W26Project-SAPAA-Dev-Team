import { fileChecksumCRC32 } from '@/utils/media/fileChecksum';

describe('Photo upload checksums', () => {
  it.each([
    ['', 'AAAAAA=='],
    ['123456789', 'y/Q5Jg=='],
    ['content', '/sUwqQ=='],
  ])('(F7 AT4) computes CRC32 for %j as %s', async (content, expected) => {
    expect(await fileChecksumCRC32(new Blob([content]))).toBe(expected);
  });

  it('(F7 AT4) includes every binary byte in the checksum', async () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, index) => index);
    expect(await fileChecksumCRC32(new Blob([bytes]))).toBe('KQWMcw==');
  });

  it('(F7 AT4) reports an unreadable file', async () => {
    const read = jest.spyOn(FileReader.prototype, 'readAsArrayBuffer').mockImplementationOnce(function (this: FileReader) {
      this.dispatchEvent(new ProgressEvent('error'));
    });
    await expect(fileChecksumCRC32(new Blob(['content']))).rejects.toThrow('The photo could not be read');
    read.mockRestore();
  });
});
