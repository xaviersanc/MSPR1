#!/usr/bin/env node
// Recette boîte noire du service d'authentification, d'après le seul contrat HAC-API-001.
// Ne dépend pas de l'implémentation du simulateur : doit passer contre tout service conforme.
//
// Usage :
//   AUTH_SERVICE_URL=http://localhost:3000 node scripts/recette-auth.mjs
//   AUTH_SERVICE_URL=… node scripts/recette-auth.mjs --indisponible   (REC-04, après avoir activé le 503)
//
// AUTH_SERVICE_URL peut être la racine du service ou finir par /api/v1/auth.
// Mots de passe : uniquement ceux de démonstration de HAC-DATA-001.
// Sortie : une ligne par vérification, code de sortie 1 si au moins une échoue.

const base = (process.env.AUTH_SERVICE_URL || '').replace(/\/+$/, '');
if (!base) {
  console.error('AUTH_SERVICE_URL manquant (ex. AUTH_SERVICE_URL=http://localhost:3000).');
  process.exit(2);
}
const prefix = base.endsWith('/api/v1/auth') ? base : `${base}/api/v1/auth`;
const unavailableMode = process.argv.includes('--indisponible');

const USERS = [
  { userId: 'usr-10027', email: 'alex.martin@demo.healthaicoach.fr', password: 'DemoPassword!', displayName: 'Alex Martin', role: 'USER', accountStatus: 'ACTIVE' },
  { userId: 'usr-10028', email: 'samira.benali@demo.healthaicoach.fr', password: 'DemoPassword!', displayName: 'Samira Benali', role: 'USER', accountStatus: 'ACTIVE' },
  { userId: 'usr-10029', email: 'thomas.roy@demo.healthaicoach.fr', password: 'DemoPassword!', displayName: 'Thomas Roy', role: 'USER', accountStatus: 'DISABLED' },
  { userId: 'usr-10030', email: 'chloe.nguyen@demo.healthaicoach.fr', password: 'DemoPassword!', displayName: 'Chloé Nguyen', role: 'USER', accountStatus: 'ACTIVE' },
  { userId: 'usr-10031', email: 'mehdi.laurent@demo.healthaicoach.fr', password: 'DemoPassword!', displayName: 'Mehdi Laurent', role: 'USER', accountStatus: 'ACTIVE' },
  { userId: 'adm-10001', email: 'lea.bernard@demo.healthaicoach.fr', password: 'AdminDemo!', displayName: 'Léa Bernard', role: 'FUNCTIONAL_ADMIN', accountStatus: 'ACTIVE' },
];
const alex = USERS[0];
const thomas = USERS[2];
const lea = USERS[5];

const LOGIN_KEYS = ['accessToken', 'accountStatus', 'displayName', 'email', 'expiresIn', 'role', 'tokenType', 'userId'];
const ME_KEYS = ['accountStatus', 'displayName', 'email', 'role', 'userId'];

let failures = 0;
function check(id, label, condition, detail = '') {
  if (condition) console.log(`OK  ${id.padEnd(7)} ${label}`);
  else {
    failures += 1;
    console.log(`KO  ${id.padEnd(7)} ${label}${detail ? ` → ${detail}` : ''}`);
  }
}

async function call(method, path, { body, rawBody, headers = {} } = {}) {
  const init = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  } else if (rawBody !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = rawBody;
  }
  let response;
  try {
    response = await fetch(`${prefix}${path}`, init);
  } catch (err) {
    return { status: 0, json: null, text: '', networkError: err.cause?.code || err.message };
  }
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* corps non JSON */ }
  return { status: response.status, json, text, contentType: response.headers.get('content-type') || '' };
}

const login = (email, password) => call('POST', '/login', { body: { email, password } });
const me = (token) => call('GET', '/me', token === undefined ? {} : { headers: { Authorization: token } });
const sortedKeys = (o) => (o && typeof o === 'object' ? Object.keys(o).sort() : []);
const show = (r) => (r.networkError ? `réseau : ${r.networkError}` : `HTTP ${r.status} ${r.text.slice(0, 120)}`);

