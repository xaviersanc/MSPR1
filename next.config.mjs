// Espace utilisateur (M3) : application React Native (Expo, mobile/) exportée en web dans
// public/ par scripts/build-front.mjs. Ces adresses renvoient sa page, qui gère elle-même la
// navigation. « fallback » : une page ou route Next existante (/admin, /api) reste prioritaire.
const FRONT_ROUTES = ['/', '/connexion', '/espace', '/espace/:path*', '/administration'];

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: import.meta.dirname,
  poweredByHeader: false,
  async rewrites() {
    return {
      fallback: FRONT_ROUTES.map((source) => ({ source, destination: '/pulse.html' })),
    };
  },
  // unauthorized() et forbidden() (pages admin) : vrai statut HTTP 401 ou 403 pour un refus.
  experimental: { authInterrupts: true },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
