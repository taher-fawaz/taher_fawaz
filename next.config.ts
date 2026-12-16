import type { NextConfig } from 'next'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
]

// Public pages: no framing by other sites (clickjacking), no <base> or plugin tricks, and forms
// only post back to this site. Scripts are not restricted here: that would need per-request
// nonces, which would turn the statically generated pages into dynamic ones.
const sitePolicy = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests" },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.sanity.io' },
      { protocol: 'https', hostname: 'i.ytimg.com' },
    ],
  },
  // The site is one page now; old section URLs land on the matching part of the home page.
  async redirects() {
    return [
      { source: '/:locale(en|ar)/projects', destination: '/:locale#work', permanent: true },
      { source: '/:locale(en|ar)/experience', destination: '/:locale#experience', permanent: true },
      { source: '/:locale(en|ar)/about', destination: '/:locale', permanent: true },
      { source: '/:locale(en|ar)/contact', destination: '/:locale#contact', permanent: true },
    ]
  },
  async headers() {
    return [
      // The Studio is an app of its own; keep it out of iframes on other sites.
      { source: '/studio/:path*', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
      { source: '/((?!studio).*)', headers: sitePolicy },
      { source: '/:path*', headers: securityHeaders },
    ]
  },
}

export default nextConfig
