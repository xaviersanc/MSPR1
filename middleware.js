import { NextResponse } from 'next/server';

// CORS des routes /api pour l'application Expo (dossier mobile/) quand elle tourne dans un
// navigateur sur une autre origine (en local : http://localhost:8081). Les applications
// Android et iOS ne sont pas concernées (pas de CORS hors navigateur).
//
// Seules les origines listées sont acceptées (jamais « * », car le cookie de session est
// envoyé : credentials). Liste dans PULSE_APP_ORIGINS, séparée par des virgules. En
// développement, l'origine par défaut d'Expo web est autorisée sans configuration.
const DEV_ORIGINS = ['http://localhost:8081', 'http://127.0.0.1:8081'];

function allowedOrigins() {
  const configured = (process.env.PULSE_APP_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  return process.env.NODE_ENV === 'production' ? configured : [...configured, ...DEV_ORIGINS];
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export function middleware(request) {
  const origin = request.headers.get('origin');
  const allowed = origin && allowedOrigins().includes(origin);

  if (request.method === 'OPTIONS' && origin) {
    return new NextResponse(null, { status: allowed ? 204 : 403, headers: allowed ? corsHeaders(origin) : {} });
  }

  const res = NextResponse.next();
  if (allowed) {
    for (const [key, value] of Object.entries(corsHeaders(origin))) res.headers.set(key, value);
  }
  return res;
}

export const config = { matcher: '/api/:path*' };