// Structure commune des erreurs (HAC-API-001 §6) : { code, message }, rien d'autre de technique.
function checkError(id, label, r, status, code) {
  check(id, `${label} : HTTP ${status} ${code}`, r.status === status && r.json?.code === code, show(r));
  check(id, `${label} : corps { code, message } sans trace technique`,
    r.json && typeof r.json.message === 'string' && sortedKeys(r.json).every((k) => k === 'code' || k === 'message')
      && !/at \w+ \(|stack|exception|sql|ECONN/i.test(r.text),
    r.text.slice(0, 120));
}

const noPassword = (r) => !/password|DemoPassword!|AdminDemo!/i.test(r.text);

async function nominal() {
  // Joignabilité
  const probe = await login(alex.email, alex.password);
  if (probe.status === 0) {
    console.error(`Service injoignable à ${prefix} (${probe.networkError}).`);
    process.exit(2);
  }

  // REC-01 : connexion d'Alex
  const r1 = probe;
  check('REC-01', 'login Alex : HTTP 200', r1.status === 200, show(r1));
  check('REC-01', 'réponse en application/json', r1.contentType.includes('application/json'), r1.contentType);
  check('REC-01', 'propriétés exactes du contrat', JSON.stringify(sortedKeys(r1.json)) === JSON.stringify(LOGIN_KEYS), sortedKeys(r1.json).join(','));
  check('REC-01', 'identité d\'Alex (usr-10027, USER, ACTIVE)',
    r1.json?.userId === alex.userId && r1.json?.email === alex.email && r1.json?.displayName === alex.displayName
      && r1.json?.role === 'USER' && r1.json?.accountStatus === 'ACTIVE');
  check('REC-01', 'tokenType Bearer, expiresIn 3600, accessToken non vide',
    r1.json?.tokenType === 'Bearer' && r1.json?.expiresIn === 3600 && typeof r1.json?.accessToken === 'string' && r1.json.accessToken.length > 0);
  check('REC-01', 'aucun mot de passe dans la réponse', noPassword(r1));

  // Tous les comptes : rôles et états cohérents avec HAC-DATA-001 (ACC-AUTH-09)
  for (const user of USERS) {
    const r = await login(user.email, user.password);
    if (user.accountStatus === 'DISABLED') continue; // traité par REC-03
    check('DATA', `${user.email} : 200, ${user.role}, ${user.userId}`,
      r.status === 200 && r.json?.role === user.role && r.json?.userId === user.userId && noPassword(r), show(r));
  }

  // REC-02 : mauvais identifiants, sans révéler l'existence du compte
  const known = await login(alex.email, 'Mauvais!1');
  const unknown = await login('inconnu@demo.healthaicoach.fr', 'DemoPassword!');
  checkError('REC-02', 'adresse connue, mauvais mot de passe', known, 401, 'AUTH_INVALID_CREDENTIALS');
  checkError('REC-02', 'adresse inconnue', unknown, 401, 'AUTH_INVALID_CREDENTIALS');
  check('REC-02', 'réponses identiques : l\'existence du compte ne se déduit pas', known.text === unknown.text, `${known.text} ≠ ${unknown.text}`);

  // REC-03 : compte DISABLED
  checkError('REC-03', 'Thomas, identifiants corrects', await login(thomas.email, thomas.password), 403, 'AUTH_ACCOUNT_DISABLED');
  checkError('REC-03', 'Thomas, mauvais mot de passe → 401, pas 403', await login(thomas.email, 'Mauvais!1'), 401, 'AUTH_INVALID_CREDENTIALS');

  // REC-S1 : requêtes invalides
  const bad = [
    ['email absent', { body: { password: alex.password } }],
    ['password absent', { body: { email: alex.email } }],
    ['email vide', { body: { email: '', password: alex.password } }],
    ['password vide', { body: { email: alex.email, password: '' } }],
    ['email null', { body: { email: null, password: alex.password } }],
    ['corps vide', { body: {} }],
    ['corps non JSON', { rawBody: 'email=alex' }],
  ];
  for (const [label, options] of bad) {
    checkError('REC-S1', label, await call('POST', '/login', options), 400, 'AUTH_BAD_REQUEST');
  }
  const extra = await call('POST', '/login', { body: { email: alex.email, password: alex.password, remember: true } });
  check('REC-S1', 'propriété supplémentaire ignorée : 200', extra.status === 200, show(extra));

  // REC-05 : /me
  const token = r1.json?.accessToken;
  const r5 = await me(`Bearer ${token}`);
  check('REC-05', '/me avec le jeton : HTTP 200', r5.status === 200, show(r5));
  check('REC-05', '/me : propriétés exactes, sans jeton', JSON.stringify(sortedKeys(r5.json)) === JSON.stringify(ME_KEYS), sortedKeys(r5.json).join(','));
  check('REC-05', '/me : même identité que /login', r5.json?.userId === alex.userId && r5.json?.role === 'USER');
  check('REC-05', '/me : aucun mot de passe ni jeton', noPassword(r5) && !r5.text.includes(token));
  checkError('REC-05', '/me sans en-tête', await me(), 401, 'AUTH_INVALID_TOKEN');
  checkError('REC-05', '/me jeton inventé', await me('Bearer jeton-invente'), 401, 'AUTH_INVALID_TOKEN');
  checkError('REC-05', '/me schéma autre que Bearer', await me(`Token ${token}`), 401, 'AUTH_INVALID_TOKEN');
  checkError('REC-05', '/me Bearer vide', await me('Bearer '), 401, 'AUTH_INVALID_TOKEN');

  // Jeton opaque : celui de Léa donne Léa (rôle admin pour REC-11)
  const rl = await login(lea.email, lea.password);
  const rlMe = await me(`Bearer ${rl.json?.accessToken}`);
  check('REC-11', 'Léa : /me renvoie FUNCTIONAL_ADMIN', rlMe.status === 200 && rlMe.json?.role === 'FUNCTIONAL_ADMIN', show(rlMe));
}

async function unavailable() {
  // REC-04 : à lancer après avoir activé le mécanisme de 503 documenté dans le README.
  checkError('REC-04', 'login pendant l\'indisponibilité', await login(alex.email, alex.password), 503, 'AUTH_SERVICE_UNAVAILABLE');
  checkError('REC-04', '/me pendant l\'indisponibilité', await me('Bearer quelconque'), 503, 'AUTH_SERVICE_UNAVAILABLE');
}

console.log(`Recette HAC-API-001 contre ${prefix}${unavailableMode ? ' (mode indisponible)' : ''}\n`);
await (unavailableMode ? unavailable() : nominal());
console.log(`\n${failures === 0 ? 'Tout est conforme.' : `${failures} vérification(s) en échec.`}`);
process.exit(failures === 0 ? 0 : 1);
