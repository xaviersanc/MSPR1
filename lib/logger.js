// Journal applicatif à liste blanche : seuls ces champs peuvent sortir. Tout le reste
// (mot de passe, token, email, corps de requête...) est ignoré, même par erreur.
const ALLOWED = new Set(['route', 'status', 'code', 'durationMs', 'reason']);

export function log(level, event, fields = {}) {
  const safe = {};
  for (const [k, v] of Object.entries(fields)) {
    if (ALLOWED.has(k) && (typeof v === 'string' || typeof v === 'number')) {
      safe[k] = typeof v === 'string' ? v.slice(0, 120) : v;
    }
  }
  const line = JSON.stringify({ level, event, ...safe, at: new Date().toISOString() });
  (level === 'error' ? console.error : console.log)(line);
}
