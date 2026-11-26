import type { NextConfig } from "next";

// No images.remotePatterns: next/image only loads local files from public/images.
// Site photos are S3 presigned URLs rendered with a plain <img>.
const nextConfig: NextConfig = {
  output: 'standalone',
  // Dev only: when the dev server is reached through an SSH tunnel or a proxy,
  // the browser origin can be 127.0.0.1 instead of localhost, which Next blocks
  // by default (it stops hot reload, not the app).
  allowedDevOrigins: ['127.0.0.1'],

  // togeojson is CommonJS and resolves @xmldom/xmldom with a runtime require.
  // Keep both outside the bundler so that require still works on the server.
  serverExternalPackages: ['@mapbox/togeojson', '@xmldom/xmldom'],
  // A stray lockfile higher up (e.g. ~/package-lock.json) makes Turbopack pick the
  // wrong workspace root and crawl it. Pin the root to this app.
  turbopack: { root: __dirname },
  // A person photo (US 1.0.7, F016) is sent to a server action and may be up to 5 MB; the default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  // #559: no framing by other sites (clickjacking), no MIME sniffing, no full URLs in Referer.
  // 'self' keeps the same-origin certificate PDF preview working. A full CSP can come later.
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }];
  },
};

export default nextConfig;
