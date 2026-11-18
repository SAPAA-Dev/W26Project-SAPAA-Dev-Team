const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function imageResponseHeaders(contentType: unknown) {
  // The uploader can change the S3 Content-Type, including to text/html.
  // Only these image types may open inline through an app-issued URL.
  if (typeof contentType === 'string' && IMAGE_TYPES.has(contentType)) {
    return { ResponseContentType: contentType, ResponseContentDisposition: 'inline' };
  }
  return { ResponseContentType: 'application/octet-stream', ResponseContentDisposition: 'attachment' };
}
