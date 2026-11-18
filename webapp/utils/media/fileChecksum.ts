const checksumTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bitIndex = 0; bitIndex < 8; bitIndex += 1) {
    value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  }
  return value >>> 0;
});

export async function fileChecksumCRC32(file: Blob): Promise<string> {
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(new Error('The photo could not be read. Select it again.'));
    reader.onabort = () => reject(new Error('The photo read was cancelled. Select it again.'));
    reader.readAsArrayBuffer(file);
  });

  let checksum = 0xffffffff;
  for (const byte of new Uint8Array(buffer)) {
    checksum = (checksum >>> 8) ^ checksumTable[(checksum ^ byte) & 0xff];
  }

  // S3 requires the four checksum bytes in network byte order, encoded as base64.
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, (checksum ^ 0xffffffff) >>> 0);
  return btoa(String.fromCharCode(...bytes));
}
