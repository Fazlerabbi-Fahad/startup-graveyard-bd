/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Lets app/global-not-found.js render the 404 for URLs that match no page (there is no single root layout any more,
  // because English and Bangla each have their own <html lang>).
  experimental: { globalNotFound: true },
  // The case study share images read these at request time, so the server bundle must contain them.
  outputFileTracingIncludes: { '/case-studies/*/opengraph-image': ['./assets/fonts/*.woff'] },
  images: {
    // Admin uploads go to Cloudinary, so only that host goes through the optimizer.
    // Pasted URLs on other hosts render as plain <img> (see components/RemoteImage.jsx).
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
